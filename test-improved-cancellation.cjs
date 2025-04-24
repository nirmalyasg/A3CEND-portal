// Test script for the improved calendar cancellation functionality
require('dotenv').config();
const fs = require('fs');

// First, let's import the necessary modules for testing
const path = require('path');
const { MailService } = require('@sendgrid/mail');

// Check if SendGrid API key is configured
if (!process.env.SENDGRID_API_KEY) {
  console.error("SENDGRID_API_KEY environment variable is not set. Please configure it.");
  process.exit(1);
}

// Initialize SendGrid
const mailService = new MailService();
mailService.setApiKey(process.env.SENDGRID_API_KEY);

async function sendEmail(params) {
  try {
    console.log(`Sending email to ${params.to} with subject "${params.subject}"`);
    await mailService.send({
      to: params.to,
      from: params.from,
      subject: params.subject,
      text: params.text,
      html: params.html,
      headers: params.headers,
      attachments: params.attachments,
      customArgs: params.customArgs,
      mail_settings: params.mail_settings
    });
    console.log(`Email sent successfully to ${params.to}`);
    return true;
  } catch (error) {
    console.error(`SendGrid email error:`, error.response?.body?.errors || error);
    return false;
  }
}

// Import ical-generator
const ical = require('ical-generator');
const crypto = require('crypto');

// Generate consistent event UID function (same as in calendar.ts)
function generateConsistentEventUid(event) {
  try {
    const baseTitle = event.title.replace(/^(?:UPDATED:|CANCELLED:|RESCHEDULED:|UPDATE:|CANCEL:|\[.*?\])\s*/i, "").trim();
    const attendeeEmails = event.attendees?.map(a => a.email).join('|') || '';
    const uniqueIdentifier = `meeting-${baseTitle.toLowerCase().replace(/\s+/g, '-')}-${attendeeEmails}-${event.organizer.email}`;
    
    const hash = crypto.createHash('md5').update(uniqueIdentifier).digest('hex').substring(0, 16);
    return `lms-event-${hash}@a3cend.com`;
  } catch (error) {
    console.error("Error generating calendar event UID:", error);
    const fallbackTimestamp = Date.now();
    const fallbackRandom = Math.random().toString(36).substring(2, 10);
    return `lms-event-fallback-${fallbackTimestamp}-${fallbackRandom}@a3cend.com`;
  }
}

// Calendar event definition
function createCalendarEvent(method) {
  return {
    title: "Test Coaching Session - Calendar Fix",
    description: "This is a test coaching session to verify calendar cancellation functionality",
    startTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
    endTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000), // 1 hour duration
    location: "Microsoft Teams Meeting",
    url: "https://teams.microsoft.com/l/meetup-join/test-meeting-url",
    organizer: {
      name: "A1 - Leading at the Frontline",
      email: process.env.EMAIL_FROM || "noreply@a3cend.com"
    },
    attendees: [
      {
        name: "Test Attendee",
        email: "nirmalya@smartgenlearn.com" // Use a real email that can be checked
      },
      {
        name: "Test Coach",
        email: "nirmalya.sengupta@a3cend.com" // Use a real coach email
      }
    ]
  };
}

// Function to generate the calendar file
function generateICalendarEvent(event, options = {}) {
  try {
    // Create calendar with simple config
    const calendar = ical({ name: 'Learning Management System Calendar' });
    
    // Explicitly set timezone to IST (Asia/Kolkata)
    calendar.timezone('Asia/Kolkata');
    
    const calendarEvent = calendar.createEvent({
      start: event.startTime,
      end: event.endTime,
      summary: event.title,
      description: event.description,
      location: event.location || 'Online',
      url: event.url || undefined,
      timezone: 'Asia/Kolkata'
    });
    
    // Generate UID based on event details, or use the provided one
    const eventUid = options?.forceUid || generateConsistentEventUid(event);
    calendarEvent.uid(eventUid);
    
    // Set sequence number
    const sequenceNumber = options?.sequenceNumber !== undefined ? options.sequenceNumber : 0;
    calendarEvent.sequence(sequenceNumber);
    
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
    
    // Get the calendar content
    const method = options?.method || 'REQUEST';
    let icalContent = calendar.toString();
    
    // Add METHOD parameter
    icalContent = icalContent.replace(
      'BEGIN:VCALENDAR', 
      `BEGIN:VCALENDAR\r\nMETHOD:${method}`
    );
    
    return icalContent;
  } catch (error) {
    console.error("Error generating iCalendar event:", error);
    return null;
  }
}

