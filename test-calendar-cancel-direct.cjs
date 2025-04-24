/**
 * Test script to verify calendar mail cancellation with mail_settings
 * This script directly uses the SendGrid module to send a test calendar cancellation
 */

require('dotenv').config();
const { MailService } = require('@sendgrid/mail');

// Initialize SendGrid mail service
if (!process.env.SENDGRID_API_KEY) {
  console.error("SENDGRID_API_KEY environment variable is required");
  process.exit(1);
}

const mailService = new MailService();
mailService.setApiKey(process.env.SENDGRID_API_KEY);

// Generate a simple cancelled iCalendar file for testing
function generateCancellationICalendar() {
  const startTime = new Date();
  startTime.setHours(startTime.getHours() + 1); // Meeting starts in one hour
  
  const endTime = new Date(startTime);
  endTime.setHours(endTime.getHours() + 1); // Meeting lasts one hour
  
  // Format dates for iCalendar (YYYYMMDDTHHmmssZ)
  function formatDate(date) {
    return date.toISOString().replace(/[-:]/g, '').replace(/\.\d+/g, '');
  }
  
  const start = formatDate(startTime);
  const end = formatDate(endTime);
  const uid = `test-event-${Date.now()}@lms.example.com`;
  
  // Create simple iCalendar cancellation content manually
  const icalContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Learning Management System//Calendar//EN
CALSCALE:GREGORIAN
METHOD:CANCEL
BEGIN:VEVENT
DTSTART:${start}
DTEND:${end}
DTSTAMP:${formatDate(new Date())}
ORGANIZER;CN=Test Organizer:mailto:test-organizer@example.com
UID:${uid}
ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE;CN=Test Attendee:mailto:test@example.com
CREATED:${formatDate(new Date())}
DESCRIPTION:This calendar event has been cancelled.
LAST-MODIFIED:${formatDate(new Date())}
LOCATION:Online Meeting
SEQUENCE:1
STATUS:CANCELLED
SUMMARY:Test Calendar Event (CANCELLED)
TRANSP:OPAQUE
END:VEVENT
END:VCALENDAR`;
  
  return icalContent;
}

async function testCalendarCancellationWithMailSettings() {
  try {
    console.log("Testing calendar cancellation with mail_settings...");
    
    const icalContent = generateCancellationICalendar();
    
    // Create test event for email subject and content
    const startTime = new Date();
    startTime.setHours(startTime.getHours() + 1);
    
    const endTime = new Date(startTime);
    endTime.setHours(endTime.getHours() + 1);
    
    // Create a test message with mail_settings
    const message = {
      to: "test@example.com", // Replace with your email for testing
      from: {
        name: "Test Calendar Sender",
        email: process.env.EMAIL_FROM || "noreply@a3cend.com"
      },
      subject: "CANCELLED: Test Calendar Event With Mail Settings",
      text: "This test calendar event has been cancelled. This email tests mail_settings bypass_list_management functionality.",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #dc2626;">Meeting Cancelled: Test Calendar Event</h2>
          
          <div style="background-color: #fee2e2; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #dc2626;">
            <p style="margin: 0; font-size: 16px; color: #dc2626;"><strong>This meeting has been cancelled.</strong></p>
            <p style="margin-top: 10px;"><strong>Reason:</strong> Test cancellation with mail_settings</p>
          </div>
          
          <p>This is a cancellation email sent with the following mail_settings:</p>
          <pre style="background-color: #f5f5f5; padding: 10px; border-radius: 4px;">
{
  "bypass_list_management": {
    "enable": true
  },
  "sandbox_mode": {
    "enable": false
  }
}
          </pre>
          
          <!-- Time information -->
          <div style="background-color: #f8f9fa; padding: 15px; border-radius: 6px; margin: 15px 0;">
            <div style="margin-bottom: 10px;">
              <strong>Original Date:</strong> ${startTime.toLocaleDateString()}
            </div>
            <div>
              <strong>Original Time:</strong> ${startTime.toLocaleTimeString()} - ${endTime.toLocaleTimeString()}
            </div>
          </div>
          
          <p>If you received this email with the calendar cancellation attachment, it means the settings are working correctly.</p>
        </div>
      `,
      attachments: [
        {
          filename: 'cancellation.ics',
          content: Buffer.from(icalContent).toString('base64'),
          contentType: 'text/calendar; method=CANCEL; component=VEVENT',
          disposition: 'attachment',
          contentId: 'calendar-cancellation'
        }
      ],
      headers: {
        'X-Priority': '1',
        'X-MSMail-Priority': 'High',
        'Importance': 'High',
        'X-Mailer': 'Learning Management System',
        'X-Content-Type-Options': 'nosniff',
        'X-Auto-Response-Suppress': 'OOF, DR, RN, NRN, AutoReply',
        'Content-class': 'urn:content-classes:calendarmessage',
        'X-MS-TNEF-Correlator': '',
        'X-MS-Exchange-Calendar-Series-Instance': 'Yes',
        'X-Calendar-Msg-Type': 'CANCEL'
      },
      mail_settings: {
        bypass_list_management: {
          enable: true // Bypass unsubscribe/spam lists for important calendar emails
        },
        sandbox_mode: {
          enable: false // Make sure we're sending real emails, not testing
        }
      }
    };
    
    console.log("Sending calendar cancellation with mail_settings...");
    await mailService.send(message);
    
    console.log("✅ Calendar cancellation sent successfully with mail_settings!");
    
  } catch (error) {
    console.error("Error during test:", error);
    if (error.response) {
      console.error("SendGrid API error details:", error.response.body);
    }
  }
}

testCalendarCancellationWithMailSettings();