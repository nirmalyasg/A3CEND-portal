import React, { useEffect, useRef, useState } from "react";
import { useSearchParams,useLocation } from "react-router-dom";
import { v4 as uuidv4 } from "uuid";

// UI components
import Transcript from "@/components/avatar-roleplay/Transcript";
import Events from "@/components/avatar-roleplay/Events";
import BottomToolbar from "@/components/avatar-roleplay/BottomToolbar";

// Types
import { SessionStatus } from "../../../types/avatar-roleplay-types";
// Note: This import is commented out as it's not available in the current OpenAI SDK
// If you need realtime functionality, check the latest OpenAI SDK documentation
// import type { RealtimeAgent } from "openai/realtime";

// Context providers & hooks
import { useTranscript } from "../../../contexts/TranscriptContext";
import { useEvent } from "../../../contexts/EventContext";
import { useRealtimeSession } from "@/hooks/useRealtimeSession";
import { createModerationGuardrail } from "../../../lib/avatarRoleplayAgentConfigs/guardrails";
import { TranscriptProvider } from "../../../contexts/TranscriptContext";
import { EventProvider } from "../../../contexts/EventContext";
// Agent configs
import {
  chatRoleplayScenario,
  createRealtimeAgent,
} from "../../../lib/avatarRoleplayAgentConfigs/roleplay";
import { chatPlatformName } from "../../../lib/avatarRoleplayAgentConfigs/roleplay";
// import { getNextResponseFromSupervisor } from "./supervisorAgent";

import useAudioDownload from "@/hooks/useAudioDownload";
import { useHandleSessionHistory } from "@/hooks/useHandleSessionHistory";
import { SCENARIOS } from "./roleplay-scenarios-page";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { useAuth } from "@/hooks/use-auth";

function AvatarRoleplayPracticePage() {
  return (
    <TranscriptProvider>
      <EventProvider>
        <AvatarRoleplayPractice />
      </EventProvider>
    </TranscriptProvider>
  );
}

