import ical from "ical-generator";
import { createHash } from "crypto";

/**
 * Enhanced calendar utility with robust error handling for all operations
 * This module provides reliable calendar event generation, invitation and cancellation
 * with comprehensive validation and error recovery
 */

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

/**
 * Generates a consistent, deterministic UID for a calendar event
 * This ensures the same event always gets the same UID, which is essential
 * for proper handling of calendar updates and cancellations
 * 
 * @param event The calendar event details
 * @returns A consistent UID string that can be used for both invites and cancellations
 */
export function generateConsistentEventUid(event: CalendarEvent): string {
  try {
    // Validate input to prevent errors
    if (!event) {
      console.error("Calendar event object is null or undefined");
      throw new Error("Invalid calendar event: event object is missing");
    }
    
    // Check required properties
    if (!event.title) {
      console.warn("Calendar event title is missing, using default");
      event.title = "Untitled Meeting";
    }
    
    if (!event.organizer || typeof event.organizer !== 'object') {
      console.warn("Calendar event organizer is missing or invalid, using default");
      event.organizer = {
        name: "System",
        email: "noreply@a3cend.com"
      };
    } else if (!event.organizer.email) {
      console.warn("Calendar event organizer email is missing, using default");
      event.organizer.email = "noreply@a3cend.com";
    }
    
    if (!event.startTime || !(event.startTime instanceof Date) || isNaN(event.startTime.getTime())) {
      console.error("Calendar event start time is invalid or missing");
      throw new Error("Invalid calendar event: start time is invalid");
    }
    
    // Create a unique combination of identifiable properties
    // Important: This must be the same when cancelling an event as when creating it
    const uniqueIdentifier = `${event.title}-${event.organizer.email}-${event.startTime.toISOString()}`;
    
    // Create a stable hash that won't change for the same input
    const hash = createHash('md5').update(uniqueIdentifier).digest('hex').substring(0, 16);
    
    // Format as a proper UID with domain to ensure uniqueness across systems
    return `lms-event-${hash}@a3cend.com`;
  } catch (error) {
    // If anything fails, generate a fallback UID
    // This is not ideal for cancellations, but better than crashing
    console.error("Error generating calendar event UID:", error);
    
    const fallbackTimestamp = Date.now();
    const fallbackRandom = Math.random().toString(36).substring(2, 10);
    
    return `lms-event-fallback-${fallbackTimestamp}-${fallbackRandom}@a3cend.com`;
  }
}

/**
 * Format a date for Google Calendar URL
 * Google Calendar requires dates in the format: YYYYMMDDTHHMMSSZ
 */
function formatDateForGoogleCalendar(date: Date): string {
  try {
    return date.toISOString().replace(/-|:|\.\d{3}/g, '');
  } catch (error) {
    console.error("Error formatting date for Google Calendar:", error);
    // Return current time as fallback
    return new Date().toISOString().replace(/-|:|\.\d{3}/g, '');
  }
}

/**
 * Generate a Google Calendar URL for the event
 * This allows users to add the event to their Google Calendar with a click
 */
