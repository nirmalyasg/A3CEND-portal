/**
 * Direct test for SendGrid calendar invites and cancellations
 */

// Load environment variables
require('dotenv').config();

// Use SendGrid directly
const { MailService } = require('@sendgrid/mail');
const icalGenerator = require('ical-generator').default;

// Initialize SendGrid client
const mailService = new MailService();
if (!process.env.SENDGRID_API_KEY) {
  console.error("SendGrid API key missing. Set SENDGRID_API_KEY in the environment.");
  process.exit(1);
}
mailService.setApiKey(process.env.SENDGRID_API_KEY);

// Test recipient email
const TEST_RECIPIENT = 'harisadhan.sengupta@gmail.com';

// Generate a test ID for this run
const testId = Math.random().toString(36).substring(2, 8);
const eventUid = `test-${testId}@a3cend.com`;

/**
 * Send a calendar invitation
 */
async function sendCalendarInvite() {
  console.log('\n=== SENDING CALENDAR INVITATION ===');
  
  try {
    // Create a calendar for the invitation
    const calendar = icalGenerator({ name: 'Test Calendar' });
    
    // Create an event
    const event = calendar.createEvent({
      start: new Date(Date.now() + 3600000), // 1 hour from now
      end: new Date(Date.now() + 7200000),   // 2 hours from now
      summary: `Test Coaching Session - ${testId}`,
      description: 'This is a test coaching session created by the automated test script.',
      location: 'Online Meeting',
      url: 'https://meet.a3cend.com/test-123'
    });
    
    // Set a consistent UID and sequence
    event.uid(eventUid);
    event.sequence(1);
    
    // Add METHOD parameter for REQUEST
    const icalContent = calendar.toString().replace(
      'BEGIN:VCALENDAR',
      'BEGIN:VCALENDAR\r\nMETHOD:REQUEST'
    );
    
    console.log(`Generated calendar event with UID: ${eventUid}`);
    
    // Create the email message
    const message = {
      to: TEST_RECIPIENT,
      from: {
        name: 'Calendar Test',
        email: 'noreply@a3cend.com'
      },
      subject: `Test Coaching Session - ${testId}`,
      text: 'This is a test coaching session. Please ignore.',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #0f766e;">Test Coaching Session</h2>
          <p>This is a test. Please ignore.</p>
          <p><strong>Date:</strong> ${new Date(Date.now() + 3600000).toDateString()}</p>
          <p><strong>Time:</strong> ${new Date(Date.now() + 3600000).toLocaleTimeString()}</p>
        </div>
      `,
      attachments: [
        {
          filename: 'invite.ics',
          content: Buffer.from(icalContent).toString('base64'),
          type: 'text/calendar',
          disposition: 'attachment'
        }
      ],
      headers: {
        'X-Priority': '1',
        'X-MSMail-Priority': 'High',
        'Importance': 'High'
      },
      customArgs: {
        "calendar-event-type": "INVITATION"
      }
    };
    
    // Send the email
    await mailService.send(message);
    console.log('✅ Invitation email sent successfully!');
    
    return true;
  } catch (error) {
    console.error('❌ Invitation error:', error);
    if (error.response) {
      console.error('SendGrid API error details:', error.response.body);
    }
    return false;
  }
}

/**
 * Send a calendar cancellation
 */
async function sendCalendarCancellation() {
  console.log('\n=== SENDING CALENDAR CANCELLATION ===');
  
  try {
    // Create a calendar for the cancellation
    const calendar = icalGenerator({ name: 'Test Calendar' });
    
    // Create an event with the same UID
    const event = calendar.createEvent({
      start: new Date(Date.now() + 3600000), // same time as invitation
      end: new Date(Date.now() + 7200000),   
      summary: `Test Coaching Session - ${testId}`,
      description: 'This session has been cancelled.'
    });
    
    // Set the same UID but higher sequence and CANCELLED status
    event.uid(eventUid);
    event.sequence(2);
    event.status('CANCELLED');
    
    // Add METHOD parameter for CANCEL
    const icalContent = calendar.toString().replace(
      'BEGIN:VCALENDAR',
      'BEGIN:VCALENDAR\r\nMETHOD:CANCEL'
    );
    
    console.log(`Using existing calendar event with UID: ${eventUid}`);
    
    // Create the email message
    const message = {
      to: TEST_RECIPIENT,
      from: {
        name: 'Calendar Test',
        email: 'noreply@a3cend.com'
      },
      subject: `CANCELLED: Test Coaching Session - ${testId}`,
      text: 'This test session has been cancelled.',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #d4534c;">Session Cancelled</h2>
          <p>The test coaching session has been cancelled. Please ignore.</p>
        </div>
      `,
      attachments: [
        {
          filename: 'cancellation.ics',
          content: Buffer.from(icalContent).toString('base64'),
          type: 'text/calendar',
          disposition: 'attachment'
        }
      ],
      headers: {
        'X-Priority': '1',
        'X-MSMail-Priority': 'High',
        'Importance': 'High'
      },
      customArgs: {
        "calendar-event-type": "CANCELLED"
      }
    };
    
    // Send the email
    await mailService.send(message);
    console.log('✅ Cancellation email sent successfully!');
    
    return true;
  } catch (error) {
    console.error('❌ Cancellation error:', error);
    if (error.response) {
      console.error('SendGrid API error details:', error.response.body);
    }
    return false;
  }
}

/**
 * Run both tests in sequence
 */
async function runTests() {
  console.log('==== STARTING DIRECT SENDGRID CALENDAR TEST ====');
  console.log(`Test ID: ${testId}`);
  console.log(`Test UID: ${eventUid}`);
  console.log(`Test time: ${new Date().toISOString()}`);
  console.log('================================================');
  
  // Send the invite first
  const inviteResult = await sendCalendarInvite();
  
  if (inviteResult) {
    // Wait a few seconds before sending cancellation
    console.log('\nWaiting 5 seconds before sending cancellation...');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Now send the cancellation
    const cancelResult = await sendCalendarCancellation();
    
    // Report final result
    const finalResult = inviteResult && cancelResult;
    console.log('\n================================================');
    console.log(`TEST RESULT: ${finalResult ? 'SUCCESS' : 'FAILURE'}`);
    console.log('================================================');
    
    return finalResult;
  } else {
    console.log('\n================================================');
    console.log('TEST RESULT: FAILURE - Invitation failed');
    console.log('================================================');
    
    return false;
  }
}

// Run the tests
runTests()
  .then(result => {
    process.exit(result ? 0 : 1);
  })
  .catch(error => {
    console.error('Unhandled error:', error);
    process.exit(1);
  });