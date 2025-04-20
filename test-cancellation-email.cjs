/**
 * Direct test script for calendar cancellation emails
 * This will send a test cancellation directly using the SendGrid API
 */

const { MailService } = require('@sendgrid/mail');
const icalGenerator = require('ical-generator').default;

// Initialize SendGrid client
const mailService = new MailService();
if (!process.env.SENDGRID_API_KEY) {
  console.error("SendGrid API key missing. Set SENDGRID_API_KEY in the environment.");
  process.exit(1);
}
mailService.setApiKey(process.env.SENDGRID_API_KEY);

// Test function to check if cancellation emails are working
async function testCancellationEmail() {
  console.log('=== TESTING CALENDAR CANCELLATION EMAIL ===');
  
  try {
    // Create a simple calendar event
    const calendar = icalGenerator({ name: 'Test Calendar' });
    const event = calendar.createEvent({
      start: new Date(Date.now() + 3600000), // 1 hour from now
      end: new Date(Date.now() + 7200000),   // 2 hours from now
      summary: 'Test Cancellation Event',
      description: 'This is a test cancellation event',
      location: 'Online',
      url: 'https://meet.jit.si/test-meeting'
    });
    
    // Set event UID and status for cancellation
    const uid = `test-${Date.now()}@a3cend.com`;
    event.uid(uid);
    event.status('CANCELLED');
    event.sequence(2); // Higher sequence number for cancellation
    
    // Add proper METHOD parameter
    const icalContent = calendar.toString().replace(
      'BEGIN:VCALENDAR', 
      'BEGIN:VCALENDAR\r\nMETHOD:CANCEL'
    );
    
    console.log('Generated calendar event with UID:', uid);
    
    // Send the email with calendar attachment
    const message = {
      to: 'harisadhan.sengupta@gmail.com', // Using a test email from the system
      from: {
        name: 'Calendar Test',
        email: 'noreply@a3cend.com'
      },
      subject: 'CANCELLED: Test Meeting',
      text: 'This test meeting has been cancelled.',
      html: '<p>This <strong>test meeting</strong> has been cancelled.</p>',
      attachments: [
        {
          filename: 'cancellation.ics',
          content: Buffer.from(icalContent).toString('base64'),
          type: 'text/calendar; method=CANCEL; charset=utf-8',
          disposition: 'attachment'
        }
      ],
      headers: {
        'X-Priority': '1',
        'X-MSMail-Priority': 'High',
        'Importance': 'High',
        'X-Mailer': 'Learning Management System',
        'X-Content-Type-Options': 'nosniff',
        'X-Auto-Response-Suppress': 'OOF, DR, RN, NRN, AutoReply'
      },
      customArgs: {
        "calendar-event-type": "CANCELLED"
      }
    };
    
    // Send email directly using SendGrid
    await mailService.send(message);
    console.log('Email sent successfully!');
    
    return true;
  } catch (error) {
    console.error('Test failed with error:', error);
    if (error.response) {
      console.error('SendGrid API error details:', error.response.body);
    }
    return false;
  }
}

// Run the test
testCancellationEmail().then(result => {
  console.log('Test completed with result:', result);
  process.exit(result ? 0 : 1);
});