export function createGoogleCalendarUrl(event: CalendarEvent): string {
  try {
    // Validate input
    if (!event || !event.startTime || !event.endTime) {
      throw new Error("Invalid event data for Google Calendar URL");
    }
    
    // Format dates for Google Calendar
    const startDate = formatDateForGoogleCalendar(event.startTime);
    const endDate = formatDateForGoogleCalendar(event.endTime);
    
    // Build the URL parameters
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: event.title || 'Meeting',
      dates: `${startDate}/${endDate}`,
      details: event.description || '',
      location: event.location || 'Online',
    });
    
    // Add URL to description if provided
    if (event.url) {
      params.set('details', `${params.get('details')}\n\nJoin: ${event.url}`);
    }
    
    // Create the final URL
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  } catch (error) {
    console.error("Error creating Google Calendar URL:", error);
    // Return a basic URL as fallback
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title || 'Meeting')}`;
  }
}

/**
 * Generate an iCalendar file for a webinar or coaching session
 * with comprehensive error handling
 */
export function generateICalendarEvent(event: CalendarEvent): string {
  try {
    // Validate the event
    if (!event) {
      throw new Error("Calendar event object is missing");
    }
    
    if (!event.startTime || !(event.startTime instanceof Date) || isNaN(event.startTime.getTime())) {
      throw new Error("Invalid or missing start time");
    }
    
    if (!event.endTime || !(event.endTime instanceof Date) || isNaN(event.endTime.getTime())) {
      console.warn("Calendar event end time is invalid, setting to 1 hour after start");
      event.endTime = new Date(event.startTime.getTime() + 60 * 60 * 1000);
    }
    
    if (!event.title) {
      console.warn("Calendar event title is missing, using default");
      event.title = "Untitled Meeting";
    }
    
    if (!event.description) {
      event.description = `Meeting: ${event.title}`;
    }
    
    if (!event.location) {
      event.location = "Online Meeting";
    }
    
    if (!event.organizer || typeof event.organizer !== 'object') {
      console.warn("Calendar event organizer is missing or invalid, using default");
      event.organizer = {
        name: "System",
        email: "noreply@a3cend.com"
      };
    }
    
    if (!event.attendees || !Array.isArray(event.attendees)) {
      event.attendees = [];
    }
    
    // Create calendar with simple config to avoid type errors
    const calendar = ical({ name: 'Learning Management System Calendar' });
    
    // Create the event with basic properties
    const calendarEvent = calendar.createEvent({
      start: event.startTime,
      end: event.endTime,
      summary: event.title,
      description: event.description,
      location: event.location,
      url: event.url
    });
    
    // Generate a deterministic UID based on event details
    // This ensures the same UID is used when cancelling the meeting later
    const eventUid = generateConsistentEventUid(event);
    calendarEvent.uid(eventUid);
    
    // Add organizer
    try {
      calendarEvent.organizer({
        name: event.organizer.name,
        email: event.organizer.email
      });
    } catch (orgError) {
      console.warn("Error adding organizer to calendar event:", orgError);
    }
    
    // Add attendees
    for (const attendee of event.attendees) {
      try {
        if (attendee && attendee.email && attendee.email.includes('@')) {
          calendarEvent.createAttendee({
            name: attendee.name || attendee.email.split('@')[0],
            email: attendee.email,
            rsvp: true
          });
        }
      } catch (attendeeError) {
        console.warn(`Could not add attendee ${attendee?.email} to calendar event:`, attendeeError);
      }
    }
    
    // Add Teams specific properties
    if (event.url && event.url.includes('teams.microsoft.com')) {
      try {
        // Add custom X-properties for better Teams integration
        calendarEvent.x('X-MICROSOFT-SKYPETEAMSMEETINGURL', event.url);
        calendarEvent.x('X-MICROSOFT-SCHEDULINGSERVICEUPDATEURL', event.url);
        calendarEvent.x('X-MICROSOFT-SKYPETEAMSPROPERTIES', 'isAutoAdmitted:True'); 
      } catch (teamsError) {
        console.warn("Error adding Teams properties to calendar event:", teamsError);
      }
    }
    
    // Manually set the method to REQUEST (this makes email clients recognize it as an invite)
    try {
      const calendarString = calendar.toString();
      const calendarWithMethod = calendarString.replace(
        'BEGIN:VCALENDAR', 
        'BEGIN:VCALENDAR\nMETHOD:REQUEST'
      );
      
      console.log('Generated iCalendar event with title:', event.title);
      
      return calendarWithMethod;
    } catch (stringError) {
      console.error("Error generating final calendar string:", stringError);
      throw stringError; // Let the fallback handle it
    }
  } catch (error) {
    console.error("Error generating iCalendar event:", error);
    
    // Return a minimal calendar as fallback
    try {
      const fallbackCalendar = ical({ name: 'Meeting Invitation' });
      const fallbackEvent = fallbackCalendar.createEvent({
        start: event.startTime,
        end: event.endTime,
        summary: event.title,
        description: event.description,
        location: event.location,
        url: event.url
      });
      
      // Manually add method
      const fallbackString = fallbackCalendar.toString();
      return fallbackString.replace(
        'BEGIN:VCALENDAR',
        'BEGIN:VCALENDAR\nMETHOD:REQUEST'
      );
    } catch (fallbackError) {
      console.error("Fallback calendar generation also failed:", fallbackError);
      
      // Most basic fallback with manual iCalendar formatting
      return `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//LMS//Learning Management System//EN
