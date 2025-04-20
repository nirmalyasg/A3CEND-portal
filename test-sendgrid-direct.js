/**
 * Direct test script for SendGrid email integration with calendar invites
 * This script bypasses the application API and directly tests the SendGrid email functionality
 */

import dotenv from 'dotenv';
import sgMail from '@sendgrid/mail';

dotenv.config();

// Check for SendGrid API key
if (!process.env.SENDGRID_API_KEY) {
  console.error("Error: SENDGRID_API_KEY is not set in environment variables");
  process.exit(1);
}

// Initialize SendGrid
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

/**
 * Generate a simple iCalendar event
 */
function generateICalendarContent() {
  const now = new Date();
  const oneHourLater = new Date(now.getTime() + 3600000);
  const twoHoursLater = new Date(now.getTime() + 7200000);
  
  // Format dates for iCalendar (YYYYMMDDTHHMMSSZ format)
  const formatDate = (date) => {
    return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/g, '');
  };
  
  const startTime = formatDate(oneHourLater);
  const endTime = formatDate(twoHoursLater);
  const created = formatDate(now);
  const eventUid = `test-event-${Date.now()}@a3cend.com`;
  
  // Create iCalendar content
  return `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//A3CEND//Coaching Session//EN
CALSCALE:GREGORIAN
METHOD:REQUEST
BEGIN:VEVENT
UID:${eventUid}
SUMMARY:Test Coaching Session
DTSTAMP:${created}
DTSTART:${startTime}
DTEND:${endTime}
DESCRIPTION:This is a test coaching session to verify SendGrid calendar functionality.
LOCATION:https://meet.example.com/test-session
ORGANIZER;CN=Test Coach:mailto:test.coach@example.com
ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE;CN=Test Coach:mailto:test.coach@example.com
ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE;CN=Test Learner:mailto:test.learner@example.com
END:VEVENT
END:VCALENDAR`;
}

/**
 * Send a test email with calendar invite attachment
 */
async function sendTestEmail() {
  try {
    console.log("Generating iCalendar content...");
    const icalContent = generateICalendarContent();
    console.log(`Generated iCalendar content (${icalContent.length} bytes)`);
    
    // Get recipient email from command line or use default
    const recipientEmail = process.argv[2] || 'test.recipient@example.com';
    console.log(`Sending test email to: ${recipientEmail}`);
    
    // Create email message with iCalendar attachment
    const message = {
      to: recipientEmail,
      from: {
        email: 'no-reply@a3cend.com',
        name: 'A3CEND Learning Platform'
      },
      subject: 'Test Calendar Invite',
      text: 'This is a test calendar invite for your coaching session.',
      html: '<p>This is a test calendar invite for your coaching session.</p>',
      attachments: [
        {
          content: Buffer.from(icalContent).toString('base64'),
          filename: 'invite.ics',
          type: 'text/calendar; method=REQUEST',
          disposition: 'attachment'
        }
      ]
    };
    
    console.log("Sending email with calendar attachment via SendGrid...");
    const response = await sgMail.send(message);
    
    console.log("Email sent successfully!");
    console.log("Response:", response[0].statusCode);
    return { success: true, statusCode: response[0].statusCode };
    
  } catch (error) {
    console.error("Error sending email:", error);
    return { 
      success: false, 
      error: error.message,
      response: error.response ? error.response.body : null
    };
  }
}

// Execute the test
sendTestEmail()
  .then(result => {
    console.log("Test completed with result:", result);
    process.exit(result.success ? 0 : 1);
  })
  .catch(err => {
    console.error("Unexpected error:", err);
    process.exit(1);
  });