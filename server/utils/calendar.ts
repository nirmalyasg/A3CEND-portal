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
  
  // Add attendees
  for (const attendee of event.attendees) {
    calendarEvent.createAttendee({
      name: attendee.name,
      email: attendee.email,
      rsvp: true,
      status: 'NEEDS-ACTION',
      role: 'REQ-PARTICIPANT'
    });
  }
  
  return calendar.toString();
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

    // Verify SMTP configuration
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.warn("Missing SMTP configuration. Calendar invite will be created but emails won't be sent.");
      return {
        success: true, 
        message: "Teams meeting created but emails could not be sent due to missing SMTP configuration.",
        details: {
          meetingUrl: event.url
        }
      };
    }

    // Log SMTP configuration (without revealing passwords)
    console.log("SMTP Configuration:", {
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT || "587",
      user: process.env.SMTP_USER?.substring(0, 3) + "..." + (process.env.SMTP_USER?.split("@")[1] || ""),
      secure: false
    });

    // Configure email transport - specifically optimized for Office 365
    const transporter = nodemailer.createTransport({
      service: 'Office365',
      host: 'smtp.office365.com',
      port: 587,
      secure: false,
      requireTLS: true,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      },
      tls: {
        ciphers: 'SSLv3',
        rejectUnauthorized: false
      },
      debug: true // Enable debug output for troubleshooting
    });
    
    // Verify transporter
    try {
      await transporter.verify();
      console.log("SMTP connection verified successfully");
    } catch (verifyError) {
      console.error("SMTP verification failed:", verifyError);
      return {
        success: true,
        message: "Teams meeting created but SMTP server connection failed. Calendar invites not sent.",
        details: {
          meetingUrl: event.url,
          smtpError: (verifyError as Error).message
        }
      };
    }

    // Format the from address properly
    const fromEmail = process.env.SMTP_USER;
    const fromName = event.organizer.name || "Learning Management System";
    
    // Prepare email content
    const mailOptions = {
      from: `"${fromName}" <${fromEmail}>`,
      to: event.attendees.map(a => `"${a.name}" <${a.email}>`).join(", "),
      subject: `Meeting Invitation: ${event.title}`,
      text: `
You are invited to: ${event.title}

${event.description}

When: ${event.startTime.toLocaleString()} - ${event.endTime.toLocaleString()}
Where: ${event.location}
${event.url ? `\nJoin URL: ${event.url}` : ""}

Please respond to this invitation to confirm your attendance.
`,
      icalEvent: {
        filename: "invite.ics",
        method: "REQUEST",
        content: icalContent
      }
    };

    // Log the recipients
    console.log("Sending calendar invites to:", event.attendees.map(a => a.email));

    // Send email with calendar invite
    const info = await transporter.sendMail(mailOptions);
    console.log("Calendar invites sent successfully:", info.messageId);

    return {
      success: true,
      message: "Teams meeting created and calendar invites sent successfully",
      details: {
        meetingUrl: event.url,
        messageId: info.messageId
      }
    };
  } catch (error) {
    console.error("Error sending calendar invites:", error);
    // Return success:true since the meeting was created even if emails failed
    return {
      success: true,
      message: "Teams meeting created but failed to send calendar invites via email",
      details: {
        meetingUrl: event.url,
        error: (error as Error).message
      }
    };
  }
}