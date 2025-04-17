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
      description: `${event.description}\n\nJoin URL: ${event.url || 'No meeting link provided'}`,
      location: event.location,
      url: event.url
    });
    
    // Set a unique ID for the event
    calendarEvent.uid(`lms-meeting-${Date.now()}@lms.example.com`);
    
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
        description: `${event.description}\n\nJoin URL: ${event.url || ''}`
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
UID:lms-meeting-${Date.now()}@lms.example.com
DTSTAMP:${new Date().toISOString().replace(/[-:.]/g, '')}
DTSTART:${event.startTime.toISOString().replace(/[-:.]/g, '')}
DTEND:${event.endTime.toISOString().replace(/[-:.]/g, '')}
SUMMARY:${event.title}
DESCRIPTION:${event.description.replace(/\n/g, '\\n')}\\n\\nJoin URL: ${event.url || 'Not available'}
LOCATION:${event.location || 'Online'}
ORGANIZER;CN=${event.organizer.name}:mailto:${event.organizer.email}
${event.attendees.map(a => `ATTENDEE;RSVP=TRUE;CN=${a.name}:mailto:${a.email}`).join('\n')}
END:VEVENT
END:VCALENDAR`;
    }
  }
}

/**
 * Send calendar invitation via email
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

    // Verify SMTP configuration
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.warn("Missing SMTP configuration. Calendar invite will be created but emails won't be sent.");
      console.log("SMTP Configuration missing:", {
        host: process.env.SMTP_HOST ? "Set" : "Missing",
        user: process.env.SMTP_USER ? "Set" : "Missing",
        pass: process.env.SMTP_PASS ? "Set" : "Missing"
      });
      return {
        success: true, 
        message: "Teams meeting created but emails could not be sent due to missing SMTP configuration.",
        details: {
          meetingUrl: meetingUrl
        }
      };
    }

    // Create transport with retries
    let transporter;
    try {
      // Always use SMTP_USER for authentication
      // Using Gmail as primary and preferred email service
      console.log("Initializing Gmail SMTP transporter:", {
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        auth: {
          user: process.env.GMAIL_USER,
          // Password not logged for security
          passProvided: Boolean(process.env.GMAIL_APP_PASSWORD)
        }
      });

      transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 587,
        secure: false, // true for 465, false for other ports
        auth: {
          user: process.env.GMAIL_USER,
          pass: process.env.GMAIL_APP_PASSWORD // Using app password for Gmail
        },
        // Increase timeouts to handle slow connections
        connectionTimeout: 10000, // 10 seconds
        greetingTimeout: 10000,
        // Add TLS options
        tls: {
          rejectUnauthorized: true // Verify certificates for Gmail
        }
      });
    } catch (transportError) {
      console.error("Error creating SMTP transport:", transportError);
      return {
        success: true,
        message: "Teams meeting created but email transport could not be initialized.",
        details: {
          meetingUrl: meetingUrl,
          error: (transportError as Error).message
        }
      };
    }

    // Verify SMTP connection
    try {
      await transporter.verify();
      console.log("SMTP connection verified successfully");
    } catch (verifyError) {
      console.error("SMTP verification failed:", verifyError);
      return {
        success: true,
        message: "Teams meeting created but SMTP verification failed. Please check your email configuration.",
        details: {
          meetingUrl: meetingUrl,
          error: (verifyError as Error).message
        }
      };
    }

    // FIXED: Use only the specified recipient emails regardless of attendees
    // These fixed recipients will receive the email invites
    const fixedRecipients = [
      'nirmalya@smartgenlearn.com',
      'nirmalya.sengupta@a3cend.com',
      'academy@chryselys.com'
    ].filter(email => Boolean(email)); // Filter out any undefined/empty values
    
    // Original attendees are preserved in the calendar event itself
    const allAttendees = event.attendees.map(a => a.email).join(", ");
    
    console.log(`==== EMAIL DEBUG INFO START ====`);
    console.log(`Calendar has ${event.attendees.length} attendees: ${allAttendees}`);
    console.log(`But sending calendar invites ONLY to fixed recipients: ${fixedRecipients.join(", ")}`);
    console.log(`FROM: "${event.organizer.name}" <${process.env.GMAIL_USER}>"` );
    console.log(`Gmail SMTP Config:`, {
      host: 'smtp.gmail.com',
      port: 587,
      user: process.env.GMAIL_USER,
      passProvided: Boolean(process.env.GMAIL_APP_PASSWORD)
    });
    
    // More detailed logging of attendees
    console.log('Calendar attendees details (for iCal file only):', event.attendees.map(a => `${a.name} <${a.email}>`));
    console.log(`Calendar Event Title: ${event.title}`);
    console.log(`Calendar Event Start: ${event.startTime}`);
    console.log(`Calendar Event End: ${event.endTime}`);
    console.log(`Calendar Event Location: ${event.location}`);
    console.log(`Calendar Event URL: ${event.url || "Not available"}`);
    console.log(`==== EMAIL DEBUG INFO END ====`);

    // Send email with calendar attachment
    try {
      // Use GMAIL_USER as the sender address (for Gmail authentication)
      const mailOptions = {
        from: `"${event.organizer.name}" <${process.env.GMAIL_USER}>`,
        replyTo: event.organizer.email,
        to: fixedRecipients.join(", "), // FIXED: Send only to the fixed recipients
        subject: `Meeting Invitation: ${event.title}`,
        priority: "high" as const,
        headers: {
          // Add headers to improve deliverability
          'X-Priority': '1',
          'X-MSMail-Priority': 'High',
          'Importance': 'High',
          // Helps identify this as a legitimate invite
          'X-Mailer': 'Learning Management System',
          'X-Content-Type-Options': 'nosniff',
          // Reduce spam score
          'X-Auto-Response-Suppress': 'OOF, DR, RN, NRN, AutoReply',
        },
        text: `
You are invited to a meeting: ${event.title}

Time: ${event.startTime.toLocaleString()} - ${event.endTime.toLocaleString()}
Location: ${event.location}

Description:
${event.description}

Join URL: ${event.url || "Not available"}

This invitation has been sent from the Learning Management System.
        `,
        html: `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2 style="color: #1c64f2;">Meeting Invitation: ${event.title}</h2>
  <p><strong>Time:</strong> ${event.startTime.toLocaleString()} - ${event.endTime.toLocaleString()}</p>
  <p><strong>Location:</strong> ${event.location}</p>
  
  <div style="margin: 20px 0; padding: 15px; background-color: #f0f7ff; border-left: 4px solid #1c64f2; border-radius: 4px;">
    <h3 style="margin-top: 0;">Description</h3>
    <p style="white-space: pre-line;">${event.description}</p>
  </div>
  
  <div style="display: flex; flex-direction: column; gap: 10px; margin: 25px 0;">
    <a href="${event.url || "#"}" style="display: inline-block; background-color: #1c64f2; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold; text-align: center;">
      Join Meeting
    </a>
    
    <a href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&dates=${encodeURIComponent(formatDateForGoogleCalendar(event.startTime))}/${encodeURIComponent(formatDateForGoogleCalendar(event.endTime))}&details=${encodeURIComponent(event.description)}&location=${encodeURIComponent(event.location)}&sprop=&sprop=name:" 
       target="_blank" rel="noopener noreferrer"
       style="display: inline-block; background-color: #34A853; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold; text-align: center; margin-top: 10px;">
      Add to Google Calendar
    </a>
    
    <a href="https://outlook.office.com/calendar/0/deeplink/compose?subject=${encodeURIComponent(event.title)}&body=${encodeURIComponent(event.description)}&startdt=${encodeURIComponent(event.startTime.toISOString())}&enddt=${encodeURIComponent(event.endTime.toISOString())}&location=${encodeURIComponent(event.location)}&path=%2Fcalendar%2Faction%2Fcompose&rru=addevent"
       target="_blank" rel="noopener noreferrer"
       style="display: inline-block; background-color: #0078D4; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold; text-align: center; margin-top: 10px;">
      Add to Outlook
    </a>
  </div>
  
  <div style="margin: 30px 0; padding: 15px; background-color: #f8f9fa; border-radius: 4px;">
    <p style="margin-top: 0;"><strong>Can't click the buttons above?</strong> Open the attached calendar file (.ics) with your calendar application.</p>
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
</div>
        `,
        attachments: [
          {
            filename: 'meeting.ics',
            content: Buffer.from(
              // Ensure METHOD:REQUEST is in the calendar content
              icalContent.includes('METHOD:REQUEST') 
                ? icalContent 
                : icalContent.replace('BEGIN:VCALENDAR', 'BEGIN:VCALENDAR\r\nMETHOD:REQUEST')
            ),
            contentType: 'text/calendar; method=REQUEST'
          }
        ]
      };

      const info = await transporter.sendMail(mailOptions);
      
      // Log but avoid direct property access in case info structure changes
      console.log("==== EMAIL SENT SUCCESSFULLY ====");
      console.log("Calendar invite email details:", JSON.stringify({
        messageId: info.messageId,
        accepted: info.accepted,
        rejected: info.rejected,
        response: info.response,
        envelope: info.envelope
      }, null, 2));

      return {
        success: true,
        message: "Teams meeting created and calendar invites sent successfully.",
        details: {
          meetingUrl: meetingUrl,
          emailSent: true,
          emailInfo: JSON.stringify(info)
        }
      };
    } catch (emailError) {
      console.error("Error sending calendar invite email:", emailError);
      
      // Return success since we still have the meeting URL
      return {
        success: true,
        message: "Teams meeting created but failed to send email invitations. Meeting URL is available below.",
        details: {
          meetingUrl: meetingUrl,
          emailError: (emailError as Error).message
        }
      };
    }
  } catch (error) {
    console.error("Error in calendar invite processing:", error);
    // Return success:true since we want to show the meeting URL even if emails failed
    return {
      success: true,
      message: "Teams meeting created but could not process calendar invites",
      details: {
        meetingUrl: event.url || "",
        error: (error as Error).message
      }
    };
  }
}