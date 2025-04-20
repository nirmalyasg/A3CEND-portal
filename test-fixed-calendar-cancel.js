/**
 * Test script for the fixed calendar cancellation functionality
 * This tests the improved email formatting for calendar cancellations
 */

const { sendCalendarInvite, sendCalendarCancellation } = require('./server/utils/calendar');

async function testFixedCalendarCancellation() {
  try {
    console.log("=== Testing Improved Calendar Cancellation ===");
    
    // Create a test event
    const testEvent = {
      title: "Test Cancel Meeting - Fixed Format",
      description: "This is a test meeting created to verify the improved calendar cancellation formatting",
      startTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // tomorrow
      endTime: new Date(Date.now() + 25 * 60 * 60 * 1000),   // tomorrow + 1 hour
      location: "Virtual Meeting Room",
      url: "https://meet.jit.si/test-meeting-fixed-cancel",
      organizer: {
        name: "Test Organizer",
        email: "test-organizer@example.com"
      },
      attendees: [
        {
          name: "Test Attendee",
          email: process.env.TEST_EMAIL || "youremail@gmail.com" // Update this with your email
        }
      ]
    };
    
    console.log(`Testing with event: ${testEvent.title}`);
    console.log(`Start: ${testEvent.startTime.toISOString()}`);
    console.log(`End: ${testEvent.endTime.toISOString()}`);
    console.log(`Sending to: ${testEvent.attendees[0].email}`);
    
    // First send an invitation
    console.log("\n1. Sending calendar invitation...");
    const inviteResult = await sendCalendarInvite(testEvent, {
      sequenceNumber: 1,
      forceUid: `fixed-test-${Date.now()}`
    });
    
    console.log("Invitation result:", inviteResult);
    
    if (!inviteResult.success) {
      console.error("Failed to send invitation, cancellation test cannot continue.");
      return;
    }
    
    // Wait 5 seconds before sending cancellation
    console.log("\nWaiting 5 seconds before sending cancellation...");
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Then send a cancellation for the same event
    console.log("\n2. Sending calendar cancellation...");
    const cancelResult = await sendCalendarCancellation(testEvent, "Test cancellation with improved formatting", {
      sequenceNumber: 2, // Increment the sequence number
      forceUid: inviteResult.details?.uid // Use the same UID
    });
    
    console.log("Cancellation result:", cancelResult);
    
    console.log("\n=== Test Complete ===");
    console.log("Please check your email to see if both the invitation and cancellation were received.");
    console.log("The cancellation should be properly processed by your email client.");
    
  } catch (error) {
    console.error("Error in test:", error);
  }
}

// Run the test
testFixedCalendarCancellation();