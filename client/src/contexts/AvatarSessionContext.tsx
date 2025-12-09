import { createContext, useContext, useState, useRef, useCallback, useEffect } from "react";
import StreamingAvatar, {
  AvatarQuality,
  StreamingEvents,
  VoiceEmotion,
} from "@heygen/streaming-avatar";
import type { StartAvatarResponse } from "@heygen/streaming-avatar";

interface PreWarmConfig {
  avatarId: string;
  knowledgeId?: string;
  knowledgeBase?: string;
  language?: string;
}

interface PreWarmedSession {
  token: string;
  avatar: StreamingAvatar;
  sessionData: StartAvatarResponse | null;
  stream: MediaStream | null;
  avatarId: string;
  knowledgeId?: string;
  knowledgeBase?: string;
  isReady: boolean;
  createdAt: number;
}

interface CachedToken {
  token: string;
  expiresAt: number;
}

interface WarmingState {
  isWarming: boolean;
  progress: number;
  status: string;
}

interface QueueState {
  isQueued: boolean;
  position: number | null;
  estimatedWaitMinutes: number;
  isReady: boolean;
  queueEntryId: number | null;
}

interface AvatarSessionContextType {
  preWarmedSession: PreWarmedSession | null;
  isWarming: boolean;
  warmingProgress: number;
  warmingStatus: string;
  queueState: QueueState;
  startWarming: (config: PreWarmConfig) => Promise<void>;
  restartWarming: (config: PreWarmConfig) => Promise<void>;
  consumePreWarmedSession: (expectedKnowledgeBase?: string) => PreWarmedSession | null;
  cancelWarming: () => void;
  preWarmToken: () => Promise<void>;
  cancelQueue: () => Promise<void>;
}

const TOKEN_CACHE_DURATION = 10 * 60 * 1000;
const SESSION_MAX_AGE = 15 * 60 * 1000;

const defaultQueueState: QueueState = {
  isQueued: false,
  position: null,
  estimatedWaitMinutes: 0,
  isReady: false,
  queueEntryId: null,
};

const globalSessionState: {
  preWarmedSession: PreWarmedSession | null;
  previousSession: PreWarmedSession | null;
  cachedToken: CachedToken | null;
  warmingState: WarmingState;
  queueState: QueueState;
  warmingRef: { current: boolean };
  avatarRef: { current: StreamingAvatar | null };
  listeners: Set<() => void>;
  tokenFetchPromise: Promise<string | null> | null;
  queuePollingInterval: NodeJS.Timeout | null;
  pendingWarmConfig: PreWarmConfig | null;
} = {
  preWarmedSession: null,
  previousSession: null,
  cachedToken: null,
  warmingState: { isWarming: false, progress: 0, status: "" },
  queueState: { ...defaultQueueState },
  warmingRef: { current: false },
  avatarRef: { current: null },
  listeners: new Set(),
  tokenFetchPromise: null,
  queuePollingInterval: null,
  pendingWarmConfig: null,
};

function notifyListeners() {
  globalSessionState.listeners.forEach(listener => listener());
}

const AvatarSessionContext = createContext<AvatarSessionContextType | null>(null);

