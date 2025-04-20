/**
 * Test script to verify the email whitelist filtering functionality
 * This will create a test calendar event with various email recipients,
 * including both valid and invalid ones, to test the filtering logic.
 */

require('dotenv').config();
const { generateICalendarEvent, sendCalendarInvite, sendCalendarCancellation } = require('./server/utils/calendar');

// Test function to verify whitelist filtering
async function testEmailWhitelistFilter() {
  console.log("==== TESTING EMAIL WHITELIST FILTERING ====");
  
  // Create a test event with mixed emails
  const testEvent = {
    title: "Test Whitelist Filtering",
    description: "This is a test event to verify the whitelist filtering logic.",
    startTime: new Date(Date.now() + 3600000), // 1 hour from now
    endTime: new Date(Date.now() + 7200000),   // 2 hours from now
    location: "Online",
    url: "https://meet.a3cend.com/test-meeting",
    organizer: {
      name: "Test Organizer",
      email: "noreply@a3cend.com"
    },
    attendees: [
      // Valid emails (should be kept)
      {
        name: "Nirmalya",
        email: "nirmalya@smartgenlearn.com"
      },
      {
        name: "A3cend Admin",
        email: "admin@a3cend.com"
      },
      // Invalid emails (should be filtered out)
      {
        name: "Random User",
        email: "user@example.com"
      },
      {
        name: "Little Leagues",
        email: "littleleagueslive@gmail.com"
      },
      {
        name: "Harisadhan",
        email: "harisadhan.sengupta@gmail.com"
      }
    ]
  };
  
  console.log("Created test event with mixed emails");
  console.log("Total attendees before filtering:", testEvent.attendees.length);
  console.log("Original email list:", testEvent.attendees.map(a => a.email).join(", "));
  
  // Test calendar invitation
  console.log("\nTesting calendar invitation with whitelist filtering:");
  const inviteResult = await sendCalendarInvite(testEvent);
  console.log("Invite result:", inviteResult);
  
  // Test calendar cancellation
  console.log("\nTesting calendar cancellation with whitelist filtering:");
  const cancelResult = await sendCalendarCancellation(testEvent, "Testing cancellation whitelist filtering");
  console.log("Cancellation result:", cancelResult);
  
  console.log("\n==== WHITELIST FILTERING TEST COMPLETE ====");
}

// Run the test
testEmailWhitelistFilter()
  .then(() => console.log("Test completed successfully"))
  .catch(error => console.error("Test failed:", error));