/**
 * Test script to verify calendar mail delivery with mail_settings
 * This script directly uses the SendGrid module to send a test calendar invite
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

// Generate a simple iCalendar file for testing
function generateICalendar() {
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
  
  // Create simple iCalendar content manually
  const icalContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Learning Management System//Calendar//EN
CALSCALE:GREGORIAN
METHOD:REQUEST
BEGIN:VEVENT
DTSTART:${start}
DTEND:${end}
DTSTAMP:${formatDate(new Date())}
ORGANIZER;CN=Test Organizer:mailto:test-organizer@example.com
UID:test-event-${Date.now()}@lms.example.com
ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE;CN=Test Attendee:mailto:test@example.com
CREATED:${formatDate(new Date())}
DESCRIPTION:This is a test calendar event with mail_settings
LAST-MODIFIED:${formatDate(new Date())}
LOCATION:Online Meeting
SEQUENCE:0
STATUS:CONFIRMED
SUMMARY:Test Calendar Event
TRANSP:OPAQUE
END:VEVENT
END:VCALENDAR`;
  
  return icalContent;
}

async function testCalendarMailSettings() {
  try {
    console.log("Testing calendar invite with mail_settings...");
    
    const icalContent = generateICalendar();
    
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
      subject: "Test Calendar Invite With Mail Settings",
      text: "This is a test calendar invite to verify mail_settings bypass_list_management functionality.",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #0f766e;">Test Calendar Invite</h2>
          <p>This is a calendar invite sent with the following mail_settings:</p>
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
          <p>Meeting details:</p>
          <div style="background-color: #f0fdfa; padding: 15px; border-radius: 6px; margin: 15px 0;">
            <div><strong>Date:</strong> ${startTime.toLocaleDateString()}</div>
            <div><strong>Time:</strong> ${startTime.toLocaleTimeString()} - ${endTime.toLocaleTimeString()}</div>
            <div><strong>Location:</strong> Online Meeting</div>
          </div>
          <p>If you received this email with the calendar attachment, it means the settings are working correctly.</p>
        </div>
      `,
      attachments: [
        {
          filename: 'invite.ics',
          content: Buffer.from(icalContent).toString('base64'),
          contentType: 'text/calendar; method=REQUEST; component=VEVENT',
          disposition: 'attachment',
          contentId: 'calendar-invite'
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
        'X-Calendar-Msg-Type': 'REQUEST'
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
    
    console.log("Sending calendar invite with mail_settings...");
    await mailService.send(message);
    
    console.log("✅ Calendar invite sent successfully with mail_settings!");
    
  } catch (error) {
    console.error("Error during test:", error);
    if (error.response) {
      console.error("SendGrid API error details:", error.response.body);
    }
  }
}

testCalendarMailSettings();