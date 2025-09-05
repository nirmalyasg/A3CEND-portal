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

import React, { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Clipboard, Download } from "lucide-react";
import { useTranscript } from "../../contexts/TranscriptContext";
import {
  TranscriptItem,
  SessionStatus,
} from "../../types/avatar-roleplay-types";
import { useSearchParams, useNavigate } from "react-router-dom";
import { avatarData } from "../../pages/avatar-simulator/practice/avatar-select/page";
import useAudioDownload from "@/hooks/useAudioDownload";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { generateUniqueId } from "@/components/avatar-simulator/InteractiveAvatar";
import { useToast } from "@/hooks/use-toast";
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
  generateBlob: () => Promise<Blob | null>
}

function Transcript({
  avatar,
  sessionStatus,
  onToggleConnection,
  scenario,
  downloadRecording,
  generateBlob
}: TranscriptProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const { transcriptItems } = useTranscript();
  const [searchParams] = useSearchParams();
  const avatarIdParam = searchParams.get("avatarId");
  const selectedAvatar = avatarData.find((a) => a.id === avatarIdParam);
  const transcriptRef = useRef<HTMLDivElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [prevLogs, setPrevLogs] = useState<TranscriptItem[]>([]);
  const [justCopied, setJustCopied] = useState(false);
  const [hasConnectedOnce, setHasConnectedOnce] = useState(false);
  const isConnected = sessionStatus === "CONNECTED";
  const isConnecting = sessionStatus === "CONNECTING";
  const getConnectionButtonLabel = () =>
    isConnected ? "Disconnect" : isConnecting ? "Connecting..." : "Connect";
  
  const navigate = useNavigate();

  useEffect(() => {
    if (isConnected) {
      setHasConnectedOnce(true);
    }
  }, [isConnected]);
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
      formData.append("type", 'audio');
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
  // [  { "itemId": "item_C7JvOCStWTV1Bhc1SUZol", "type": "MESSAGE", "role": "assistant", "title": "Hi, welcome to our Learning Platform. Today we’ll be focusing on convincing stakeholders. Shall we begin?", "expanded": false, "timestamp": "17:08:42.583", "createdAtMs": 1755860922583, "status": "DONE", "isHidden": false }]

  const onSave = async () => {
    try {
      setSaving(true);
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
        timestamp: t.timestamp.substring(0, 8), //upto sec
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
        // try {
        //   const result = await fetch("/api/avatar/analyse-session", {
        //     method: "POST",
        //     headers: {
        //       "Content-Type": "application/json",
        //     },
        //     body: JSON.stringify({
        //       sessionId,
        //       transcriptId,
        //       transcript,
        //       sessionType: "audio_roleplay",
        //     }),
        //   });
        //   if (result.ok) {
        //     const data = await result.json();
        //     console.log("Session analysed successfully",data);
        //     if (data.success) {
        //       navigate(`/avatar/session-analysis?sid=${sessionId}&tid=${transcriptId}&type=audio_roleplay`);
        //       return;
        //     }
        //   }
        // } catch (e) {
        //   console.log("Error analysing session", e);
        // }
        console.log("Transcript saved successfully");
        navigate(`/avatar/session-analysis?sid=${sessionId}&tid=${transcriptId}&type=audio_roleplay`);
        // navigate(`/avatar/session-results?id=${transcriptId}`);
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

  return (
    <>
      <div className="flex flex-1 gap-2 px-2 overflow-hidden relative">
        <div className="flex flex-col flex-1 bg-white min-h-0 rounded-xl">
          {/* Toolbar */}
          <div className="flex items-center justify-between px-6 py-3 sticky top-0 z-10 text-base border-b bg-white rounded-t-xl">
            <span className="font-semibold">Transcript</span>
           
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
              {/* <button
            onClick={onToggleConnection}
            disabled={isConnecting}
            className={getConnectionButtonClasses()}
          >
            {getConnectionButtonLabel()}
          </button>
          {isConnected && <p className="text-gray">Listening...</p>} */}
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
                        {!isUser &&
                          (avatar?.imageUrl || selectedAvatar?.image) && (
                            <img
                              src={avatar?.imageUrl || selectedAvatar?.image}
                              alt={
                                avatar?.name || selectedAvatar?.name || "avatar"
                              }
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
        {!saving && (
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
        <p className="text-gray">{isConnected ? "Listening..." : ""}</p>
      </div>
    </>
  );
}

export default Transcript;
