/**
 * Test script to verify the calendar invitation fixes
 * This will directly test the updated calendar functions to ensure
 * coaches receive both invitations and cancellations
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(process.cwd(), '.env') });

// Mock data for testing
const coachEmail = 'test-coach@example.com';
const learnerEmail = 'test-learner@example.com';
const adminEmail = 'nirmalya@smartgenlearn.com';

// Function to test calendar invitations with coach included
async function testCalendarInvitesWithCoach() {
  try {
    console.log('=== TESTING CALENDAR INVITE WITH COACH ===');
    
    // Import the calendar module
    const { sendCalendarInvite } = require(path.resolve(process.cwd(), 'server/utils/calendar'));
    
    // Create a test calendar event with coach as organizer
    const event = {
      title: 'Test Coaching Session With Fixed Coach Email',
      description: 'This is a test coaching session to verify the coach email fix.',
      startTime: new Date(Date.now() + 86400000), // Tomorrow
      endTime: new Date(Date.now() + 86400000 + 3600000), // Tomorrow + 1 hour
      location: 'Microsoft Teams',
      url: 'https://teams.microsoft.com/l/meetup-join/test-meeting-url',
      organizer: {
        name: 'Test Coach',
        email: coachEmail
      },
      attendees: [
        {
          name: 'Test Learner',
          email: learnerEmail
        }
      ]
    };
    
    // Send calendar invite and log result
    console.log('Sending calendar invite...');
    const result = await sendCalendarInvite(event);
    console.log('Calendar invite result:', JSON.stringify(result, null, 2));
    
    return result;
  } catch (error) {
    console.error('Error testing calendar invites:', error);
    return { success: false, error: error.message };
  }
}

// Function to test calendar cancellations with coach included
async function testCalendarCancellationWithCoach() {
  try {
    console.log('\n=== TESTING CALENDAR CANCELLATION WITH COACH ===');
    
    // Import the calendar module
    const { sendCalendarCancellation } = require(path.resolve(process.cwd(), 'server/utils/calendar'));
    
    // Create a test calendar event with coach as organizer
    const event = {
      title: 'Test Coaching Session Cancellation With Fixed Coach Email',
      description: 'This is a test coaching session cancellation to verify the coach email fix.',
      startTime: new Date(Date.now() + 86400000), // Tomorrow
      endTime: new Date(Date.now() + 86400000 + 3600000), // Tomorrow + 1 hour
      location: 'Microsoft Teams',
      url: 'https://teams.microsoft.com/l/meetup-join/test-meeting-url',
      organizer: {
        name: 'Test Coach',
        email: coachEmail
      },
      attendees: [
        {
          name: 'Test Learner',
          email: learnerEmail
        }
      ]
    };
    
    // Send calendar cancellation and log result
    console.log('Sending calendar cancellation...');
    const result = await sendCalendarCancellation(event, 'Testing coach email fix in cancellation');
    console.log('Calendar cancellation result:', JSON.stringify(result, null, 2));
    
    return result;
  } catch (error) {
    console.error('Error testing calendar cancellation:', error);
    return { success: false, error: error.message };
  }
}

// Run the tests
async function runTests() {
  try {
    // Test calendar invites
    const inviteResult = await testCalendarInvitesWithCoach();
    
    // Test calendar cancellations  
    const cancellationResult = await testCalendarCancellationWithCoach();
    
    // Output summary
    console.log('\n=== TEST SUMMARY ===');
    console.log('Calendar Invite Test:', inviteResult.success ? 'PASSED' : 'FAILED');
    console.log('Calendar Cancellation Test:', cancellationResult.success ? 'PASSED' : 'FAILED');
    
    // Check if we have the expected recipients in both cases
    console.log('\nVerify that the following email addresses received both invites and cancellations:');
    console.log(`- Coach email (${coachEmail})`);
    console.log(`- Learner email (${learnerEmail})`);
    console.log(`- Admin email (${adminEmail})`);
    
    console.log('\nTest complete!');
  } catch (error) {
    console.error('Error running tests:', error);
  }
}

// Execute the tests
runTests();