import ical, { ICalAttendeeRole, ICalAttendeeStatus } from 'ical-generator';
import { format, addMinutes } from 'date-fns';
import axios from 'axios';
import { Webinar, CoachingSession } from '../../shared/schema';
import * as sgMail from '@sendgrid/mail';

// Define necessary interfaces
export interface MeetingDetails {
  meetingUrl: string;
  meetingId?: string;
  meetingPassword?: string;
  calendarEventId?: string;
}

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

// SendGrid API Key for email delivery
const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
if (SENDGRID_API_KEY) {
  sgMail.setApiKey(SENDGRID_API_KEY);
}

/**
 * Generate an iCalendar file for a webinar or coaching session
 */
export function generateICalendarEvent(
  title: string,
  description: string,
  startTime: Date,
  durationMinutes: number,
  location: string,
  organizer: { name: string; email: string },
  attendees: { name: string; email: string }[],
  url?: string
): string {
  const endTime = addMinutes(startTime, durationMinutes);
  
  const calendar = ical({
    name: 'Learning Management System Calendar',
    timezone: 'UTC'
  });
  
  const event = calendar.createEvent({
    start: startTime,
    end: endTime,
    summary: title,
    description: description,
    location: location,
    url: url,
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
      role: ICalAttendeeRole.REQ,
      status: ICalAttendeeStatus.NEEDSACTION
    });
  });
  
  return calendar.toString();
}

/**
 * Generate a Microsoft Teams meeting link
 */
