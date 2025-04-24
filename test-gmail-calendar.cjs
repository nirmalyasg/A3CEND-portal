/**
 * Test script for Gmail-compatible calendar invites
 * This script contains our improved Gmail-compatible calendar invite format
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

// Generate an RFC5545 compliant iCalendar file with proper format for Gmail
function generateGmailCompatibleICS() {
  const startTime = new Date();
  startTime.setHours(startTime.getHours() + 1); // Meeting starts in one hour
  
  const endTime = new Date(startTime);
  endTime.setHours(endTime.getHours() + 1); // Meeting lasts one hour
  
  // Format dates for iCalendar (YYYYMMDDTHHmmssZ)
  function formatDate(date) {
    return date.toISOString().replace(/[-:]/g, '').replace(/\.\d+/g, '');
  }
  
  // Create a unique ID for this event
  const uid = `lms-test-${Date.now()}@a3cend.com`;
  const now = formatDate(new Date());
  const start = formatDate(startTime);
  const end = formatDate(endTime);
  
  // Create iCalendar content with method parameter explicitly included
  return `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//A3cend Learning Management System//Calendar//EN
METHOD:REQUEST
CALSCALE:GREGORIAN
BEGIN:VEVENT
DTSTART:${start}
DTEND:${end}
DTSTAMP:${now}
ORGANIZER;CN=Test Organizer:mailto:test-organizer@example.com
UID:${uid}
ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE;CN=Test Attendee:mailto:test@example.com
CREATED:${now}
DESCRIPTION:This is a test calendar event with improved Gmail compatibility.
LAST-MODIFIED:${now}
LOCATION:Online Meeting
SEQUENCE:0
STATUS:CONFIRMED
SUMMARY:Gmail-Compatible Calendar Test
TRANSP:OPAQUE
END:VEVENT
END:VCALENDAR`;
}

// Test sending a Gmail-compatible calendar invite
async function testGmailCalendarInvite() {
  try {
    console.log("Generating Gmail-compatible calendar invite...");
    
    // Generate the iCalendar content
    const icalContent = generateGmailCompatibleICS();
    
    // Get event details for the email body
    const startTime = new Date();
    startTime.setHours(startTime.getHours() + 1);
    
    const endTime = new Date(startTime);
    endTime.setHours(endTime.getHours() + 1);
    
    // Create a well-formatted email message with special headers for calendar compatibility
    const message = {
      to: "test@example.com", // Replace with your email for testing
      from: {
        name: "Calendar Test Sender",
        email: process.env.EMAIL_FROM || "noreply@a3cend.com"
      },
      subject: "Gmail-Compatible Calendar Invite Test",
      text: "This is a test calendar invite to verify Gmail compatibility improvements.",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #0f766e;">Gmail-Compatible Calendar Test</h2>
          <p>This email tests our improved calendar invite implementation with Gmail compatibility.</p>
          
          <div style="background-color: #f0fdfa; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #0f766e;">
            <p style="margin-top: 0;"><strong>You're invited to a meeting.</strong></p>
            <p>This is a test calendar event with improved Gmail compatibility.</p>
          </div>
          
          <div style="background-color: #f8f9fa; padding: 15px; border-radius: 6px; margin: 15px 0;">
            <div style="margin-bottom: 10px;">
              <strong>Date:</strong> ${startTime.toLocaleDateString()}
            </div>
            <div>
              <strong>Time:</strong> ${startTime.toLocaleTimeString()} - ${endTime.toLocaleTimeString()}
            </div>
          </div>
          
          <p>If you received this email with a calendar attachment that is properly recognized by Gmail, it means our improvements are working.</p>
        </div>
      `,
      attachments: [
        {
          filename: 'invite.ics',
          content: Buffer.from(icalContent).toString('base64'),
          contentType: 'application/ics',
          disposition: 'attachment',
          contentId: 'calendar-invite'
        }
      ],
      headers: {
        'Content-Type': 'multipart/mixed; boundary="----=_Part_0"',
        'Content-class': 'urn:content-classes:calendarmessage',
        'X-Priority': '1',
        'X-MSMail-Priority': 'High',
        'Importance': 'High',
        'X-Mailer': 'Learning Management System',
        'X-Content-Type-Options': 'nosniff',
        'X-Auto-Response-Suppress': 'OOF, DR, RN, NRN, AutoReply',
        'X-MS-TNEF-Correlator': '',
        'X-MS-Exchange-Calendar-Series-Instance': 'Yes',
        'X-Calendar-Msg-Type': 'REQUEST'
      },
      customArgs: {
        "calendar-event-type": "INVITATION"
      },
      mail_settings: {
        bypass_list_management: {
          enable: true
        },
        sandbox_mode: {
          enable: false
        }
      }
    };
    
    console.log("Sending Gmail-compatible calendar invite...");
    await mailService.send(message);
    
    console.log("✅ Gmail-compatible calendar invite sent successfully!");
    
  } catch (error) {
    console.error("Error during test:", error);
    if (error.response) {
      console.error("SendGrid API error details:", error.response.body);
    }
  }
}

// Run the test
testGmailCalendarInvite();