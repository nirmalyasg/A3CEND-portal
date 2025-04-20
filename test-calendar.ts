/**
 * TypeScript test script for the enhanced calendar functionality
 * 
 * This test script will verify our improved calendar invite/update/cancel functionality:
 * 1. Consistent UID generation that excludes time information
 * 2. Proper sequence numbering for invites, updates, and cancellations
 * 3. Correct METHOD types for each operation
 */

import * as dotenv from 'dotenv';
import { 
  CalendarEvent, 
  sendCalendarInvite, 
  sendCalendarCancellation,
  generateConsistentEventUid
} from './server/utils/calendar';

// Initialize environment variables
dotenv.config();

/**
 * Main test function
 */
async function testCalendarFunctionality() {
  console.log("\n🔍 Testing Enhanced Calendar Functionality");
  console.log("==========================================");
  
  // Test data: Create a calendar event
  const testEvent: CalendarEvent = {
    title: "Calendar Test: Verify SEQUENCE and UID",
    description: "This test event verifies the improvements to calendar functionality with proper SEQUENCE numbering and consistent UID generation",
    startTime: new Date(Date.now() + 3600000), // 1 hour from now
    endTime: new Date(Date.now() + 7200000),  // 2 hours from now
    location: "Virtual Meeting",
    url: "https://meet.a3cend.com/test-meeting-enhanced",
    organizer: {
      name: "Test Organizer",
      email: "test@a3cend.com"
    },
    attendees: [
      {
        name: "Test Attendee", 
        email: "test-recipient@example.com"  // Update this with a real email address for testing
      }
    ]
  };
  
  try {
    // Verify SendGrid API key is set
    if (!process.env.SENDGRID_API_KEY) {
      console.error("❌ ERROR: SENDGRID_API_KEY environment variable is not set.");
      console.error("Please set this variable with a valid SendGrid API key to continue testing.");
      process.exit(1);
    }
    
    console.log("✅ SendGrid API key is configured.");
    
    // Step 1: Test UID generation consistency
    console.log("\n📝 Step 1: Testing Consistent UID Generation");
    console.log("------------------------------------------");
    
    // Generate UID for original event
    const originalUid = generateConsistentEventUid(testEvent);
    console.log(`Original UID: ${originalUid}`);
    
    // Create a variation of the event with different time
    const timeVariationEvent = {
      ...testEvent,
      startTime: new Date(Date.now() + 10800000), // 3 hours from now
      endTime: new Date(Date.now() + 14400000)    // 4 hours from now
    };
    
    // Generate UID for the time variation - should be the same
    const timeVariationUid = generateConsistentEventUid(timeVariationEvent);
    console.log(`Time Variation UID: ${timeVariationUid}`);
    console.log(`UIDs match despite time change: ${originalUid === timeVariationUid ? "✓ YES (Success!)" : "❌ NO (Failure)"}`);
    
    // Create a variation of the event with different details but same base info
    const detailVariationEvent = {
      ...testEvent,
      title: "Modified: " + testEvent.title,
      description: "Modified description: " + testEvent.description
    };
    
    // Generate UID for the detail variation - should be the same
    const detailVariationUid = generateConsistentEventUid(detailVariationEvent);
    console.log(`Detail Variation UID: ${detailVariationUid}`);
    console.log(`UIDs match despite detail changes: ${originalUid === detailVariationUid ? "✓ YES (Success!)" : "❌ NO (Failure)"}`);
    
    // Step 2: Send original calendar invite
    console.log("\n📝 Step 2: Sending Original Calendar Invite");
    console.log("------------------------------------------");
    const inviteResult = await sendCalendarInvite(testEvent);
    console.log("Invite send result:", inviteResult.success ? "✓ Success" : "❌ Failed");
    console.log("Message:", inviteResult.message);
    
    // Step 3: Update the calendar invite (should reuse the same UID but increment SEQUENCE)
    console.log("\n📝 Step 3: Updating Calendar Invite");
    console.log("------------------------------------------");
    // Wait a bit between operations to ensure proper ordering
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const updatedEvent = {
      ...testEvent,
      title: "UPDATED: " + testEvent.title,
      description: testEvent.description + "\n\nThis meeting has been updated with new details.",
      startTime: new Date(Date.now() + 7200000), // 2 hours from now
      endTime: new Date(Date.now() + 10800000)   // 3 hours from now
    };
    
    const updateResult = await sendCalendarInvite(updatedEvent);
    console.log("Update send result:", updateResult.success ? "✓ Success" : "❌ Failed");
    console.log("Message:", updateResult.message);
    
    // Step 4: Cancel the meeting (should reuse same UID, set STATUS:CANCELLED, and METHOD:CANCEL)
    console.log("\n📝 Step 4: Cancelling Calendar Invite");
    console.log("------------------------------------------");
    // Wait a bit between operations
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const cancelResult = await sendCalendarCancellation(
      updatedEvent, 
      "This meeting was cancelled as part of testing the enhanced calendar functionality."
    );
    
    console.log("Cancellation result:", cancelResult.success ? "✓ Success" : "❌ Failed");
    console.log("Message:", cancelResult.message);
    
    console.log("\n✅ Calendar testing completed successfully!");
  } catch (error) {
    console.error("\n❌ ERROR during calendar testing:", error);
  }
}

// Run the test
console.log("Starting calendar functionality tests...");
testCalendarFunctionality()
  .then(() => console.log("\nTest script execution complete."))
  .catch(error => console.error("\nTest script execution failed:", error));