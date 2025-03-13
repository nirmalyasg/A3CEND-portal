import ical from 'ical-generator';
import { format, addMinutes } from 'date-fns';
import { WebinarWithAttendees, CoachingSessionWithParticipants } from '../types';
import axios from 'axios';
import { Webinar, CoachingSession } from '../../shared/schema';

// Configure environment for Microsoft Teams integration
const MS_GRAPH_API_ENDPOINT = process.env.MS_GRAPH_API_ENDPOINT || 'https://graph.microsoft.com/v1.0';
const MS_CLIENT_ID = process.env.MS_CLIENT_ID;
const MS_CLIENT_SECRET = process.env.MS_CLIENT_SECRET;
const MS_TENANT_ID = process.env.MS_TENANT_ID;

// Configure environment for Zoom integration
const ZOOM_API_ENDPOINT = process.env.ZOOM_API_ENDPOINT || 'https://api.zoom.us/v2';
const ZOOM_API_KEY = process.env.ZOOM_API_KEY;
const ZOOM_API_SECRET = process.env.ZOOM_API_SECRET;
const ZOOM_USER_EMAIL = process.env.ZOOM_USER_EMAIL;

/**
 * Generate an iCalendar file for a webinar or coaching session
 */
export function generateICalendarEvent(
  title: string,
  description: string,
  startTime: Date,
  duration: number,
  location: string,
  organizer: { name: string; email: string },
  attendees: { name: string; email: string }[],
  meetingUrl?: string
): string {
  const cal = ical({ name: 'A3cend Learning Platform Calendar' });
  
  const event = cal.createEvent({
    start: startTime,
    end: addMinutes(startTime, duration),
    summary: title,
    description: description,
    location: location,
    url: meetingUrl,
    organizer: {
      name: organizer.name,
      email: organizer.email
    }
  });

  // Add attendees
  attendees.forEach(attendee => {
    event.createAttendee({
      name: attendee.name,
      email: attendee.email,
      rsvp: true,
      role: 'REQ-PARTICIPANT'
    });
  });

  return cal.toString();
}

/**
 * Generate a Microsoft Teams meeting link
 */
