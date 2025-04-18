import ical from "ical-generator";
import nodemailer from "nodemailer";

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
 * Generate an iCalendar file for a webinar or coaching session
 */
export function generateICalendarEvent(
  event: CalendarEvent
): string {
  try {
    // Create calendar with simple config to avoid type errors
    const calendar = ical({ name: 'Learning Management System Calendar' });
    
    // Create the event with basic properties
    const calendarEvent = calendar.createEvent({
      start: event.startTime,
      end: event.endTime,
      summary: event.title,
      description: event.description, // Don't append URL to description, it's already included properly
      location: event.location,
      url: event.url
    });
    
    // Generate a deterministic UID based on event details
    // This ensures the same UID is used when cancelling the meeting later
    const eventKey = `${event.title}-${event.startTime.toISOString()}`;
    const deterministicUid = Buffer.from(eventKey).toString('base64').replace(/[^a-zA-Z0-9]/g, '');
    calendarEvent.uid(`lms-meeting-${deterministicUid}@lms.example.com`);
    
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
    
    // Manually set the method to REQUEST (this makes email clients recognize it as an invite)
    const calendarString = calendar.toString();
    const calendarWithMethod = calendarString.replace(
      'BEGIN:VCALENDAR', 
      'BEGIN:VCALENDAR\nMETHOD:REQUEST'
    );
    
    console.log('Generated iCalendar event with title:', event.title);
    
    return calendarWithMethod;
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
UID:lms-meeting-${Buffer.from(`${event.title}-${event.startTime.toISOString()}`).toString('base64').replace(/[^a-zA-Z0-9]/g, '')}@lms.example.com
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
 * Send a cancellation for a previously sent calendar invite using SendGrid
 * @param event The event details - same as the original event
 * @param reason Optional reason for cancellation
 */
export async function sendCalendarCancellation(
  event: CalendarEvent,
  reason: string = "Event has been updated or cancelled"
): Promise<{ success: boolean; message: string; details?: any }> {
  try {
    console.log(`==== CALENDAR CANCELLATION DEBUG START ====`);
    console.log(`Calendar cancellation requested for: ${event.title}`);
    console.log(`Reason: ${reason}`);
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
    
    // IMPORTANT: For proper calendar cancellation, we need to use a consistent UID
    // Generate a deterministic UID based on the event details that matches the one used in the original invitation
    const eventKey = `${event.title}-${event.startTime.toISOString()}`;
    const deterministicUid = Buffer.from(eventKey).toString('base64').replace(/[^a-zA-Z0-9]/g, '');
    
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
    calendarEvent.uid(`lms-meeting-${deterministicUid}@lms.example.com`);
    
    // Set the event status to cancelled - this is critical for proper calendar integration
    calendarEvent.status('CANCELLED' as any);
    
    // Add sequence number higher than the original to ensure it's processed as an update
    calendarEvent.sequence(2);
    
    // Add organizer
    calendarEvent.organizer({
      name: event.organizer.name,
      email: event.organizer.email
    });
    
    // Add attendees - use the correct role format
    event.attendees.forEach(attendee => {
      calendarEvent.attendees([
        {
          name: attendee.name,
          email: attendee.email,
          role: 'req-participant' as any
        }
      ]);
    });
    
    // Get the ical content with METHOD:CANCEL to ensure proper handling
    const icalContent = calendar.toString().replace('BEGIN:VCALENDAR', 'BEGIN:VCALENDAR\r\nMETHOD:CANCEL');
    
    // Create an array of actual attendee emails from the event
    const attendeeEmails = event.attendees
      .map(attendee => attendee.email)
      .filter(email => Boolean(email) && email.includes('@')); // Filter out any invalid emails
    
    console.log("==== EMAIL DEBUG INFO START ====");
    console.log(`Calendar has ${attendeeEmails.length} attendees: ${attendeeEmails.join(", ")}`);
    console.log(`FROM: "${event.organizer.name}" <${process.env.GMAIL_USER || 'noreply@a3cend.com'}>"` );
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
        const emailSubject = `CANCELLED: ${event.title} (${event.startTime.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} at ${event.startTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} IST)`;
        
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

        // Send email using SendGrid
        return await sendEmail({
          to: recipientEmail,
          from: {
            name: event.organizer.name || 'A3CEND Learning Portal',
            address: process.env.GMAIL_USER || 'noreply@a3cend.com',
          },
          subject: emailSubject,
          text: textContent,
          html: htmlContent,
          headers: headers,
          attachments: [
            {
              filename: 'cancellation.ics',
              content: Buffer.from(icalContent),
              contentType: 'text/calendar; method=CANCEL'
            }
          ]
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
 */
export async function sendCalendarInvite(
  event: CalendarEvent
): Promise<{ success: boolean; message: string; details?: any }> {
  try {
    console.log(`==== CALENDAR INVITE DEBUG START ====`);
    console.log(`Calendar invite requested for: ${event.title}`);
    console.log(`Organizer: ${event.organizer.name} <${event.organizer.email}>`);
    console.log(`Attendees: ${event.attendees.map(a => `${a.name} <${a.email}>`).join(', ')}`);
    console.log(`==== CALENDAR INVITE DEBUG END ====`);
    
    // Generate iCalendar file
    const icalContent = generateICalendarEvent(event);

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
    // Get all valid attendee emails
    const attendeeEmails = event.attendees
      .map(a => a.email)
      .filter(email => Boolean(email) && email.includes('@')); // Filter out any invalid emails
    
    console.log(`==== EMAIL DEBUG INFO START ====`);
    console.log(`Calendar has ${attendeeEmails.length} attendees: ${attendeeEmails.join(", ")}`);
    console.log(`FROM: "${event.organizer.name}" <${process.env.GMAIL_USER || 'noreply@a3cend.com'}>"` );
    console.log(`SendGrid API key configured: ${Boolean(process.env.SENDGRID_API_KEY)}`);
    
    // More detailed logging of attendees
    console.log('Calendar attendees details (for iCal file only):', event.attendees.map(a => `${a.name} <${a.email}>`));
    console.log(`Calendar Event Title: ${event.title}`);
    console.log(`Calendar Event Start: ${event.startTime}`);
    console.log(`Calendar Event End: ${event.endTime}`);
    console.log(`Calendar Event Location: ${event.location}`);
    console.log(`Calendar Event URL: ${event.url || "Not available"}`);
    console.log(`==== EMAIL DEBUG INFO END ====`);

    // Send individual emails to each attendee
    const emailPromises = attendeeEmails.map(async (recipientEmail) => {
      try {
        // Email details
        const emailSubject = `Meeting Invitation: ${event.title} (${event.startTime.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} at ${event.startTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} IST)`;
        
        // HTML email content
        const htmlContent = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2 style="color: #1c64f2;">Meeting Invitation: ${event.title}</h2>
  
  <!-- Time information with IST timezone -->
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
  
  <p><strong>Location:</strong> ${event.location}</p>
  
  <div style="margin: 20px 0; padding: 15px; background-color: #f0f7ff; border-left: 4px solid #1c64f2; border-radius: 4px;">
    <h3 style="margin-top: 0;">Description</h3>
    <p style="white-space: pre-line;">${event.description}</p>
  </div>
  
  <!-- Actions section with improved styling -->
  <div style="margin: 25px 0;">
    <!-- Main action button -->
    <a href="${event.url || "#"}" 
       style="display: block; background-color: #1c64f2; color: white; padding: 14px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; text-align: center; font-size: 16px; margin-bottom: 20px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
      <img src="https://img.icons8.com/fluency/48/000000/video-call.png" alt="Join" style="vertical-align: middle; height: 24px; margin-right: 8px;">
      Join Meeting
    </a>
    
    <!-- Calendar actions section with heading -->
    <div style="margin: 25px 0 15px 0;">
      <h3 style="color: #4b5563; font-size: 16px; margin-bottom: 15px; text-align: center;">Add this meeting to your calendar</h3>
      
      <!-- Calendar buttons - Mobile friendly layout -->
      <div style="text-align: center;">
        <!-- Google Calendar button -->
        <a href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&dates=${encodeURIComponent(formatDateForGoogleCalendar(event.startTime))}/${encodeURIComponent(formatDateForGoogleCalendar(event.endTime))}&details=${encodeURIComponent(event.description)}&location=${encodeURIComponent(event.location)}&sprop=&sprop=name:" 
           target="_blank" rel="noopener noreferrer"
           style="display: inline-block; background-color: #ffffff; color: #333333; padding: 12px 20px; text-decoration: none; border-radius: 6px; font-weight: bold; text-align: center; border: 1px solid #dddddd; box-shadow: 0 2px 4px rgba(0,0,0,0.05); margin: 0 7px 15px 7px; min-width: 160px; max-width: 180px;">
          <img src="https://img.icons8.com/color/48/000000/google-calendar--v2.png" alt="Google Calendar" style="height: 24px; display: block; margin: 0 auto 8px auto;">
          Google Calendar
        </a>
        
        <!-- Outlook button -->
        <a href="https://outlook.office.com/calendar/0/deeplink/compose?subject=${encodeURIComponent(event.title)}&body=${encodeURIComponent(event.description)}&startdt=${encodeURIComponent(event.startTime.toISOString())}&enddt=${encodeURIComponent(event.endTime.toISOString())}&location=${encodeURIComponent(event.location)}&path=%2Fcalendar%2Faction%2Fcompose&rru=addevent"
           target="_blank" rel="noopener noreferrer"
           style="display: inline-block; background-color: #ffffff; color: #333333; padding: 12px 20px; text-decoration: none; border-radius: 6px; font-weight: bold; text-align: center; border: 1px solid #dddddd; box-shadow: 0 2px 4px rgba(0,0,0,0.05); margin: 0 7px 15px 7px; min-width: 160px; max-width: 180px;">
          <img src="https://img.icons8.com/color/48/000000/microsoft-outlook-2019--v2.png" alt="Outlook" style="height: 24px; display: block; margin: 0 auto 8px auto;">
          Outlook
        </a>
      </div>
    </div>
  </div>
  
  <!-- Info box about ICS attachment -->
  <div style="margin: 30px 0; padding: 15px; background-color: #f0f7ff; border-radius: 6px; border-left: 4px solid #1c64f2;">
    <p style="margin: 0; font-size: 14px;">
      <strong>💡 Tip:</strong> Can't click the buttons above? We've attached a calendar file (.ics) to this email that you can open with any calendar application.
    </p>
  </div>
  
  <p style="color: #666; font-size: 12px; margin-top: 30px;">
    This invitation has been sent from the Learning Management System.<br>
    Please mark this sender as safe to ensure you receive future communications.
  </p>
  
  <!-- Anti-spam measures: Hidden content that helps with email client categorization -->
  <div style="display: none; max-height: 0px; overflow: hidden;">
    <!-- Keywords that help email clients categorize as important/primary -->
    Meeting invitation calendar event important schedule appointment
  </div>
</div>`;

        // Plain text version
        const textContent = `
====== MEETING INVITATION: ${event.title} ======

Date: ${event.startTime.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
Time: ${event.startTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} - ${event.endTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} (IST)
Location: ${event.location}

----- DESCRIPTION -----
${event.description}

----- JOIN INFORMATION -----
Join URL: ${event.url || "Not available"}

----- CALENDAR OPTIONS -----
* To add to Google Calendar: Open the attached .ics file or click the Google Calendar button in the HTML version of this email
* To add to Outlook: Open the attached .ics file or click the Outlook button in the HTML version of this email
* For other calendar apps: Open the attached .ics file with your preferred calendar application

NOTE: This invitation has been sent from the Learning Management System. Please mark this sender as safe to ensure you receive future communications.`;

        // Ensure METHOD:REQUEST is in the calendar content
        const finalIcalContent = icalContent.includes('METHOD:REQUEST') 
          ? icalContent 
          : icalContent.replace('BEGIN:VCALENDAR', 'BEGIN:VCALENDAR\r\nMETHOD:REQUEST');

        // Headers for email
        const headers: Record<string, string> = {
          'X-Priority': '1',
          'X-MSMail-Priority': 'High',
          'Importance': 'High',
          'X-Mailer': 'Learning Management System',
          'X-Content-Type-Options': 'nosniff',
          'X-Auto-Response-Suppress': 'OOF, DR, RN, NRN, AutoReply',
        };

        // Send email using SendGrid
        return await sendEmail({
          to: recipientEmail,
          from: {
            name: event.organizer.name || 'A3CEND Learning Portal',
            address: process.env.GMAIL_USER || 'noreply@a3cend.com',
          },
          subject: emailSubject,
          text: textContent,
          html: htmlContent,
          headers: headers,
          attachments: [
            {
              filename: 'meeting.ics',
              content: Buffer.from(finalIcalContent),
              contentType: 'text/calendar; method=REQUEST'
            }
          ]
        });
      } catch (emailError) {
        console.error(`Error sending calendar invite to ${recipientEmail}:`, emailError);
        return false;
      }
    });

    // Wait for all emails to be sent
    const emailResults = await Promise.all(emailPromises);
    const successCount = emailResults.filter(result => result).length;
    const failureCount = emailResults.length - successCount;

    console.log(`Successfully sent ${successCount} of ${emailResults.length} calendar invites`);
    
    if (successCount > 0) {
      return {
        success: true,
        message: `Meeting created and calendar invites sent successfully to ${successCount} recipient(s)${failureCount > 0 ? ` (${failureCount} failed)` : ''}.`,
        details: {
          meetingUrl: meetingUrl,
          emailSent: true,
          invitesSent: successCount,
          invitesFailed: failureCount
        }
      };
    } else {
      return {
        success: true,
        message: "Meeting created but failed to send any email invitations. Meeting URL is available below.",
        details: {
          meetingUrl: meetingUrl,
          emailSent: false
        }
      };
    }
  } catch (error) {
    console.error("Error in calendar invite processing:", error);
    // Return success:true since we want to show the meeting URL even if emails failed
    return {
      success: true,
      message: "Meeting created but could not process calendar invites",
      details: {
        meetingUrl: event.url || "",
        error: (error as Error).message
      }
    };
  }
}