/**
 * Direct test script for calendar functionality using SendGrid
 * This bypasses the API and directly tests the calendar invite/cancellation functions
 */

import { sendCalendarInvite, sendCalendarCancellation, generateICalendarEvent } from './server/utils/calendar.js';

// Check if we have the SendGrid API key
if (!process.env.SENDGRID_API_KEY) {
  console.error('SENDGRID_API_KEY is not set in environment variables');
  process.exit(1);
}

async function testCalendarFunctionality() {
  try {
    console.log('Starting calendar functionality test...');

    // Create a test event - all fields are required
    const testEvent = {
      title: 'Test Coaching Session',
      description: 'This is a test coaching session for calendar functionality',
      startTime: new Date(Date.now() + 60 * 60 * 1000), // 1 hour from now
      endTime: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
      location: 'https://meeting.a3cend.com/coaching-session-1',
      url: 'https://meeting.a3cend.com/coaching-session-1',
      organizer: {
        name: 'Test Coach',
        email: 'coach@example.com', // Use a valid email for testing
      },
      attendees: [
        {
          name: 'Test Learner',
          email: 'learner@example.com', // Use a valid email for testing
        },
        {
          name: 'Test Admin',
          email: 'admin@example.com', // Use a valid email for testing
        },
      ],
    };

    // Generate the iCalendar file
    console.log('Generating iCalendar event...');
    const icalEvent = generateICalendarEvent(testEvent, {
      method: 'REQUEST',
      sequenceNumber: 0,
    });
    console.log('iCalendar event generated successfully');
    console.log(icalEvent.substring(0, 500) + '...');

    // Send a calendar invite
    console.log('Sending calendar invite...');
    const inviteResult = await sendCalendarInvite(testEvent);
    console.log('Calendar invite result:', inviteResult);

    if (!inviteResult.success) {
      throw new Error(`Calendar invite failed: ${JSON.stringify(inviteResult)}`);
    }

    console.log('✅ Calendar invite sent successfully');

    // Wait a bit before sending the cancellation
    console.log('Waiting 2 seconds before sending cancellation...');
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Send a cancellation
    console.log('Sending calendar cancellation...');
    const cancellationResult = await sendCalendarCancellation(testEvent, 'Test cancellation');
    console.log('Calendar cancellation result:', cancellationResult);

    if (!cancellationResult.success) {
      throw new Error(`Calendar cancellation failed: ${JSON.stringify(cancellationResult)}`);
    }

    console.log('✅ Calendar cancellation sent successfully');
    console.log('All tests passed!');
    
    return true;
  } catch (error) {
    console.error('Test failed:', error);
    return false;
  }
}

testCalendarFunctionality()
  .then(success => {
    console.log(`Test ${success ? 'succeeded' : 'failed'}`);
    process.exit(success ? 0 : 1);
  })
  .catch(err => {
    console.error('Unhandled error:', err);
    process.exit(1);
  });