CALSCALE:GREGORIAN
METHOD:REQUEST
BEGIN:VEVENT
UID:${generateConsistentEventUid(event)}
DTSTAMP:${new Date().toISOString().replace(/[-:.]/g, '')}
DTSTART:${event.startTime.toISOString().replace(/[-:.]/g, '')}
DTEND:${event.endTime.toISOString().replace(/[-:.]/g, '')}
SUMMARY:${event.title}
DESCRIPTION:${event.description.replace(/\n/g, '\\n')}
LOCATION:${event.location || 'Online'}
ORGANIZER;CN=${event.organizer.name}:mailto:${event.organizer.email}
${event.attendees.map(a => `ATTENDEE;RSVP=TRUE;CN=${a.name}:mailto:${a.email}`).join('\n')}
END:VEVENT
END:VCALENDAR`;
    }
  }
}

/**
 * Generate an iCalendar file for a cancellation
 * with comprehensive error handling
 */
export function generateCancellationICalendar(
  event: CalendarEvent,
  reason: string = "Event has been cancelled"
): string {
  try {
    // Validate the event
    if (!event) {
      throw new Error("Calendar event object is missing for cancellation");
    }
    
    if (!event.startTime || !(event.startTime instanceof Date) || isNaN(event.startTime.getTime())) {
      throw new Error("Invalid or missing start time for cancellation");
    }
    
    if (!event.endTime || !(event.endTime instanceof Date) || isNaN(event.endTime.getTime())) {
      console.warn("Calendar event end time is invalid for cancellation, setting to 1 hour after start");
      event.endTime = new Date(event.startTime.getTime() + 60 * 60 * 1000);
    }
    
    if (!event.title) {
      console.warn("Calendar event title is missing for cancellation, using default");
      event.title = "Untitled Meeting";
    }
    
    if (!event.description) {
      event.description = `Meeting: ${event.title}`;
    }
    
    if (!event.location) {
      event.location = "Online Meeting";
    }
    
    if (!event.organizer || typeof event.organizer !== 'object') {
      console.warn("Calendar event organizer is missing or invalid for cancellation, using default");
      event.organizer = {
        name: "System",
        email: "noreply@a3cend.com"
      };
    }
    
    if (!event.attendees || !Array.isArray(event.attendees)) {
      event.attendees = [];
    }
    
    // Generate cancellation iCalendar file (METHOD:CANCEL)
    const calendar = ical({ name: 'Learning Management System Calendar' });
    
    // IMPORTANT: For proper calendar cancellation, we need to use a consistent UID
    // Generate the same deterministic UID that was used in the original invite
    const eventUid = generateConsistentEventUid(event);
    
    // Create the event with basic properties - make it clear this is a cancellation
    const calendarEvent = calendar.createEvent({
      start: event.startTime,
      end: event.endTime,
      summary: `[CANCELLED] ${event.title}`,
      description: `${event.description}\n\n[CANCELLED] ${reason}\n\nThis meeting has been cancelled/updated. A new meeting invite will be sent shortly if needed.`,
      location: event.location,
      url: event.url
    });
    
    // Set the SAME UID for the event to ensure clients recognize it as an update to the original
    calendarEvent.uid(eventUid);
    
    // Set the event status to cancelled - this is critical for proper calendar integration
    calendarEvent.status('CANCELLED' as any);
    
    // Add sequence number higher than the original to ensure it's processed as an update
    calendarEvent.sequence(2);
    
    // Add organizer
    try {
      calendarEvent.organizer({
        name: event.organizer.name,
        email: event.organizer.email
      });
    } catch (orgError) {
      console.warn("Error adding organizer to cancellation event:", orgError);
    }
    
    // Add attendees - use the correct role format
    for (const attendee of event.attendees) {
      try {
        if (attendee && attendee.email && attendee.email.includes('@')) {
          calendarEvent.attendees([
            {
              name: attendee.name || attendee.email.split('@')[0],
              email: attendee.email,
              role: 'req-participant' as any
            }
          ]);
        }
      } catch (attendeeError) {
        console.warn(`Could not add attendee ${attendee?.email} to cancellation event:`, attendeeError);
      }
    }
    
    // Get the ical content with METHOD:CANCEL to ensure proper handling
    try {
      const icalContent = calendar.toString().replace('BEGIN:VCALENDAR', 'BEGIN:VCALENDAR\r\nMETHOD:CANCEL');
      return icalContent;
    } catch (stringError) {
      console.error("Error generating final cancellation calendar string:", stringError);
      throw stringError; // Let the fallback handle it
    }
  } catch (error) {
    console.error("Error generating cancellation iCalendar event:", error);
    
    // Fallback to manual generation as a last resort
    try {
      // Most basic fallback with manual iCalendar formatting
      return `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//LMS//Learning Management System//EN
CALSCALE:GREGORIAN
METHOD:CANCEL
BEGIN:VEVENT
UID:${generateConsistentEventUid(event)}
DTSTAMP:${new Date().toISOString().replace(/[-:.]/g, '')}
DTSTART:${event.startTime.toISOString().replace(/[-:.]/g, '')}
DTEND:${event.endTime.toISOString().replace(/[-:.]/g, '')}
SUMMARY:[CANCELLED] ${event.title}
DESCRIPTION:${(event.description + '\n\nCANCELLED: ' + reason).replace(/\n/g, '\\n')}
LOCATION:${event.location || 'Online'}
STATUS:CANCELLED
SEQUENCE:2
ORGANIZER;CN=${event.organizer.name}:mailto:${event.organizer.email}
${event.attendees.map(a => `ATTENDEE;RSVP=TRUE;CN=${a.name || a.email.split('@')[0]}:mailto:${a.email}`).join('\n')}
END:VEVENT
END:VCALENDAR`;
    } catch (fallbackError) {
      console.error("Even manual cancellation calendar generation failed:", fallbackError);
      
      // Ultimate fallback - most minimal working cancellation format
      const uid = generateConsistentEventUid(event);
      const now = new Date().toISOString().replace(/[-:.]/g, '');
      const start = event.startTime.toISOString().replace(/[-:.]/g, '');
      const end = event.endTime.toISOString().replace(/[-:.]/g, '');
      
      return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nMETHOD:CANCEL\r\nBEGIN:VEVENT\r\nUID:${uid}\r\nDTSTART:${start}\r\nDTEND:${end}\r\nDTSTAMP:${now}\r\nSTATUS:CANCELLED\r\nSEQUENCE:2\r\nSUMMARY:[CANCELLED] ${event.title}\r\nEND:VEVENT\r\nEND:VCALENDAR`;
    }
  }
}

