import React from "react";
import { Link } from "react-router-dom";
import { differenceInMinutes, format, addMinutes, isFuture, isPast } from "date-fns";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Eye,
  Edit,
  Video,
  AlertCircle,
  CheckCircle,
  Calendar,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getStatusColor } from "@/pages/coaching-sessions";

interface User {
  id: number;
  displayName: string;
  username?: string;
  email?: string;
  profileImage?: string;
  userType?: string;
  // Adding name as an alternative to displayName for flexibility
  name?: string;
}

interface Coach {
  id: number;
  name: string;
  userId: number;
  profileImage?: string;
  expertiseAreas?: string[];
}

interface CoachingSession {
  id: number;
  topic: string;
  scheduledAt: string;
  duration: number;
  status: string;
  notes?: string;
  meetingUrl?: string;
  meetingType?: string;
  userId: number;
  coachId: number;
  createdBy?: number;
  user?: User;
  coach?: Coach;
  creator?: User;
  meetingNeedsUpdate: boolean;
  // For getUserCoachingSessions endpoint
  learner?: {
    displayName: string;
    email?: string;
    profileImage?: string;
  };
  // Computed property from logs for better name display
  learnerName?: string;
}

interface CoachingSessionCardProps {
  session: CoachingSession;
  isCoach: boolean;
  showJoin?: boolean;
  onEditClick?: (session: CoachingSession) => void;
  onCancelClick?: (sessionId: number) => void;
}

