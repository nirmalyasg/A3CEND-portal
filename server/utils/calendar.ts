import ical from "ical-generator";
import nodemailer from "nodemailer";
import { createHash } from "crypto";

/**
 * Generates a consistent, deterministic UID for a calendar event
 * This ensures the same event always gets the same UID, which is essential
 * for proper handling of calendar updates and cancellations
 * 
 * @param event The calendar event details or specific identification parameters
 * @param attendeeEmail Optional attendee email to use for UID generation (for test purposes)
 * @param type Optional type identifier for UID generation (for test purposes)
 * @returns A consistent UID string that can be used for both invites and cancellations
 */
export function generateConsistentEventUid(
  eventOrId: CalendarEvent | string, 
  attendeeEmail?: string, 
  type?: string
): string {
  try {
    // Handle direct string ID for test purposes
    if (typeof eventOrId === 'string') {
      if (!attendeeEmail) {
        throw new Error('When using an ID string, attendeeEmail is required');
      }
      
      // Generate UID from provided parameters
      const uniqueIdentifier = `${eventOrId}-${attendeeEmail}${type ? `-${type}` : ''}`;
      return createHash('md5').update(uniqueIdentifier).digest('hex');
    }
    
    // Validate input to prevent errors for event object
    const event = eventOrId as CalendarEvent;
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
    // CRITICAL FIX: For calendar updates to work properly, we need to generate the same UID
    // even when the event time changes. Removing time dependency from the UID.
    
    // Extract a session ID from the URL if available (most reliable identifier)
    let sessionId = "";
    if (event.url) {
      const matches = event.url.match(/sessions\/(\d+)/);
      if (matches && matches[1]) {
        sessionId = matches[1];
      }
    }
    
    // Use session ID if available, otherwise create a stable identifier that won't change with title updates
    // We need to extract the core part of the title, removing any prefixes like "UPDATED:" 
    let baseTitle = "";
    if (event.title) {
      // Remove common prefixes like "UPDATED:" or "[CANCELLED]" from the title to get the base title
      baseTitle = event.title.replace(/^(?:UPDATED:|CANCELLED:|RESCHEDULED:|UPDATE:|CANCEL:|\[.*?\])\s*/i, "").trim();
    }
    
    // Combine attendees to create a more stable identity that includes all participants
    const attendeeEmails = event.attendees?.map(a => a.email).join('|') || '';
    
    // Use session ID if available, otherwise create a stable identifier combining base title, attendees, and organizer
    // This ensures the UID stays the same when title changes or gets updated with prefixes
    const uniqueIdentifier = sessionId 
      ? `coaching-session-${sessionId}-${event.organizer.email}`
      : `meeting-${baseTitle.toLowerCase().replace(/\s+/g, '-')}-${attendeeEmails}-${event.organizer.email}`;
    
    console.log(`Generating event UID with identifier: ${uniqueIdentifier}`);
    
    // Create a stable hash that won't change for the same meeting (even with time changes)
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
  return date.toISOString().replace(/-|:|\.\d{3}/g, '');
}

export interface CalendarEvent {
  title: string;
  description: string;
  startTime: Date;
  endTime: Date;
  location: string | null;
  url?: string | null;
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
 * Generate an iCalendar file for a webinar or coaching session
 * @param event The calendar event details
 * @param options Optional configuration for advanced calendar functionality
 */
export function generateICalendarEvent(
  event: CalendarEvent,
  options?: {
    forceUid?: string;
    sequenceNumber?: number;
    method?: 'REQUEST' | 'CANCEL';
  }
): string {
  try {
    // Create calendar with simple config to avoid type errors
    const calendar = ical({ name: 'Learning Management System Calendar' });
    
    // Create the event with basic properties
    // Explicitly set timezone to IST (Asia/Kolkata) for consistent handling
    calendar.timezone('Asia/Kolkata');
    
    const calendarEvent = calendar.createEvent({
      start: event.startTime,
      end: event.endTime,
      summary: event.title,
      description: event.description, // Don't append URL to description, it's already included properly
      location: event.location || 'Online', // Provide a default value if null
      url: event.url || undefined, // Convert null to undefined
      timezone: 'Asia/Kolkata' // Use Indian Standard Time for all events
    });
    
    // Generate a deterministic UID based on event details, or use the provided one
    // This ensures the same UID is used when cancelling the meeting later
    const eventUid = options?.forceUid || generateConsistentEventUid(event);
    calendarEvent.uid(eventUid);
    
    // CRITICAL FIX: Add sequence number to support proper updates
    // For new events, sequence is 0. For updates, it should be incremented.
    // Use the provided sequence number or default to 0 for new invites, 1 for updates
    const sequenceNumber = options?.sequenceNumber !== undefined ? options.sequenceNumber : 0;
    calendarEvent.sequence(sequenceNumber);
    
    // Add URL as both url and description property to maximize compatibility
    if (event.url) {
      calendarEvent.description(`${event.description}\n\nJoin meeting: ${event.url}`);
    }
    
    // Add organizer
    calendarEvent.organizer({
      name: event.organizer.name,
      email: event.organizer.email
    });
    
    // Add attendees
    for (const attendee of event.attendees) {
      try {
        calendarEvent.createAttendee({
          name: attendee.name,
          email: attendee.email,
          rsvp: true
        });
      } catch (attendeeError) {
        console.warn(`Could not add attendee ${attendee.email} to calendar event:`, attendeeError);
      }
    }
    
    // Add Teams specific properties
    if (event.url && event.url.includes('teams.microsoft.com')) {
      // Add custom X-properties for better Teams integration
      calendarEvent.x('X-MICROSOFT-SKYPETEAMSMEETINGURL', event.url);
      calendarEvent.x('X-MICROSOFT-SCHEDULINGSERVICEUPDATEURL', event.url);
      calendarEvent.x('X-MICROSOFT-SKYPETEAMSPROPERTIES', 'isAutoAdmitted:True'); 
    }
    
    // Add Gmail and general calendar client compatibility properties
    // These help ensure consistent behavior across different email clients
    calendarEvent.x('X-GOOGLE-CALENDAR-CONTENT-DISPLAY', 'CHIP'); // Display as a calendar chip in Gmail
    calendarEvent.x('X-GOOGLE-CALENDAR-CONTENT-ICON', 'CHIP'); // Use standard icon
    calendarEvent.x('X-MICROSOFT-CDO-IMPORTANCE', 'High');
    calendarEvent.x('X-CALENDARSERVER-ACCESS', 'PUBLIC');
    calendarEvent.x('X-MICROSOFT-CDO-APPT-SEQUENCE', options?.sequenceNumber?.toString() || '0');
    
    // Set the method based on options or default to REQUEST
    const method = options?.method || 'REQUEST';
    const calendarString = calendar.toString();
    const calendarWithMethod = calendarString.replace(
      'BEGIN:VCALENDAR', 
      `BEGIN:VCALENDAR\nMETHOD:${method}`
    );
    
    console.log('Generated iCalendar event with title:', event.title);
    
    return calendarWithMethod;
  } catch (error) {
    console.error("Error generating iCalendar event:", error);
    
    // Return a minimal calendar as fallback
    try {
      const fallbackCalendar = ical({ name: 'Meeting Invitation' });
      // Set the timezone to IST for the fallback calendar too
      fallbackCalendar.timezone('Asia/Kolkata');
      
      const fallbackEvent = fallbackCalendar.createEvent({
        start: event.startTime,
        end: event.endTime,
        summary: event.title,
        description: event.description,
        location: event.location,
        url: event.url,
        timezone: 'Asia/Kolkata' // Use IST consistently
      });
      
      // Add same UID and sequence handling to fallback calendar
      const eventUid = generateConsistentEventUid(event);
      fallbackEvent.uid(eventUid);
      fallbackEvent.sequence(1);
      
      // Manually add method (same as the main implementation)
      const method = options?.method || 'REQUEST';
      const fallbackString = fallbackCalendar.toString();
      
      // Make sure the METHOD parameter is in the correct position and format
      // This is critical for calendar clients to properly process the event
      console.log(`Fallback calendar: generating with METHOD:${method}`);
      
      return fallbackString.replace(
        'BEGIN:VCALENDAR',
        `BEGIN:VCALENDAR\r\nMETHOD:${method}`
      );
    } catch (fallbackError) {
      console.error("Fallback calendar generation also failed:", fallbackError);
      
      // Most basic fallback with manual iCalendar formatting
      return `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//LMS//Learning Management System//EN
CALSCALE:GREGORIAN
METHOD:${options?.method || 'REQUEST'}
X-WR-TIMEZONE:Asia/Kolkata
BEGIN:VEVENT
UID:${generateConsistentEventUid(event)}
DTSTAMP:${new Date().toISOString().replace(/[-:.]/g, '')}
DTSTART;TZID=Asia/Kolkata:${event.startTime.toISOString().replace(/[-:.]/g, '')}
DTEND;TZID=Asia/Kolkata:${event.endTime.toISOString().replace(/[-:.]/g, '')}
SUMMARY:${event.title}
DESCRIPTION:${event.description.replace(/\n/g, '\\n')}
LOCATION:${event.location || 'Online'}
SEQUENCE:1
ORGANIZER;CN=${event.organizer.name}:mailto:${event.organizer.email}
${event.attendees.map(a => `ATTENDEE;RSVP=TRUE;CN=${a.name}:mailto:${a.email}`).join('\n')}
END:VEVENT
END:VCALENDAR`;
    }
  }
}

/**
 * Send a cancellation for a previously sent calendar invite using SendGrid
 * @param event The event details - same as the original event
 * @param reason Optional reason for cancellation
 * @param options Optional configuration for advanced calendar functionality
 */
export async function sendCalendarCancellation(
  event: CalendarEvent,
  reason: string = "Event has been updated or cancelled",
  options?: {
    forceUid?: string;
    sequenceNumber?: number;
    method?: 'CANCEL' | 'REQUEST';
  }
): Promise<{ success: boolean; message: string; details?: any }> {
  try {
    console.log(`==== CALENDAR CANCELLATION DEBUG START ====`);
    console.log(`Calendar cancellation requested for: ${event.title}`);
    console.log(`Start time: ${event.startTime.toISOString()}`);
    console.log(`End time: ${event.endTime.toISOString()}`);
    console.log(`Organizer: ${event.organizer.name} <${event.organizer.email}>`);
    console.log(`Attendees: ${event.attendees.map(a => `${a.name} <${a.email}>`).join(', ')}`);
    console.log(`Location: ${event.location}`);
    console.log(`URL: ${event.url || 'None'}`);
    console.log(`Reason for cancellation: ${reason}`);
    console.log(`Method: ${options?.method || 'CANCEL'}`);
    console.log(`Force UID: ${options?.forceUid || 'Not provided (will generate)'}`);
    console.log(`Sequence: ${options?.sequenceNumber !== undefined ? options.sequenceNumber : '2 (default)'}`);
    console.log(`==== CALENDAR CANCELLATION DEBUG END ====`);
    
    // Import SendGrid email utility
    const { sendEmail } = await import('./sendgrid');
    
    // Check for SendGrid API key
    if (!process.env.SENDGRID_API_KEY) {
      console.warn("Missing SendGrid API key. Calendar cancellation won't be sent.");
      return {
        success: false, 
        message: "SendGrid API key missing. Cannot send cancellation emails."
      };
    }
    
    // Generate cancellation iCalendar file (METHOD:CANCEL)
    const calendar = ical({ name: 'Learning Management System Calendar' });
    
    // Explicitly set timezone to IST (Asia/Kolkata) for consistent handling
    calendar.timezone('Asia/Kolkata');
    
    // IMPORTANT: For proper calendar cancellation, we need to use a consistent UID
    // Generate the same deterministic UID that was used in the original invite, or use the provided one
    const eventUid = options?.forceUid || generateConsistentEventUid(event);
    
    // Create the event with basic properties - make it clear this is a cancellation
    const calendarEvent = calendar.createEvent({
      start: event.startTime,
      end: event.endTime,
      summary: `[CANCELLED] ${event.title}`,
      description: `${event.description}\n\n[CANCELLED] ${reason}\n\nThis meeting has been cancelled/updated. A new meeting invite will be sent shortly if needed.`,
      location: event.location || 'Online', // Provide a default value if null
      url: event.url || undefined, // Convert null to undefined
      timezone: 'Asia/Kolkata' // Use Indian Standard Time for all events
    });
    
    // Set the SAME UID for the event to ensure clients recognize it as an update to the original
    calendarEvent.uid(eventUid);
    
    // Set the event status to cancelled - this is critical for proper calendar integration
    calendarEvent.status('cancelled' as any);
    
    // Add sequence number higher than the original to ensure it's processed as an update
    // If a specific sequence number is provided, use it; otherwise use 2 as default for cancellations
    const sequenceNumber = options?.sequenceNumber !== undefined ? options.sequenceNumber : 2;
    calendarEvent.sequence(sequenceNumber);
    
    // Add explicit cancellation properties for better compatibility with all calendar clients
    calendarEvent.x('X-MICROSOFT-CDO-BUSYSTATUS', 'FREE');
    calendarEvent.x('X-MICROSOFT-CDO-INTENDEDSTATUS', 'CANCELLED');
    calendarEvent.x('X-MICROSOFT-DISALLOW-COUNTER', 'TRUE');
    
    // Add Gmail and general calendar client compatibility properties for cancellations
    calendarEvent.x('X-GOOGLE-CALENDAR-CONTENT-DISPLAY', 'CHIP');
    calendarEvent.x('X-GOOGLE-CALENDAR-CONTENT-ICON', 'CHIP'); 
    calendarEvent.x('X-MICROSOFT-CDO-IMPORTANCE', 'High');
    calendarEvent.x('X-CALENDARSERVER-ACCESS', 'PUBLIC');
    calendarEvent.x('X-MICROSOFT-CDO-APPT-SEQUENCE', sequenceNumber.toString());
    calendarEvent.x('X-GOOGLE-CALENDAR-STATUS', 'CANCELLED');
    
    // Add organizer
    calendarEvent.organizer({
      name: event.organizer.name,
      email: event.organizer.email
    });
    
    // Add attendees - properly formatted for cancellation
    calendarEvent.attendees(event.attendees.map(attendee => ({
      name: attendee.name,
      email: attendee.email,
      role: 'req-participant' as any,
      rsvp: true,
      status: 'declined' as any, // Set status to declined for cancellation
      type: 'individual' as any
    })));
    
    // Get the ical content with METHOD:CANCEL to ensure proper handling
    // Use options.method if provided, otherwise default to CANCEL for cancellations
    const method = options?.method || 'CANCEL';
    
    // Make sure the METHOD parameter is in the correct position and format
    // This is critical for calendar clients to properly process the cancellation
    let icalContent = calendar.toString();
    
    // Create a properly formatted calendar file with the METHOD parameter
    // The METHOD must appear immediately after BEGIN:VCALENDAR for maximum compatibility
    icalContent = icalContent.replace(
      'BEGIN:VCALENDAR', 
      `BEGIN:VCALENDAR\r\nMETHOD:${method}`
    );
    
    console.log(`Calendar file generated with METHOD:${method}`);
    
    // Define our explicit whitelist of allowed domains and emails
    const ALLOWED_DOMAINS = ['smartgenlearn.com', 'a3cend.com'];
    const WHITELIST_EMAILS = ['nirmalya@smartgenlearn.com'];
    const ADMIN_EMAILS = [
      'nirmalya@smartgenlearn.com',
      'nirmalya.sengupta@a3cend.com',
      'riya.singh@a3cend.com'
    ];
    
    // Log original attendees before filtering
    console.log("Original attendees before whitelist filtering:", 
      event.attendees.map(a => `${a.name} <${a.email}>`).join(", "));
    
    // Create an array of actual attendee emails from the event with stricter filtering
    const filteredEmails = event.attendees
      .map(attendee => attendee.email)
      .filter(email => {
        // First check basic validity
        if (!Boolean(email) || !email.includes('@')) {
          console.log(`Filtering out invalid email: ${email}`);
          return false;
        }
        
        // Check if it's an explicitly whitelisted email
        if (WHITELIST_EMAILS.includes(email)) {
          console.log(`Keeping explicitly whitelisted email: ${email}`);
          return true;
        }
        
        // Check if it's from an allowed domain
        const domain = email.split('@')[1];
        const allowed = ALLOWED_DOMAINS.includes(domain);
        if (allowed) {
          console.log(`Keeping email from allowed domain: ${email}`);
        } else {
          console.log(`Filtering out email from non-allowed domain: ${email}`);
        }
        return allowed;
      });
    
    // Initialize the final attendee list
    let attendeeEmails = [...filteredEmails];
    
    // Always ensure organizer is included (if they have a valid email)
    if (event.organizer?.email && 
        event.organizer.email.includes('@')) {
      // Make sure the organizer email is always included, even if filtered out
      if (!attendeeEmails.includes(event.organizer.email)) {
        console.log(`Adding organizer email to cancellation: ${event.organizer.email}`);
        attendeeEmails.push(event.organizer.email);
      } else {
        console.log(`Organizer email already included in cancellation list: ${event.organizer.email}`);
      }
    }
    
    // Always include Nirmalya if not already included
    if (!attendeeEmails.includes(ADMIN_EMAIL)) {
      console.log(`Adding admin email: ${ADMIN_EMAIL}`);
      attendeeEmails.push(ADMIN_EMAIL);
    }
    
    // If after filtering we have no valid recipients (which could happen if all emails
    // are from non-allowed domains), ensure we at least send to the admin email
    if (attendeeEmails.length === 0) {
      console.log("WARNING: No valid recipients after filtering, using admin email as fallback");
      attendeeEmails.push(ADMIN_EMAIL);
    }
    
    // Debug the attendee list before sending emails
    console.log(`Final cancellation email recipients: ${attendeeEmails.join(", ")}`);
    
    console.log("==== EMAIL DEBUG INFO START ====");
    console.log(`Calendar has ${attendeeEmails.length} filtered attendees: ${attendeeEmails.join(", ")}`);
    console.log(`FROM: "${event.organizer.name}" <${process.env.EMAIL_FROM || 'noreply@a3cend.com'}>"` );
    console.log(`SendGrid API key configured: ${Boolean(process.env.SENDGRID_API_KEY)}`);
    
    console.log("Calendar Event Title:", event.title);
    console.log("Calendar Event Start:", event.startTime);
    console.log("Calendar Event End:", event.endTime);
    console.log("Calendar Event Location:", event.location);
    console.log("Calendar Event URL:", event.url || "Not available");
    console.log("==== EMAIL DEBUG INFO END ====");
    
    // Send individual emails to each attendee
    const emailPromises = attendeeEmails.map(async (recipientEmail) => {
      try {
        // Email details
        // Using a standard format for all recipients to ensure proper processing by email clients
        const emailSubject = `Cancellation: ${event.title} (${event.startTime.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} at ${event.startTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} IST)`;
        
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
    <div style="display: flex; align-items: center; margin-bottom: 10px;">
      <img src="https://img.icons8.com/color/48/000000/calendar--v1.png" alt="Date" style="height: 20px; margin-right: 10px;">
      <strong>Original Date:</strong> ${event.startTime.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
    </div>
    <div style="display: flex; align-items: center;">
      <img src="https://img.icons8.com/color/48/000000/clock--v1.png" alt="Time" style="height: 20px; margin-right: 10px;">
      <strong>Original Time:</strong> ${event.startTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} - ${event.endTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} (IST)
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

Date: ${event.startTime.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
Time: ${event.startTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} - ${event.endTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} (IST)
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

        console.log(`Sending cancellation email to ${recipientEmail}...`);
        
        // Enhanced logging for troubleshooting
        console.log("Email details:", {
          recipient: recipientEmail,
          subject: emailSubject,
          sender: {
            name: event.organizer.name || 'A3CEND Learning Portal',
            email: process.env.EMAIL_FROM || 'noreply@a3cend.com',
          },
          hasCalendarAttachment: true,
          calendarMethod: 'CANCEL'
        });
        
        // Send email using SendGrid with improved parameters
        return await sendEmail({
          to: recipientEmail,
          from: {
            name: event.organizer.name || 'A3CEND Learning Portal',
            email: process.env.EMAIL_FROM || 'noreply@a3cend.com',
          },
          subject: emailSubject,
          text: textContent,
          html: htmlContent,
          headers: {
            ...headers,
            'Content-class': 'urn:content-classes:calendarmessage',
            'X-MS-Exchange-CalendarItemType': 'Meeting'
          },
          attachments: [
            {
              filename: 'cancellation.ics',
              content: Buffer.from(icalContent).toString('base64'),
              contentType: 'text/calendar; charset=utf-8; method=CANCEL',
              disposition: 'attachment',
              contentId: 'calendar-cancellation'
            }
          ],
          // Add calendar-related headers to improve compatibility
          customArgs: {
            "calendar-event-type": "CANCELLED"
          },
          // Add mail settings to improve delivery reliability
          mail_settings: {
            bypass_list_management: {
              enable: true // Bypass list management for important calendar notifications
            },
            sandbox_mode: {
              enable: false // Ensure we're sending real emails
            }
          }
        });
      } catch (emailError) {
        console.error(`Error sending calendar cancellation to ${recipientEmail}:`, emailError);
        return false;
      }
    });

    // Wait for all emails to be sent
    const emailResults = await Promise.all(emailPromises);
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

/**
 * Send calendar invitation via email using SendGrid
 * @param event The calendar event details
 * @param options Optional configuration for advanced calendar functionality
 */
export async function sendCalendarInvite(
  event: CalendarEvent,
  options?: {
    forceUid?: string;
    sequenceNumber?: number;
    method?: 'REQUEST' | 'CANCEL';
  }
): Promise<{ success: boolean; message: string; details?: any }> {
  try {
    console.log(`==== CALENDAR INVITE DEBUG START ====`);
    console.log(`Calendar invite requested for: ${event.title}`);
    console.log(`Start time: ${event.startTime.toISOString()}`);
    console.log(`End time: ${event.endTime.toISOString()}`);
    console.log(`Organizer: ${event.organizer.name} <${event.organizer.email}>`);
    console.log(`Attendees: ${event.attendees.map(a => `${a.name} <${a.email}>`).join(', ')}`);
    console.log(`Location: ${event.location}`);
    console.log(`URL: ${event.url || 'None'}`);
    console.log(`Method: ${options?.method || 'REQUEST'}`);
    console.log(`Force UID: ${options?.forceUid || 'Not provided (will generate)'}`);
    console.log(`Sequence: ${options?.sequenceNumber !== undefined ? options.sequenceNumber : '1 (default)'}`);
    console.log(`==== CALENDAR INVITE DEBUG END ====`);
    
    // Generate iCalendar file with optional parameters
    const icalContent = generateICalendarEvent(event, options);

    // Always return the meeting URL even if email sending fails
    const meetingUrl = event.url || "";

    // Import SendGrid email utility
    const { sendEmail } = await import('./sendgrid');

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

    // Use the actual attendees of the event to send emails
    // In development mode, we will not filter emails
    // This is needed to ensure all meeting invites are sent to stakeholders
    // For production, implement domain whitelisting if required
    const ADMIN_EMAIL = 'nirmalya@smartgenlearn.com';
    
    // Log original attendees
    console.log("Original attendees:", 
      event.attendees.map(a => `${a.name} <${a.email}>`).join(", "));
    
    // Create an array of attendee emails with basic validation only
    const filteredEmails = event.attendees
      .map(a => a.email)
      .filter(email => {
        // Only check basic validity (contains @ symbol)
        if (!Boolean(email) || !email.includes('@')) {
          console.log(`Filtering out invalid email format: ${email}`);
          return false;
        }
        
        console.log(`Keeping valid email: ${email}`);
        return true;
      });
    
    // Initialize the final attendee list - IMPORTANT: We need to ensure coaches and learners 
    // always receive calendar invites, so we don't filter them by domain
    let attendeeEmails = [...filteredEmails];
    
    // Always ensure organizer is included (if they have a valid email)
    if (event.organizer?.email && 
        event.organizer.email.includes('@')) {
      // Make sure the organizer email is always included, even if filtered out
      if (!attendeeEmails.includes(event.organizer.email)) {
        console.log(`Adding organizer email: ${event.organizer.email}`);
        attendeeEmails.push(event.organizer.email);
      } else {
        console.log(`Organizer email already included: ${event.organizer.email}`);
      }
    }
    
    // Always include Nirmalya if not already included
    if (!attendeeEmails.includes(ADMIN_EMAIL)) {
      console.log(`Adding admin email: ${ADMIN_EMAIL}`);
      attendeeEmails.push(ADMIN_EMAIL);
    }
    
    // If after filtering we have no valid recipients (which could happen if all emails
    // are from non-allowed domains), ensure we at least send to the admin email
    if (attendeeEmails.length === 0) {
      console.log("WARNING: No valid recipients after filtering, using admin email as fallback");
      attendeeEmails.push(ADMIN_EMAIL);
    }
    
    console.log(`==== EMAIL DEBUG INFO START ====`);
    console.log(`Calendar has ${attendeeEmails.length} filtered attendees: ${attendeeEmails.join(", ")}`);
    console.log(`FROM: "${event.organizer.name}" <${process.env.EMAIL_FROM || 'noreply@a3cend.com'}>"` );
    console.log(`SendGrid API key configured: ${Boolean(process.env.SENDGRID_API_KEY)}`);
    
    // More detailed logging of attendees
    console.log('Calendar attendees details (for iCal file only):', event.attendees.map(a => `${a.name} <${a.email}>`));
    console.log(`Calendar Event Title: ${event.title}`);
    console.log(`Calendar Event Start: ${event.startTime}`);
    console.log(`Calendar Event End: ${event.endTime}`);
    console.log(`Calendar Event Location: ${event.location}`);
    console.log(`Calendar Event URL: ${event.url || "Not available"}`);
    console.log(`==== EMAIL DEBUG INFO END ====`);

    // Debug the attendee list before sending emails
    console.log(`Final email recipients before sending: ${attendeeEmails.join(", ")}`);
    
    // Double-check that both organizer and coach emails are included
    // This is a safety check to ensure the fix above is working

    // Send the emails
    const emailPromises = attendeeEmails.map(async (recipientEmail) => {
      try {
        // Email details - customize for the specific recipient
        const isOrganizer = recipientEmail === event.organizer.email;
        
        // Use a standard "Invitation:" subject line for all recipients to ensure email clients
        // properly detect and process the calendar invite attachment
        const emailSubject = `Invitation: ${event.title} (${event.startTime.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} at ${event.startTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} IST)`;
        
        // HTML email content
        const htmlContent = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2 style="color: #0f766e;">Meeting Invitation: ${event.title}</h2>
  
  <!-- Meeting details -->
  <div style="background-color: #f0fdfa; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #0f766e;">
    <p style="margin-top: 0;"><strong>You're invited to a meeting.</strong></p>
    <p>${event.description}</p>
  </div>
  
  <!-- Time information -->
  <div style="background-color: #f8f9fa; padding: 15px; border-radius: 6px; margin: 15px 0;">
    <div style="display: flex; align-items: center; margin-bottom: 10px;">
      <img src="https://img.icons8.com/color/48/000000/calendar--v1.png" alt="Date" style="height: 20px; margin-right: 10px;">
      <strong>Date:</strong> ${event.startTime.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
    </div>
    <div style="display: flex; align-items: center;">
      <img src="https://img.icons8.com/color/48/000000/clock--v1.png" alt="Time" style="height: 20px; margin-right: 10px;">
      <strong>Time:</strong> ${event.startTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} - ${event.endTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} (IST)
    </div>
  </div>
  
  <!-- Location and join meeting info -->
  <div style="background-color: #f0fdfa; padding: 15px; border-radius: 6px; margin: 15px 0;">
    <div style="display: flex; align-items: center; margin-bottom: 10px;">
      <img src="https://img.icons8.com/color/48/000000/marker--v1.png" alt="Location" style="height: 20px; margin-right: 10px;">
      <strong>Location:</strong> ${event.location}
    </div>
    ${event.url ? `
    <div style="margin-top: 15px;">
      <a href="${event.url}" style="display: inline-block; background-color: #0f766e; color: white; padding: 10px 15px; text-decoration: none; border-radius: 4px; font-weight: bold;">
        Join Meeting
      </a>
      <p style="font-size: 12px; color: #666; margin-top: 5px;">
        Or copy this link: <a href="${event.url}" style="color: #0f766e; word-break: break-all;">${event.url}</a>
      </p>
    </div>
    ` : ''}
  </div>
  
  <!-- Organizer and attendees -->
  <div style="background-color: #f8f9fa; padding: 15px; border-radius: 6px; margin: 15px 0;">
    <div style="margin-bottom: 10px;">
      <strong>Organizer:</strong> ${event.organizer.name} <a href="mailto:${event.organizer.email}" style="color: #0f766e;">${event.organizer.email}</a>
    </div>
    ${event.attendees.length > 0 ? `
    <div>
      <strong>Attendees:</strong>
      <ul style="margin-top: 5px;">
        ${event.attendees.map(attendee => `
          <li>${attendee.name} <a href="mailto:${attendee.email}" style="color: #0f766e;">${attendee.email}</a></li>
        `).join('')}
      </ul>
    </div>
    ` : ''}
  </div>
  
  <p style="color: #666; font-size: 12px; margin-top: 30px;">
    This invitation was sent from the Learning Management System.<br>
    Please mark this sender as safe to ensure you receive future communications.
  </p>
</div>`;

        // Plain text version for non-HTML email clients
        const textContent = `
====== MEETING INVITATION: ${event.title} ======

You're invited to the following meeting:

Date: ${event.startTime.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
Time: ${event.startTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} - ${event.endTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} (IST)
Location: ${event.location}
${event.url ? `Meeting Link: ${event.url}` : ''}

Description:
${event.description}

Organizer: ${event.organizer.name} (${event.organizer.email})

Attendees:
${event.attendees.map(a => `- ${a.name} (${a.email})`).join('\n')}

NOTE: This invitation was sent from the Learning Management System. Please mark this sender as safe to ensure you receive future communications.`;

        // Headers for email
        const headers: Record<string, string> = {
          'X-Priority': '1',
          'X-MSMail-Priority': 'High',
          'Importance': 'High',
          'X-Mailer': 'Learning Management System',
          'X-Content-Type-Options': 'nosniff',
          'X-Auto-Response-Suppress': 'OOF, DR, RN, NRN, AutoReply',
        };

        // Merge the calendar-specific headers with regular headers
        const mergedHeaders = {
          ...headers,
          'Content-class': 'urn:content-classes:calendarmessage',
          'X-MS-TNEF-Correlator': '',
          'X-MS-Exchange-Calendar-Series-Instance': 'Yes',
          'X-Calendar-Msg-Type': 'REQUEST'
        };

        // Send email using SendGrid with improved options
        return await sendEmail({
          to: recipientEmail,
          from: {
            name: event.organizer.name || 'A3CEND Learning Portal',
            email: process.env.EMAIL_FROM || 'noreply@a3cend.com',
          },
          subject: emailSubject,
          text: textContent,
          html: htmlContent,
          headers: {
            ...mergedHeaders,
            'Content-class': 'urn:content-classes:calendarmessage',
            'X-MS-Exchange-CalendarItemType': 'Meeting'
          },
          attachments: [
            {
              filename: 'invite.ics',
              content: Buffer.from(icalContent).toString('base64'),
              contentType: 'text/calendar; charset=utf-8; method=REQUEST',
              disposition: 'attachment',
              contentId: 'calendar-invite'
            }
          ],
          customArgs: {
            "calendar-event-type": "INVITATION"
          },
          // Add mail settings to improve delivery reliability
          mail_settings: {
            bypass_list_management: {
              enable: true // Bypass list management for important calendar notifications
            },
            sandbox_mode: {
              enable: false // Ensure we're sending real emails
            }
          }
        });
      } catch (emailError) {
        console.error(`Error sending calendar invitation to ${recipientEmail}:`, emailError);
        return false;
      }
    });

    // Wait for all emails to be sent
    const emailResults = await Promise.all(emailPromises);
    const successCount = emailResults.filter(result => result).length;
    const failureCount = emailResults.length - successCount;
    
    console.log(`Successfully sent ${successCount} of ${emailResults.length} calendar invites`);
    
    return {
      success: successCount > 0,
      message: successCount > 0 
        ? `Calendar invites sent successfully to ${successCount} recipient(s)${failureCount > 0 ? ` (${failureCount} failed)` : ''}.` 
        : "Failed to send any calendar invites.",
      details: {
        emailSent: successCount > 0,
        meetingUrl: meetingUrl,
        invitesSent: successCount,
        invitesFailed: failureCount
      }
    };
  } catch (error) {
    console.error("Error in calendar invite processing:", error);
    return {
      success: false,
      message: "Could not process calendar invite",
      details: {
        error: (error as Error).message
      }
    };
  }
}

/**
 * Generate a Google Calendar URL for the event
 * This allows users to add the event to their Google Calendar with a click
 */
export function createGoogleCalendarUrl(event: CalendarEvent): string {
  try {
    const baseUrl = 'https://calendar.google.com/calendar/render';
    const action = 'TEMPLATE';
    const text = encodeURIComponent(event.title);
    const dates = `${formatDateForGoogleCalendar(event.startTime)}/${formatDateForGoogleCalendar(event.endTime)}`;
    const details = encodeURIComponent(event.description);
    const location = encodeURIComponent(event.location || '');
    
    // Add attendees if any
    const attendees = event.attendees
      .map(a => encodeURIComponent(a.email))
      .join('&add=');
    
    const attendeesParam = attendees ? `&add=${attendees}` : '';
    
    return `${baseUrl}?action=${action}&text=${text}&dates=${dates}&details=${details}&location=${location}${attendeesParam}`;
  } catch (error) {
    console.error("Error creating Google Calendar URL:", error);
    return "";
  }
}