/**
 * Send calendar invitation via email using SendGrid
 * with comprehensive error handling and validation
 */
export async function sendCalendarInvite(
  event: CalendarEvent
): Promise<{ success: boolean; message: string; details?: any }> {
  try {
    // Validate the event object first
    if (!event) {
      throw new Error("Calendar event object is missing");
    }
    
    // Validate required properties
    if (!event.title) {
      console.warn("Calendar event title is missing, using default");
      event.title = "Untitled Meeting";
    }
    
    if (!event.startTime || !(event.startTime instanceof Date) || isNaN(event.startTime.getTime())) {
      throw new Error("Invalid or missing start time");
    }
    
    if (!event.endTime || !(event.endTime instanceof Date) || isNaN(event.endTime.getTime())) {
      console.warn("Calendar event end time is invalid or missing, setting to 1 hour after start");
      event.endTime = new Date(event.startTime.getTime() + 60 * 60 * 1000);
    }
    
    if (event.endTime < event.startTime) {
      console.warn("Calendar event end time is before start time, fixing");
      event.endTime = new Date(event.startTime.getTime() + 60 * 60 * 1000);
    }
    
    if (!event.location) {
      event.location = "Online Meeting";
    }
    
    if (!event.description) {
      event.description = `Meeting: ${event.title}`;
    }
    
    if (!event.organizer || typeof event.organizer !== 'object') {
      console.warn("Calendar event organizer is missing or invalid, using default");
      event.organizer = {
        name: "System",
        email: "noreply@a3cend.com"
      };
    } else if (!event.organizer.email) {
      console.warn("Calendar event organizer email is missing, using default");
      event.organizer.email = "noreply@a3cend.com";
    }
    
    if (!event.attendees || !Array.isArray(event.attendees)) {
      console.warn("Calendar event attendees is missing or not an array, initializing empty array");
      event.attendees = [];
    }
    
    console.log(`==== CALENDAR INVITE DEBUG START ====`);
    console.log(`Calendar invite requested for: ${event.title}`);
    console.log(`Organizer: ${event.organizer.name} <${event.organizer.email}>`);
    console.log(`Attendees: ${event.attendees.map(a => `${a.name} <${a.email}>`).join(', ')}`);
    console.log(`==== CALENDAR INVITE DEBUG END ====`);
    
    // Generate iCalendar file with error handling
    let icalContent: string;
    try {
      icalContent = generateICalendarEvent(event);
      if (!icalContent) {
        throw new Error("Failed to generate iCalendar content");
      }
    } catch (icalError) {
      console.error("Error generating calendar content:", icalError);
      // Generate minimal calendar content as fallback
      icalContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//A3cend//Learning Management System//EN
CALSCALE:GREGORIAN
METHOD:REQUEST
BEGIN:VEVENT
UID:${generateConsistentEventUid(event)}
DTSTAMP:${new Date().toISOString().replace(/[-:.]/g, '')}
DTSTART:${event.startTime.toISOString().replace(/[-:.]/g, '')}
DTEND:${event.endTime.toISOString().replace(/[-:.]/g, '')}
SUMMARY:${event.title}
DESCRIPTION:${event.description.replace(/\n/g, '\\n')}
LOCATION:${event.location}
ORGANIZER;CN=${event.organizer.name}:mailto:${event.organizer.email}
${event.attendees.map(a => `ATTENDEE;RSVP=TRUE;CN=${a.name}:mailto:${a.email}`).join('\n')}
END:VEVENT
END:VCALENDAR`;
    }

    // Always return the meeting URL even if email sending fails
    const meetingUrl = event.url || "";

    // Import SendGrid email utility with error handling
    let sendEmail;
    try {
      const sendgridModule = await import('./sendgrid');
      sendEmail = sendgridModule.sendEmail;
    } catch (importError) {
      console.error("Failed to import SendGrid module:", importError);
      return {
        success: false, 
        message: "Failed to load email service. Calendar invite created but emails couldn't be sent.",
        details: {
          meetingUrl,
          error: (importError as Error).message
        }
      };
    }

    // Check for SendGrid API key
    if (!process.env.SENDGRID_API_KEY) {
      console.warn("Missing SendGrid API key. Calendar invite will be created but emails won't be sent.");
      return {
        success: true, 
        message: "Meeting created but emails could not be sent due to missing SendGrid configuration.",
        details: {
          meetingUrl: meetingUrl
        }
      };
    }

    // Filter out invalid attendee emails
    const attendeeEmails = event.attendees
      .map(a => a.email)
      .filter(email => Boolean(email) && email.includes('@') && email.length >= 5); 
    
    console.log(`==== EMAIL DEBUG INFO START ====`);
    console.log(`Calendar has ${attendeeEmails.length} attendees: ${attendeeEmails.join(", ")}`);
    console.log(`FROM: "${event.organizer.name}" <${process.env.EMAIL_FROM || 'noreply@a3cend.com'}>"` );
    console.log(`SendGrid API key configured: ${Boolean(process.env.SENDGRID_API_KEY)}`);
    
    console.log("Calendar Event Title:", event.title);
    console.log("Calendar Event Start:", event.startTime);
    console.log("Calendar Event End:", event.endTime);
    console.log("Calendar Event Location:", event.location);
    console.log("Calendar Event URL:", event.url || "Not available");
    console.log(`==== EMAIL DEBUG INFO END ====`);

    // If there are no valid attendee emails, return success without sending
    if (attendeeEmails.length === 0) {
      console.log("No valid attendee emails found, skipping email sending");
      return {
        success: true,
        message: "Meeting created but no valid attendee emails to send invitations to",
        details: {
          meetingUrl
        }
      };
    }

    // Format the date and time for email display
    const dateOptions = { 
      weekday: 'long', 
      month: 'long', 
      day: 'numeric',
      year: 'numeric'
    } as const;
    const timeOptions = { 
      hour: '2-digit', 
      minute: '2-digit', 
      hour12: true 
    } as const;
    
    // Create a Google Calendar URL for the event as an alternative way to add to calendar
    let googleCalendarUrl: string;
    try {
      googleCalendarUrl = createGoogleCalendarUrl(event);
    } catch (calUrlError) {
      console.warn("Failed to create Google Calendar URL:", calUrlError);
      googleCalendarUrl = "";
    }
    
    // Send individual emails to each attendee
    const emailPromises = attendeeEmails.map(async (recipientEmail) => {
      try {
        // Create formatted date strings for display
        let formattedDate, formattedStartTime, formattedEndTime;
        try {
          formattedDate = event.startTime.toLocaleDateString('en-US', dateOptions);
          formattedStartTime = event.startTime.toLocaleTimeString('en-US', timeOptions);
          formattedEndTime = event.endTime.toLocaleTimeString('en-US', timeOptions);
        } catch (formatError) {
          console.warn("Error formatting date/time:", formatError);
          // Fallback to simpler format
          formattedDate = event.startTime.toDateString();
          formattedStartTime = event.startTime.toTimeString().substring(0, 5);
          formattedEndTime = event.endTime.toTimeString().substring(0, 5);
        }
        
        // Email subject line
        const emailSubject = `Calendar Invite: ${event.title} (${formattedDate} at ${formattedStartTime})`;
        
        // HTML content with responsive design
        const htmlContent = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2 style="color: #0070f3;">Calendar Invitation: ${event.title}</h2>
  
  <!-- Time details -->
  <div style="background-color: #f8f9fa; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #0070f3;">
    <p style="margin: 0;"><strong>Date:</strong> ${formattedDate}</p>
    <p style="margin: 5px 0;"><strong>Time:</strong> ${formattedStartTime} - ${formattedEndTime} IST</p>
    <p style="margin: 5px 0;"><strong>Location:</strong> ${event.location || 'Online'}</p>
  </div>
  
  <!-- Description -->
  <div style="margin: 15px 0;">
    <p>${event.description || 'No additional details provided.'}</p>
  </div>
  
  <!-- Call to action for meeting -->
  ${event.url ? `
  <div style="margin: 20px 0;">
    <a href="${event.url}" style="background-color: #0070f3; color: white; padding: 10px 15px; text-decoration: none; border-radius: 4px; display: inline-block;">Join Meeting</a>
  </div>
  ` : ''}
  
  <!-- Google Calendar alternative link -->
  ${googleCalendarUrl ? `
  <div style="margin: 15px 0;">
    <p style="font-size: 14px; color: #555;">
      Add to your calendar: 
      <a href="${googleCalendarUrl}" style="color: #0070f3; text-decoration: underline;">Add to Google Calendar</a>
    </p>
  </div>
  ` : ''}
  
  <hr style="border: none; border-top: 1px solid #eaeaea; margin: 20px 0;" />
  
  <p style="font-size: 12px; color: #777;">
    This calendar invitation was sent through the A3cend Learning Platform.
    The calendar attachment can be used to add this event to your calendar application.
  </p>
</div>
        `;
        
        // Plain text version
        const textContent = `
Calendar Invitation: ${event.title}

Date: ${formattedDate}
Time: ${formattedStartTime} - ${formattedEndTime} IST
Location: ${event.location || 'Online'}

${event.description || 'No additional details provided.'}

${event.url ? `Join Meeting: ${event.url}` : ''}

${googleCalendarUrl ? `Add to Google Calendar: ${googleCalendarUrl}` : ''}

This calendar invitation was sent through the A3cend Learning Platform.
        `;
        
        // Create the calendar attachment
        const attachments = [
          {
            filename: 'invite.ics',
            content: Buffer.from(icalContent).toString('base64'),
            type: 'application/ics',
            disposition: 'attachment',
          }
        ];
        
        // Create the from address with proper formatting
        const fromAddress = {
          email: process.env.EMAIL_FROM || 'noreply@a3cend.com',
          name: event.organizer.name
        };
        
        // Send the email with calendar attachment and error handling
        try {
          const emailResult = await sendEmail({
            to: recipientEmail,
            from: fromAddress,
            subject: emailSubject,
            text: textContent,
            html: htmlContent,
            attachments,
            headers: {
              "Content-Type": "text/calendar; method=REQUEST",
              "X-MS-OLK-FORCEINSPECTOROPEN": "TRUE"  // Helps Outlook open the calendar invite
            }
          });
          
          return { email: recipientEmail, success: emailResult };
        } catch (sendError) {
          console.error(`Error in SendGrid email sending to ${recipientEmail}:`, sendError);
          return { email: recipientEmail, success: false, error: (sendError as Error).message };
        }
      } catch (emailError) {
        console.error(`Error preparing calendar invite email for ${recipientEmail}:`, emailError);
        return { email: recipientEmail, success: false, error: (emailError as Error).message };
      }
    });
    
    // Wait for all emails to be sent with error handling
    let emailResults;
    try {
      emailResults = await Promise.all(emailPromises);
    } catch (promiseError) {
      console.error("Error in Promise.all for emails:", promiseError);
      return {
        success: false,
        message: "Meeting created but error occurred during email sending",
        details: {
          meetingUrl,
          error: (promiseError as Error).message
        }
      };
    }
    
    const successfulEmails = emailResults.filter(result => result.success).length;
    
    console.log(`Calendar invitation emails sent: ${successfulEmails}/${attendeeEmails.length}`);
    
    // Return the result based on email sending success
    if (successfulEmails === 0 && attendeeEmails.length > 0) {
      console.error("Failed to send all calendar invitation emails");
      return {
        success: false, 
        message: "Meeting created but all invitation emails failed to send",
        details: {
          meetingUrl,
          emailsSent: 0,
          totalEmails: attendeeEmails.length
        }
      };
    } else if (successfulEmails < attendeeEmails.length) {
      console.warn("Some calendar invitation emails failed to send");
      return {
        success: true,
        message: "Meeting created but some invitation emails failed to send",
        details: {
          meetingUrl,
          emailsSent: successfulEmails,
          totalEmails: attendeeEmails.length
        }
      };
    } else {
      return {
        success: true,
        message: attendeeEmails.length > 0 
          ? "Meeting created and all invitation emails sent successfully" 
          : "Meeting created (no attendees to email)",
        details: {
          meetingUrl,
          emailsSent: successfulEmails,
          totalEmails: attendeeEmails.length
        }
      };
    }
  } catch (error) {
    console.error("Error in sendCalendarInvite:", error);
    return {
      success: false,
      message: "Failed to create meeting due to an error",
      details: {
        error: (error as Error).message
      }
    };
  }
}

/**
 * Send a cancellation for a previously sent calendar invite using SendGrid
 * with comprehensive error handling and validation
 * 
 * @param event The event details - same as the original event
 * @param reason Optional reason for cancellation
 */
export async function sendCalendarCancellation(
  event: CalendarEvent,
  reason: string = "Event has been updated or cancelled"
): Promise<{ success: boolean; message: string; details?: any }> {
  try {
    // Validate the event object first
    if (!event) {
      throw new Error("Calendar event object is missing for cancellation");
    }
    
    // Validate required properties
    if (!event.title) {
      console.warn("Calendar event title is missing for cancellation, using default");
      event.title = "Untitled Meeting";
    }
    
    if (!event.startTime || !(event.startTime instanceof Date) || isNaN(event.startTime.getTime())) {
      throw new Error("Invalid or missing start time for cancellation");
    }
    
    if (!event.endTime || !(event.endTime instanceof Date) || isNaN(event.endTime.getTime())) {
      console.warn("Calendar event end time is invalid or missing for cancellation, setting to 1 hour after start");
      event.endTime = new Date(event.startTime.getTime() + 60 * 60 * 1000);
    }
    
    if (!event.location) {
      event.location = "Online Meeting";
    }
    
    if (!event.description) {
      event.description = `Meeting: ${event.title}`;
    }
    
    if (!event.organizer || typeof event.organizer !== 'object') {
      console.warn("Calendar event organizer is missing or invalid for cancellation, using default");
      event.organizer = {
        name: "System",
        email: "noreply@a3cend.com"
      };
    } else if (!event.organizer.email) {
      console.warn("Calendar event organizer email is missing for cancellation, using default");
      event.organizer.email = "noreply@a3cend.com";
    }
    
    if (!event.attendees || !Array.isArray(event.attendees)) {
      console.warn("Calendar event attendees is missing or not an array for cancellation, initializing empty array");
      event.attendees = [];
    }
    
    console.log(`==== CALENDAR CANCELLATION DEBUG START ====`);
    console.log(`Calendar cancellation requested for: ${event.title}`);
    console.log(`Reason: ${reason}`);
    console.log(`==== CALENDAR CANCELLATION DEBUG END ====`);
    
    // Import SendGrid email utility with error handling
    let sendEmail;
    try {
      const sendgridModule = await import('./sendgrid');
      sendEmail = sendgridModule.sendEmail;
    } catch (importError) {
      console.error("Failed to import SendGrid module for cancellation:", importError);
      return {
        success: false, 
        message: "Failed to load email service for cancellation.",
        details: {
          error: (importError as Error).message
        }
      };
    }
    
    // Check for SendGrid API key
    if (!process.env.SENDGRID_API_KEY) {
      console.warn("Missing SendGrid API key. Calendar cancellation won't be sent.");
      return {
        success: false, 
        message: "SendGrid API key missing. Cannot send cancellation emails."
      };
    }
    
    // Generate cancellation iCalendar file with error handling
    let icalContent: string;
    try {
      icalContent = generateCancellationICalendar(event, reason);
      if (!icalContent) {
        throw new Error("Failed to generate cancellation iCalendar content");
      }
    } catch (icalError) {
      console.error("Error generating cancellation calendar content:", icalError);
      // Generate minimal calendar content as fallback using the utility function
      icalContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//A3cend//Learning Management System//EN
CALSCALE:GREGORIAN
METHOD:CANCEL
BEGIN:VEVENT
UID:${generateConsistentEventUid(event)}
DTSTAMP:${new Date().toISOString().replace(/[-:.]/g, '')}
DTSTART:${event.startTime.toISOString().replace(/[-:.]/g, '')}
DTEND:${event.endTime.toISOString().replace(/[-:.]/g, '')}
SUMMARY:[CANCELLED] ${event.title}
DESCRIPTION:${(event.description + '\n\nCANCELLED: ' + reason).replace(/\n/g, '\\n')}
LOCATION:${event.location}
STATUS:CANCELLED
SEQUENCE:2
ORGANIZER;CN=${event.organizer.name}:mailto:${event.organizer.email}
${event.attendees.map(a => `ATTENDEE;RSVP=TRUE;CN=${a.name}:mailto:${a.email}`).join('\n')}
END:VEVENT
END:VCALENDAR`;
    }
    
    // Filter out invalid attendee emails
    const attendeeEmails = event.attendees
      .map(attendee => attendee.email)
      .filter(email => Boolean(email) && email.includes('@') && email.length >= 5);
    
    console.log("==== EMAIL DEBUG INFO START ====");
    console.log(`Calendar has ${attendeeEmails.length} attendees: ${attendeeEmails.join(", ")}`);
    console.log(`FROM: "${event.organizer.name}" <${process.env.EMAIL_FROM || 'noreply@a3cend.com'}>"` );
    console.log(`SendGrid API key configured: ${Boolean(process.env.SENDGRID_API_KEY)}`);
    
    console.log("Calendar Event Title:", event.title);
    console.log("Calendar Event Start:", event.startTime);
    console.log("Calendar Event End:", event.endTime);
    console.log("Calendar Event Location:", event.location);
    console.log("Calendar Event URL:", event.url || "Not available");
    console.log("==== EMAIL DEBUG INFO END ====");
    
    // If there are no valid attendee emails, return failure
    if (attendeeEmails.length === 0) {
      console.log("No valid attendee emails found for cancellation, skipping email sending");
      return {
        success: false,
        message: "No valid attendee emails found to send cancellation to",
        details: {
          emailSent: false
        }
      };
    }
    
    // Send individual emails to each attendee
    const emailPromises = attendeeEmails.map(async (recipientEmail) => {
      try {
        // Format date strings with error handling
        let formattedDate, formattedStartTime, formattedEndTime, formattedSubjectDate, formattedSubjectTime;
        try {
          formattedDate = event.startTime.toLocaleDateString('en-IN', { 
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
          });
          formattedStartTime = event.startTime.toLocaleTimeString('en-IN', { 
            hour: '2-digit', minute: '2-digit'
          });
          formattedEndTime = event.endTime.toLocaleTimeString('en-IN', { 
            hour: '2-digit', minute: '2-digit'
          });
          formattedSubjectDate = event.startTime.toLocaleDateString('en-IN', { 
            day: 'numeric', month: 'short'
          });
          formattedSubjectTime = event.startTime.toLocaleTimeString('en-IN', { 
            hour: '2-digit', minute: '2-digit'
          });
        } catch (formatError) {
          console.warn("Error formatting date/time for cancellation:", formatError);
          // Fallback to simpler format
          formattedDate = event.startTime.toDateString();
          formattedStartTime = event.startTime.toTimeString().substring(0, 5);
          formattedEndTime = event.endTime.toTimeString().substring(0, 5);
          formattedSubjectDate = formattedDate;
          formattedSubjectTime = formattedStartTime;
        }
        
        // Email details
        const emailSubject = `CANCELLED: ${event.title} (${formattedSubjectDate} at ${formattedSubjectTime} IST)`;
        
        // HTML email content
        const htmlContent = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2 style="color: #dc2626;">Meeting Cancelled: ${event.title}</h2>
  
  <div style="background-color: #fee2e2; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #dc2626;">
    <p style="margin: 0; font-size: 16px; color: #dc2626;"><strong>This meeting has been cancelled.</strong></p>
    <p style="margin-top: 10px;"><strong>Reason:</strong> ${reason}</p>
  </div>
  
  <!-- Time information -->
  <div style="background-color: #f8f9fa; padding: 15px; border-radius: 6px; margin: 15px 0;">
    <div style="margin-bottom: 10px;">
      <strong>Original Date:</strong> ${formattedDate}
    </div>
    <div>
      <strong>Original Time:</strong> ${formattedStartTime} - ${formattedEndTime} (IST)
    </div>
  </div>
  
  <p style="color: #666; font-size: 12px; margin-top: 30px;">
    This cancellation has been sent from the Learning Management System.<br>
    Please mark this sender as safe to ensure you receive future communications.
  </p>
</div>`;

        // Plain text version
        const textContent = `
====== MEETING CANCELLATION: ${event.title} ======

This is to inform you that the following meeting has been cancelled:

Date: ${formattedDate}
Time: ${formattedStartTime} - ${formattedEndTime} (IST)
Location: ${event.location}

Reason for cancellation: ${reason}

NOTE: This cancellation has been sent from the Learning Management System. Please mark this sender as safe to ensure you receive future communications.`;

        // Headers for email
        const headers: Record<string, string> = {
          'X-Priority': '1',
          'X-MSMail-Priority': 'High',
          'Importance': 'High',
          'X-Mailer': 'Learning Management System',
          'X-Content-Type-Options': 'nosniff',
          'X-Auto-Response-Suppress': 'OOF, DR, RN, NRN, AutoReply',
        };

        // Create the from address with proper formatting
        const fromAddress = {
          name: event.organizer.name || 'A3CEND Learning Portal',
          email: process.env.EMAIL_FROM || 'noreply@a3cend.com',
        };
        
        // Prepare attachment
        const attachments = [
          {
            filename: 'cancellation.ics',
            content: Buffer.from(icalContent).toString('base64'),
            contentType: 'text/calendar; method=CANCEL',
            disposition: 'attachment'
          }
        ];

        // Send email using SendGrid with error handling
        try {
          return await sendEmail({
            to: recipientEmail,
            from: fromAddress,
            subject: emailSubject,
            text: textContent,
            html: htmlContent,
            headers,
            attachments
          });
        } catch (sendError) {
          console.error(`Error in SendGrid email sending for cancellation to ${recipientEmail}:`, sendError);
          return false;
        }
      } catch (emailError) {
        console.error(`Error preparing calendar cancellation email for ${recipientEmail}:`, emailError);
        return false;
      }
    });
    
    // Wait for all emails to be sent with error handling
    let emailResults;
    try {
      emailResults = await Promise.all(emailPromises);
    } catch (promiseError) {
      console.error("Error in Promise.all for cancellation emails:", promiseError);
      return {
        success: false,
        message: "Error occurred during cancellation email sending",
        details: {
          error: (promiseError as Error).message
        }
      };
    }
    
    const successCount = emailResults.filter(result => result).length;
    const failureCount = emailResults.length - successCount;

    console.log(`Successfully sent ${successCount} of ${emailResults.length} calendar cancellations`);
    
    if (successCount > 0) {
      return {
        success: true,
        message: `Calendar cancellation sent successfully to ${successCount} recipient(s)${failureCount > 0 ? ` (${failureCount} failed)` : ''}.`,
        details: {
          emailSent: true,
          cancellationsSent: successCount,
          cancellationsFailed: failureCount
        }
      };
    } else {
      return {
        success: false,
        message: "Failed to send any calendar cancellation emails.",
        details: {
          emailSent: false
        }
      };
    }
  } catch (error) {
    console.error("Error in calendar cancellation processing:", error);
    return {
      success: false,
      message: "Could not process calendar cancellation",
      details: {
        error: (error as Error).message
      }
    };
  }
}