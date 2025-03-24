import ical from "ical-generator";
import nodemailer from "nodemailer";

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
    const calendar = ical({ name: 'Learning Management System Calendar' });
    const calendarEvent = calendar.createEvent({
      start: event.startTime,
      end: event.endTime,
      summary: event.title,
      description: event.description,
      location: event.location,
      url: event.url
    });
    
    // Add organizer
    calendarEvent.organizer({
      name: event.organizer.name,
      email: event.organizer.email
    });
    
    // Add attendees with error handling for each attendee
    for (const attendee of event.attendees) {
      try {
        calendarEvent.createAttendee({
          name: attendee.name,
          email: attendee.email,
          rsvp: true
        });
      } catch (attendeeError) {
        console.warn(`Could not add attendee ${attendee.email} to calendar event:`, attendeeError);
        // Continue processing other attendees
      }
    }
    
    return calendar.toString();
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
      
      return fallbackCalendar.toString();
    } catch (fallbackError) {
      console.error("Fallback calendar generation also failed:", fallbackError);
      return "BEGIN:VCALENDAR\nVERSION:2.0\nCALSCALE:GREGORIAN\nEND:VCALENDAR";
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
    // Generate iCalendar file
    const icalContent = generateICalendarEvent(event);

    // Always return the meeting URL even if email sending fails
    const meetingUrl = event.url || "";

    // Verify SMTP configuration
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.warn("Missing SMTP configuration. Calendar invite will be created but emails won't be sent.");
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
      console.log("Initializing SMTP transporter with:", {
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || "587"),
        secure: parseInt(process.env.SMTP_PORT || "587") === 465,
        auth: {
          user: process.env.SMTP_USER,
          // Password not logged for security
          passProvided: Boolean(process.env.SMTP_PASS)
        }
      });

      transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || "587"),
        secure: parseInt(process.env.SMTP_PORT || "587") === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        },
        // Increase timeouts to handle slow connections
        connectionTimeout: 10000, // 10 seconds
        greetingTimeout: 10000,
        // Add TLS options
        tls: {
          // Do not fail on invalid certificates
          rejectUnauthorized: false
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

    // Get all attendee emails as a comma-separated list for To field
    const allAttendees = event.attendees.map(a => a.email).join(", ");
    console.log(`Sending calendar invites to: ${allAttendees}`);
    
    // More detailed logging of attendees
    console.log('Calendar attendees details:', event.attendees.map(a => `${a.name} <${a.email}>`));

    // Send email with calendar attachment
    try {
      const mailOptions = {
        from: `"${event.organizer.name}" <${event.organizer.email}>`,
        to: allAttendees,
        subject: `Meeting Invitation: ${event.title}`,
        priority: 'high',  // Mark as high priority
        headers: {
          'X-Priority': '1',  // High priority in various email clients
          'X-MSMail-Priority': 'High',
          'Importance': 'High',
          'X-Unsent': '1',  // Forces some clients to show as a calendar invite
          'X-PM-Message-Id': `cal-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`  // Unique ID to prevent threading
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
  
  <div style="margin: 20px 0;">
    <a href="${event.url || "#"}" style="display: inline-block; background-color: #1c64f2; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; font-weight: bold;">
      Join Meeting
    </a>
  </div>
  
  <p style="color: #666; font-size: 12px; margin-top: 30px;">
    This invitation has been sent from the Learning Management System.<br>
    Please open the attached calendar file to add this meeting to your calendar.
  </p>

  <!-- Additional information to help prevent spam filtering -->
  <div style="display:none">
    Calendar invitation - Meeting ID: ${Math.random().toString(36).substring(2, 10)}-${Date.now()}
  </div>
</div>
        `,
        icalEvent: {
          filename: 'invitation.ics',
          method: 'REQUEST',
          content: icalContent
        },
        attachments: [
          // Include the iCalendar file as a separate attachment as well
          {
            filename: 'calendar-invite.ics',
            content: icalContent,
            contentType: 'text/calendar'
          }
        ]
      };

      const info = await transporter.sendMail(mailOptions);
      console.log("Calendar invite email sent successfully:", info.messageId);

      return {
        success: true,
        message: "Teams meeting created and calendar invites sent successfully.",
        details: {
          meetingUrl: meetingUrl,
          emailSent: true,
          messageId: info.messageId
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