/**
 * Test script for the full coaching session calendar workflow
 * This script tests:
 * 1. Creating a calendar invitation
 * 2. Sending the invite email
 * 3. Cancelling the session
 * 4. Sending the cancellation email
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

// Global variables to store event UID across tests
let eventUID = null;

/**
 * Test creating and sending a calendar invitation
 */
async function testCalendarInvitation() {
  console.log('\n=== TESTING CALENDAR INVITATION ===');
  
  try {
    // Create a calendar event
    const calendar = icalGenerator({ name: 'Test Coaching Calendar' });
    
    // Set the start and end times
    const startTime = new Date(Date.now() + 3600000); // 1 hour from now
    const endTime = new Date(Date.now() + 7200000);   // 2 hours from now
    
    // Create the event
    const event = calendar.createEvent({
      start: startTime,
      end: endTime,
      summary: 'Coaching Session: Leadership Development',
      description: 'This is a test coaching session to discuss leadership development strategies.',
      location: 'Online Meeting',
      url: 'https://meet.a3cend.com/room-123'
    });
    
    // Generate a consistent UID
    eventUID = `coaching-test-${Date.now()}@a3cend.com`;
    console.log('Generated event UID:', eventUID);
    
    // Set event properties
    event.uid(eventUID);
    event.sequence(1);
    
    // Add proper METHOD parameter
    const icalContent = calendar.toString().replace(
      'BEGIN:VCALENDAR', 
      'BEGIN:VCALENDAR\r\nMETHOD:REQUEST'
    );
    
    // Send the email with calendar attachment
    const message = {
      to: 'harisadhan.sengupta@gmail.com', // Test email from the system
      from: {
        name: 'Coaching Calendar',
        email: 'noreply@a3cend.com'
      },
      subject: 'Coaching Session Scheduled: Leadership Development',
      text: 'Your coaching session has been scheduled.',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #0f766e;">Coaching Session Scheduled</h2>
          <p>Your coaching session on Leadership Development has been scheduled.</p>
          <p><strong>Date:</strong> ${startTime.toDateString()}</p>
          <p><strong>Time:</strong> ${startTime.toLocaleTimeString()} - ${endTime.toLocaleTimeString()}</p>
          <p><strong>Location:</strong> Online Meeting</p>
          <p><a href="https://meet.a3cend.com/room-123">Join Meeting</a></p>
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
    
    // Send email
    await mailService.send(message);
    console.log('Invitation email sent successfully!');
    
    return true;
  } catch (error) {
    console.error('Invitation test failed with error:', error);
    if (error.response) {
      console.error('SendGrid API error details:', error.response.body);
    }
    return false;
  }
}

/**
 * Test sending a calendar cancellation email
 */
async function testCalendarCancellation() {
  console.log('\n=== TESTING CALENDAR CANCELLATION ===');
  
  if (!eventUID) {
    console.error('No event UID available. Run invitation test first.');
    return false;
  }
  
  try {
    // Create a simple calendar event with the same UID
    const calendar = icalGenerator({ name: 'Test Coaching Calendar' });
    const event = calendar.createEvent({
      start: new Date(Date.now() + 3600000), // Same times as original event
      end: new Date(Date.now() + 7200000),
      summary: 'Coaching Session: Leadership Development',
      description: 'This session has been cancelled.',
      location: 'Online Meeting',
      url: 'https://meet.a3cend.com/room-123'
    });
    
    // Set event UID and status for cancellation
    event.uid(eventUID);
    event.status('CANCELLED');
    event.sequence(2); // Higher sequence number for cancellation
    
    // Add proper METHOD parameter
    const icalContent = calendar.toString().replace(
      'BEGIN:VCALENDAR', 
      'BEGIN:VCALENDAR\r\nMETHOD:CANCEL'
    );
    
    console.log('Using existing calendar event with UID:', eventUID);
    
    // Send the email with calendar attachment
    const message = {
      to: 'harisadhan.sengupta@gmail.com', // Test email from the system
      from: {
        name: 'Coaching Calendar',
        email: 'noreply@a3cend.com'
      },
      subject: 'CANCELLED: Coaching Session: Leadership Development',
      text: 'Your coaching session has been cancelled.',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #d4534c;">Coaching Session Cancelled</h2>
          <p>Your coaching session on Leadership Development scheduled for today has been cancelled.</p>
          <p>You will be notified when a new session is scheduled.</p>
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
    
    // Send email directly using SendGrid
    await mailService.send(message);
    console.log('Cancellation email sent successfully!');
    
    return true;
  } catch (error) {
    console.error('Cancellation test failed with error:', error);
    if (error.response) {
      console.error('SendGrid API error details:', error.response.body);
    }
    return false;
  }
}

// Run the tests in sequence
async function runTests() {
  console.log('Starting calendar workflow test sequence');
  
  const inviteResult = await testCalendarInvitation();
  console.log('Invitation test result:', inviteResult);
  
  if (inviteResult) {
    // Wait a few seconds before sending cancellation
    console.log('Waiting 5 seconds before sending cancellation...');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    const cancelResult = await testCalendarCancellation();
    console.log('Cancellation test result:', cancelResult);
    
    return inviteResult && cancelResult;
  }
  
  return false;
}

// Run the full test sequence
runTests().then(overallResult => {
  console.log('\n=== TEST SEQUENCE COMPLETE ===');
  console.log('Overall test result:', overallResult ? 'SUCCESS' : 'FAILURE');
  process.exit(overallResult ? 0 : 1);
});