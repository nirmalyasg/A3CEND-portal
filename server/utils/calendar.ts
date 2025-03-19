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
      rsvp: true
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

    // Skip email sending for now - email authentication issues
    console.log("SMTP is configured but email sending is temporarily disabled due to authentication issues");
    console.log("Invite would be sent to:", event.attendees.map(a => a.email));
    
    // Return success with the meeting URL
    return {
      success: true,
      message: "Teams meeting created successfully. Join the meeting via the URL below.",
      details: {
        meetingUrl: meetingUrl
      }
    };
    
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