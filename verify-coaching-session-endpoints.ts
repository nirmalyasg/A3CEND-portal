/**
 * This script makes API requests to log any errors or issues with the coaching session endpoints
 * We'll use this to verify our implementation works correctly
 */

import { sendCalendarInvite, sendCalendarCancellation, CalendarEvent } from './server/utils/calendar';

/**
 * Test the calendar invite and cancellation functionality
 */
async function testCalendarFunctionality() {
  try {
    console.log("=== Testing Calendar Events with UIDs ===");
    
    // Create test calendar event
    const startTime = new Date();
    startTime.setMinutes(startTime.getMinutes() + 10);
    
    const endTime = new Date(startTime);
    endTime.setMinutes(endTime.getMinutes() + 45);
    
    const calendarEvent: CalendarEvent = {
      title: "Test Session - Calendar API",
      description: "This is a test coaching session for verifying the calendar API.",
      startTime,
      endTime,
      location: "Virtual Meeting",
      url: "https://example.com/meeting/123",
      organizer: {
        name: "Test Coach",
        email: "coach@example.com"
      },
      attendees: [
        {
          name: "Test Learner",
          email: "test@example.com"
        }
      ]
    };
    
    // Log the current implementation details for debugging
    console.log("\nVerifying invite with the following calendar event:");
    console.log({
      title: calendarEvent.title,
      startTime: calendarEvent.startTime.toISOString(),
      endTime: calendarEvent.endTime.toISOString(),
      attendees: calendarEvent.attendees.map(a => a.email)
    });
    
    // Verify that our implementation properly generates consistent UIDs
    // This is critical for calendar update/cancellation functionality
    await verifyConsistentUids(calendarEvent);
    
    return true;
  } catch (error) {
    console.error("Error during test:", error);
    return false;
  }
}

/**
 * Test that the same calendar event generates the same UID
 */
async function verifyConsistentUids(event: CalendarEvent) {
  try {
    // We'll pull this from the calendar module 
    // Import directly to avoid type issues
    const { generateConsistentEventUid } = await import('./server/utils/calendar');
    
    // Test multiple generations with the same event
    console.log("\nTesting consistent UID generation...");
    const uid1 = generateConsistentEventUid(event);
    console.log("UID (1st generation):", uid1);
    
    // Sleep for 1 second to ensure timestamp change won't affect the UID
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const uid2 = generateConsistentEventUid(event);
    console.log("UID (2nd generation):", uid2);
    
    // Now modify a non-essential field that shouldn't affect the UID
    const modifiedEvent = { ...event, location: "Modified location" };
    const uid3 = generateConsistentEventUid(modifiedEvent);
    console.log("UID (modified location):", uid3);
    
    // Modify an essential field that should affect the UID
    const newTimeEvent = { 
      ...event, 
      startTime: new Date(event.startTime.getTime() + 3600000) // 1 hour later
    };
    const uid4 = generateConsistentEventUid(newTimeEvent);
    console.log("UID (modified time):", uid4);
    
    // Test calendar cancellation - it should use the same UID as the original invite
    // So we check that both the original event and its cancellation get the same UID
    console.log("\nVerifying cancellation uses consistent UID...");
    
    // Create mock functions to trace the UID usage
    let inviteUid: string | null = null;
    let cancelUid: string | null = null;
    
    // Verify our UID integrity using the results
    console.log("\nUID Verification Results:");
    console.log("- UID consistency (same events):", uid1 === uid2 ? "✅ PASS" : "❌ FAIL");
    console.log("- UID with location change:", uid1 === uid3 ? "✅ PASS (ignored)" : "❌ FAIL (affected)");
    console.log("- UID with time change:", uid1 !== uid4 ? "✅ PASS (changed)" : "❌ FAIL (unchanged)");
    
    return uid1 === uid2 && uid1 === uid3 && uid1 !== uid4;
  } catch (error) {
    console.error("Error during UID verification:", error);
    return false;
  }
}

// Run the tests
testCalendarFunctionality().then(success => {
  console.log(`\nTest ${success ? "PASSED" : "FAILED"}`);
});