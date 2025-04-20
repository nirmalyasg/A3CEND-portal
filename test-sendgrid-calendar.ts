/**
 * Direct test script for calendar functionality using SendGrid
 * This bypasses the API and directly tests the calendar invite/cancellation functions
 */

import { sendCalendarInvite, sendCalendarCancellation, CalendarEvent } from './server/utils/calendar';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Check if SendGrid API key is available
if (!process.env.SENDGRID_API_KEY) {
  console.error('❌ ERROR: SENDGRID_API_KEY environment variable is not set');
  console.log('Please set the SENDGRID_API_KEY environment variable in your .env file');
  process.exit(1);
}

console.log('SendGrid API Key is available:', process.env.SENDGRID_API_KEY ? '✅ Yes' : '❌ No');

// Email settings
const TEST_EMAIL = "nirmalya@smartgenlearn.com"; // Replace with your test email
const FROM_EMAIL = process.env.EMAIL_FROM || "noreply@a3cend.com";

async function testCalendarFunctionality() {
  try {
    console.log(`\n==== Testing Calendar Functionality with SendGrid to ${TEST_EMAIL} ====`);
    
    // Create test calendar event (starts 10 minutes from now, lasts 30 minutes)
    const startTime = new Date();
    startTime.setMinutes(startTime.getMinutes() + 10);
    
    const endTime = new Date(startTime);
    endTime.setMinutes(endTime.getMinutes() + 30); // 30 minute meeting
    
    const calendarEvent: CalendarEvent = {
      title: "Test Coaching Session - Calendar Direct",
      description: "This is a test coaching session to verify SendGrid calendar invite functionality.\n\nPlease ignore this test meeting.",
      startTime: startTime,
      endTime: endTime,
      location: "Virtual Meeting",
      url: "https://example.com/meeting-test",
      organizer: {
        name: "A3CEND Learning Portal",
        email: FROM_EMAIL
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
    console.log("\n1. Sending calendar invite via SendGrid...");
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
    console.log("\n2. Sending calendar cancellation via SendGrid...");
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
    console.error('❌ ERROR: Exception occurred during calendar test:', error);
    return false;
  }
}

// Run the test
testCalendarFunctionality().then(success => {
  console.log(`\nTest completed with ${success ? 'SUCCESS' : 'FAILURE'}`);
});