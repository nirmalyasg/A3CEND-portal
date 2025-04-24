/**
 * Simple test script for SendGrid calendar emails
 * Tests only the calendar email functionality
 */

import 'dotenv/config';
import { MailService } from '@sendgrid/mail';

// Set up SendGrid with API key
const mailService = new MailService();
mailService.setApiKey(process.env.SENDGRID_API_KEY);

// Create a calendar event in iCalendar format
function generateCalendarEvent() {
  const now = new Date();
  const startTime = new Date(now.getTime() + 30 * 60000); // 30 minutes from now
  const endTime = new Date(startTime.getTime() + 60 * 60000); // 1 hour duration
  
  // Format dates for iCalendar
  const formatDate = (date) => {
    return date.toISOString().replace(/[-:]/g, '').replace(/\.\d+/g, '');
  };
  
  // Create unique identifier for event
  const uid = `test-event-${Date.now()}@a3cend.com`;
  
  // Generate iCalendar content
  const icalContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//A3CEND Learning Management System//EN
CALSCALE:GREGORIAN
METHOD:REQUEST
BEGIN:VEVENT
UID:${uid}
SUMMARY:Test Calendar Invite from SendGrid - ${startTime.toISOString()}
DTSTART:${formatDate(startTime)}
DTEND:${formatDate(endTime)}
DTSTAMP:${formatDate(now)}
LOCATION:https://test-meeting.a3cend.com/test
DESCRIPTION:This is a test calendar invite to verify SendGrid email delivery with calendar attachments.
ORGANIZER;CN=Test System:mailto:noreply@a3cend.com
ATTENDEE;ROLE=REQ-PARTICIPANT;CN=Test User:mailto:nirmalya@smartgenlearn.com
STATUS:CONFIRMED
SEQUENCE:0
TRANSP:OPAQUE
END:VEVENT
END:VCALENDAR`;

  return {
    icalContent,
    startTime,
    endTime,
    uid
  };
}

// Send email with calendar attachment
async function sendCalendarEmail() {
  try {
    console.log("\n=== TESTING SENDGRID CALENDAR EMAIL ===");
    
    // Check if SendGrid API key is configured
    if (!process.env.SENDGRID_API_KEY) {
      console.error("ERROR: SENDGRID_API_KEY is not set in environment variables");
      return false;
    }
    
    console.log("SendGrid API key is configured");
    
    // Generate calendar event
    const { icalContent, startTime, endTime } = generateCalendarEvent();
    
    // Set up email
    const msg = {
      to: 'nirmalya@smartgenlearn.com',
      from: {
        email: 'noreply@a3cend.com',
        name: 'A3CEND Testing'
      },
      subject: 'Calendar Invite Test - ' + new Date().toISOString(),
      text: 'This is a test calendar invite email.',
      html: '<p>This is a test calendar invite email with an iCalendar attachment.</p><p>The meeting is scheduled for: ' + startTime.toLocaleString() + '</p>',
      attachments: [
        {
          content: Buffer.from(icalContent).toString('base64'),
          filename: 'invite.ics',
          type: 'text/calendar; method=REQUEST',
          disposition: 'attachment',
          contentId: 'calendar-event'
        }
      ],
      headers: {
        'X-Priority': '1',
        'X-MSMail-Priority': 'High',
        'Importance': 'High',
        'Content-class': 'urn:content-classes:calendarmessage',
        'X-MS-TNEF-Correlator': '',
        'X-MS-Exchange-Calendar-Series-Instance': 'Yes',
        'X-Calendar-Msg-Type': 'REQUEST'
      }
    };
    
    console.log(`Sending calendar email to: nirmalya@smartgenlearn.com`);
    console.log(`Start time: ${startTime.toISOString()}`);
    console.log(`End time: ${endTime.toISOString()}`);
    
    // Send email
    await mailService.send(msg);
    
    console.log(`Calendar invite email sent successfully!`);
    return true;
  } catch (error) {
    console.error("Error sending calendar email:", error);
    if (error.response) {
      console.error("SendGrid Error Details:", error.response.body);
    }
    return false;
  }
}

// Run the test
sendCalendarEmail()
  .then(success => {
    console.log(`\nTest ${success ? 'PASSED ✅' : 'FAILED ❌'}`);
    if (!success) {
      process.exit(1);
    }
  })
  .catch(error => {
    console.error("Test execution error:", error);
    process.exit(1);
  });