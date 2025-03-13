import { User, Webinar, CoachingSession, Coach } from '../shared/schema';

export interface WebinarWithAttendees extends Webinar {
  presenter: User;
  attendees: User[];
}

export interface CoachingSessionWithParticipants extends CoachingSession {
  coach: Coach & { user: User };
  user: User;
}

export interface CalendarEvent {
  title: string;
  description: string;
  startTime: Date;
  endTime: Date;
  location: string;
  url?: string;
  organizer: {
    name: string;
    email: string;
  };
  attendees: {
    name: string;
    email: string;
  }[];
}

export interface MeetingDetails {
  meetingUrl: string;
  meetingId?: string;
  meetingPassword?: string;
  calendarEventId?: string;
}

export interface CalendarInviteResult {
  success: boolean;
  message: string;
  details?: {
    meetingUrl?: string;
    calendarUrl?: string;
  };
}