import React from 'react';
import { Link } from 'react-router-dom';
import { differenceInMinutes, format, addMinutes } from 'date-fns';
import { 
  Card, 
  CardContent,
  CardFooter
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Eye, Edit, Video } from 'lucide-react';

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
  onCancelClick
}) => {
  const sessionDate = new Date(session.scheduledAt);
  const now = new Date();
  
  // Check if session can be joined (15 min before to 30 min after end)
  const meetingStartWindow = new Date(sessionDate);
  meetingStartWindow.setMinutes(meetingStartWindow.getMinutes() - 15);
  
  const meetingEndWindow = new Date(sessionDate);
  meetingEndWindow.setMinutes(meetingEndWindow.getMinutes() + session.duration + 30);
  
  const canJoinMeeting = now >= meetingStartWindow && now <= meetingEndWindow && session.status === 'scheduled';
  
  // Create an internal meeting URL for embedded JaaS meetings
  // Use the same format as in coaching-session-details.tsx: /coaching/sessions/{id}/meeting
  const internalMeetingUrl = `/coaching/sessions/${session.id}/meeting`;
  
  // Keep the fallback Jitsi URL for reference or future use
  const fallbackUrl = `https://meet.jit.si/a3cend-coaching-${session.id}`;
  
  // Always use internal meeting URL for navigation
  const effectiveMeetingUrl = internalMeetingUrl;
  
  // Calculate time remaining
  const minutesRemaining = differenceInMinutes(sessionDate, now);
  const hoursRemaining = Math.floor(minutesRemaining / 60);
  const remainingMinutes = minutesRemaining % 60;
  
  // Format time remaining
  let timeRemainingText = '';
  if (minutesRemaining < 0) {
    timeRemainingText = 'Session in progress';
  } else if (hoursRemaining > 0) {
    timeRemainingText = `${hoursRemaining} hrs ${remainingMinutes} min remaining`;
  } else {
    timeRemainingText = `${remainingMinutes} min remaining`;
  }

  // Use different URL formats based on whether the user is a coach or a learner
  // Coaches use /coaching/sessions/:id route, while learners use /coaching-session-details/:id
  const detailsUrl = isCoach 
    ? `/coaching/sessions/${session.id}` 
    : `/coaching-session-details/${session.id}`;
    
  // Enhanced debugging information
  console.log(`Generated session details URL: ${detailsUrl} for session ID: ${session.id}, isCoach: ${isCoach}`);
  console.log(`Session meeting info - Type: ${session.meetingType}, URL: ${session.meetingUrl}, Can join: ${canJoinMeeting}`);
  console.log('Learner info:', { 
    userId: session.userId,
    user: session.user,
    learnerName: session.user?.displayName || session.user?.username || session.user?.email,
    hasDisplayName: !!session.user?.displayName,
    hasUsername: !!session.user?.username,
    hasEmail: !!session.user?.email
  });

  return (
    <Card className="overflow-hidden border border-gray-200 mb-4">
      <div className="bg-white">
        <div className="flex justify-between items-center p-4 border-b border-gray-100">
          <h3 className="font-semibold text-lg">{session.topic || 'Coaching Session'}</h3>
          <div className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded">
            {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
          </div>
        </div>
        
        <div className="p-4">
          <div className="mb-4">
            <p className="text-sm text-gray-500 mb-2">Participants</p>
            <div className="flex flex-wrap gap-2">
              {/* Coach */}
              <div className="flex items-center bg-gray-50 px-3 py-1.5 rounded-md">
                <Avatar className="h-7 w-7 mr-2">
                  <AvatarImage src={session.coach?.profileImage} />
                  <AvatarFallback>C</AvatarFallback>
                </Avatar>
                <div>
                  <div className="text-sm font-medium">{session.coach?.name || 'Coach'}</div>
                  <div className="text-xs text-gray-500">Coach</div>
                </div>
              </div>

              {/* Learner - improved to show consistent name */}
              <div className="flex items-center bg-gray-50 px-3 py-1.5 rounded-md">
                <Avatar className="h-7 w-7 mr-2">
                  <AvatarImage src={session.user?.profileImage} />
                  <AvatarFallback>
                    {/* Use multiple fallback sources for avatar initials */}
                    {(session.user?.displayName || 
                      session.user?.name || 
                      session.userId && `L${session.userId}` || 
                      'L').charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="text-sm font-medium">
                    {/* Enhanced learner name display with better fallbacks */}
                    {session.user?.displayName || 
                     session.user?.name || 
                     (session.learnerName && session.learnerName !== "Unknown Learner" ? session.learnerName : null) ||
                     session.user?.username || 
                     session.user?.email || 
                     (session.userId ? `Learner ID: ${session.userId}` : 'Learner')}
                  </div>
                  <div className="text-xs text-gray-500">Learner</div>
                </div>
              </div>

              {/* Only show organizer if different from learner */}
              {session.creator && session.creator.id !== session.user?.id && (
                <div className="flex items-center bg-gray-50 px-3 py-1.5 rounded-md">
                  <Avatar className="h-7 w-7 mr-2">
                    <AvatarFallback>{(session.creator.displayName || 'O').charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="text-sm font-medium">
                      {session.creator.displayName || 'Organizer'}
                    </div>
                    <div className="text-xs text-gray-500">Organizer</div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col mb-4">
            <div className="text-base mb-1">
              <span className="font-medium text-gray-700">Date:</span> 
              <span className="font-semibold text-gray-800 ml-1">
                {format(sessionDate, "EEEE, MMMM d, yyyy")}
              </span>
            </div>
            <div className="flex items-center">
              <div className="text-base">
                <span className="font-medium text-gray-700">Time:</span> 
                <span className="font-semibold text-primary ml-1">
                  {format(sessionDate, "h:mm a")} - {format(addMinutes(sessionDate, session.duration), "h:mm a")}
                </span>
              </div>
              <div className="mx-3 text-gray-300">|</div>
              <div className="text-base">
                <span className="font-medium text-gray-700">Duration:</span> 
                <span className="font-semibold text-gray-800 ml-1">{session.duration} minutes</span>
              </div>
            </div>
          </div>
          
          {/* Session joining information - removed as requested */}

          {session.meetingType && (
            <div className="bg-gray-50 p-3 rounded-md mb-4">
              <p className="text-sm font-medium">
                {session.meetingType === 'jitsi' 
                  ? 'Jitsi Meeting'
                  : session.meetingType === 'teams'
                  ? 'Teams Meeting'
                  : session.meetingType === 'zoom'
                  ? 'Zoom Meeting'
                  : session.meetingType === 'meet'
                  ? 'Google Meet'
                  : 'Virtual Meeting'
                }
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Join the coaching session online
              </p>
              
              {/* Display the meeting URL (truncated for space reasons) */}
              {effectiveMeetingUrl && (
                <div className="mt-2 p-2 bg-gray-100 rounded overflow-hidden">
                  <p className="text-xs text-gray-600 font-mono truncate" title={effectiveMeetingUrl}>
                    {effectiveMeetingUrl.length > 40 
                      ? `${effectiveMeetingUrl.substring(0, 40)}...` 
                      : effectiveMeetingUrl
                    }
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
        
        <CardFooter className="border-t border-gray-100 bg-gray-50 p-4 flex justify-end space-x-2">
          {showJoin && session.status === 'scheduled' && (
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
            <Button variant="outline" size="sm" onClick={() => onEditClick(session)}>
              <Edit className="h-4 w-4 mr-1" />
              Edit Details
            </Button>
          )}
          
          {isCoach && onCancelClick && session.status === 'scheduled' && (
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

export default CoachingSessionCard;