export async function createMicrosoftTeamsMeeting(
  title: string,
  description: string,
  startTime: Date,
  duration: number,
  attendees: { name: string; email: string }[]
): Promise<{ meetingUrl: string; meetingId?: string; calendarEventId?: string }> {
  try {
    // Check if we have the required credentials
    if (!MS_CLIENT_ID || !MS_CLIENT_SECRET || !MS_TENANT_ID) {
      throw new Error('Microsoft Teams credentials are not configured');
    }

    // First, get an access token
    const tokenResponse = await axios.post(
      `https://login.microsoftonline.com/${MS_TENANT_ID}/oauth2/v2.0/token`,
      new URLSearchParams({
        client_id: MS_CLIENT_ID,
        scope: 'https://graph.microsoft.com/.default',
        client_secret: MS_CLIENT_SECRET,
        grant_type: 'client_credentials'
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );

    const accessToken = tokenResponse.data.access_token;

    // Format attendees for Microsoft Graph API
    const attendeesList = attendees.map(attendee => ({
      emailAddress: {
        address: attendee.email,
        name: attendee.name
      },
      type: 'required'
    }));

    // Create an online meeting and calendar event
    const meetingResponse = await axios.post(
      `${MS_GRAPH_API_ENDPOINT}/users/${ZOOM_USER_EMAIL}/calendar/events`,
      {
        subject: title,
        body: {
          contentType: 'HTML',
          content: description
        },
        start: {
          dateTime: startTime.toISOString(),
          timeZone: 'UTC'
        },
        end: {
          dateTime: addMinutes(startTime, duration).toISOString(),
          timeZone: 'UTC'
        },
        attendees: attendeesList,
        isOnlineMeeting: true,
        onlineMeetingProvider: 'teamsForBusiness'
      },
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    return {
      meetingUrl: meetingResponse.data.onlineMeeting.joinUrl,
      calendarEventId: meetingResponse.data.id
    };
  } catch (error) {
    console.error('Error creating Microsoft Teams meeting:', error);
    throw new Error('Failed to create Microsoft Teams meeting');
  }
}

/**
 * Generate a Zoom meeting link
 */
export async function createZoomMeeting(
  title: string,
  description: string,
  startTime: Date,
  duration: number
): Promise<{ meetingUrl: string; meetingId: string; meetingPassword?: string }> {
  try {
    // Check if we have the required credentials
    if (!ZOOM_API_KEY || !ZOOM_API_SECRET || !ZOOM_USER_EMAIL) {
      throw new Error('Zoom credentials are not configured');
    }

    // Generate JWT token for Zoom API
    const payload = {
      iss: ZOOM_API_KEY,
      exp: Math.floor(Date.now() / 1000) + 60 * 60
    };

    // Since we can't directly use jsonwebtoken in this example, we'll assume we have a JWT token
    // In a real implementation, you would use jsonwebtoken to sign the payload
    const token = 'PLACEHOLDER_JWT_TOKEN'; // Replace with actual JWT token generation

    // Create a Zoom meeting
    const meetingResponse = await axios.post(
      `${ZOOM_API_ENDPOINT}/users/${ZOOM_USER_EMAIL}/meetings`,
      {
        topic: title,
        type: 2, // Scheduled meeting
        start_time: startTime.toISOString(),
        duration: Math.ceil(duration / 60), // Convert minutes to hours
        timezone: 'UTC',
        agenda: description,
        settings: {
          host_video: true,
          participant_video: true,
          join_before_host: false,
          mute_upon_entry: true,
          waiting_room: true,
          auto_recording: 'none'
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    return {
      meetingUrl: meetingResponse.data.join_url,
      meetingId: meetingResponse.data.id.toString(),
      meetingPassword: meetingResponse.data.password
    };
  } catch (error) {
    console.error('Error creating Zoom meeting:', error);
    throw new Error('Failed to create Zoom meeting');
  }
}

/**
 * Create a calendar event and meeting for a webinar
 */
export async function createWebinarMeeting(
  webinar: Webinar,
  presenter: { name: string; email: string },
  attendees: { name: string; email: string }[]
): Promise<{ webinar: Partial<Webinar>; calendarEvent: string }> {
  try {
    let meetingDetails: { 
      meetingUrl: string; 
      meetingId?: string; 
      meetingPassword?: string;
      calendarEventId?: string;
    };

    // Create meeting based on meeting type
    if (webinar.meetingType === 'teams') {
      meetingDetails = await createMicrosoftTeamsMeeting(
        webinar.title,
        webinar.description,
        webinar.scheduledAt,
        webinar.duration,
        [presenter, ...attendees]
      );
    } else if (webinar.meetingType === 'zoom') {
      meetingDetails = await createZoomMeeting(
        webinar.title,
        webinar.description,
        webinar.scheduledAt,
        webinar.duration
      );
    } else {
      // For other types, just generate a placeholder
      meetingDetails = {
        meetingUrl: 'https://example.com/meeting',
        meetingId: 'placeholder-id'
      };
    }

    // Generate the iCalendar event
    const calendarEvent = generateICalendarEvent(
      webinar.title,
      webinar.description,
      webinar.scheduledAt,
      webinar.duration,
      webinar.meetingType === 'teams' ? 'Microsoft Teams' : 'Zoom',
      presenter,
      attendees,
      meetingDetails.meetingUrl
    );

    // Return the updated webinar and calendar event
    return {
      webinar: {
        meetingUrl: meetingDetails.meetingUrl,
        meetingId: meetingDetails.meetingId,
        meetingPassword: meetingDetails.meetingPassword,
        calendarEventId: meetingDetails.calendarEventId
      },
      calendarEvent
    };
  } catch (error) {
    console.error('Error creating webinar meeting:', error);
    throw new Error('Failed to create webinar meeting');
  }
}

/**
 * Create a calendar event and meeting for a coaching session
 */
export async function createCoachingSessionMeeting(
  session: CoachingSession,
  coach: { name: string; email: string },
  attendee: { name: string; email: string }
): Promise<{ session: Partial<CoachingSession>; calendarEvent: string }> {
  try {
    let meetingDetails: { 
      meetingUrl: string; 
      meetingId?: string; 
      meetingPassword?: string;
      calendarEventId?: string;
    };

    // Create meeting based on meeting type
    if (session.meetingType === 'teams') {
      meetingDetails = await createMicrosoftTeamsMeeting(
        session.topic || 'Coaching Session',
        session.notes || 'Coaching Session',
        session.scheduledAt,
        session.duration,
        [coach, attendee]
      );
    } else if (session.meetingType === 'zoom') {
      meetingDetails = await createZoomMeeting(
        session.topic || 'Coaching Session',
        session.notes || 'Coaching Session',
        session.scheduledAt,
        session.duration
      );
    } else {
      // For other types, just generate a placeholder
      meetingDetails = {
        meetingUrl: 'https://example.com/meeting',
        meetingId: 'placeholder-id'
      };
    }

    // Generate the iCalendar event
    const calendarEvent = generateICalendarEvent(
      session.topic || 'Coaching Session',
      session.notes || 'Coaching Session',
      session.scheduledAt,
      session.duration,
      session.meetingType === 'teams' ? 'Microsoft Teams' : 'Zoom',
      coach,
      [attendee],
      meetingDetails.meetingUrl
    );

    // Return the updated session and calendar event
    return {
      session: {
        meetingUrl: meetingDetails.meetingUrl,
        meetingId: meetingDetails.meetingId,
        meetingPassword: meetingDetails.meetingPassword,
        calendarEventId: meetingDetails.calendarEventId,
        calendarInviteSent: true
      },
      calendarEvent
    };
  } catch (error) {
    console.error('Error creating coaching session meeting:', error);
    throw new Error('Failed to create coaching session meeting');
  }
}

/**
 * Send calendar invitation via email
 */
export async function sendCalendarInvite(
  to: string,
  subject: string,
  calendarEvent: string
): Promise<boolean> {
  try {
    // Implementation would be specific to your email service
    // For example, using Nodemailer or SendGrid
    console.log(`Calendar invite would be sent to ${to} with subject "${subject}"`);
    
    // This is a placeholder for actual email sending logic
    return true;
  } catch (error) {
    console.error('Error sending calendar invite:', error);
    return false;
  }
}