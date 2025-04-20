/**
 * Test script to directly test the coaching session calendar invitation functionality
 * This focuses on making sure the invitation emails are correctly formatted and sent
 */
import { sendCalendarInvite } from './server/utils/calendar.js';

async function testCalendarInvitation() {
  console.log("Testing coaching session calendar invitation...");
  
  // Create a sample event object that represents a coaching session
  const now = new Date();
  const startTime = new Date(now.getTime() + 48 * 60 * 60 * 1000); // Two days from now
  const endTime = new Date(startTime.getTime() + 60 * 60 * 1000);   // 1 hour later
  
  // Sample event data
  const event = {
    title: "Test Coaching Session - Invitation Test",
    description: "This is a test coaching session for checking calendar invitations",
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

  // Optional parameters for the calendar function
  const options = {
    method: 'REQUEST',
    sequenceNumber: 1,
    // We're not providing a forceUid, so it should generate a consistent one based on the event data
  };

  // Call the invitation function
  console.log("Sending calendar invitation...");
  try {
    const result = await sendCalendarInvite(event, options);
    console.log("Invitation result:", result);
    
    if (result.success) {
      console.log("✅ Invitation successful!");
    } else {
      console.log("❌ Invitation failed");
    }
    
    return result;
  } catch (error) {
    console.error("Error in invitation:", error);
    return { success: false, error: error.message };
  }
}

// Run the test
testCalendarInvitation()
  .then(result => console.log("Test completed with result:", result))
  .catch(err => console.error("Test failed with error:", err));