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
  const calendar = ical();

  calendar.createEvent({
    start: event.startTime,
    end: event.endTime,
    summary: event.title,
    description: event.description,
    location: event.location,
    url: event.url,
    organizer: {
      name: event.organizer.name,
      email: event.organizer.email
    },
    attendees: event.attendees.map(attendee => ({
      name: attendee.name,
      email: attendee.email,
      rsvp: true,
      partstat: "NEEDS-ACTION",
      role: "REQ-PARTICIPANT"
    }))
  });

  return calendar.toString();
}

/**
 * Send calendar invitation via email
 */
export async function sendCalendarInvite(
  event: CalendarEvent
): Promise<{ success: boolean; message: string }> {
  try {
    // Generate iCalendar file
    const icalContent = generateICalendarEvent(event);

    // Configure email transport
    // For development, we'll use a test SMTP service
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.ethereal.email",
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });

    // Prepare email content
    const mailOptions = {
      from: `"${event.organizer.name}" <${event.organizer.email}>`,
      to: event.attendees.map(a => `"${a.name}" <${a.email}>`).join(", "),
      subject: event.title,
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

    // Send email with calendar invite
    await transporter.sendMail(mailOptions);

    return {
      success: true,
      message: "Calendar invites sent successfully"
    };
  } catch (error) {
    console.error("Error sending calendar invites:", error);
    return {
      success: false,
      message: "Failed to send calendar invites"
    };
  }
}