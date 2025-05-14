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
  onCancelClick
}) => {
  const sessionDate = new Date(session.scheduledAt);
  console.log({sessionDate})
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
    if (session.learner?.displayName && session.learner.displayName !== "Unknown Learner") 
      return session.learner.displayName;
    
    // Use computed learnerName if it exists (legacy)
    if (session.learnerName && session.learnerName !== "Unknown Learner") 
      return session.learnerName;
    
    // Final fallback with user ID
    return session.userId ? `Learner (ID: ${session.userId})` : 'Learner';
  };

  // Use different URL formats based on whether the user is a coach or a learner
  const detailsUrl = isCoach 
    ? `/coaching/sessions/${session.id}` 
    : `/coaching-session-details/${session.id}`;

  return (
    <Card className="shadow-sm hover:shadow-md transition-all mb-4">
      <div className="bg-white">
        <div className="flex justify-between items-center p-4 border-b border-gray-100">
          <h3 className="font-semibold text-lg">{session.topic || 'Coaching Session'}</h3>
          <div className={`${
            session.status === 'completed' ? 'bg-green-100 text-green-800' :
            session.status === 'cancelled' ? 'bg-red-100 text-red-800' :
            'bg-blue-100 text-blue-800'
          } text-xs font-medium px-2.5 py-0.5 rounded`}>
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
                    src={session.user?.profileImage || session.learner?.profileImage || undefined} 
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
                  {format(sessionDate, "h:mm a")} - {format(addMinutes(sessionDate, session.duration), "h:mm a")}
                </span>
              </div>
              <div className="text-lg">
                <span className="font-medium text-gray-700">Duration:</span> 
                <span className="font-semibold text-gray-800 ml-2">{session.duration} minutes</span>
              </div>
            </div>
          </div>
          
          {/* Meeting type - simplified */}
          {session.meetingType && (
            <div className="p-2 mb-2">
              <p className="text-sm font-medium text-gray-600">
            {session.meetingType === 'jitsi' 
                  ? 'In App Meeting'
                  : session.meetingType === 'teams'
                  ? 'Online Meeting (Teams)'
                  : session.meetingType === 'zoom'
                  ? 'Online Meeting (Zoom)'
                  : session.meetingType === 'meet'
                  ? 'Online Meeting (Google Meet)'
                  : 'Virtual Meeting'
                }
              </p>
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