// The improved cancellation function (simplified version)
async function sendCalendarCancellation(event, reason = "The meeting has been cancelled") {
  try {
    console.log(`Testing calendar cancellation for: ${event.title}`);
    
    // Generate an ICS file with METHOD:CANCEL
    const calendar = ical({ name: 'Learning Management System Calendar' });
    calendar.timezone('Asia/Kolkata');
    
    // Get a consistent UID
    const eventUid = generateConsistentEventUid(event);
    
    // Create the cancellation event
    const calendarEvent = calendar.createEvent({
      start: event.startTime,
      end: event.endTime,
      summary: `[CANCELLED] ${event.title}`,
      description: `${event.description}\n\n[CANCELLED] ${reason}`,
      location: event.location || 'Online',
      url: event.url || undefined,
      timezone: 'Asia/Kolkata'
    });
    
    // Set the required cancellation properties
    calendarEvent.uid(eventUid);
    calendarEvent.status('cancelled');
    calendarEvent.sequence(3); // Higher sequence number for cancellations
    
    // Add standard properties
    calendarEvent.x('X-MICROSOFT-CDO-BUSYSTATUS', 'FREE');
    calendarEvent.x('X-MICROSOFT-CDO-INTENDEDSTATUS', 'CANCELLED');
    calendarEvent.x('X-MICROSOFT-DISALLOW-COUNTER', 'TRUE');
    
    // Add organizer and attendees
    calendarEvent.organizer({
      name: event.organizer.name,
      email: event.organizer.email
    });
    
    calendarEvent.attendees(event.attendees.map(attendee => ({
      name: attendee.name,
      email: attendee.email,
      role: 'req-participant',
      rsvp: true,
      status: 'declined',
      type: 'individual'
    })));
    
    // Get the ical content with METHOD:CANCEL
    let icalContent = calendar.toString();
    icalContent = icalContent.replace(
      'BEGIN:VCALENDAR', 
      `BEGIN:VCALENDAR\r\nMETHOD:CANCEL`
    );
    
    // Define admin emails to include
    const ADMIN_EMAILS = [
      'nirmalya@smartgenlearn.com',
      'nirmalya.sengupta@a3cend.com',
      'riya.singh@a3cend.com'
    ];
    
    // Get all attendee emails plus admins
    const attendeeEmails = [...new Set([
      ...event.attendees.map(attendee => attendee.email),
      ...ADMIN_EMAILS
    ])];
    
    console.log(`Sending cancellation to: ${attendeeEmails.join(", ")}`);
    
    // Send individual emails to each recipient
    const emailPromises = attendeeEmails.map(async (recipientEmail) => {
      try {
        // Email subject and content
        const emailSubject = `Cancellation: ${event.title} (${event.startTime.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} at ${event.startTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} IST)`;
        
        // HTML content
        const htmlContent = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2 style="color: #dc2626;">Meeting Cancelled: ${event.title}</h2>
  
  <div style="background-color: #fee2e2; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #dc2626;">
    <p style="margin: 0; font-size: 16px; color: #dc2626;"><strong>This meeting has been cancelled.</strong></p>
    <p style="margin-top: 10px;"><strong>Reason:</strong> ${reason}</p>
  </div>
  
  <div style="background-color: #f8f9fa; padding: 15px; border-radius: 6px; margin: 15px 0;">
    <div>
      <strong>Original Date:</strong> ${event.startTime.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
    </div>
    <div>
      <strong>Original Time:</strong> ${event.startTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} - ${event.endTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} (IST)
    </div>
  </div>
  
  <p style="color: #666; font-size: 12px; margin-top: 30px;">
    This cancellation has been sent from the A1 - Leading at the Frontline program.<br>
    Please mark this sender as safe to ensure you receive future communications.
  </p>
</div>`;

        // Plain text content
        const textContent = `
====== MEETING CANCELLATION: ${event.title} ======

This is to inform you that the following meeting has been cancelled:

Date: ${event.startTime.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
Time: ${event.startTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} - ${event.endTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} (IST)
Location: ${event.location}

Reason for cancellation: ${reason}

NOTE: This cancellation has been sent from the A1 - Leading at the Frontline program. Please mark this sender as safe to ensure you receive future communications.`;

        // Headers for calendar compatibility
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
        
        // Send the email with calendar attachment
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
          customArgs: {
            "calendar-event-type": "CANCELLED"
          },
          mail_settings: {
            bypass_list_management: {
              enable: true
            },
            sandbox_mode: {
              enable: false
            }
          }
        });
      } catch (error) {
        console.error(`Error sending cancellation to ${recipientEmail}:`, error);
        return false;
      }
    });
    
    // Wait for all emails and get results
    const results = await Promise.all(emailPromises);
    const successCount = results.filter(Boolean).length;
    
    console.log(`Successfully sent ${successCount} of ${results.length} calendar cancellations`);
    
    return {
      success: successCount > 0,
      message: `Calendar cancellation sent to ${successCount} recipient(s)`,
      details: {
        emailSent: successCount > 0,
        cancellationsSent: successCount,
        cancellationsFailed: results.length - successCount
      }
    };
  } catch (error) {
    console.error("Error in calendar cancellation:", error);
    return {
      success: false,
      message: "Error sending calendar cancellation",
      error: error.message
    };
  }
}

// Test function
async function testCalendarCancellation() {
  try {
    console.log("Starting calendar cancellation test...");
    
    // Create a test event
    const event = createCalendarEvent("CANCEL");
    console.log(`Created test event: ${event.title}`);
    
    // Test cancellation
    console.log("Testing cancellation functionality...");
    const result = await sendCalendarCancellation(event, "Test cancellation - please ignore");
    
    console.log("Cancellation result:", result);
    
    if (result.success) {
      console.log("✅ Calendar cancellation test completed successfully");
    } else {
      console.log("❌ Calendar cancellation test failed");
    }
    
    return result;
  } catch (error) {
    console.error("Error in calendar cancellation test:", error);
    return {
      success: false,
      message: "Test failed with error",
      error: error.message
    };
  }
}

// Run the test
testCalendarCancellation()
  .then(result => {
    console.log("Test completed. Final result:", result.success ? "SUCCESS" : "FAILURE");
    process.exit(result.success ? 0 : 1);
  })
  .catch(error => {
    console.error("Fatal error in test:", error);
    process.exit(1);
  });