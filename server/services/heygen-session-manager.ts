import { storage } from "../storage";
import { db } from "../db";
import { heygenSessions, heygenQueue } from "../../shared/schema";
import { eq, and, sql, desc, lt } from "drizzle-orm";

const HEYGEN_API_KEY = process.env.HEYGEN_API_KEY;
const MAX_CONCURRENT_SESSIONS = 100;
const SESSION_DURATION_SEC = 360; // 6 minutes
const IDLE_TIMEOUT_SEC = 300; // 5 minutes without heartbeat
const RECONCILIATION_INTERVAL_MS = 30000; // 30 seconds
const QUEUE_PROCESSING_INTERVAL_MS = 5000; // 5 seconds

interface HeygenApiSession {
  session_id: string;
  status: string;
  created_at?: string;
}

class HeygenSessionManager {
  private reconciliationTimer: NodeJS.Timeout | null = null;
  private queueProcessingTimer: NodeJS.Timeout | null = null;
  private isRunning = false;
  private isProcessingQueue = false;

  start() {
    if (this.isRunning) {
      console.log("[HeyGen Manager] Already running");
      return;
    }

    this.isRunning = true;
    console.log("[HeyGen Manager] Starting session manager...");

    this.reconciliationTimer = setInterval(() => {
      this.reconcileSessions().catch(console.error);
    }, RECONCILIATION_INTERVAL_MS);

    this.queueProcessingTimer = setInterval(() => {
      this.processQueue().catch(console.error);
    }, QUEUE_PROCESSING_INTERVAL_MS);

    this.reconcileSessions().catch(console.error);
    console.log("[HeyGen Manager] Session manager started");
  }

  stop() {
    if (this.reconciliationTimer) {
      clearInterval(this.reconciliationTimer);
      this.reconciliationTimer = null;
    }
    if (this.queueProcessingTimer) {
      clearInterval(this.queueProcessingTimer);
      this.queueProcessingTimer = null;
    }
    this.isRunning = false;
    console.log("[HeyGen Manager] Session manager stopped");
  }

  async checkAvailability(userId?: number): Promise<{
    available: boolean;
    activeSessionCount: number;
    maxConcurrentSessions: number;
    queueLength: number;
    userHasActiveSession: boolean;
    userActiveSessionId: number | null;
    queuePosition: number | null;
    estimatedWaitMinutes: number;
  }> {
    const activeCount = await storage.getActiveHeygenSessionsCount();
    const queueLength = await storage.getHeygenQueueLength();
    
    let userActiveSession = null;
    let queuePosition = null;
    
    if (userId) {
      userActiveSession = await storage.getUserActiveHeygenSession(userId);
      const queueEntry = await storage.getUserHeygenQueueEntry(userId);
      if (queueEntry) {
        queuePosition = await storage.getHeygenQueuePosition(queueEntry.id);
      }
    }
    
    const available = activeCount < MAX_CONCURRENT_SESSIONS && !userActiveSession;
    const estimatedWaitMinutes = available ? 0 : Math.ceil((queueLength + 1) * 2);
    
    return {
      available,
      activeSessionCount: activeCount,
      maxConcurrentSessions: MAX_CONCURRENT_SESSIONS,
      queueLength,
      userHasActiveSession: !!userActiveSession,
      userActiveSessionId: userActiveSession?.id || null,
      queuePosition,
      estimatedWaitMinutes,
    };
  }

