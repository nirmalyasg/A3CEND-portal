import React from 'react';
import { Link } from 'react-router-dom';
import { differenceInMinutes } from 'date-fns';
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

              {/* Learner */}
              <div className="flex items-center bg-gray-50 px-3 py-1.5 rounded-md">
                <Avatar className="h-7 w-7 mr-2">
                  <AvatarImage src={session.user?.profileImage} />
                  <AvatarFallback>
                    {session.user?.displayName ? session.user.displayName.charAt(0) : 
                     session.user?.name ? session.user.name.charAt(0) :
                     session.user?.username ? session.user.username.charAt(0) : 
                     session.user?.email ? session.user.email.charAt(0) : 'L'}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="text-sm font-medium">
                    {session.user?.displayName || session.user?.name || session.user?.username || session.user?.email || 'Learner'}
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

          <div className="flex items-center mb-4">
            <div className="text-sm">
              <span className="font-medium">Date & Time:</span> {sessionDate.toLocaleDateString()} {sessionDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
            </div>
            <div className="mx-3 text-gray-300">|</div>
            <div className="text-sm">
              <span className="font-medium">Duration:</span> {session.duration} minutes
            </div>
          </div>
          
          {/* Session joining information */}
          {session.status === 'scheduled' && (
            <div className="bg-blue-50 p-3 rounded-md mb-4">
              <div className="flex items-center">
                <Video className="h-4 w-4 text-blue-600 mr-2" />
                <div>
                  <p className="text-xs font-medium text-blue-700">
                    {canJoinMeeting 
                      ? "Session is ready to join now" 
                      : "Session joining available 15 minutes before start time"
                    }
                  </p>
                  <p className="text-xs text-blue-600">{timeRemainingText}</p>
                </div>
              </div>

              {/* Split into two buttons based on meeting availability */}
              {canJoinMeeting ? (
                <Button 
                  className="w-full mt-2 bg-green-600 hover:bg-green-700" 
                  size="sm"
                  asChild
                >
                  <Link 
                    to={effectiveMeetingUrl || fallbackUrl}
                  >
                    Join Meeting
                  </Link>
                </Button>
              ) : (
                <Button 
                  className="w-full mt-2" 
                  size="sm"
                  variant="outline"
                  disabled
                >
                  Meeting not yet available
                </Button>
              )}
            </div>
          )}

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