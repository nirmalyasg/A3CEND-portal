/**
 * A simplified version of the workflow test that only tests direct calendar functionality
 * This avoids any dependencies on the API or authentication
 */

// Load environment variables
require('dotenv').config();

// Import the calendar utilities
const { sendCalendarInvite, sendCalendarCancellation } = require('./server/utils/calendar');

// Generate a random test ID
const testId = Math.random().toString(36).substring(2, 8);

// Create a test event
const event = {
  title: `Test Coaching Session - ${testId}`,
  description: 'This is a test coaching session created by the automated test script.',
  startTime: new Date(Date.now() + 3600000), // 1 hour from now
  endTime: new Date(Date.now() + 7200000),   // 2 hours from now
  location: 'Online Meeting',
  url: 'https://meet.a3cend.com/room-123',
  organizer: {
    name: 'Test Coach',
    email: 'noreply@a3cend.com'
  },
  attendees: [
    {
      name: 'Test Coach',
      email: 'noreply@a3cend.com'
    },
    {
      name: 'Test Learner',
      email: 'harisadhan.sengupta@gmail.com'
    }
  ]
};

// Keep track of the UID for cancellation
let eventUid = null;

/**
 * Test sending a calendar invitation
 */
async function testCalendarInvitation() {
  console.log('\n=== TESTING CALENDAR INVITATION ===');
  
  try {
    // Generate a UID for testing
    eventUid = `direct-test-${testId}@a3cend.com`;
    
    // Send the invitation with the provided UID
    const result = await sendCalendarInvite(event, {
      forceUid: eventUid,
      sequenceNumber: 1,
      method: 'REQUEST'
    });
    
    console.log('Calendar invitation result:', result);
    
    if (result.success) {
      console.log('✅ Calendar invitation sent successfully');
      return true;
    } else {
      console.error('❌ Calendar invitation failed:', result.message);
      return false;
    }
  } catch (error) {
    console.error('❌ Calendar invitation error:', error);
    return false;
  }
}

/**
 * Test sending a calendar cancellation
 */
async function testCalendarCancellation() {
  console.log('\n=== TESTING CALENDAR CANCELLATION ===');
  
  if (!eventUid) {
    console.error('❌ No event UID available. Run invitation test first.');
    return false;
  }
  
  try {
    // Send the cancellation with the same UID
    const result = await sendCalendarCancellation(
      event,
      'This session has been cancelled by the test script.',
      {
        forceUid: eventUid,
        sequenceNumber: 2,
        method: 'CANCEL'
      }
    );
    
    console.log('Calendar cancellation result:', result);
    
    if (result.success) {
      console.log('✅ Calendar cancellation sent successfully');
      return true;
    } else {
      console.error('❌ Calendar cancellation failed:', result.message);
      return false;
    }
  } catch (error) {
    console.error('❌ Calendar cancellation error:', error);
    return false;
  }
}

/**
 * Run the full test sequence
 */
async function runTest() {
  console.log('==== STARTING DIRECT CALENDAR WORKFLOW TEST ====');
  console.log(`Test time: ${new Date().toISOString()}`);
  console.log('================================================');
  
  // Step 1: Send invitation
  const inviteResult = await testCalendarInvitation();
  console.log('Invitation test result:', inviteResult);
  
  if (inviteResult) {
    // Wait a few seconds before cancellation
    console.log('\nWaiting 5 seconds before sending cancellation...');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Step 2: Send cancellation
    const cancelResult = await testCalendarCancellation();
    console.log('Cancellation test result:', cancelResult);
    
    console.log('\n================================================');
    console.log(`Overall test result: ${inviteResult && cancelResult ? 'SUCCESS' : 'FAILURE'}`);
    console.log('================================================');
    
    return inviteResult && cancelResult;
  } else {
    console.log('\n================================================');
    console.log('Overall test result: FAILURE');
    console.log('================================================');
    
    return false;
  }
}

// Run the test
runTest()
  .then(result => {
    console.log(`\nTest exiting with status: ${result ? 'SUCCESS' : 'FAILURE'}`);
    process.exit(result ? 0 : 1);
  })
  .catch(error => {
    console.error('Unhandled test error:', error);
    process.exit(1);
  });