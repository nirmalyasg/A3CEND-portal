import React, { useEffect, useRef, useState } from "react";
import {
  useSearchParams,
  useLocation,
  useNavigate,
  Link,
} from "react-router-dom";
import { v4 as uuidv4 } from "uuid";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
// UI components
import BottomToolbar from "@/components/avatar-roleplay/BottomToolbar";

// Types
import { SessionStatus } from "../../../types/avatar-roleplay-types";
import type { RealtimeAgent } from "@openai/agents/realtime";
import { useReactMediaRecorder } from "react-media-recorder";

// Context providers & hooks
import { useTranscript } from "../../../contexts/TranscriptContext";
import { useEvent } from "../../../contexts/EventContext";
import { useRealtimeSession } from "@/hooks/useRealtimeSession";
import { useAvatarById } from "@/hooks/use-avatars";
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
// import { avatarData } from "../practice/avatar-select/page";
import { useHandleSessionHistory } from "@/hooks/useHandleSessionHistory";
import { SCENARIOS } from "./roleplay-scenarios-page";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import ReactMarkdown from "react-markdown";
import { Clipboard, Download } from "lucide-react";
import { TranscriptItem } from "../../../types/avatar-roleplay-types";

import useAudioDownload from "@/hooks/useAudioDownload";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { generateUniqueId } from "@/components/avatar-simulator/InteractiveAvatar";
import { useToast } from "@/hooks/use-toast";

function AssessmentRoleplaySessionPage() {
  return (
    <TranscriptProvider>
      <EventProvider>
        <AvatarRoleplayPractice />
      </EventProvider>
    </TranscriptProvider>
  );
}

