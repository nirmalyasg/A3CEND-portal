import { WebinarWithAttendees, CoachingSessionWithParticipants } from '../types';
import { Webinar, CoachingSession } from '@shared/schema';
import nodeMailer from 'nodemailer';
import ical from 'ical-generator';
import { v4 as uuidv4 } from 'uuid';

export interface MeetingDetails {
  meetingUrl: string;
  meetingId?: string;
  meetingPassword?: string;
  calendarEventId?: string;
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

export interface CalendarInviteResult {
  success: boolean;
  message: string;
  details?: {
    meetingUrl?: string;
    calendarUrl?: string;
  };
}

/**
 * Generate an iCalendar file for a webinar or coaching session
 */
export function generateICalendarEvent(
  event: CalendarEvent
): string {
  const calendar = ical({
    domain: 'learningcatalyst.com',
    name: 'Learning Catalyst Calendar'
  });

  const meetingEvent = calendar.createEvent({
    start: event.startTime,
    end: event.endTime,
    summary: event.title,
    description: event.description,
    location: event.location,
    url: event.url,
    organizer: {
      name: event.organizer.name,
      email: event.organizer.email
    }
  });

  // Add attendees
  event.attendees.forEach(attendee => {
    meetingEvent.createAttendee({
      name: attendee.name,
      email: attendee.email,
      rsvp: true
    });
  });

  // Generate unique identifier
  meetingEvent.uid(uuidv4());
  
  return calendar.toString();
}

/**
 * Generate a Microsoft Teams meeting link
 */
export async function createMicrosoftTeamsMeeting(
  title: string,
  description: string,
  startTime: Date,
  endTime: Date,
  organizer: { name: string; email: string },
  attendees: { name: string; email: string }[]
): Promise<MeetingDetails> {
  try {
    // In a real implementation, this would use the Microsoft Graph API
    // For now, we'll simulate creating a Teams meeting
    
    if (!process.env.MS_CLIENT_ID || !process.env.MS_CLIENT_SECRET || !process.env.MS_TENANT_ID) {
      throw new Error('Microsoft Teams API credentials not configured');
    }
    
    // In a real implementation, we would:
    // 1. Authenticate with Microsoft Graph using client credentials
    // 2. Create a Teams online meeting
    // 3. Return the meeting details
    
    // For this implementation, we'll return a simulated response
    const meetingId = `meeting_${uuidv4().substring(0, 8)}`;
    const meetingPassword = `pass_${Math.random().toString(36).substring(2, 8)}`;
    
    return {
      meetingUrl: `https://teams.microsoft.com/l/meetup-join/simulated/${meetingId}`,
      meetingId: meetingId,
      meetingPassword: meetingPassword,
      calendarEventId: `calendar_${uuidv4().substring(0, 8)}`
    };
  } catch (error) {
    console.error('Error creating Microsoft Teams meeting:', error);
    
    // Return a fallback meeting URL with a note that it's not a real Teams link
    return {
      meetingUrl: `https://teams.microsoft.com/SIMULATED_LINK?subject=${encodeURIComponent(title)}`,
      meetingId: 'SIMULATED_ID',
      meetingPassword: 'SIMULATED_PASSWORD',
    };
  }
}

/**
 * Generate a Zoom meeting link
 */
export async function createZoomMeeting(
  title: string,
  description: string,
  startTime: Date,
  endTime: Date,
  organizer: { name: string; email: string }
): Promise<MeetingDetails> {
  try {
    // In a real implementation, this would use the Zoom API
    // For now, we'll simulate creating a Zoom meeting
    
    if (!process.env.ZOOM_API_KEY || !process.env.ZOOM_API_SECRET || !process.env.ZOOM_USER_EMAIL) {
      throw new Error('Zoom API credentials not configured');
    }
    
    // In a real implementation, we would:
    // 1. Authenticate with Zoom API
    // 2. Create a Zoom meeting
    // 3. Return the meeting details
    
    // For this implementation, we'll return a simulated response
    const meetingId = Math.floor(Math.random() * 1000000000).toString();
    const meetingPassword = Math.random().toString(36).substring(2, 10);
    
    return {
      meetingUrl: `https://zoom.us/j/${meetingId}?pwd=${meetingPassword}`,
      meetingId: meetingId,
      meetingPassword: meetingPassword
    };
  } catch (error) {
    console.error('Error creating Zoom meeting:', error);
    
    // Return a fallback meeting URL with a note that it's not a real Zoom link
    return {
      meetingUrl: `https://zoom.us/SIMULATED_LINK?subject=${encodeURIComponent(title)}`,
      meetingId: 'SIMULATED_ID',
      meetingPassword: 'SIMULATED_PASSWORD',
    };
  }
}

/**
 * Create a calendar event and meeting for a webinar
 */
export async function createWebinarMeeting(
  webinar: Webinar,
  presenter: { name: string; email: string },
  attendees: { name: string; email: string }[]
): Promise<{
  webinar: Webinar;
  calendarEvent: CalendarEvent;
}> {
  try {
    const startTime = new Date(webinar.scheduledAt);
    const endTime = new Date(startTime.getTime() + webinar.duration * 60000);
    
    // Default to Microsoft Teams if available, fall back to Zoom
    const teamsConfigured = process.env.MS_CLIENT_ID && process.env.MS_CLIENT_SECRET && process.env.MS_TENANT_ID;
    const zoomConfigured = process.env.ZOOM_API_KEY && process.env.ZOOM_API_SECRET && process.env.ZOOM_USER_EMAIL;
    
    let meetingDetails: MeetingDetails;
    let meetingProvider = 'other';
    
    if (webinar.meetingType === 'teams' && teamsConfigured) {
      meetingDetails = await createMicrosoftTeamsMeeting(
        webinar.title,
        webinar.description,
        startTime,
        endTime,
        presenter,
        attendees
      );
      meetingProvider = 'teams';
    } else if (webinar.meetingType === 'zoom' && zoomConfigured) {
      meetingDetails = await createZoomMeeting(
        webinar.title,
        webinar.description,
        startTime,
        endTime,
        presenter
      );
      meetingProvider = 'zoom';
    } else if (teamsConfigured) {
      // Fall back to Teams if configured
      meetingDetails = await createMicrosoftTeamsMeeting(
        webinar.title,
        webinar.description,
        startTime,
        endTime,
        presenter,
        attendees
      );
      meetingProvider = 'teams';
    } else if (zoomConfigured) {
      // Fall back to Zoom if configured
      meetingDetails = await createZoomMeeting(
        webinar.title,
        webinar.description,
        startTime,
        endTime,
        presenter
      );
      meetingProvider = 'zoom';
    } else {
      // If neither is configured, create a placeholder
      meetingDetails = {
        meetingUrl: 'https://calendar.learningcatalyst.com/webinar/' + webinar.id,
        meetingId: 'NO_MEETING_PROVIDER_CONFIGURED',
        meetingPassword: '',
      };
    }
    
    // Create calendar event
    const calendarEvent: CalendarEvent = {
      title: webinar.title,
      description: `${webinar.description}\n\nJoin the webinar: ${meetingDetails.meetingUrl}`,
      startTime,
      endTime,
      location: meetingDetails.meetingUrl,
      url: meetingDetails.meetingUrl,
      organizer: presenter,
      attendees
    };
    
    // Update webinar with meeting details
    const updatedWebinar = {
      ...webinar,
      meetingUrl: meetingDetails.meetingUrl,
      meetingId: meetingDetails.meetingId,
      meetingPassword: meetingDetails.meetingPassword,
      meetingType: meetingProvider,
      calendarEventId: meetingDetails.calendarEventId
    };
    
    return {
      webinar: updatedWebinar,
      calendarEvent
    };
  } catch (error) {
    console.error('Error creating webinar meeting:', error);
    throw error;
  }
}

/**
 * Create a calendar event and meeting for a coaching session
 */
export async function createCoachingSessionMeeting(
  session: CoachingSession,
  coach: { name: string; email: string },
  attendee: { name: string; email: string }
): Promise<{
  session: CoachingSession;
  calendarEvent: CalendarEvent;
}> {
  try {
    const startTime = new Date(session.scheduledAt);
    const endTime = new Date(startTime.getTime() + session.duration * 60000);
    
    // Default to Microsoft Teams if available, fall back to Zoom
    const teamsConfigured = process.env.MS_CLIENT_ID && process.env.MS_CLIENT_SECRET && process.env.MS_TENANT_ID;
    const zoomConfigured = process.env.ZOOM_API_KEY && process.env.ZOOM_API_SECRET && process.env.ZOOM_USER_EMAIL;
    
    let meetingDetails: MeetingDetails;
    let meetingProvider = 'other';
    
    if (session.meetingType === 'teams' && teamsConfigured) {
      meetingDetails = await createMicrosoftTeamsMeeting(
        session.topic || 'Coaching Session',
        session.notes || 'Coaching Session',
        startTime,
        endTime,
        coach,
        [attendee]
      );
      meetingProvider = 'teams';
    } else if (session.meetingType === 'zoom' && zoomConfigured) {
      meetingDetails = await createZoomMeeting(
        session.topic || 'Coaching Session',
        session.notes || 'Coaching Session',
        startTime,
        endTime,
        coach
      );
      meetingProvider = 'zoom';
    } else if (teamsConfigured) {
      // Fall back to Teams if configured
      meetingDetails = await createMicrosoftTeamsMeeting(
        session.topic || 'Coaching Session',
        session.notes || 'Coaching Session',
        startTime,
        endTime,
        coach,
        [attendee]
      );
      meetingProvider = 'teams';
    } else if (zoomConfigured) {
      // Fall back to Zoom if configured
      meetingDetails = await createZoomMeeting(
        session.topic || 'Coaching Session',
        session.notes || 'Coaching Session',
        startTime,
        endTime,
        coach
      );
      meetingProvider = 'zoom';
    } else {
      // If neither is configured, create a placeholder
      meetingDetails = {
        meetingUrl: 'https://calendar.learningcatalyst.com/coaching/' + session.id,
        meetingId: 'NO_MEETING_PROVIDER_CONFIGURED',
        meetingPassword: '',
      };
    }
    
    // Create calendar event
    const calendarEvent: CalendarEvent = {
      title: session.topic || 'Coaching Session',
      description: `${session.notes || 'Coaching Session'}\n\nJoin the meeting: ${meetingDetails.meetingUrl}`,
      startTime,
      endTime,
      location: meetingDetails.meetingUrl,
      url: meetingDetails.meetingUrl,
      organizer: coach,
      attendees: [attendee]
    };
    
    // Update session with meeting details
    const updatedSession = {
      ...session,
      meetingUrl: meetingDetails.meetingUrl,
      meetingId: meetingDetails.meetingId,
      meetingPassword: meetingDetails.meetingPassword,
      meetingType: meetingProvider,
      calendarEventId: meetingDetails.calendarEventId
    };
    
    return {
      session: updatedSession,
      calendarEvent
    };
  } catch (error) {
    console.error('Error creating coaching session meeting:', error);
    throw error;
  }
}

/**
 * Send calendar invitation via email
 */
export async function sendCalendarInvite(
  recipientEmail: string,
  subject: string,
  event: CalendarEvent
): Promise<boolean> {
  try {
    // In a real implementation, this would use a proper email service
    // For now, we'll simulate sending an email
    
    const icalContent = generateICalendarEvent(event);
    
    // Check if we have SMTP settings
    if (!process.env.SMTP_HOST || !process.env.SMTP_PORT || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
      // In a real implementation, we might use a service like SendGrid or AWS SES
      console.log(`SIMULATED: Calendar invite sent to ${recipientEmail} for event "${event.title}"`);
      return true;
    }
    
    // Configure email transporter
    const transporter = nodeMailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD
      }
    });
    
    // Send email with calendar attachment
    const info = await transporter.sendMail({
      from: `"Learning Catalyst" <${process.env.SMTP_FROM_EMAIL || 'noreply@learningcatalyst.com'}>`,
      to: recipientEmail,
      subject: subject,
      text: `You are invited to ${event.title}\n\nStart: ${event.startTime}\nEnd: ${event.endTime}\n\nDescription: ${event.description}\n\nLocation: ${event.location}`,
      html: `
        <h2>You are invited to ${event.title}</h2>
        <p><strong>Start:</strong> ${event.startTime.toLocaleString()}</p>
        <p><strong>End:</strong> ${event.endTime.toLocaleString()}</p>
        <p><strong>Description:</strong> ${event.description}</p>
        <p><strong>Location:</strong> <a href="${event.location}">${event.location}</a></p>
      `,
      icalEvent: {
        filename: 'invite.ics',
        method: 'REQUEST',
        content: icalContent
      }
    });
    
    console.log(`Calendar invite sent to ${recipientEmail} with email ID: ${info.messageId}`);
    
    return true;
  } catch (error) {
    console.error(`Error sending calendar invite to ${recipientEmail}:`, error);
    return false;
  }
}