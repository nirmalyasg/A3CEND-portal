/**
 * Test script to directly test the coaching session calendar cancellation functionality
 * This focuses on making sure the cancellation emails are correctly formatted and sent
 */
const { sendCalendarCancellation } = require('./server/utils/calendar');

async function testCalendarCancellation() {
  console.log("Testing coaching session calendar cancellation...");
  
  // Create a sample event object that represents a coaching session
  const now = new Date();
  const startTime = new Date(now.getTime() + 24 * 60 * 60 * 1000); // Tomorrow
  const endTime = new Date(startTime.getTime() + 60 * 60 * 1000);   // 1 hour later
  
  // Sample event data
  const event = {
    title: "Test Coaching Session - Cancellation Test",
    description: "This is a test coaching session for checking calendar cancellation",
    startTime: startTime,
    endTime: endTime,
    location: "Microsoft Teams Meeting",
    url: "https://teams.microsoft.com/l/meetup-join/test-meeting-id",
    organizer: {
      name: "Test Coach",
      email: "testcoach@example.com",  // Replace with a real test email if testing delivery
    },
    attendees: [
      {
        name: "Test Learner",
        email: "testlearner@example.com"  // Replace with a real test email if testing delivery
      }
    ]
  };

  // The reason for cancellation
  const reason = "Testing cancellation functionality";

  // Optional parameters for the calendar function
  const options = {
    method: 'CANCEL',
    sequenceNumber: 2,
    // We're not providing a forceUid, so it should generate a consistent one based on the event data
  };

  // Call the cancellation function
  console.log("Sending calendar cancellation...");
  try {
    const result = await sendCalendarCancellation(event, reason, options);
    console.log("Cancellation result:", result);
    
    if (result.success) {
      console.log("✅ Cancellation successful!");
    } else {
      console.log("❌ Cancellation failed");
    }
    
    return result;
  } catch (error) {
    console.error("Error in cancellation:", error);
    return { success: false, error: error.message };
  }
}

// Run the test
testCalendarCancellation()
  .then(result => console.log("Test completed with result:", result))
  .catch(err => console.error("Test failed with error:", err));