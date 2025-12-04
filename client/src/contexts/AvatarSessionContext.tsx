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
}

interface WarmingState {
  isWarming: boolean;
  progress: number;
  status: string;
}

interface AvatarSessionContextType {
  preWarmedSession: PreWarmedSession | null;
  isWarming: boolean;
  warmingProgress: number;
  warmingStatus: string;
  startWarming: (config: PreWarmConfig) => Promise<void>;
  restartWarming: (config: PreWarmConfig) => Promise<void>;
  consumePreWarmedSession: (expectedKnowledgeBase?: string) => PreWarmedSession | null;
  cancelWarming: () => void;
}

const globalSessionState: {
  preWarmedSession: PreWarmedSession | null;
  warmingState: WarmingState;
  warmingRef: { current: boolean };
  avatarRef: { current: StreamingAvatar | null };
  listeners: Set<() => void>;
} = {
  preWarmedSession: null,
  warmingState: { isWarming: false, progress: 0, status: "" },
  warmingRef: { current: false },
  avatarRef: { current: null },
  listeners: new Set(),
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

  const fetchAccessToken = async (): Promise<string | null> => {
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

      return token.trim();
    } catch (error) {
      console.error("Error fetching access token for pre-warming:", error);
      return null;
    }
  };

  const updateWarmingState = (updates: Partial<WarmingState>) => {
    globalSessionState.warmingState = { ...globalSessionState.warmingState, ...updates };
    notifyListeners();
  };

  const startWarming = useCallback(async (config: PreWarmConfig) => {
    if (globalSessionState.warmingRef.current || globalSessionState.preWarmedSession?.isReady) {
      console.log("Already warming or session ready, skipping...");
      return;
    }

    globalSessionState.warmingRef.current = true;
    updateWarmingState({ isWarming: true, progress: 10, status: "Preparing AI assistant..." });

    try {
      updateWarmingState({ progress: 20, status: "Getting access token..." });
      const token = await fetchAccessToken();
      
      if (!token) {
        throw new Error("Failed to get access token");
      }

      if (!globalSessionState.warmingRef.current) {
        console.log("Warming cancelled during token fetch");
        return;
      }

      updateWarmingState({ progress: 40, status: "Initializing avatar..." });

      const avatar = new StreamingAvatar({
        token: token,
        config: {
          enableLog: true,
          videoContainerId: "avatarVideo",
        },
      });

      globalSessionState.avatarRef.current = avatar;

      let streamReady: MediaStream | null = null;

      avatar.on(StreamingEvents.STREAM_READY, (event) => {
        console.log("Pre-warm: Stream is ready");
        streamReady = event.detail;
      });

      avatar.on(StreamingEvents.ERROR, (error) => {
        console.error("Pre-warm stream error:", error);
      });

      updateWarmingState({ progress: 60, status: "Starting avatar session..." });

      if (!globalSessionState.warmingRef.current) {
        console.log("Warming cancelled before createStartAvatar");
        return;
      }

      const sessionData = await avatar.createStartAvatar({
        quality: AvatarQuality.Low,
        avatarName: config.avatarId,
        knowledgeId: config.knowledgeId,
        knowledgeBase: config.knowledgeBase || "",
        voice: {
          rate: 1.0,
          emotion: VoiceEmotion.NEUTRAL,
        },
        language: config.language || "en",
        disableIdleTimeout: true,
      });

      if (!globalSessionState.warmingRef.current) {
        console.log("Warming cancelled after createStartAvatar");
        await avatar.stopAvatar();
        return;
      }

      updateWarmingState({ progress: 90, status: "Almost ready..." });

      await new Promise(resolve => setTimeout(resolve, 500));

      updateWarmingState({ progress: 100, status: "Ready!" });

      globalSessionState.preWarmedSession = {
        token,
        avatar,
        sessionData,
        stream: streamReady,
        avatarId: config.avatarId,
        knowledgeId: config.knowledgeId,
        knowledgeBase: config.knowledgeBase,
        isReady: true,
      };

      console.log("Pre-warming complete! Session ready:", sessionData?.session_id);
      notifyListeners();

    } catch (error) {
      console.error("Error during pre-warming:", error);
      updateWarmingState({ status: "Preparation failed - will retry on session start" });
      globalSessionState.preWarmedSession = null;
    } finally {
      updateWarmingState({ isWarming: false });
      globalSessionState.warmingRef.current = false;
    }
  }, []);

  const consumePreWarmedSession = useCallback((expectedKnowledgeBase?: string) => {
    if (globalSessionState.preWarmedSession?.isReady) {
      const session = globalSessionState.preWarmedSession;
      
      if (expectedKnowledgeBase && session.knowledgeBase !== expectedKnowledgeBase) {
        console.log("Pre-warmed session knowledgeBase mismatch, discarding session");
        globalSessionState.preWarmedSession = null;
        updateWarmingState({ progress: 0, status: "" });
        if (globalSessionState.avatarRef.current) {
          globalSessionState.avatarRef.current.stopAvatar().catch(console.error);
          globalSessionState.avatarRef.current = null;
        }
        notifyListeners();
        return null;
      }
      
      globalSessionState.preWarmedSession = null;
      updateWarmingState({ progress: 0, status: "" });
      globalSessionState.avatarRef.current = null;
      console.log("Pre-warmed session consumed");
      notifyListeners();
      return session;
    }
    return null;
  }, []);

  const restartWarming = useCallback(async (config: PreWarmConfig) => {
    console.log("Restarting warming with new config");
    
    globalSessionState.warmingRef.current = false;
    
    if (globalSessionState.avatarRef.current) {
      try {
        await globalSessionState.avatarRef.current.stopAvatar();
      } catch (e) {
        console.error("Error stopping previous avatar during restart:", e);
      }
      globalSessionState.avatarRef.current = null;
    }
    
    globalSessionState.preWarmedSession = null;
    updateWarmingState({ isWarming: false, progress: 0, status: "" });
    notifyListeners();
    
    await new Promise(resolve => setTimeout(resolve, 100));
    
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
        startWarming,
        restartWarming,
        consumePreWarmedSession,
        cancelWarming,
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
