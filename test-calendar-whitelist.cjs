/**
 * Test script to verify our calendar invitation whitelist filtering
 * This script will:
 * 1. Create a test calendar event with various email recipients
 * 2. Send calendar invitations with whitelist filtering
 * 3. Send calendar cancellations with whitelist filtering
 * 4. Verify the filtering is working properly
 */

require('dotenv').config();
const { sendCalendarInvite, sendCalendarCancellation } = require('./server/utils/calendar');

async function testCalendarWhitelistFiltering() {
  console.log('=== TESTING CALENDAR WHITELIST FILTERING ===');
  
  // Create a test event with mixed email recipients (whitelisted and non-whitelisted)
  const testEvent = {
    title: "Test Calendar Whitelist",
    description: "This is a test event to verify whitelist filtering",
    startTime: new Date(Date.now() + 3600000), // 1 hour from now
    endTime: new Date(Date.now() + 7200000),   // 2 hours from now
    location: "Online",
    url: "https://meet.a3cend.com/test-meeting",
    organizer: {
      name: "Test Organizer",
      email: "noreply@a3cend.com"
    },
    attendees: [
      // Whitelisted emails (should be kept)
      {
        name: "Nirmalya",
        email: "nirmalya@smartgenlearn.com"
      },
      {
        name: "A3cend Admin",
        email: "admin@a3cend.com"
      },
      // Non-whitelisted emails (should be filtered out)
      {
        name: "External User",
        email: "test@example.com"
      },
      {
        name: "Gmail User",
        email: "test@gmail.com"
      }
    ]
  };
  
  console.log(`Created test event with ${testEvent.attendees.length} attendees`);
  console.log('Original attendee list:', testEvent.attendees.map(a => a.email).join(', '));
  
  // Send calendar invitation
  console.log('\nTesting calendar invitation with whitelist filtering:');
  const inviteResult = await sendCalendarInvite(testEvent);
  console.log('Invite result:', inviteResult);
  
  // Send calendar cancellation
  console.log('\nTesting calendar cancellation with whitelist filtering:');
  const cancelResult = await sendCalendarCancellation(testEvent, "Test cancellation with whitelist filtering");
  console.log('Cancellation result:', cancelResult);
  
  console.log('\n=== CALENDAR WHITELIST TEST COMPLETE ===');
}

// Run the test
testCalendarWhitelistFiltering()
  .then(() => console.log('Test completed successfully'))
  .catch(err => console.error('Test failed:', err));