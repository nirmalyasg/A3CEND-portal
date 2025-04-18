/**
 * Test script for calendar email functionality
 * This uses the tsx compiler to run TypeScript code directly
 */

// Run this file with: npx tsx test-calendar-email.js

import { sendCalendarInvite, sendCalendarCancellation } from './server/utils/calendar.ts';

const TEST_EMAIL = "nirmalya@smartgenlearn.com";

async function testCalendarEmail() {
  console.log("=== Testing Calendar Email Functionality ===");
  
  try {
    // Create test calendar event (starts 10 minutes from now, lasts 30 minutes)
    const startTime = new Date();
    startTime.setMinutes(startTime.getMinutes() + 10);
    
    const endTime = new Date(startTime);
    endTime.setMinutes(endTime.getMinutes() + 30); // 30 minute meeting
    
    const calendarEvent = {
      title: "Test Coaching Session - Calendar Via TSX",
      description: "This is a test coaching session to verify SendGrid calendar invite functionality.\n\nPlease ignore this test meeting.",
      startTime: startTime,
      endTime: endTime,
      location: "Virtual Meeting",
      url: "https://example.com/meeting-test",
      organizer: {
        name: "A3CEND Learning Portal",
        email: "noreply@a3cend.com"
      },
      attendees: [
        {
          name: "Test Attendee",
          email: TEST_EMAIL
        }
      ]
    };
    
    console.log("Test calendar event created:", {
      title: calendarEvent.title,
      startTime: calendarEvent.startTime.toISOString(),
      endTime: calendarEvent.endTime.toISOString()
    });
    
    // Step 1: Send calendar invite
    console.log("\n1. Sending calendar invite...");
    const inviteResult = await sendCalendarInvite(calendarEvent);
    console.log("Calendar invite result:", JSON.stringify(inviteResult, null, 2));
    
    if (!inviteResult.success) {
      console.log("\n❌ ERROR: Calendar invite failed to send");
      return false;
    }
    
    console.log("\n✅ Calendar invite sent successfully!");
    
    // Wait 5 seconds before sending cancellation
    console.log("\nWaiting 5 seconds before sending cancellation...");
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Step 2: Send calendar cancellation
    console.log("\n2. Sending calendar cancellation...");
    const cancellationResult = await sendCalendarCancellation(
      calendarEvent, 
      "This was a test meeting that has been cancelled"
    );
    console.log("Calendar cancellation result:", JSON.stringify(cancellationResult, null, 2));
    
    if (!cancellationResult.success) {
      console.log("\n❌ ERROR: Calendar cancellation failed to send");
      return false;
    }
    
    console.log("\n✅ Calendar cancellation sent successfully!");
    return true;
  } catch (error) {
    console.error("Error in calendar test:", error);
    return false;
  }
}

async function main() {
  const calendarResult = await testCalendarEmail();
  console.log(`\nTest completed with ${calendarResult ? 'SUCCESS' : 'FAILURE'}`);
}

main();