export default AssessmentRoleplaySessionPage;
const AvatarRoleplayPractice = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [scenario, setScenario] = useState(null);
  const [error, setError] = useState("");
  const avatarId = searchParams.get("avatarId");
  const { data: avatarData, isLoading } = useAvatarById(avatarId);
  // const { status, startRecording, stopRecording, mediaBlobUrl:audioUrl } =useReactMediaRecorder({ audio: true });
  // const downloadRecording = async () => {
  //   if (!mediaBlobUrl) return;

  //   const response = await fetch(mediaBlobUrl);
  //   const blob = await response.blob();

  //   // Create a temporary link
  //   const url = URL.createObjectURL(blob);
  //   const a = document.createElement("a");
  //   a.style.display = "none";
  //   a.href = url;
  //   a.download = "recording.mp3"; // change extension to .wav if needed
  //   document.body.appendChild(a);
  //   a.click();

  //   // Cleanup
  //   URL.revokeObjectURL(url);
  //   document.body.removeChild(a);
  // };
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

  const { transcriptItems, addTranscriptMessage, addTranscriptBreadcrumb } =
    useTranscript();
  const { logClientEvent, logServerEvent } = useEvent();
  const [isInitializing, setIsInitializing] = useState(true);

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
  const scenarioId = searchParams.get("scenarioId");

  useEffect(() => {
    if (user && !user?.isAIAvatarEnabled) {
      navigate("/dashboard");
      return;
    }
    const fetchScenario = async () => {
      try {
        setIsInitializing(true);
        const response = await fetch(
          `/api/avatar/get-scenarios?scenarioId=${scenarioId}`,
        );
        const data = await response.json();
        if (data.scenarios && data.scenarios.length > 0) {
          setScenario(data.scenarios[0]);
          console.log("scenario", data.scenarios[0]);
          if (data.scenarios[0].skillId) {
            const newParams = new URLSearchParams(searchParams);
            newParams.set("skill", data.scenarios[0].skillId);
            setSearchParams(newParams);
          }
        } else {
          setError(
            "Scenario not found. Please return to practice and try again.",
          );
        }
      } catch (error) {
        console.error("Error fetching scenario:", error);
        setError(
          "Unable to load the practice scenario. Please check your connection and try again.",
        );
      } finally {
        setIsInitializing(false);
      }
    };

    if (scenarioId) {
      fetchScenario();
    } else {
      setIsInitializing(false);
    }
  }, [scenarioId, user]);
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
    },
  );

  // Initialize the recording hook.
  const {
    startRecording,
    stopRecording,
    downloadRecording,
    generatePlaybackUrl,
    audioUrl,
    generateBlob,
  } = useAudioDownload();

  console.log({ audioUrl });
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
    if (isInitializing) return;
    if (selectedAgentName && sessionStatus === "DISCONNECTED") {
      connectToRealtime();
    }
  }, [selectedAgentName, isInitializing]);
  // useEffect(() => {
  //   if (!transcriptItems?.length) return;

  //   // Listen to transcript items; whenever a new agent message is DONE
  //   const lastAgentMessage = transcriptItems
  //     .filter((i) => i.status === "DONE" && i.role !== "user")
  //     .slice(-1)[0];

  //   if (!lastAgentMessage) return;

  //   // Generate playback URL for user to listen
  //   generatePlaybackUrl();
  // }, [transcriptItems]);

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
      updateSession(!!!transcriptItems?.length);
    }
  }, [isPTTActive, isInitializing, sessionStatus]);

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
  const voiceMap: Record<string, string> = {
    male: "ballad",
    female: "sage",
  };

  function getApiVoice(gender: string) {
    if (!gender) return "sage";
    return voiceMap[gender.toLowerCase()] || "sage";
  }
  const persona = searchParams.get("persona") || "";
  const tone = searchParams.get("tone") || "";
  function formExtraContext(
    learnerName: string,
    scenario: {
      name?: string;
      instructions?: string;
      context?: string;
      description?: string;
      avatarRole?: string;
    },
  ) {
    // ${persona ? `Your Persona: ${persona}` : ""}
    // ${tone ? `Tone: ${tone}` : ""}
    // ${scenario?.avatarRole ? `Your Role: ${scenario.avatarRole}` : ""}
    return `
    ${learnerName ? `Learner Name: ${learnerName}` : ""}
    ${scenario?.name ? `## Scenario: ${scenario.name}` : ""}
    ${scenario?.instructions ? `## Instructions\n${scenario.instructions}` : ""}
    ${scenario?.description ? `## Description\n${scenario.description}` : ""}
    ${scenario?.context ? `## Context\n${scenario.context}` : ""}
      `.trim();
  }
  const waitUntilReady = async (delay = 1000) => {
    console.log(`Waiting for ${delay}ms...`);
    await new Promise((resolve) => setTimeout(resolve, delay));
  };
  const buildHistoryContext = () => {
    const filteredItems = transcriptItems?.filter(
      (item) => item.status === "DONE" && !item.isHidden,
    );

    if (!filteredItems || filteredItems.length === 0) return ""; // no history

    const recentItems =
      filteredItems.length > 6 ? filteredItems.slice(-6) : filteredItems;

    return recentItems
      .map(
        (item) =>
          `${item.role === "user" ? "Learner" : "Coach"}: ${item.title}`,
      )
      .join("\n");
  };

  console.log("avatar Data", avatarData);
  const connectToRealtime = async () => {
    if (sessionStatus !== "DISCONNECTED") return;
    setSessionStatus("CONNECTING");
    console.log("isInitializing in connect", isInitializing);
    try {
      if (isInitializing) {
        // await waitUntilReady(500);
        return;
      }

      const EPHEMERAL_KEY = await fetchEphemeralKey();
      if (!EPHEMERAL_KEY) return;
      // const scenarioKey = searchParams.get("scenario") || "";
      // const scenario = SCENARIOS.find((s) => s.key === scenarioKey);
      // console.log("scenario", scenario, "scenarioKey", scenarioKey);
      // const selectedAvatar = avatarData?.find((a) => a?.id === avatarId);
      const selectedAvatar = avatarData;
      const title = scenario?.name || "";
      const notes = formExtraContext(user?.displayName || "", scenario || {});

      const historyContext = buildHistoryContext();

      console.log({ isInitializing }, "notes scenario", notes);
      console.log("selectedAvatar", selectedAvatar);

      const voice = getApiVoice(selectedAvatar?.gender || "");
      console.log("voice", voice);
      const agentInstructions = historyContext
        ? `${notes}\n\n# Previous Conversation\n${historyContext}`
        : notes;
      const role = scenario.avatarRole;
      const agent = createRealtimeAgent(
        title,
        agentInstructions,
        voice,
        role,
        persona,
        tone,
      );
      // Ensure the selectedAgentName is first so that it becomes the root
      const reorderedAgents = [agent];

      const companyName = chatPlatformName;
      // const guardrail = createModerationGuardrail(companyName);

      await connect({
        getEphemeralKey: async () => EPHEMERAL_KEY,
        initialAgents: reorderedAgents,
        audioElement: sdkAudioElement,
        // outputGuardrails: [guardrail],
        // extraContext: {
        //   addTranscriptBreadcrumb,
        // },
      });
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
      "(simulated user text message)",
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
      "audioPlaybackEnabled",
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
      isAudioPlaybackEnabled.toString(),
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
  if (isInitializing || isLoading) {
    return (
      <ModernDashboardLayout
        initialActiveSection="assessments"
        activeItem="micro-assessments"
      >
        <div className="min-h-screen bg-white flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Preparing Your Session...
            </h3>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }
  console.log(scenario);
  return (
    <ModernDashboardLayout
      initialActiveSection="assessments"
      activeItem="micro-assessments"
    >
      <div>
        <Link
          to={`/avatar/practice/pre-session${location.search}`}
          className="inline-flex items-center text-blue-600 hover:text-blue-700 mb-4 font-medium"
        >
          ← Back Pre Session
        </Link>
      </div>
      <div className="text-base flex flex-col h-[80vh] bg-gray-100 text-gray-800 relative">
        <div className="pt-4 px-4">
          {scenario.name && (
            <p className="font-semibold">
              Scenario: <span className="font-normal">{scenario.name}</span>
            </p>
          )}
          {scenario.description && (
            <p className="font-semibold">
              Context:{" "}
              <span className="font-normal">{scenario.description}</span>
            </p>
          )}
        </div>
        <div className="p-5 text-lg font-semibold flex justify-between items-center">
          <div className="flex items-center justify-between w-full gap-2">
            <div>
              AI <span className="text-gray-500">Roleplay</span>
            </div>
            <div>
              <p className="my-2">
                {" "}
                {scenario.avatarRole && (
                  <>
                    {" "}
                    <span className="font-semibold">
                      {scenario.avatarRole}
                    </span>{" "}
                  </>
                )}{" "}
              </p>
            </div>
          </div>
        </div>

        <>
          {/* userText={userText}
            setUserText={setUserText}
            onSendMessage={handleSendTextMessage}
            downloadRecording={downloadRecording}
            canSend={sessionStatus === "CONNECTED"} */}
          <Transcript
            avatar={avatarData}
            sessionStatus={sessionStatus}
            onToggleConnection={onToggleConnection}
            scenario={scenario}
            downloadRecording={downloadRecording}
            generateBlob={generateBlob}
          />
        </>

        {/* <BottomToolbar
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
        /> */}
      </div>
    </ModernDashboardLayout>
  );
};
// import React, { useEffect, useRef, useState } from "react";
// import ReactMarkdown from "react-markdown";
// import { TranscriptItem } from "../../types/avatar-roleplay-types";
// import { useTranscript } from "../../contexts/TranscriptContext";
// import { Download, Clipboard } from "lucide-react";
// import { useSearchParams, Link } from "react-router-dom";

// import { useAuth } from "@/hooks/use-auth";
// import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

// export interface TranscriptProps {
//   userText: string;
//   setUserText: (val: string) => void;
//   onSendMessage: () => void;
//   canSend: boolean;
//   downloadRecording: () => void;
//   avatar?: {
//     id: string;
//     name: string;
//     imageUrl: string;
//   };
// }

// function Transcript({
//   userText,
//   setUserText,
//   onSendMessage,
//   canSend,
//   downloadRecording,
//   avatar = {},
// }: TranscriptProps) {
//   const { user } = useAuth();
//   const [searchParams] = useSearchParams();
//    const { transcriptItems, toggleTranscriptItemExpand } = useTranscript();
//   console.log(user);
//   const transcriptRef = useRef<HTMLDivElement | null>(null);
//   const [prevLogs, setPrevLogs] = useState<TranscriptItem[]>([]);
//   const [justCopied, setJustCopied] = useState(false);
//   const inputRef = useRef<HTMLInputElement | null>(null);

//   function scrollToBottom() {
//     if (transcriptRef.current) {
//       transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
//     }
//   }

//   useEffect(() => {
//     const hasNewMessage = transcriptItems.length > prevLogs.length;
//     const hasUpdatedMessage = transcriptItems.some((newItem, index) => {
//       const oldItem = prevLogs[index];
//       return (
//         oldItem &&
//         (newItem.title !== oldItem.title || newItem.data !== oldItem.data)
//       );
//     });

//     if (hasNewMessage || hasUpdatedMessage) {
//       scrollToBottom();
//     }

//     setPrevLogs(transcriptItems);
//   }, [transcriptItems]);

//   // Autofocus on text box input on load
//   useEffect(() => {
//     if (canSend && inputRef.current) {
//       inputRef.current.focus();
//     }
//   }, [canSend]);

//   const handleCopyTranscript = async () => {
//     if (!transcriptRef.current) return;
//     try {
//       await navigator.clipboard.writeText(transcriptRef.current.innerText);
//       setJustCopied(true);
//       setTimeout(() => setJustCopied(false), 1500);
//     } catch (error) {
//       console.error("Failed to copy transcript:", error);
//     }
//   };

//   return (
//     <div className="flex flex-col flex-1 bg-white min-h-0 rounded-xl">
//       <div className="flex flex-col flex-1 min-h-0">
//         <div className="flex items-center justify-between px-6 py-3 sticky top-0 z-10 text-base border-b bg-white rounded-t-xl">
//           <span className="font-semibold">Transcript</span>
//           <div className="flex gap-x-2">
//             <button
//               onClick={handleCopyTranscript}
//               className="w-24 text-sm px-3 py-1 rounded-md bg-gray-200 hover:bg-gray-300 flex items-center justify-center gap-x-1"
//             >
//               <Clipboard className="h-4 w-4" />
//               {justCopied ? "Copied!" : "Copy"}
//             </button>
//             <button
//               onClick={downloadRecording}
//               className="w-40 text-sm px-3 py-1 rounded-md bg-gray-200 hover:bg-gray-300 flex items-center justify-center gap-x-1"
//             >
//               <Download className="h-4 w-4" />
//               <span>Download Audio</span>
//             </button>
//           </div>
//         </div>

//         {/* Transcript Content */}
//         <div
//           ref={transcriptRef}
//           className="overflow-auto p-4 flex flex-col gap-y-4 h-full"
//         >
//           {[...transcriptItems]
//             .sort((a, b) => a.createdAtMs - b.createdAtMs)
//             .map((item) => {
//               const {
//                 itemId,
//                 type,
//                 role,
//                 data,
//                 expanded,
//                 timestamp,
//                 title = "",
//                 isHidden,
//                 guardrailResult,
//               } = item;

//               if (isHidden) {
//                 return null;
//               }

//               if (type === "MESSAGE") {
//                 const isUser = role === "user";
//                 const containerClasses = `flex justify-end flex-col ${
//                   isUser ? "items-end" : "items-start"
//                 }`;
//                 const bubbleBase = `max-w-lg p-3 ${
//                   isUser
//                     ? "bg-gray-900 text-gray-100"
//                     : "bg-gray-100 text-black"
//                 }`;
//                 const isBracketedMessage =
//                   title.startsWith("[") && title.endsWith("]");
//                 const messageStyle = isBracketedMessage
//                   ? "italic text-gray-400"
//                   : "";
//                 const displayTitle = isBracketedMessage
//                   ? title.slice(1, -1)
//                   : title;

//                 return (
//                   <div key={itemId} className={containerClasses}>
//                     <div className="flex items-start gap-2 max-w-lg">
//                       {!isUser && avatar?.imageUrl && (
//                         <>
//                           <img
//                             src={avatar?.imageUrl}
//                             alt={avatar?.name || "avatar"}
//                             className="w-12 h-10 rounded-full object-cover"
//                           />
//                           {/* <Avatar className="h-12 w-10">
//                             <AvatarImage className="object-cover"src={avatar?.imageUrl} alt={avatar?.name || "avatar"}/>
//                             <AvatarFallback>alt={avatar?.name || "avatar"}</AvatarFallback>
//                           </Avatar> */}
//                         </>
//                       )}

//                       <div
//                         className={`${bubbleBase} rounded-t-xl ${guardrailResult ? "" : "rounded-b-xl"}`}
//                       >
//                         <div className={`whitespace-pre-wrap ${messageStyle}`}>
//                           <ReactMarkdown>{displayTitle}</ReactMarkdown>
//                         </div>
//                       </div>
//                     </div>
//                   </div>
//                 );
//               } else {
//                 // Fallback if type is neither MESSAGE nor BREADCRUMB
//                 return (
//                   <div
//                     key={itemId}
//                     className="flex justify-center text-gray-500 text-sm italic font-mono"
//                   >
//                     Unknown item type: {type}{" "}
//                     <span className="ml-2 text-xs">{timestamp}</span>
//                   </div>
//                 );
//               }
//             })}
//         </div>
//       </div>
//     </div>
//   );
// }

// export default Transcript;

export interface TranscriptProps {
  avatar?: {
    id: string;
    name: string;
    imageUrl: string;
  };
  sessionStatus: SessionStatus;
  onToggleConnection: () => void;
  scenario: Record<string, any>;
  downloadRecording: () => void;
  generateBlob: () => Promise<Blob | null>;
}

function Transcript({
  avatar,
  sessionStatus,
  onToggleConnection,
  scenario,
  downloadRecording,
  generateBlob,
}: TranscriptProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const { transcriptItems } = useTranscript();
  const [searchParams] = useSearchParams();
  const avatarIdParam = searchParams.get("avatarId");
  const assignmentId = searchParams.get("assignmentId");
  const transcriptRef = useRef<HTMLDivElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [prevLogs, setPrevLogs] = useState<TranscriptItem[]>([]);
  const [justCopied, setJustCopied] = useState(false);
  const [hasConnectedOnce, setHasConnectedOnce] = useState(false);

  // Timer state
  const [sessionDuration, setSessionDuration] = useState(5); // 5 minutes in minutes
  const [timeRemaining, setTimeRemaining] = useState(sessionDuration * 60); // in seconds
  const [timerActive, setTimerActive] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const isConnected = sessionStatus === "CONNECTED";
  const isConnecting = sessionStatus === "CONNECTING";

  const getConnectionButtonLabel = () =>
    isConnected ? "Disconnect" : isConnecting ? "Connecting..." : "Connect";

  const navigate = useNavigate();

  // Timer effect
  useEffect(() => {
    if (timerActive && timeRemaining > 0) {
      timerRef.current = setTimeout(() => {
        setTimeRemaining((prev) => prev - 1);
      }, 1000);
    } else if (timeRemaining === 0 && timerActive) {
      // Timer finished - auto save and disconnect
      setTimerActive(false);
      toast({
        title: "Session Ended",
        description: "Your 5-minute session has completed automatically.",
      });
      onSave();
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [timerActive, timeRemaining]);

  // Start timer when connected
  useEffect(() => {
    if (isConnected && !timerActive) {
      setTimerActive(true);
      setTimeRemaining(sessionDuration * 60);
    } else if (!isConnected) {
      setTimerActive(false);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    }
  }, [isConnected, sessionDuration]);

  useEffect(() => {
    if (isConnected) {
      setHasConnectedOnce(true);
    }
  }, [isConnected]);

  // Format timer display
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Scroll to bottom on new message
  const scrollToBottom = () => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  };

  const uploadRecording = async (recordingBlob: Blob) => {
    try {
      const formData = new FormData();
      formData.append("file", recordingBlob, `ai_roleplay_${Date.now()}.wav`);
      formData.append("type", "audio");
      formData.append("avatarId", avatar?.id);
      const response = await fetch("/api/avatar/upload-recording", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      console.log("Upload response:", data);
      if (data.success) {
        console.log("Recording uploaded to:", data.fileUrl);
        return data.fileUrl;
      } else {
        console.error("Upload error:", data.error);
        return null;
      }
    } catch (error) {
      console.error("Error uploading recording:", error);
      return null;
    }
  };

  const uploadAudio = async () => {
    const blob = await generateBlob();
    console.log({ blob });
    if (!blob) return;

    return await uploadRecording(blob);
  };

  const onSave = async () => {
    try {
      setSaving(true);
      setTimerActive(false); // Stop timer when saving

      if (isConnected) {
        onToggleConnection();
      }
      const audioUrl = await uploadAudio();
      console.log({ audioUrl });

      const startTime = transcriptItems[0]?.createdAtMs;
      const endTime = transcriptItems[transcriptItems.length - 1]?.createdAtMs;
      const duration = Math.ceil((endTime - startTime) / 1000);
      const transcriptId = generateUniqueId("tr");

      const res = await fetch("/api/avatar/save-roleplay-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: user?.id,
          transcriptId,
          avatarId: avatar?.id,
          duration,
          startTime,
          endTime,
          audioUrl,
        }),
      });

      const sessionData = await res.json();
      console.log("📝 Session saved successfully:", sessionData);
      const sessionId = sessionData?.session?.id;
      if (!sessionId) {
        console.log("📝 Session save failed:", sessionData);
        toast({
          title: "Failed to save session",
          description: "Please try again later.",
        });
        return;
      }
      const transcript = transcriptItems.slice(1).map((t) => ({
        speaker: t.role,
        timestamp: t.timestamp.substring(0, 8),
        createdAt: t.createdAtMs,
        text: t.title,
      }));
      const response = await fetch("/api/avatar/save-transcript", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: user?.id,
          sessionId,
          transcriptId,
          scenarioId: scenario?.id,
          avatarId: avatar?.id,
          duration,
          context: scenario?.context,
          instructions: scenario?.instructions,
          messages: transcript,
          sessionType: "audio_roleplay",
        }),
      });

      if (response.ok) {
        console.log("Transcript saved successfully");
        try {
          // /recommended-scenario
          fetch("/api/avatar/recommended-scenario", {
            method: "PATCH",
            headers: {
              "content-type": "application/json",
            },
            body: JSON.stringify({
              scenarioId: scenario?.id,
              userId: user?.id,
              assignmentId,
              isScenarioCompleted: true,
              transcriptId,
              sessionId,
            }),
          });
        } catch (error) {
          console.log("Failed to update recommended scenario", error);
        }
        // navigate(`/micro-assessment-assignments/${assignmentId}?show=report`)
        navigate(
          `/micro-assessment-session-analysis?sid=${sessionId}&tid=${transcriptId}&assignmentId=${assignmentId}&type=audio_roleplay`,
        );
        // navigate(
        //   `/avatar/session-analysis?sid=${sessionId}&tid=${transcriptId}&type=audio_roleplay`,
        // );
      } else {
        toast({
          title: "Failed to save session",
          description: "Please try again later.",
        });
        console.log("Failed to save transcript");
      }
    } catch (error) {
      console.log("error saving", error);
      toast({
        title: "Failed to save session",
        description: "Please try again later.",
      });
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    const hasNewMessage = transcriptItems.length > prevLogs.length;
    const hasUpdatedMessage = transcriptItems.some((newItem, index) => {
      const oldItem = prevLogs[index];
      return (
        oldItem &&
        (newItem.title !== oldItem.title || newItem.data !== oldItem.data)
      );
    });

    if (hasNewMessage || hasUpdatedMessage) scrollToBottom();
    setPrevLogs(transcriptItems);
  }, [transcriptItems]);

  const handleCopyTranscript = async () => {
    if (!transcriptRef.current) return;
    try {
      await navigator.clipboard.writeText(transcriptRef.current.innerText);
      setJustCopied(true);
      setTimeout(() => setJustCopied(false), 1500);
    } catch (error) {
      console.error("Failed to copy transcript:", error);
    }
  };

  const getConnectionButtonClasses = () => {
    const baseClasses = "text-white text-base p-2 w-36 rounded-md h-full";
    const cursorClass = isConnecting ? "cursor-not-allowed" : "cursor-pointer";
    return isConnected
      ? `bg-red-600 hover:bg-red-700 ${cursorClass} ${baseClasses}`
      : `bg-black hover:bg-gray-900 ${cursorClass} ${baseClasses}`;
  };

  // Get timer color based on remaining time
  const getTimerColor = () => {
    if (timeRemaining <= 60) return "text-red-600 font-bold"; // Last minute
    if (timeRemaining <= 180) return "text-orange-600 font-semibold"; // Last 3 minutes
    return "text-gray-700";
  };

  return (
    <>
      <div className="flex flex-1 gap-2 px-2 overflow-hidden relative">
        <div className="flex flex-col flex-1 bg-white min-h-0 rounded-xl">
          {/* Toolbar */}
          <div className="flex items-center justify-between px-6 py-3 sticky top-0 z-10 text-base border-b bg-white rounded-t-xl">
            <div className="flex items-center gap-4">
              <span className="font-semibold">Transcript</span>
              {timerActive && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">Time remaining:</span>
                  <span className={`text-lg font-mono ${getTimerColor()}`}>
                    {formatTime(timeRemaining)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex gap-x-2">
              <button
                onClick={handleCopyTranscript}
                className="w-24 text-sm px-3 py-1 rounded-md bg-gray-200 hover:bg-gray-300 flex items-center justify-center gap-x-1"
              >
                <Clipboard className="h-4 w-4" />
                {justCopied ? "Copied!" : "Copy"}
              </button>
              <button
                onClick={downloadRecording}
                className="w-40 text-sm px-3 py-1 rounded-md bg-gray-200 hover:bg-gray-300 flex items-center justify-center gap-x-1"
              >
                <Download className="h-4 w-4" />
                <span>Download Audio</span>
              </button>
            </div>
          </div>

          {/* Transcript Content */}
          <div
            ref={transcriptRef}
            className="overflow-auto p-4 flex flex-col gap-y-4 h-full"
          >
            {[...transcriptItems]
              .sort((a, b) => a.createdAtMs - b.createdAtMs)
              .map((item) => {
                if (item.isHidden) return null;

                if (item.type === "MESSAGE") {
                  const isUser = item.role === "user";
                  const bubbleBase = `max-w-lg p-3 ${
                    isUser
                      ? "bg-gray-900 text-gray-100"
                      : "bg-gray-100 text-black"
                  }`;
                  const isBracketedMessage =
                    item.title?.startsWith("[") && item.title?.endsWith("]");
                  const messageStyle = isBracketedMessage
                    ? "italic text-gray-400"
                    : "";
                  const displayTitle = isBracketedMessage
                    ? item.title.slice(1, -1)
                    : item.title;

                  return (
                    <div
                      key={item.itemId}
                      className={`flex justify-end flex-col ${
                        isUser ? "items-end" : "items-start"
                      }`}
                    >
                      <div className="flex items-start gap-2 max-w-lg">
                        {!isUser && avatar?.imageUrl && (
                          <img
                            src={avatar?.imageUrl}
                            alt={avatar?.name || "avatar"}
                            className="w-12 h-10 rounded-full object-cover"
                          />
                        )}

                        <div
                          className={`${bubbleBase} rounded-t-xl ${
                            item.guardrailResult ? "" : "rounded-b-xl"
                          }`}
                        >
                          <div
                            className={`whitespace-pre-wrap ${messageStyle}`}
                          >
                            <ReactMarkdown>{displayTitle}</ReactMarkdown>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={item.itemId}
                    className="flex justify-center text-gray-500 text-sm italic font-mono"
                  >
                    Unknown item type: {item.type}{" "}
                    <span className="ml-2 text-xs">{item.timestamp}</span>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
      <div className="p-4 flex flex-row items-center justify-center gap-x-8">
        {!saving && !isConnected && (
          <button
            onClick={onToggleConnection}
            className={getConnectionButtonClasses()}
            disabled={isConnecting || saving}
          >
            {getConnectionButtonLabel()}
          </button>
        )}
        {(isConnected || hasConnectedOnce) && (
          <Button onClick={onSave} disabled={saving}>
            Save and Exit
            {saving && <LoadingSpinner size="sm" className="ml-2" />}
          </Button>
        )}
        <div className="flex items-center gap-4">
          <p className="text-gray">{isConnected ? "Listening..." : ""}</p>
          {timerActive && (
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-600">Session active</span>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
