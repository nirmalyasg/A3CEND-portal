// Improved calendar cancellation functionality
// This contains the enhanced cancellation function to be copied into server/utils/calendar.ts

/**
 * Send a cancellation for a previously sent calendar invite using SendGrid
 * @param event The event details - same as the original event
 * @param reason Optional reason for cancellation
 * @param options Optional configuration for advanced calendar functionality
 */
export async function sendCalendarCancellation(
  event: CalendarEvent,
  reason: string = "The meeting has been cancelled",
  options: {
    forceUid?: string;
    sequenceNumber?: number;
    method?: 'CANCEL' | 'REQUEST';
  } = {}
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
    console.log(`Sequence: ${options?.sequenceNumber !== undefined ? options.sequenceNumber : '3 (default)'}`);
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
    
    // Create the event with cancellation-specific properties
    const calendarEvent = calendar.createEvent({
      start: event.startTime,
      end: event.endTime,
      summary: `[CANCELLED] ${event.title}`,
      description: `${event.description}\n\n[CANCELLED] ${reason}\n\nThis meeting has been cancelled.`,
      location: event.location || 'Online',
      url: event.url || undefined,
      timezone: 'Asia/Kolkata'
    });
    
    // Set the SAME UID for the event to ensure clients recognize it as an update to the original
    calendarEvent.uid(eventUid);
    
    // Set the event status to cancelled - critical for proper calendar integration
    calendarEvent.status('cancelled' as any);
    
    // Use a high sequence number (3+) to ensure it overrides previous invites
    const sequenceNumber = options?.sequenceNumber !== undefined ? options.sequenceNumber : 3;
    calendarEvent.sequence(sequenceNumber);
    
    // Add explicit cancellation properties for better compatibility with all calendar clients
    calendarEvent.x('X-MICROSOFT-CDO-BUSYSTATUS', 'FREE');
    calendarEvent.x('X-MICROSOFT-CDO-INTENDEDSTATUS', 'CANCELLED');
    calendarEvent.x('X-MICROSOFT-DISALLOW-COUNTER', 'TRUE');
    
    // Add additional compatibility properties
    calendarEvent.x('X-GOOGLE-CALENDAR-CONTENT-DISPLAY', 'CHIP');
    calendarEvent.x('X-GOOGLE-CALENDAR-CONTENT-ICON', 'CHIP'); 
    calendarEvent.x('X-MICROSOFT-CDO-IMPORTANCE', 'High');
    calendarEvent.x('X-CALENDARSERVER-ACCESS', 'PUBLIC');
    calendarEvent.x('X-MICROSOFT-CDO-APPT-SEQUENCE', sequenceNumber.toString());
    calendarEvent.x('X-GOOGLE-CALENDAR-STATUS', 'CANCELLED');
    
    // Add organizer - for cancellations, we use the A1 program as organizer consistently
    calendarEvent.organizer({
      name: "A1 - Leading at the Frontline",
      email: process.env.EMAIL_FROM || 'noreply@a3cend.com'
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
    const method = options?.method || 'CANCEL';
    
    // Make sure the METHOD parameter is in the correct position and format
    let icalContent = calendar.toString();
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
    
    // Create an array of all attendee emails from the event
    const attendeeEmails = event.attendees.map(attendee => attendee.email);
    
    // Always ensure all admin emails are included
    for (const adminEmail of ADMIN_EMAILS) {
      if (!attendeeEmails.includes(adminEmail)) {
        console.log(`Adding admin email: ${adminEmail}`);
        attendeeEmails.push(adminEmail);
      }
    }
    
    // Debug the attendee list before sending emails
    console.log(`Final cancellation email recipients: ${attendeeEmails.join(", ")}`);
    
    // Send individual emails to each attendee
    const emailPromises = attendeeEmails.map(async (recipientEmail) => {
      try {
        // Format a cancellation-specific subject line that will be recognized by email clients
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
    This cancellation has been sent from the A1 - Leading at the Frontline program.<br>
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

NOTE: This cancellation has been sent from the A1 - Leading at the Frontline program. Please mark this sender as safe to ensure you receive future communications.`;

        // Special headers required for proper calendar cancellation recognition
        const headers = {
          'X-Priority': '1',
          'X-MSMail-Priority': 'High',
          'Importance': 'High',
          'X-Mailer': 'Learning Management System',
          'X-Content-Type-Options': 'nosniff',
          'X-Auto-Response-Suppress': 'OOF, DR, RN, NRN, AutoReply',
          'Content-class': 'urn:content-classes:calendarmessage',
          'X-MS-Exchange-Calendar-Series-Instance': 'Yes',
          'X-Calendar-Msg-Type': 'CANCEL',
          'X-MS-Exchange-CalendarItemType': 'Meeting'
        };

        console.log(`Sending cancellation email to ${recipientEmail}...`);
        
        // Send email using SendGrid with improved parameters
        return await sendEmail({
          to: recipientEmail,
          from: {
            name: "A1 - Leading at the Frontline",
            email: process.env.EMAIL_FROM || 'noreply@a3cend.com',
          },
          subject: emailSubject,
          text: textContent,
          html: htmlContent,
          headers: headers,
          attachments: [
            {
              filename: 'meeting-cancellation.ics',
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