export async function createMicrosoftTeamsMeeting(
  title: string,
  description: string,
  startTime: Date,
  durationMinutes: number,
  attendees: { name: string; email: string }[]
): Promise<MeetingDetails> {
  if (!MS_CLIENT_ID || !MS_CLIENT_SECRET || !MS_TENANT_ID) {
    console.warn('Microsoft Teams API credentials not configured, returning placeholder URL');
    return {
      meetingUrl: 'https://teams.microsoft.com/placeholder',
      meetingId: 'placeholder',
    };
  }

  try {
    // First, get an access token from Microsoft Graph API
    const tokenResponse = await axios.post(
      `https://login.microsoftonline.com/${MS_TENANT_ID}/oauth2/v2.0/token`,
      new URLSearchParams({
        client_id: MS_CLIENT_ID,
        client_secret: MS_CLIENT_SECRET,
        scope: 'https://graph.microsoft.com/.default',
        grant_type: 'client_credentials'
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );

    const accessToken = tokenResponse.data.access_token;
    const endTime = addMinutes(startTime, durationMinutes);
    
    // Create an online meeting
    const meetingResponse = await axios.post(
      `${MS_GRAPH_API_ENDPOINT}/users/${attendees[0].email}/onlineMeetings`,
      {
        startDateTime: startTime.toISOString(),
        endDateTime: endTime.toISOString(),
        subject: title,
        participants: {
          attendees: attendees.map(attendee => ({
            emailAddress: {
              address: attendee.email,
              name: attendee.name
            }
          }))
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    return {
      meetingUrl: meetingResponse.data.joinWebUrl,
      meetingId: meetingResponse.data.id,
      calendarEventId: meetingResponse.data.id
    };
  } catch (error) {
    console.error('Error creating Microsoft Teams meeting:', error);
    return {
      meetingUrl: 'https://teams.microsoft.com/error',
      meetingId: 'error-creating-meeting',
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
  durationMinutes: number
): Promise<MeetingDetails> {
  if (!ZOOM_API_KEY || !ZOOM_API_SECRET || !ZOOM_USER_EMAIL) {
    console.warn('Zoom API credentials not configured, returning placeholder URL');
    return {
      meetingUrl: 'https://zoom.us/j/placeholder',
      meetingId: 'placeholder',
      meetingPassword: 'placeholder',
    };
  }

  try {
    // Generate JWT token for Zoom API
    const payload = {
      iss: ZOOM_API_KEY,
      exp: ((new Date()).getTime() + 5000)
    };
    
    // Note: In production, you'd use a proper JWT library
    // For example, using jose or jsonwebtoken
    // Here we're using a simplified approach
    const token = 'placeholder_jwt_token'; // Replace with actual JWT generation
    
    // Create a Zoom meeting
    const response = await axios.post(
      `${ZOOM_API_ENDPOINT}/users/${ZOOM_USER_EMAIL}/meetings`,
      {
        topic: title,
        type: 2, // Scheduled meeting
        start_time: startTime.toISOString(),
        duration: durationMinutes,
        timezone: 'UTC',
        agenda: description,
        settings: {
          host_video: true,
          participant_video: true,
          join_before_host: false,
          mute_upon_entry: true,
          auto_recording: 'none',
          waiting_room: true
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
      meetingUrl: response.data.join_url,
      meetingId: response.data.id.toString(),
      meetingPassword: response.data.password,
    };
  } catch (error) {
    console.error('Error creating Zoom meeting:', error);
    return {
      meetingUrl: 'https://zoom.us/j/error',
      meetingId: 'error-creating-meeting',
      meetingPassword: 'error',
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
): Promise<{ webinar: Partial<Webinar>; calendarEvent: string }> {
  try {
    let meetingDetails: MeetingDetails;

    // Create meeting based on meeting type
    if (webinar.meetingType === 'teams') {
      meetingDetails = await createMicrosoftTeamsMeeting(
        webinar.title,
        webinar.description,
        new Date(webinar.scheduledAt),
        webinar.duration,
        [presenter, ...attendees]
      );
    } else if (webinar.meetingType === 'zoom') {
      meetingDetails = await createZoomMeeting(
        webinar.title,
        webinar.description,
        new Date(webinar.scheduledAt),
        webinar.duration
      );
    } else {
      // For other types, just generate a placeholder
      meetingDetails = {
        meetingUrl: `https://meeting.example.com/${webinar.id}`,
        meetingId: `webinar-${webinar.id}`,
      };
    }

    // Generate the iCalendar event
    const calendarEvent = generateICalendarEvent(
      webinar.title,
      webinar.description,
      new Date(webinar.scheduledAt),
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
    let meetingDetails: MeetingDetails;

    // Create meeting based on meeting type
    if (session.meetingType === 'teams') {
      meetingDetails = await createMicrosoftTeamsMeeting(
        session.topic || 'Coaching Session',
        `Coaching session with ${coach.name}`,
        new Date(session.scheduledAt),
        session.duration,
        [coach, attendee]
      );
    } else if (session.meetingType === 'zoom') {
      meetingDetails = await createZoomMeeting(
        session.topic || 'Coaching Session',
        `Coaching session with ${coach.name}`,
        new Date(session.scheduledAt),
        session.duration
      );
    } else {
      // For other types, just generate a placeholder
      meetingDetails = {
        meetingUrl: `https://meeting.example.com/coaching-${session.id}`,
        meetingId: `coaching-${session.id}`,
      };
    }

    // Generate the iCalendar event
    const calendarEvent = generateICalendarEvent(
      session.topic || 'Coaching Session',
      `Coaching session with ${coach.name}`,
      new Date(session.scheduledAt),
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
  recipientEmail: string,
  subject: string,
  calendarEvent: string
): Promise<boolean> {
  if (!SENDGRID_API_KEY) {
    console.warn('SendGrid API key not configured, skipping email invitation');
    return false;
  }
  
  try {
    const msg = {
      to: recipientEmail,
      from: 'no-reply@learningcatalyst.com', // Replace with a sender that's verified with SendGrid
      subject: subject,
      text: 'Please find attached the calendar invitation for your upcoming event.',
      html: '<p>Please find attached the calendar invitation for your upcoming event.</p>',
      attachments: [
        {
          content: Buffer.from(calendarEvent).toString('base64'),
          filename: 'calendar-invite.ics',
          type: 'text/calendar',
          disposition: 'attachment'
        }
      ]
    };
    
    await sgMail.send(msg);
    return true;
  } catch (error) {
    console.error('Error sending calendar invite email:', error);
    return false;
  }
}