import { storage } from "../storage";
import { db } from "../db";
import { heygenSessions } from "../../shared/schema";
import { eq, and, lt } from "drizzle-orm";

const HEYGEN_API_KEY = process.env.HEYGEN_API_KEY;
const MAX_CONCURRENT_SESSIONS = 100;
const SESSION_DURATION_SEC = 360; // 6 minutes
const IDLE_TIMEOUT_SEC = 300; // 5 minutes without heartbeat
const RECONCILIATION_INTERVAL_MS = 60000; // 60 seconds (less aggressive)

interface HeygenApiSession {
  session_id: string;
  status: string;
  created_at?: string;
}

class HeygenSessionManager {
  private reconciliationTimer: NodeJS.Timeout | null = null;
  private isRunning = false;

  start() {
    if (this.isRunning) {
      console.log("[HeyGen Manager] Already running");
      return;
    }

    this.isRunning = true;
    console.log("[HeyGen Manager] Starting session manager (simplified)...");

    this.reconciliationTimer = setInterval(() => {
      this.reconcileSessions().catch(console.error);
    }, RECONCILIATION_INTERVAL_MS);

    this.reconcileSessions().catch(console.error);
    console.log("[HeyGen Manager] Session manager started");
  }

  stop() {
    if (this.reconciliationTimer) {
      clearInterval(this.reconciliationTimer);
      this.reconciliationTimer = null;
    }
    this.isRunning = false;
    console.log("[HeyGen Manager] Session manager stopped");
  }

  async registerSession(params: {
    userId: number | null;
    heygenSessionId: string;
    scenarioId?: number | null;
    avatarId?: string | null;
    mode?: string;
  }): Promise<{
    success: boolean;
    session?: any;
    error?: string;
  }> {
    return await storage.createHeygenSessionAtomic({
      userId: params.userId,
      heygenSessionId: params.heygenSessionId,
      scenarioId: params.scenarioId || null,
      avatarId: params.avatarId || null,
      mode: params.mode || "voice",
      maxConcurrentSessions: MAX_CONCURRENT_SESSIONS,
      sessionDurationSec: SESSION_DURATION_SEC,
    });
  }

  async updateHeartbeat(sessionId: number): Promise<{
    success: boolean;
    expired: boolean;
    shouldEnd: boolean;
    remainingSec: number;
    warningActive: boolean;
  }> {
    const session = await storage.getHeygenSession(sessionId);
    
    if (!session) {
      return { success: false, expired: true, shouldEnd: true, remainingSec: 0, warningActive: false };
    }
    
    if (session.status !== "active") {
      return { success: false, expired: true, shouldEnd: true, remainingSec: 0, warningActive: false };
    }
    
    const now = new Date();
    const expiresAt = session.expiresAt ? new Date(session.expiresAt) : null;
    
    if (expiresAt && now >= expiresAt) {
      await this.endSession(session.id, "expired");
      return { success: true, expired: true, shouldEnd: true, remainingSec: 0, warningActive: false };
    }
    
    await storage.updateHeygenSession(session.id, { lastSeenAt: now });
    
    const remainingSec = expiresAt 
      ? Math.max(0, Math.floor((expiresAt.getTime() - now.getTime()) / 1000))
      : SESSION_DURATION_SEC;
    
    return {
      success: true,
      expired: false,
      shouldEnd: false,
      remainingSec,
      warningActive: remainingSec <= 60,
    };
  }

  async endSession(sessionId: number, reason: string = "user_ended"): Promise<{
    success: boolean;
    session?: any;
    error?: string;
  }> {
    const session = await storage.getHeygenSession(sessionId);
    if (!session) {
      return { success: false, error: "Session not found" };
    }

    if (session.heygenSessionId && HEYGEN_API_KEY) {
      try {
        await fetch("https://api.heygen.com/v1/streaming.stop", {
          method: "POST",
          headers: {
            "x-api-key": HEYGEN_API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ session_id: session.heygenSessionId }),
        });
      } catch (error) {
        console.warn("[HeyGen Manager] Failed to stop HeyGen session:", error);
      }
    }

    const result = await storage.endHeygenSessionAtomic(sessionId, reason);
    return result;
  }

  private async reconcileSessions() {
    console.log("[HeyGen Manager] Running session reconciliation...");
    
    try {
      const idleThreshold = new Date(Date.now() - IDLE_TIMEOUT_SEC * 1000);
      const idleSessions = await db
        .select()
        .from(heygenSessions)
        .where(
          and(
            eq(heygenSessions.status, "active"),
            lt(heygenSessions.lastSeenAt, idleThreshold)
          )
        );
      
      for (const session of idleSessions) {
        console.log(`[HeyGen Manager] Ending idle session ${session.id} (last seen: ${session.lastSeenAt})`);
        await this.endSession(session.id, "idle_timeout");
      }
      
      const expiredSessions = await storage.getExpiredHeygenSessions();
      for (const session of expiredSessions) {
        console.log(`[HeyGen Manager] Ending expired session ${session.id}`);
        await this.endSession(session.id, "expired");
      }
      
      await storage.cleanupExpiredQueueEntries();
      
      if (HEYGEN_API_KEY) {
        await this.reconcileWithHeygenApi();
      }
      
      const stats = {
        idleSessionsClosed: idleSessions.length,
        expiredSessionsClosed: expiredSessions.length,
      };
      
      if (stats.idleSessionsClosed > 0 || stats.expiredSessionsClosed > 0) {
        console.log("[HeyGen Manager] Reconciliation complete:", stats);
      }
    } catch (error) {
      console.error("[HeyGen Manager] Reconciliation error:", error);
    }
  }

  private async reconcileWithHeygenApi() {
    try {
      const response = await fetch("https://api.heygen.com/v1/streaming.list", {
        method: "GET",
        headers: {
          "x-api-key": HEYGEN_API_KEY!,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) return;

      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) return;

      const listData = await response.json();
      const activeHeygenSessions: HeygenApiSession[] = listData.data?.sessions || [];
      const activeHeygenIds = new Set(activeHeygenSessions.map(s => s.session_id));

      const ourActiveSessions = await db
        .select()
        .from(heygenSessions)
        .where(eq(heygenSessions.status, "active"));

      for (const session of ourActiveSessions) {
        if (session.heygenSessionId && !activeHeygenIds.has(session.heygenSessionId)) {
          console.log(`[HeyGen Manager] Session ${session.id} not found in HeyGen API, marking as ended`);
          await storage.endHeygenSession(session.id, "api_not_found");
        }
      }
    } catch (error) {
      console.warn("[HeyGen Manager] Failed to reconcile with HeyGen API:", error);
    }
  }

  getConfig() {
    return {
      maxConcurrentSessions: MAX_CONCURRENT_SESSIONS,
      sessionDurationSec: SESSION_DURATION_SEC,
      idleTimeoutSec: IDLE_TIMEOUT_SEC,
    };
  }

  async checkAvailability(userId?: number | null): Promise<{
    available: boolean;
    activeCount: number;
    maxSessions: number;
    userHasActiveSession: boolean;
  }> {
    const activeSessions = await db
      .select()
      .from(heygenSessions)
      .where(eq(heygenSessions.status, "active"));
    
    const activeCount = activeSessions.length;
    const available = activeCount < MAX_CONCURRENT_SESSIONS;
    const userHasActiveSession = userId 
      ? activeSessions.some(s => s.userId === userId) 
      : false;
    
    return {
      available,
      activeCount,
      maxSessions: MAX_CONCURRENT_SESSIONS,
      userHasActiveSession,
    };
  }
}

export const heygenSessionManager = new HeygenSessionManager();
