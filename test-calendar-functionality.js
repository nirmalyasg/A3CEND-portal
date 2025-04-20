/**
 * This script tests the calendar invite and cancellation functionality
 * with enhanced error handling to ensure robustness.
 */

// Import required modules
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Init dotenv
dotenv.config();

async function testCalendarFunctionality() {
  try {
    console.log("Testing calendar functionality with enhanced error handling...");
    
    // Dynamically import calendar module
    const calendarModule = await import('./server/utils/calendar.ts');
    const { 
      sendCalendarInvite, 
      sendCalendarCancellation, 
      generateConsistentEventUid 
    } = calendarModule;
    
    // Verify SendGrid API Key
    if (!process.env.SENDGRID_API_KEY) {
      console.error("SENDGRID_API_KEY environment variable is not set. Test cannot continue.");
      console.error("Please set this environment variable before running the test.");
      process.exit(1);
    }
    
    console.log("SendGrid API Key is configured. Continuing test...");
    
    // Create test event with proper data
    const validEvent = {
      title: "Test Calendar Invite - Enhanced Error Handling",
      description: "This is a test event to verify the enhanced calendar functionality with robust error handling",
      startTime: new Date(Date.now() + 3600000), // 1 hour from now
      endTime: new Date(Date.now() + 7200000),   // 2 hours from now
      location: "Online Meeting",
      url: "https://meet.a3cend.com/test-meeting-123",
      organizer: {
        name: "Test Organizer",
        email: "test@a3cend.com"
      },
      attendees: [
        {
          name: "Test Attendee",
          email: "test-recipient@example.com"  // Update this to a valid email for testing
        }
      ]
    };
    
    console.log("\n==== TESTING VALID EVENT INVITE ====");
    console.log("Sending calendar invite for valid event...");
    const inviteResult = await sendCalendarInvite(validEvent);
    console.log("Invite result:", JSON.stringify(inviteResult, null, 2));
    
    // Testing invalid events to ensure error handling
    console.log("\n==== TESTING NULL EVENT HANDLING ====");
    console.log("Sending calendar invite with null event...");
    try {
      const nullResult = await sendCalendarInvite(null);
      console.log("Result with null event:", JSON.stringify(nullResult, null, 2));
    } catch (error) {
      console.error("Error with null event (should be handled):", error);
    }
    
    console.log("\n==== TESTING MISSING PROPERTIES HANDLING ====");
    console.log("Testing event with missing properties...");
    const incompleteEvent = {
      title: "Incomplete Event Test",
      // Missing startTime, endTime, etc.
      organizer: {
        name: "Test Organizer"
        // Missing email
      },
      attendees: []
    };
    
    try {
      const incompleteResult = await sendCalendarInvite(incompleteEvent);
      console.log("Result with incomplete event:", JSON.stringify(incompleteResult, null, 2));
    } catch (error) {
      console.error("Error with incomplete event (should be handled):", error);
    }
    
    console.log("\n==== TESTING CANCELLATION ====");
    console.log("Sending cancellation for original event...");
    const cancellationResult = await sendCalendarCancellation(
      validEvent, 
      "This meeting was cancelled for testing purposes"
    );
    console.log("Cancellation result:", JSON.stringify(cancellationResult, null, 2));
    
    console.log("\n==== TESTING CONSISTENT UID GENERATION ====");
    // Test UID generation 
    const originalUid = generateConsistentEventUid(validEvent);
    console.log("Original UID:", originalUid);
    
    // Test with same event - should give same UID
    const sameUid = generateConsistentEventUid(validEvent);
    console.log("Same event UID:", sameUid);
    console.log("UIDs match:", originalUid === sameUid);
    
    // Test with changed time - should give different UID
    const changedTimeEvent = {...validEvent, startTime: new Date(Date.now() + 86400000)}; // 1 day later
    const changedTimeUid = generateConsistentEventUid(changedTimeEvent);
    console.log("Changed time UID:", changedTimeUid);
    console.log("UIDs different (as expected):", originalUid !== changedTimeUid);
    
    console.log("\nAll calendar functionality tests completed!");
  } catch (error) {
    console.error("Unexpected error in calendar functionality test:", error);
  }
}

// Run the test
testCalendarFunctionality()
  .then(() => console.log("Test script completed."))
  .catch(err => console.error("Error in test script:", err));

// Export to make it usable as an ES module
export default testCalendarFunctionality;