const CoachingSessionCard: React.FC<CoachingSessionCardProps> = ({
  session,
  isCoach,
  showJoin = false,
  onEditClick,
  onCancelClick,
}) => {
  const sessionDate = new Date(session.scheduledAt);
  console.log({ sessionDate });
  // Create an internal meeting URL for embedded JaaS meetings
  const internalMeetingUrl = `/coaching/sessions/${session.id}/meeting`;

  // Always use internal meeting URL for navigation
  const effectiveMeetingUrl = internalMeetingUrl;

  // Get learner name with enhanced fallback handling
  const getLearnerName = () => {
    // Use explicit name from user object if available (from getCoachingSessions)
    if (session.user?.displayName) return session.user.displayName;
    if (session.user?.name) return session.user.name;
    if (session.user?.username) return session.user.username;
    if (session.user?.email) return session.user.email;

    // Use learner object if available (from getUserCoachingSessions)
    if (
      session.learner?.displayName &&
      session.learner.displayName !== "Unknown Learner"
    )
      return session.learner.displayName;

    // Use computed learnerName if it exists (legacy)
    if (session.learnerName && session.learnerName !== "Unknown Learner")
      return session.learnerName;

    // Final fallback with user ID
    return session.userId ? `Learner (ID: ${session.userId})` : "Learner";
  };

  // Use different URL formats based on whether the user is a coach or a learner
  const detailsUrl = isCoach
    ? `/coaching/sessions/${session.id}`
    : `/coaching-session-details/${session.id}`;

  const isUpcoming = isFuture(new Date(session.scheduledAt));
  return (
    <Card
      className={cn(
        "shadow-sm hover:shadow-md transition-all mb-4 overflow-hidden",
        isUpcoming
          ? "border-l-4 border-primary"
          : session.status === "completed"
            ? "border-l-4 border-green-500"
            : session.status === "cancelled"
              ? "border-l-4 border-red-500"
              : "border-l-4 border-muted",
      )}
    >
      <div className="bg-white">
        <div className="flex justify-between items-center p-4 border-b border-gray-100">
          <h3 className="font-semibold text-lg">
            {session.topic || "Coaching Session"}
          </h3>
          <div
            className={`${
              session.status === "completed"
                ? "bg-green-100 text-green-800"
                : session.status === "cancelled"
                  ? "bg-red-100 text-red-800"
                  : "bg-blue-100 text-blue-800"
            } text-xs font-medium px-2.5 py-0.5 rounded`}
          >
            {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
          </div>
        </div>

        <div className="p-5">
          <div className="mb-4">
            <p className="text-sm text-gray-500 mb-2">Participants</p>
            <div className="flex flex-wrap gap-2">
              {/* We're only showing the learner as requested */}

              {/* Learner - improved to show consistent name */}
              <div className="flex items-center bg-gray-50 px-3 py-1.5 rounded-md">
                <Avatar className="h-7 w-7 mr-2">
                  <AvatarImage
                    src={
                      session.user?.profileImage ||
                      session.learner?.profileImage ||
                      undefined
                    }
                  />
                  <AvatarFallback>
                    {getLearnerName().charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="text-sm font-bold">
                    {/* Use the enhanced learner name getter function */}
                    {getLearnerName()}
                  </div>
                  <div className="text-xs text-gray-500">Learner</div>
                </div>
              </div>

              {/* Only show organizer if different from learner */}
              {session.creator && session.creator.id !== session.user?.id && (
                <div className="flex items-center bg-gray-50 px-3 py-1.5 rounded-md">
                  <Avatar className="h-7 w-7 mr-2">
                    <AvatarFallback>
                      {(session.creator.displayName || "O").charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="text-sm font-medium">
                      {session.creator.displayName || "Organizer"}
                    </div>
                    <div className="text-xs text-gray-500">Organizer</div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col mb-4">
            <div className="text-lg mb-3">
              <span className="font-medium text-gray-700">Date:</span>
              <span className="font-semibold text-gray-800 ml-2 text-lg">
                {format(sessionDate, "EEEE, MMMM d, yyyy")}
              </span>
            </div>
            <div className="flex flex-wrap items-center">
              <div className="text-lg mr-6 mb-1">
                <span className="font-medium text-gray-700">Time:</span>
                <span className="font-bold text-primary ml-2 text-lg">
                  {format(sessionDate, "h:mm a")} -{" "}
                  {format(addMinutes(sessionDate, session.duration), "h:mm a")}
                </span>
              </div>
              <div className="text-lg">
                <span className="font-medium text-gray-700">Duration:</span>
                <span className="font-semibold text-gray-800 ml-2">
                  {session.duration} minutes
                </span>
              </div>
            </div>
          </div>

          {/* Meeting type - simplified */}
          {session.meetingType && (
            <div className="p-2 mb-2">
              <p className="text-sm font-medium text-gray-600">
                {session.meetingType === "jitsi"
                  ? "In App Meeting"
                  : session.meetingType === "teams"
                    ? "Online Meeting (Teams)"
                    : session.meetingType === "zoom"
                      ? "Online Meeting (Zoom)"
                      : session.meetingType === "meet"
                        ? "Online Meeting (Google Meet)"
                        : "Virtual Meeting"}
              </p>
            </div>
          )}
        </div>

        <CardFooter className="border-t border-gray-100 bg-gray-50 p-4 flex justify-end space-x-2">
          {showJoin && session.status === "scheduled" && (
            <Button size="sm" variant="default" asChild>
              <Link to={effectiveMeetingUrl}>
                <span className="flex items-center gap-1">
                  <Video className="h-4 w-4 mr-1" />
                  Join Meeting
                </span>
              </Link>
            </Button>
          )}

          <Button variant="outline" size="sm" asChild>
            <Link to={detailsUrl}>
              <Eye className="h-4 w-4 mr-1" />
              View Details
            </Link>
          </Button>

          {isCoach && onEditClick && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEditClick(session)}
            >
              <Edit className="h-4 w-4 mr-1" />
              Edit Details
            </Button>
          )}

          {isCoach && onCancelClick && session.status === "scheduled" && (
            <Button
              variant="outline"
              size="sm"
              className="text-red-600 hover:text-red-700"
              onClick={() => onCancelClick(session.id)}
            >
              Cancel Session
            </Button>
          )}
        </CardFooter>
      </div>
    </Card>
  );
};
// const CoachingSessionCardNew: React.FC<CoachingSessionCardProps> = ({
//   session,
//   isCoach,
//   showJoin = false,
//   onEditClick,
//   onCancelClick,
// }) => {
//   // Create an internal meeting URL for embedded JaaS meetings
//   const internalMeetingUrl = `/coaching/sessions/${session.id}/meeting`;

//   // Always use internal meeting URL for navigation
//   const effectiveMeetingUrl = internalMeetingUrl;

//   // Get learner name with enhanced fallback handling
//   const getLearnerName = () => {
//     // Use explicit name from user object if available (from getCoachingSessions)
//     if (session.user?.displayName) return session.user.displayName;
//     if (session.user?.name) return session.user.name;
//     if (session.user?.username) return session.user.username;
//     if (session.user?.email) return session.user.email;

//     // Use learner object if available (from getUserCoachingSessions)
//     if (
//       session.learner?.displayName &&
//       session.learner.displayName !== "Unknown Learner"
//     )
//       return session.learner.displayName;

//     // Use computed learnerName if it exists (legacy)
//     if (session.learnerName && session.learnerName !== "Unknown Learner")
//       return session.learnerName;

//     // Final fallback with user ID
//     return session.userId ? `Learner (ID: ${session.userId})` : "Learner";
//   };

//   // Use different URL formats based on whether the user is a coach or a learner
//   const detailsUrl = isCoach
//     ? `/coaching/sessions/${session.id}`
//     : `/coaching-session-details/${session.id}`;

//   const isAdminScheduled = session.creator?.userType === "admin";
//   // Only show edit/cancel options for upcoming sessions
//   const isUpcoming = isFuture(new Date(session.scheduledAt));
//   const isPastSession = isPast(new Date(session.scheduledAt));
//   const isCancelled = session.status === "cancelled";
//   const isCompleted = session.status === "completed";

//   // Check if session is within 15 minutes of start time or is in progress
//   const sessionDate = new Date(session.scheduledAt);
//   const now = new Date();
//   const fifteenMinBefore = new Date(sessionDate.getTime() - 15 * 60000);
//   const thirtyMinAfter = new Date(
//     sessionDate.getTime() + session.duration * 60000 + 30 * 60000,
//   );
//   const canJoin =
//     isUpcoming && now >= fifteenMinBefore && now <= thirtyMinAfter;
//   // Get time remaining for upcoming sessions
//   const getTimeRemaining = () => {
//     if (!isUpcoming) return null;

//     const diffMs = sessionDate.getTime() - now.getTime();
//     const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
//     const diffHours = Math.floor(
//       (diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
//     );
//     const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

//     if (diffDays > 0) {
//       return `${diffDays} day${diffDays > 1 ? "s" : ""} ${diffHours} hr${diffHours > 1 ? "s" : ""} remaining`;
//     } else if (diffHours > 0) {
//       return `${diffHours} hr${diffHours > 1 ? "s" : ""} ${diffMinutes} min remaining`;
//     } else if (diffMinutes > 0) {
//       return `${diffMinutes} min remaining`;
//     } else {
//       return "Starting now";
//     }
//   };

//   return (
//     <Card
//       className={cn(
//         "shadow-sm hover:shadow-md transition-all mb-4 overflow-hidden",
//         isUpcoming
//           ? "border-l-4 border-primary"
//           : session.status === "completed"
//             ? "border-l-4 border-green-500"
//             : session.status === "cancelled"
//               ? "border-l-4 border-red-500"
//               : "border-l-4 border-muted",
//       )}
//     >
//       <div className="bg-white">
//         <CardHeader className="pb-2">
//           {/* TITLE - First row */}
//           <div className="flex justify-between items-start">
//             <CardTitle>
//               {session.topic ||
//                 `Session with ${session.learnerName || session.learner?.displayName || ""}`}
//             </CardTitle>
//             <div className="flex items-center space-x-2">
//               <span
//                 className={`text-xs px-2 py-1 rounded-full font-medium ${getStatusColor(session.status)}`}
//               >
//                 {session.status.charAt(0).toUpperCase() +
//                   session.status.slice(1)}
//               </span>
//               {session.meetingNeedsUpdate && (
//                 <div className="group relative cursor-help">
//                   <AlertCircle className="h-5 w-5 text-red-500" />
//                   <span className="absolute hidden group-hover:inline-block bg-black text-white text-xs rounded px-2 py-1 -mt-1 ml-5 z-10">
//                     Calendar invite needs to be updated
//                   </span>
//                 </div>
//               )}
//             </div>
//           </div>

//           {/* PARTICIPANTS - Second row */}
//           <div className="mt-2 text-xs text-muted-foreground mb-1">
//             Participants
//           </div>
//           <div className="flex flex-wrap items-center gap-2">
//             {/* Coach information */}
//             <div className="flex items-center bg-slate-50 px-3 py-1.5 rounded-md">
//               <div className="h-6 w-6 rounded-full bg-primary/10 text-primary flex items-center justify-center mr-2">
//                 <span className="font-medium">C</span>
//               </div>
//               <div>
//                 <div className="text-sm font-medium">{session.coach?.name}</div>
//                 <div className="text-xs text-muted-foreground">Coach</div>
//               </div>
//             </div>

//             {/* Learner information - always show, even if we have to display placeholder */}
//             <div className="flex items-center bg-slate-50 px-3 py-1.5 rounded-md">
//               <Avatar className="h-7 w-7 mr-2">
//                 <AvatarImage
//                   src={
//                     session.user?.profileImage ||
//                     session.learner?.profileImage ||
//                     undefined
//                   }
//                 />
//                 <AvatarFallback>
//                   {getLearnerName().charAt(0).toUpperCase()}
//                 </AvatarFallback>
//               </Avatar>
//               {/* {session.user?.profileImage ? (
//                 <img
//                   src={session.user.profileImage}
//                   alt={session.user.displayName || "Learner"}
//                   className="h-6 w-6 rounded-full mr-2 object-cover"
//                 />
//               ) : (
//                 <div className="h-6 w-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mr-2">
//                   <span className="font-medium">
//                     {session.learner?.displayName
//                       ? session.learner.displayName.charAt(0)
//                       : "L"}
//                   </span>
//                 </div>
//               )} */}
//               <div>
//                 <div className="text-sm font-medium">
//                   {getLearnerName() || (
//                       <span className="opacity-70 italic">Unknown Learner</span>
//                     )}
//                 </div>
//                 <div className="text-xs text-muted-foreground">Learner</div>
//               </div>
//             </div>

//             {/* Organizer information */}
//             <div className="flex items-center bg-slate-50 px-3 py-1.5 rounded-md">
//               <div className="h-6 w-6 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mr-2">
//                 <span className="font-medium">O</span>
//               </div>
//               <div>
//                 <div className="text-sm font-medium">
//                   {isAdminScheduled ? (
//                     <>
//                       <span>{session.creator?.displayName || "Admin"}</span>
//                       <span className="ml-1 text-xs text-amber-600">
//                         (for{" "}
//                         {session.user?.displayName ||
//                           session?.learnerName ||
//                           session.learner?.email ||
//                           "Learner"}
//                         )
//                       </span>
//                     </>
//                   ) : (
//                     <>
//                       {session.creator?.displayName ||
//                         session.creator?.username ||
//                         session.creator?.email ||
//                         session.user?.displayName ||
//                         "Unknown"}
//                     </>
//                   )}
//                 </div>
//                 <div className="text-xs text-muted-foreground">Organizer</div>
//               </div>
//             </div>
//           </div>

//           {/* DATE AND TIME - Third row */}
//           <div className="mt-2 flex items-center gap-4">
//             <div className="flex items-center text-sm">
//               <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
//               {format(new Date(session.scheduledAt), "PPP p")}
//             </div>
//             <div className="flex items-center text-sm">
//               <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
//               {session.duration} minutes
//             </div>
//           </div>
//         </CardHeader>

//         <CardContent className="flex-1 pt-0">
//           <div className="space-y-3">
//             {/* Session notes if available */}
//             {session.notes && (
//               <div className="text-sm mt-2 text-muted-foreground">
//                 <p>{session.notes}</p>
//               </div>
//             )}

//             {/* Session status information */}
//             {session.status === "scheduled" && isUpcoming && (
//               <div className="flex items-center mt-2 mb-2 bg-blue-50 p-2.5 rounded-md">
//                 <Video className="h-4 w-4 text-blue-600 mr-2.5" />
//                 <div className="flex-1">
//                   <div className="text-xs font-medium text-blue-700">
//                     {canJoin
//                       ? "Join session now"
//                       : "Session joining available 15 minutes before start time"}
//                   </div>
//                   <div className="text-xs text-blue-600 mt-0.5">
//                     {getTimeRemaining()}
//                   </div>
//                 </div>
//               </div>
//             )}

//             {session.status === "completed" && (
//               <div className="flex items-center mt-2 mb-2 bg-green-50 p-2.5 rounded-md">
//                 <CheckCircle className="h-4 w-4 text-green-600 mr-2.5" />
//                 <div className="text-xs text-green-700">
//                   <span className="font-medium">
//                     Session completed on{" "}
//                     {format(new Date(session.scheduledAt), "PPP")}
//                   </span>
//                 </div>
//               </div>
//             )}

//             {session.status === "cancelled" && (
//               <div className="flex items-center mt-2 mb-2 bg-red-50 p-2.5 rounded-md">
//                 <AlertCircle className="h-4 w-4 text-red-600 mr-2.5" />
//                 <div className="text-xs text-red-700">
//                   <span className="font-medium">Session cancelled</span>
//                 </div>
//               </div>
//             )}

//             {/* MEETING INFORMATION - Fourth row */}
//             {session.meetingUrl && (
//               <div className="mt-2 p-3 bg-blue-50 border border-blue-100 rounded-md">
//                 <div className="flex items-start justify-between">
//                   <div>
//                     <p className="font-medium text-blue-800">
//                       {session.meetingType === "teams"
//                         ? "Microsoft Teams Meeting"
//                         : session.meetingType === "jitsi"
//                           ? "In-App Meeting"
//                           : "Online Meeting"}
//                     </p>
//                     <p className="text-xs text-muted-foreground mt-1">
//                       Join this coaching session online
//                     </p>

//                     {/* Display the meeting URL in a format similar to learner views */}
//                     <div className="mt-2 p-2 bg-white rounded overflow-hidden border border-blue-100">
//                       <p
//                         className="text-xs text-gray-600 font-mono truncate"
//                         title={session.meetingUrl}
//                       >
//                         {session.meetingUrl.length > 40
//                           ? `${session.meetingUrl.substring(0, 40)}...`
//                           : session.meetingUrl}
//                       </p>
//                     </div>
//                   </div>
//                   <div className="flex gap-2">
//                     {/* For Teams meetings, only show "Join Meeting" button */}
//                     {/* Handle different meeting types appropriately */}
//                     {session.meetingType === "jitsi" ? (
//                       <Link
//                         to={`/coaching/sessions/${session.id}/meeting`}
//                         className="inline-flex h-8 items-center justify-center rounded-md bg-green-600 px-3 py-1 text-xs font-medium text-white hover:bg-green-700 focus-visible:outline-none"
//                       >
//                         Open Meeting
//                       </Link>
//                     ) : session.meetingUrl ? (
//                       <a
//                         href={session.meetingUrl}
//                         target="_blank"
//                         rel="noopener noreferrer"
//                         className="inline-flex h-8 items-center justify-center rounded-md bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700 focus-visible:outline-none"
//                       >
//                         Join Meeting
//                       </a>
//                     ) : (
//                       <Link
//                         to={`/coaching-session-details/${session.id}`}
//                         className="inline-flex h-8 items-center justify-center rounded-md bg-green-600 px-3 py-1 text-xs font-medium text-white hover:bg-green-700 focus-visible:outline-none"
//                       >
//                         View Details
//                       </Link>
//                     )}
//                   </div>
//                 </div>
//               </div>
//             )}
//           </div>
//         </CardContent>

//         <CardFooter className="border-t border-gray-100 bg-gray-50 p-4 flex justify-end space-x-2">
//           {showJoin && session.status === "scheduled" && (
//             <Button size="sm" variant="default" asChild>
//               <Link to={effectiveMeetingUrl}>
//                 <span className="flex items-center gap-1">
//                   <Video className="h-4 w-4 mr-1" />
//                   Join Meeting
//                 </span>
//               </Link>
//             </Button>
//           )}

//           <Button variant="outline" size="sm" asChild>
//             <Link to={detailsUrl}>
//               <Eye className="h-4 w-4 mr-1" />
//               View Details
//             </Link>
//           </Button>

//           {isCoach && onEditClick && (
//             <Button
//               variant="outline"
//               size="sm"
//               onClick={() => onEditClick(session)}
//             >
//               <Edit className="h-4 w-4 mr-1" />
//               Edit Details
//             </Button>
//           )}

//           {isCoach && onCancelClick && session.status === "scheduled" && (
//             <Button
//               variant="outline"
//               size="sm"
//               className="text-red-600 hover:text-red-700"
//               onClick={() => onCancelClick(session.id)}
//             >
//               Cancel Session
//             </Button>
//           )}
//         </CardFooter>
//       </div>
//     </Card>
//   );
// };

export default CoachingSessionCard;