  async requestSession(params: {
    userId: number;
    scenarioId?: number | null;
    avatarId?: string | null;
    mode?: string;
  }): Promise<{
    granted: boolean;
    queueEntry?: { id: number; position: number };
    existingSessionId?: number;
    message: string;
  }> {
    const { userId, scenarioId, avatarId, mode = "voice" } = params;

    const existingSession = await storage.getUserActiveHeygenSession(userId);
    if (existingSession) {
      return {
        granted: false,
        existingSessionId: existingSession.id,
        message: "You already have an active session",
      };
    }

    const existingQueueEntry = await storage.getUserHeygenQueueEntry(userId);
    if (existingQueueEntry) {
      const position = await storage.getHeygenQueuePosition(existingQueueEntry.id);
      return {
        granted: false,
        queueEntry: { id: existingQueueEntry.id, position },
        message: `You are in queue at position ${position}`,
      };
    }

    const activeCount = await storage.getActiveHeygenSessionsCount();
    if (activeCount < MAX_CONCURRENT_SESSIONS) {
      return {
        granted: true,
        message: "Session slot available - proceed to create session",
      };
    }

    const queueEntry = await storage.addToHeygenQueue({
      userId,
      scenarioId: scenarioId || null,
      avatarId: avatarId || null,
      mode: mode as any,
      status: "queued",
      priority: 0,
      queuedAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    });

    const position = await storage.getHeygenQueuePosition(queueEntry.id);
    console.log(`[HeyGen Manager] User ${userId} added to queue at position ${position}`);

    return {
      granted: false,
      queueEntry: { id: queueEntry.id, position },
      message: `Added to queue at position ${position}. Estimated wait: ${Math.ceil(position * 2)} minutes`,
    };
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
    
    if (result.success && result.nextInQueue) {
      setTimeout(() => this.processQueue().catch(console.error), 100);
    }
    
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
      
      const expiredQueueCount = await storage.cleanupExpiredQueueEntries();
      
      if (HEYGEN_API_KEY) {
        await this.reconcileWithHeygenApi();
      }
      
      const stats = {
        idleSessionsClosed: idleSessions.length,
        expiredSessionsClosed: expiredSessions.length,
        expiredQueueEntries: expiredQueueCount,
      };
      
      if (stats.idleSessionsClosed > 0 || stats.expiredSessionsClosed > 0 || stats.expiredQueueEntries > 0) {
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

  private async processQueue() {
    if (this.isProcessingQueue) return;
    
    this.isProcessingQueue = true;
    
    try {
      const activeCount = await storage.getActiveHeygenSessionsCount();
      const availableSlots = MAX_CONCURRENT_SESSIONS - activeCount;
      
      if (availableSlots <= 0) {
        return;
      }
      
      const queueLength = await storage.getHeygenQueueLength();
      if (queueLength === 0) {
        return;
      }
      
      console.log(`[HeyGen Manager] Processing queue: ${availableSlots} slots available, ${queueLength} in queue`);
      
      const slotsToFill = Math.min(availableSlots, queueLength);
      
      for (let i = 0; i < slotsToFill; i++) {
        const nextEntry = await storage.getNextInHeygenQueue();
        if (!nextEntry) break;
        
        console.log(`[HeyGen Manager] Notifying user ${nextEntry.userId} - slot available`);
        
        await db
          .update(heygenQueue)
          .set({
            status: "ready",
            notifiedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(heygenQueue.id, nextEntry.id));
      }
    } catch (error) {
      console.error("[HeyGen Manager] Queue processing error:", error);
    } finally {
      this.isProcessingQueue = false;
    }
  }

  async getQueueStatus(userId: number): Promise<{
    inQueue: boolean;
    position: number | null;
    status: string | null;
    isReady: boolean;
    estimatedWaitMinutes: number;
    queueEntryId: number | null;
  }> {
    const entry = await storage.getUserHeygenQueueEntry(userId);
    
    if (!entry) {
      const readyEntry = await db
        .select()
        .from(heygenQueue)
        .where(
          and(
            eq(heygenQueue.userId, userId),
            eq(heygenQueue.status, "ready")
          )
        )
        .limit(1);
      
      if (readyEntry.length > 0) {
        return {
          inQueue: true,
          position: 0,
          status: "ready",
          isReady: true,
          estimatedWaitMinutes: 0,
          queueEntryId: readyEntry[0].id,
        };
      }
      
      return {
        inQueue: false,
        position: null,
        status: null,
        isReady: false,
        estimatedWaitMinutes: 0,
        queueEntryId: null,
      };
    }
    
    const position = await storage.getHeygenQueuePosition(entry.id);
    
    return {
      inQueue: true,
      position,
      status: entry.status,
      isReady: entry.status === "ready",
      estimatedWaitMinutes: Math.ceil(position * 2),
      queueEntryId: entry.id,
    };
  }

  async consumeQueueSlot(userId: number): Promise<boolean> {
    const result = await db
      .update(heygenQueue)
      .set({
        status: "consumed",
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(heygenQueue.userId, userId),
          eq(heygenQueue.status, "ready")
        )
      )
      .returning();
    
    return result.length > 0;
  }

  getConfig() {
    return {
      maxConcurrentSessions: MAX_CONCURRENT_SESSIONS,
      sessionDurationSec: SESSION_DURATION_SEC,
      idleTimeoutSec: IDLE_TIMEOUT_SEC,
    };
  }
}

export const heygenSessionManager = new HeygenSessionManager();