export function AvatarSessionProvider({ children }: { children: React.ReactNode }) {
  const [, forceUpdate] = useState({});

  useEffect(() => {
    const listener = () => forceUpdate({});
    globalSessionState.listeners.add(listener);
    return () => {
      globalSessionState.listeners.delete(listener);
    };
  }, []);

  const fetchAccessToken = async (forceRefresh = false): Promise<string | null> => {
    if (!forceRefresh && globalSessionState.cachedToken) {
      const { token, expiresAt } = globalSessionState.cachedToken;
      if (Date.now() < expiresAt) {
        console.log("Using cached token");
        return token;
      }
    }

    if (globalSessionState.tokenFetchPromise) {
      console.log("Waiting for existing token fetch...");
      return globalSessionState.tokenFetchPromise;
    }

    console.log("Fetching new access token...");
    globalSessionState.tokenFetchPromise = (async () => {
      try {
        const response = await fetch("/api/avatar/get-access-token", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(`Token fetch failed: ${response.status}`);
        }

        const token = await response.text();
        if (!token || token.trim() === "") {
          throw new Error("Received empty token");
        }

        const trimmedToken = token.trim();
        
        globalSessionState.cachedToken = {
          token: trimmedToken,
          expiresAt: Date.now() + TOKEN_CACHE_DURATION,
        };

        return trimmedToken;
      } catch (error) {
        console.error("Error fetching access token for pre-warming:", error);
        return null;
      } finally {
        globalSessionState.tokenFetchPromise = null;
      }
    })();

    return globalSessionState.tokenFetchPromise;
  };

  const updateWarmingState = (updates: Partial<WarmingState>) => {
    globalSessionState.warmingState = { ...globalSessionState.warmingState, ...updates };
    notifyListeners();
  };

  const updateQueueState = (updates: Partial<QueueState>) => {
    globalSessionState.queueState = { ...globalSessionState.queueState, ...updates };
    notifyListeners();
  };

  const resetQueueState = () => {
    if (globalSessionState.queuePollingInterval) {
      clearInterval(globalSessionState.queuePollingInterval);
      globalSessionState.queuePollingInterval = null;
    }
    globalSessionState.queueState = { ...defaultQueueState };
    globalSessionState.pendingWarmConfig = null;
    notifyListeners();
  };

  const pollQueuePosition = async () => {
    try {
      const response = await fetch("/api/avatar/session/queue/position", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        console.error("Failed to poll queue position");
        return;
      }

      const data = await response.json();
      
      if (data.isReady) {
        console.log("Queue slot is ready! Consuming and starting session...");
        updateQueueState({ isReady: true, position: 0, estimatedWaitMinutes: 0 });
        
        const config = globalSessionState.pendingWarmConfig;
        
        const consumeResponse = await fetch("/api/avatar/session/queue/consume", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        });

        if (consumeResponse.ok) {
          const consumeData = await consumeResponse.json();
          if (consumeData.success) {
            if (globalSessionState.queuePollingInterval) {
              clearInterval(globalSessionState.queuePollingInterval);
              globalSessionState.queuePollingInterval = null;
            }
            globalSessionState.queueState = { ...defaultQueueState };
            globalSessionState.pendingWarmConfig = null;
            notifyListeners();
            
            if (config) {
              console.log("Proceeding with warming after queue slot consumed");
              globalSessionState.warmingRef.current = true;
              updateWarmingState({ isWarming: true, progress: 20, status: "Slot available, connecting..." });
              await proceedWithWarming(config);
            }
          }
        }
      } else if (data.inQueue) {
        updateQueueState({
          position: data.position,
          estimatedWaitMinutes: data.estimatedWaitMinutes,
          queueEntryId: data.queueEntryId || globalSessionState.queueState.queueEntryId,
        });
        updateWarmingState({
          status: `Waiting in queue - Position ${data.position}`,
          progress: 15,
        });
      } else {
        console.log("No longer in queue, resetting state");
        resetQueueState();
      }
    } catch (error) {
      console.error("Error polling queue position:", error);
    }
  };

  const startQueuePolling = () => {
    if (globalSessionState.queuePollingInterval) {
      return;
    }
    
    globalSessionState.queuePollingInterval = setInterval(pollQueuePosition, 3000);
    pollQueuePosition();
  };

  const cleanupSession = async (session: PreWarmedSession | null) => {
    if (session?.avatar) {
      try {
        await session.avatar.stopAvatar();
      } catch (e) {
        console.error("Error stopping avatar:", e);
      }
    }
  };

  const preWarmToken = useCallback(async () => {
    await fetchAccessToken();
  }, []);

  const proceedWithWarming = async (config: PreWarmConfig, retryCount = 0): Promise<void> => {
    const MAX_RETRIES = 2;
    const RETRY_DELAY = 3000;

    let createdAvatar: StreamingAvatar | null = null;

    try {
      updateWarmingState({ progress: 30, status: "Getting access token..." });
      const token = await fetchAccessToken();
      
      if (!token) {
        throw new Error("Failed to get access token");
      }

      if (!globalSessionState.warmingRef.current) {
        console.log("Warming cancelled during token fetch");
        return;
      }

      updateWarmingState({ progress: 45, status: "Initializing avatar..." });

      const avatar = new StreamingAvatar({
        token: token,
        config: {
          enableLog: false,
          videoContainerId: "avatarVideo",
        },
      });

      createdAvatar = avatar;
      globalSessionState.avatarRef.current = avatar;

      let streamReady: MediaStream | null = null;
      let streamPromiseResolve: ((stream: MediaStream | null) => void) | null = null;
      
      const streamPromise = new Promise<MediaStream | null>((resolve) => {
        streamPromiseResolve = resolve;
        setTimeout(() => resolve(null), 8000);
      });

      avatar.on(StreamingEvents.STREAM_READY, (event) => {
        console.log("Pre-warm: Stream is ready");
        streamReady = event.detail;
        if (streamPromiseResolve) {
          streamPromiseResolve(event.detail);
        }
      });

      avatar.on(StreamingEvents.ERROR, (error) => {
        console.error("Pre-warm stream error:", error);
      });

      updateWarmingState({ progress: 60, status: "Starting avatar session..." });

      if (!globalSessionState.warmingRef.current) {
        console.log("Warming cancelled before createStartAvatar");
        await avatar.stopAvatar();
        createdAvatar = null;
        return;
      }

      const createAvatarPromise = avatar.createStartAvatar({
        quality: AvatarQuality.Low,
        avatarName: config.avatarId,
        knowledgeId: config.knowledgeId,
        knowledgeBase: config.knowledgeBase || "",
        voice: {
          rate: 1.0,
          emotion: VoiceEmotion.NEUTRAL,
        },
        language: config.language || "en",
        disableIdleTimeout: false,
      });

      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("Pre-warm session creation timed out")), 40000);
      });

      const sessionData = await Promise.race([createAvatarPromise, timeoutPromise]);

      if (!globalSessionState.warmingRef.current) {
        console.log("Warming cancelled after createStartAvatar");
        await avatar.stopAvatar();
        createdAvatar = null;
        return;
      }

      updateWarmingState({ progress: 85, status: "Waiting for stream..." });

      const resolvedStream = await streamPromise;

      updateWarmingState({ progress: 100, status: "Ready!" });

      if (globalSessionState.previousSession) {
        await cleanupSession(globalSessionState.previousSession);
        globalSessionState.previousSession = null;
      }

      globalSessionState.preWarmedSession = {
        token,
        avatar,
        sessionData,
        stream: resolvedStream || streamReady,
        avatarId: config.avatarId,
        knowledgeId: config.knowledgeId,
        knowledgeBase: config.knowledgeBase,
        isReady: true,
        createdAt: Date.now(),
      };

      createdAvatar = null;
      console.log("Pre-warming complete! Session ready:", sessionData?.session_id);
      notifyListeners();

    } catch (error: any) {
      console.error("Error during pre-warming:", error);
      
      const isConcurrentLimitError = error?.responseText?.includes("10004") || 
                                      error?.message?.includes("Concurrent limit");
      
      if (isConcurrentLimitError && retryCount < MAX_RETRIES) {
        console.log(`Concurrent limit hit, retrying in ${RETRY_DELAY}ms (attempt ${retryCount + 1}/${MAX_RETRIES})...`);
        updateWarmingState({ status: "Server busy, retrying..." });
        
        if (createdAvatar) {
          try {
            await createdAvatar.stopAvatar();
          } catch (e) {
            console.error("Error cleaning up before retry:", e);
          }
          createdAvatar = null;
        }
        
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
        
        if (globalSessionState.preWarmedSession?.isReady) {
          console.log("Session already ready after retry delay, skipping retry");
          return;
        }
        
        return proceedWithWarming(config, retryCount + 1);
      }
      
      // Show friendlier message for the user
      updateWarmingState({ status: "Will connect on start" });
      globalSessionState.preWarmedSession = null;
    } finally {
      if (createdAvatar && !globalSessionState.preWarmedSession) {
        console.log("Cleaning up orphaned avatar in finally block");
        try {
          await createdAvatar.stopAvatar();
        } catch (e) {
          console.error("Error stopping orphaned avatar:", e);
        }
      }
      updateWarmingState({ isWarming: false });
      globalSessionState.warmingRef.current = false;
    }
  };

  const startWarming = useCallback(async (config: PreWarmConfig) => {
    if (globalSessionState.warmingRef.current) {
      console.log("Already warming, skipping...");
      return;
    }

    if (globalSessionState.queueState.isQueued) {
      console.log("Already in queue, skipping...");
      return;
    }

    if (globalSessionState.preWarmedSession?.isReady) {
      const session = globalSessionState.preWarmedSession;
      if (session.avatarId === config.avatarId && 
          session.knowledgeBase === config.knowledgeBase &&
          Date.now() - session.createdAt < SESSION_MAX_AGE) {
        console.log("Valid session already exists, skipping warm...");
        return;
      }
    }

    globalSessionState.warmingRef.current = true;
    updateWarmingState({ isWarming: true, progress: 5, status: "Checking availability..." });

    try {
      const response = await fetch("/api/avatar/session/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          avatarId: config.avatarId,
          mode: "voice",
        }),
      });

      if (!response.ok) {
        console.warn("Session request endpoint failed, proceeding with direct session creation");
        await proceedWithWarming(config);
        return;
      }

      const data = await response.json();

      if (data.granted) {
        console.log("Session slot granted, proceeding with warming...");
        updateWarmingState({ progress: 20, status: "Slot available, connecting..." });
        await proceedWithWarming(config);
      } else if (data.queueEntry) {
        console.log(`Added to queue at position ${data.queueEntry.position}`);
        updateQueueState({
          isQueued: true,
          position: data.queueEntry.position,
          queueEntryId: data.queueEntry.id,
          estimatedWaitMinutes: Math.ceil(data.queueEntry.position * 2),
          isReady: false,
        });
        updateWarmingState({
          progress: 15,
          status: `Waiting in queue - Position ${data.queueEntry.position}`,
        });
        globalSessionState.pendingWarmConfig = config;
        startQueuePolling();
        globalSessionState.warmingRef.current = false;
      } else if (data.existingSessionId) {
        console.log("User already has an active session");
        updateWarmingState({ status: "You already have an active session" });
        globalSessionState.warmingRef.current = false;
      } else {
        console.log("Unexpected response, proceeding with direct session creation");
        await proceedWithWarming(config);
      }
    } catch (error) {
      console.error("Error checking session availability:", error);
      console.log("Falling back to direct session creation");
      await proceedWithWarming(config);
    }
  }, []);

  const cancelQueue = useCallback(async () => {
    try {
      const queueEntryId = globalSessionState.queueState.queueEntryId;
      const response = await fetch("/api/avatar/session/queue/leave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(queueEntryId ? { queueId: queueEntryId } : {}),
      });

      if (!response.ok) {
        console.error("Failed to leave queue: HTTP", response.status);
        return;
      }

      const data = await response.json();
      if (!data.success) {
        console.error("Failed to leave queue:", data.error);
        return;
      }

      resetQueueState();
      updateWarmingState({ isWarming: false, progress: 0, status: "" });
      console.log("Queue cancelled successfully");
    } catch (error) {
      console.error("Error leaving queue:", error);
    }
  }, []);

  const consumePreWarmedSession = useCallback((expectedKnowledgeBase?: string) => {
    let sessionToUse = globalSessionState.preWarmedSession;
    
    if (sessionToUse?.isReady) {
      const age = Date.now() - sessionToUse.createdAt;
      if (age > SESSION_MAX_AGE) {
        console.log("Pre-warmed session expired, discarding");
        cleanupSession(sessionToUse);
        globalSessionState.preWarmedSession = null;
        sessionToUse = null;
      }
    }
    
    if (sessionToUse?.isReady) {
      if (expectedKnowledgeBase && sessionToUse.knowledgeBase !== expectedKnowledgeBase) {
        console.log("Pre-warmed session knowledgeBase mismatch, checking previous session...");
        
        if (globalSessionState.previousSession?.isReady && 
            globalSessionState.previousSession.knowledgeBase === expectedKnowledgeBase) {
          console.log("Using previous session with matching config");
          sessionToUse = globalSessionState.previousSession;
          globalSessionState.previousSession = null;
        } else {
          cleanupSession(sessionToUse);
          globalSessionState.preWarmedSession = null;
          updateWarmingState({ progress: 0, status: "" });
          globalSessionState.avatarRef.current = null;
          notifyListeners();
          return null;
        }
      }
      
      globalSessionState.preWarmedSession = null;
      updateWarmingState({ progress: 0, status: "" });
      globalSessionState.avatarRef.current = null;
      console.log("Pre-warmed session consumed");
      notifyListeners();
      return sessionToUse;
    }
    return null;
  }, []);

  const restartWarming = useCallback(async (config: PreWarmConfig) => {
    console.log("Restarting warming with new config");
    
    globalSessionState.warmingRef.current = false;
    
    if (globalSessionState.preWarmedSession?.isReady) {
      if (globalSessionState.previousSession) {
        await cleanupSession(globalSessionState.previousSession);
      }
      globalSessionState.previousSession = globalSessionState.preWarmedSession;
      console.log("Keeping previous session as fallback");
    }
    
    globalSessionState.preWarmedSession = null;
    globalSessionState.avatarRef.current = null;
    updateWarmingState({ isWarming: false, progress: 0, status: "" });
    notifyListeners();
    
    await new Promise(resolve => setTimeout(resolve, 50));
    
    await startWarming(config);
  }, [startWarming]);

  const cancelWarming = useCallback(() => {
    globalSessionState.warmingRef.current = false;
    updateWarmingState({ isWarming: false, progress: 0, status: "" });
    
    if (globalSessionState.avatarRef.current) {
      globalSessionState.avatarRef.current.stopAvatar().catch(console.error);
      globalSessionState.avatarRef.current = null;
    }
    
    globalSessionState.preWarmedSession = null;
    notifyListeners();
    console.log("Pre-warming cancelled");
  }, []);

  return (
    <AvatarSessionContext.Provider
      value={{
        preWarmedSession: globalSessionState.preWarmedSession,
        isWarming: globalSessionState.warmingState.isWarming,
        warmingProgress: globalSessionState.warmingState.progress,
        warmingStatus: globalSessionState.warmingState.status,
        queueState: globalSessionState.queueState,
        startWarming,
        restartWarming,
        consumePreWarmedSession,
        cancelWarming,
        preWarmToken,
        cancelQueue,
      }}
    >
      {children}
    </AvatarSessionContext.Provider>
  );
}

export function useAvatarSession() {
  const context = useContext(AvatarSessionContext);
  if (!context) {
    return null;
  }
  return context;
}

export function useAvatarSessionRequired() {
  const context = useContext(AvatarSessionContext);
  if (!context) {
    throw new Error("useAvatarSessionRequired must be used within AvatarSessionProvider");
  }
  return context;
}