export default AvatarRoleplayPracticePage;
const AvatarRoleplayPractice = () => {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
const location = useLocation()
  // ---------------------------------------------------------------------
  // Codec selector – lets you toggle between wide-band Opus (48 kHz)
  // and narrow-band PCMU/PCMA (8 kHz) to hear what the agent sounds like on
  // a traditional phone line and to validate ASR / VAD behaviour under that
  // constraint.
  //
  // We read the `?codec=` query-param and rely on the `changePeerConnection`
  // hook (configured in `useRealtimeSession`) to set the preferred codec
  // before the offer/answer negotiation.
  // ---------------------------------------------------------------------
  const urlCodec = searchParams.get("codec") || "opus";
  // Agents SDK doesn't currently support codec selection so it is now forced
  // via global codecPatch at module load

  const { addTranscriptMessage, addTranscriptBreadcrumb } = useTranscript();
  const { logClientEvent, logServerEvent } = useEvent();

  const [selectedAgentName, setSelectedAgentName] =
    useState<string>("chatRoleplay");
  // const [selectedAgentConfigSet, setSelectedAgentConfigSet] = useState<
  //   RealtimeAgent[] | null
  // >(sdkScenarioMap.chatSupervisor);

  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  // Ref to identify whether the latest agent switch came from an automatic handoff
  // const handoffTriggeredRef = useRef(false);

  const sdkAudioElement = React.useMemo(() => {
    if (typeof window === "undefined") return undefined;
    const el = document.createElement("audio");
    el.autoplay = true;
    el.style.display = "none";
    document.body.appendChild(el);
    return el;
  }, []);

  // Attach SDK audio element once it exists (after first render in browser)
  useEffect(() => {
    if (sdkAudioElement && !audioElementRef.current) {
      audioElementRef.current = sdkAudioElement;
    }
  }, [sdkAudioElement]);

  const { connect, disconnect, sendUserText, sendEvent, interrupt, mute } =
    useRealtimeSession({
      onConnectionChange: (s) => setSessionStatus(s as SessionStatus),
      // onAgentHandoff: (agentName: string) => {
      //   handoffTriggeredRef.current = true;
      //   setSelectedAgentName(agentName);
      // },
    });

  const [sessionStatus, setSessionStatus] =
    useState<SessionStatus>("DISCONNECTED");

  const [isEventsPaneExpanded, setIsEventsPaneExpanded] =
    useState<boolean>(false);
  const [userText, setUserText] = useState<string>("");
  const [isPTTActive, setIsPTTActive] = useState<boolean>(false);
  const [isPTTUserSpeaking, setIsPTTUserSpeaking] = useState<boolean>(false);
  const [isAudioPlaybackEnabled, setIsAudioPlaybackEnabled] = useState<boolean>(
    () => {
      if (typeof window === "undefined") return true;
      const stored = localStorage.getItem("audioPlaybackEnabled");
      return stored ? stored === "true" : true;
    }
  );

  // Initialize the recording hook.
  const {
    startRecording,
    stopRecording,
    downloadRecording,
    generatePlaybackUrl,
    audioUrl,
  } = useAudioDownload();

  const sendClientEvent = (eventObj: any, eventNameSuffix = "") => {
    try {
      sendEvent(eventObj);
      logClientEvent(eventObj, eventNameSuffix);
    } catch (err) {
      console.error("Failed to send via SDK", err);
    }
  };

  useHandleSessionHistory();

  useEffect(() => {
    if (selectedAgentName && sessionStatus === "DISCONNECTED") {
      connectToRealtime();
    }
  }, [selectedAgentName]);

  // useEffect(() => {
  //   if (
  //     sessionStatus === "CONNECTED" &&
  //     selectedAgentConfigSet &&
  //     selectedAgentName
  //   ) {
  //     // const currentAgent = selectedAgentConfigSet.find(
  //     //   (a) => a.name === selectedAgentName
  //     // );
  //     // addTranscriptBreadcrumb(`Agent: ${selectedAgentName}`, currentAgent);
  //     // updateSession(!handoffTriggeredRef.current);
  //     // Reset flag after handling so subsequent effects behave normally
  //     handoffTriggeredRef.current = false;
  //   }
  // }, [selectedAgentConfigSet, selectedAgentName, sessionStatus]);

  useEffect(() => {
    if (sessionStatus === "CONNECTED") {
      updateSession(true);
    }
  }, [isPTTActive]);

  const fetchEphemeralKey = async (): Promise<string | null> => {
    logClientEvent({ url: "/session" }, "fetch_session_token_request");
    const tokenResponse = await fetch("/api/avatar/session");
    const data = await tokenResponse.json();
    logServerEvent(data, "fetch_session_token_response");

    if (!data.client_secret?.value) {
      logClientEvent(data, "error.no_ephemeral_key");
      console.error("No ephemeral key provided by the server");
      setSessionStatus("DISCONNECTED");
      return null;
    }

    return data.client_secret.value;
  };
  function notesWithName(notes: string, learnerName: string) {
    const trimmed = notes?.trim();
    const nameLine = learnerName ? `Learner: ${learnerName}` : "";
    return [nameLine, trimmed].filter(Boolean).join("\n");
  }

  const connectToRealtime = async () => {
    if (sessionStatus !== "DISCONNECTED") return;
    setSessionStatus("CONNECTING");

    try {
      const EPHEMERAL_KEY = await fetchEphemeralKey();
      if (!EPHEMERAL_KEY) return;
      const scenarioKey = searchParams.get("scenario") || "";
      const scenario = SCENARIOS.find((s) => s.key === scenarioKey);
      console.log("scenario", scenario, "scenarioKey", scenarioKey);
      const title = scenario?.title || "";
      const notes = notesWithName(
        scenario?.description || "",
        user?.displayName || ""
      );
      // Note: Realtime functionality is currently disabled due to missing OpenAI SDK dependencies
      console.error("Realtime functionality is currently unavailable. Please check the OpenAI SDK configuration.");
      setSessionStatus("DISCONNECTED");
      return;
      
      // const agent = createRealtimeAgent(title, notes);
      // console.log("agent", agent);
      // // Ensure the selectedAgentName is first so that it becomes the root
      // const reorderedAgents = [agent];
      // 
      // const companyName = chatPlatformName;
      // const guardrail = createModerationGuardrail(companyName);
      // 
      // await connect({
      //   getEphemeralKey: async () => EPHEMERAL_KEY,
      //   initialAgents: reorderedAgents,
      //   audioElement: sdkAudioElement,
      //   outputGuardrails: [guardrail],
      //   // extraContext: {
      //   //   addTranscriptBreadcrumb,
      //   // },
      // });
    } catch (err) {
      console.error("Error connecting via SDK:", err);
      setSessionStatus("DISCONNECTED");
    }
    return;
  };

  const disconnectFromRealtime = () => {
    disconnect();
    setSessionStatus("DISCONNECTED");
    setIsPTTUserSpeaking(false);
  };

  const sendSimulatedUserMessage = (text: string) => {
    const id = uuidv4().slice(0, 32);
    addTranscriptMessage(id, "user", text, true);

    sendClientEvent({
      type: "conversation.item.create",
      item: {
        id,
        type: "message",
        role: "user",
        content: [{ type: "input_text", text }],
      },
    });
    sendClientEvent(
      { type: "response.create" },
      "(simulated user text message)"
    );
  };

  const updateSession = (shouldTriggerResponse: boolean = false) => {
    // Reflect Push-to-Talk UI state by (de)activating server VAD on the
    // backend. The Realtime SDK supports live session updates via the
    // `session.update` event.
    const turnDetection = isPTTActive
      ? null
      : {
          type: "server_vad",
          threshold: 0.9,
          prefix_padding_ms: 300,
          silence_duration_ms: 500,
          create_response: true,
        };

    sendEvent({
      type: "session.update",
      session: {
        turn_detection: turnDetection,
      },
    });

    // Send an initial 'hi' message to trigger the agent to greet the user
    if (shouldTriggerResponse) {
      sendSimulatedUserMessage("hi");
    }
    return;
  };

  const handleSendTextMessage = () => {
    if (!userText.trim()) return;
    interrupt();

    try {
      sendUserText(userText.trim());
    } catch (err) {
      console.error("Failed to send via SDK", err);
    }

    setUserText("");
  };

  const handleTalkButtonDown = () => {
    if (sessionStatus !== "CONNECTED") return;
    interrupt();

    setIsPTTUserSpeaking(true);
    sendClientEvent({ type: "input_audio_buffer.clear" }, "clear PTT buffer");

    // No placeholder; we'll rely on server transcript once ready.
  };

  const handleTalkButtonUp = () => {
    if (sessionStatus !== "CONNECTED" || !isPTTUserSpeaking) return;

    setIsPTTUserSpeaking(false);
    sendClientEvent({ type: "input_audio_buffer.commit" }, "commit PTT");
    sendClientEvent({ type: "response.create" }, "trigger response PTT");
  };

  const onToggleConnection = () => {
    if (sessionStatus === "CONNECTED" || sessionStatus === "CONNECTING") {
      disconnectFromRealtime();
      setSessionStatus("DISCONNECTED");
    } else {
      connectToRealtime();
    }
  };

  // Because we need a new connection, refresh the page when codec changes
  const handleCodecChange = (newCodec: string) => {
    const url = new URL(window.location.toString());
    url.searchParams.set("codec", newCodec);
    window.location.replace(url.toString());
  };

  useEffect(() => {
    const storedPushToTalkUI = localStorage.getItem("pushToTalkUI");
    if (storedPushToTalkUI) {
      setIsPTTActive(storedPushToTalkUI === "true");
    }
    const storedLogsExpanded = localStorage.getItem("logsExpanded");
    if (storedLogsExpanded) {
      setIsEventsPaneExpanded(storedLogsExpanded === "true");
    }
    const storedAudioPlaybackEnabled = localStorage.getItem(
      "audioPlaybackEnabled"
    );
    if (storedAudioPlaybackEnabled) {
      setIsAudioPlaybackEnabled(storedAudioPlaybackEnabled === "true");
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("pushToTalkUI", isPTTActive.toString());
  }, [isPTTActive]);

  useEffect(() => {
    localStorage.setItem("logsExpanded", isEventsPaneExpanded.toString());
  }, [isEventsPaneExpanded]);

  useEffect(() => {
    localStorage.setItem(
      "audioPlaybackEnabled",
      isAudioPlaybackEnabled.toString()
    );
  }, [isAudioPlaybackEnabled]);

  useEffect(() => {
    if (audioElementRef.current) {
      if (isAudioPlaybackEnabled) {
        audioElementRef.current.muted = false;
        audioElementRef.current.play().catch((err) => {
          console.warn("Autoplay may be blocked by browser:", err);
        });
      } else {
        // Mute and pause to avoid brief audio blips before pause takes effect.
        audioElementRef.current.muted = true;
        audioElementRef.current.pause();
      }
    }

    // Toggle server-side audio stream mute so bandwidth is saved when the
    // user disables playback.
    try {
      mute(!isAudioPlaybackEnabled);
    } catch (err) {
      console.warn("Failed to toggle SDK mute", err);
    }
  }, [isAudioPlaybackEnabled]);

  // Ensure mute state is propagated to transport right after we connect or
  // whenever the SDK client reference becomes available.
  useEffect(() => {
    if (sessionStatus === "CONNECTED") {
      try {
        mute(!isAudioPlaybackEnabled);
      } catch (err) {
        console.warn("mute sync after connect failed", err);
      }
    }
  }, [sessionStatus, isAudioPlaybackEnabled]);

  useEffect(() => {
    if (sessionStatus === "CONNECTED" && audioElementRef.current?.srcObject) {
      // The remote audio stream from the audio element.
      const remoteStream = audioElementRef.current.srcObject as MediaStream;
      startRecording(remoteStream);
    }

    // Clean up on unmount or when sessionStatus is updated.
    return () => {
      stopRecording();
    };
  }, [sessionStatus]);

  // Cleanup effect to disconnect session when component unmounts
  // useEffect(() => {
  //   return () => {
  //     if (sessionStatus === "CONNECTED" || sessionStatus === "CONNECTING") {
  //       disconnectFromRealtime();
  //       setSessionStatus("DISCONNECTED");
  //     }
  //   };
  // }, []);
  useEffect(() => {
    // This effect runs when the component mounts and when location.pathname changes
    console.log("Location changed:", location.pathname);

    // Return cleanup function that will run on unmount OR when location.pathname changes
    return () => {
      console.log("Cleaning up - current sessionStatus:", sessionStatus);

      // Always try to disconnect and stop recording, regardless of current state
      // because the state might be stale in the cleanup function
      try {
        disconnect();
        stopRecording();
        setSessionStatus("DISCONNECTED");
        setIsPTTUserSpeaking(false);
      } catch (error) {
        console.error("Error during cleanup:", error);
      }
    };
  }, [location.pathname]);
   return (
    <ModernDashboardLayout>
      <div className="text-base flex flex-col h-[80vh] bg-gray-100 text-gray-800 relative">
        <div className="p-5 text-lg font-semibold flex justify-between items-center">
          <div
            className="flex items-center cursor-pointer"
            onClick={() => window.location.reload()}
          >
            <div></div>
            <div>
              AI <span className="text-gray-500">Roleplay</span>
            </div>
          </div>
        </div>

        <div className="flex flex-1 gap-2 px-2 overflow-hidden relative">
          <Transcript
            userText={userText}
            setUserText={setUserText}
            onSendMessage={handleSendTextMessage}
            downloadRecording={downloadRecording}
            canSend={sessionStatus === "CONNECTED"}
          />

          {/* <Events isExpanded={isEventsPaneExpanded} /> */}
        </div>

        <BottomToolbar
          sessionStatus={sessionStatus}
          onToggleConnection={onToggleConnection}
          isPTTActive={isPTTActive}
          setIsPTTActive={setIsPTTActive}
          isPTTUserSpeaking={isPTTUserSpeaking}
          handleTalkButtonDown={handleTalkButtonDown}
          handleTalkButtonUp={handleTalkButtonUp}
          isEventsPaneExpanded={isEventsPaneExpanded}
          setIsEventsPaneExpanded={setIsEventsPaneExpanded}
          isAudioPlaybackEnabled={isAudioPlaybackEnabled}
          setIsAudioPlaybackEnabled={setIsAudioPlaybackEnabled}
          codec={urlCodec}
          onCodecChange={handleCodecChange}
        />
      </div>
    </ModernDashboardLayout>
  );
};
