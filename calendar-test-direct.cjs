/**
 * Direct test script for calendar functionality without authentication
 * This script imports the calendar utilities directly and tests them
 */

// Import environment variables
require('dotenv').config();

// Import calendar utilities
const { sendCalendarInvite, sendCalendarCancellation } = require('./server/utils/calendar');

async function testCalendarWhitelistFiltering() {
  console.log('=== TESTING CALENDAR WHITELIST FILTERING DIRECTLY ===');
  
  // Create a test event with mixed email addresses
  const testEvent = {
    title: "Direct Calendar Test",
    description: "Testing calendar whitelist filtering without authentication",
    startTime: new Date(Date.now() + 3600000), // 1 hour from now
    endTime: new Date(Date.now() + 7200000),   // 2 hours from now
    location: "Online Meeting",
    url: "https://meet.a3cend.com/test-direct",
    organizer: {
      name: "Test User",
      email: "noreply@a3cend.com"
    },
    attendees: [
      // Whitelisted emails (should be kept)
      {
        name: "Nirmalya",
        email: "nirmalya@smartgenlearn.com"
      },
      {
        name: "Admin",
        email: "admin@a3cend.com"
      },
      // Non-whitelisted emails (should be filtered out)
      {
        name: "External User",
        email: "external@example.com"
      },
      {
        name: "Gmail User",
        email: "user@gmail.com"
      }
    ]
  };
  
  console.log('Created test event with these attendees:');
  testEvent.attendees.forEach(a => console.log(`- ${a.name} <${a.email}>`));
  
  try {
    // Test calendar invitation
    console.log('\nSending calendar invitation...');
    const inviteResult = await sendCalendarInvite(testEvent);
    console.log('Invitation result:', inviteResult);
    
    // Test calendar cancellation
    console.log('\nSending calendar cancellation...');
    const cancelResult = await sendCalendarCancellation(testEvent, "Direct test of calendar cancellation");
    console.log('Cancellation result:', cancelResult);
    
    console.log('\n=== DIRECT CALENDAR TEST COMPLETE ===');
  } catch (error) {
    console.error('Error during direct calendar test:', error);
  }
}

// Execute the test
console.log('Starting direct calendar test...');
testCalendarWhitelistFiltering()
  .then(() => console.log('Test completed successfully'))
  .catch(error => console.error('Test failed with error:', error));