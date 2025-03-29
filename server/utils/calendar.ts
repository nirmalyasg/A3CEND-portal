import ical from "ical-generator";
import nodemailer from "nodemailer";

export interface CalendarEvent {
  title: string;
  description: string;
  startTime: Date;
  endTime: Date;
  location: string;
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
      // Always use SMTP_USER for authentication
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
    console.log(`==== EMAIL DEBUG INFO START ====`);
    console.log(`Attempting to send calendar invites to: ${allAttendees}`);
    console.log(`FROM: "${event.organizer.name}" <${process.env.SMTP_USER}>`);
    console.log(`SMTP Config:`, {
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      user: process.env.SMTP_USER,
      passProvided: Boolean(process.env.SMTP_PASS)
    });
    
    // More detailed logging of attendees
    console.log('Calendar attendees details:', event.attendees.map(a => `${a.name} <${a.email}>`));
    console.log(`Calendar Event Title: ${event.title}`);
    console.log(`Calendar Event Start: ${event.startTime}`);
    console.log(`Calendar Event End: ${event.endTime}`);
    console.log(`Calendar Event Location: ${event.location}`);
    console.log(`Calendar Event URL: ${event.url || "Not available"}`);
    console.log(`==== EMAIL DEBUG INFO END ====`);

    // Send email with calendar attachment
    try {
      // Use SMTP_USER as the actual sender, ensuring email is sent properly
      const mailOptions = {
        from: `"${event.organizer.name}" <${process.env.SMTP_USER}>`,
        to: allAttendees,
        subject: `Meeting Invitation: ${event.title}`,
        priority: "high" as const,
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

      // Add more detailed email options, including reply-to and read receipt
      const enhancedMailOptions = {
        ...mailOptions,
        replyTo: event.organizer.email, // Coach's email for replies
        headers: {
          'X-Priority': '1', // High priority
          'X-Mailer': 'Learning Management System',
          'Disposition-Notification-To': process.env.SMTP_USER // Request read receipt
        }
      };
      
      console.log("Sending email with following options:", {
        from: enhancedMailOptions.from,
        to: enhancedMailOptions.to,
        subject: enhancedMailOptions.subject,
        replyTo: enhancedMailOptions.replyTo,
        headers: enhancedMailOptions.headers,
        attachments: enhancedMailOptions.attachments ? enhancedMailOptions.attachments.map(a => ({
          filename: a.filename,
          contentType: a.contentType,
          contentLength: a.content ? (a.content as Buffer).length : 0
        })) : []
      });
      
      try {
        const info = await transporter.sendMail(enhancedMailOptions);
        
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
          message: "Calendar invite sent successfully",
          details: {
            meetingUrl: meetingUrl,
            emailSent: true,
            emailInfo: JSON.stringify(info)
          }
        };
      } catch (innerEmailError) {
        console.error("Failed to send email with nodemailer:", innerEmailError);
        
        // Additional diagnostics
        if (innerEmailError instanceof Error) {
          console.error("Error name:", innerEmailError.name);
          console.error("Error message:", innerEmailError.message);
          
          // Check for common SMTP errors
          if (innerEmailError.message.includes('ECONNREFUSED')) {
            console.error("Connection refused - SMTP server is not accepting connections");
          } else if (innerEmailError.message.includes('ETIMEDOUT')) {
            console.error("Connection timed out - SMTP server may be down or blocked");
          } else if (innerEmailError.message.includes('EAUTH')) {
            console.error("Authentication failed - check SMTP_USER and SMTP_PASS");
          } else if (innerEmailError.message.includes('certificate')) {
            console.error("SSL/TLS certificate issue - may need to set secure=false or configure tls options");
          }
        }
        
        throw innerEmailError; // Re-throw for proper error handling
      }

      // Return is handled inside the try/catch block above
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