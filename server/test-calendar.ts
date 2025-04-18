/**
 * Test module for the SendGrid calendar functionality
 * This is an internal test file that can be imported and used within the server
 */

import { sendCalendarInvite, sendCalendarCancellation, CalendarEvent } from './utils/calendar';

/**
 * Run a calendar notification test using the test email address
 * @returns Test result details
 */
export async function testCalendarNotifications(): Promise<{
  success: boolean;
  inviteResult?: any;
  cancellationResult?: any;
  error?: string;
}> {
  try {
    console.log("=== RUNNING CALENDAR NOTIFICATION TEST ===");
    console.log("SendGrid API key configured:", !!process.env.SENDGRID_API_KEY);
    
    // Validate SendGrid API key
    if (!process.env.SENDGRID_API_KEY) {
      return {
        success: false,
        error: "SENDGRID_API_KEY not configured in environment"
      };
    }
    
    // Set up a test email address
    const testEmail = process.env.TEST_EMAIL || 'nirmalya@smartgenlearn.com';
    console.log(`Using test email: ${testEmail}`);
    
    // Create test calendar event (starting in 1 hour, lasting 30 minutes)
    const startTime = new Date();
    startTime.setHours(startTime.getHours() + 1);
    startTime.setMinutes(0); // Start at the next hour
    
    const endTime = new Date(startTime);
    endTime.setMinutes(endTime.getMinutes() + 30); // 30 minute meeting
    
    const calendarEvent: CalendarEvent = {
      title: "Test Coaching Session - SendGrid",
      description: "This is a test coaching session to verify SendGrid calendar invite functionality.\n\nPlease ignore this test meeting.",
      startTime: startTime,
      endTime: endTime,
      location: "Virtual Meeting",
      url: "https://example.com/meeting-test",
      organizer: {
        name: "Test Coach",
        email: testEmail
      },
      attendees: [
        {
          name: "Test Attendee",
          email: testEmail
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
      return {
        success: false,
        inviteResult,
        error: "Calendar invite failed to send"
      };
    }
    
    console.log("Calendar invite sent successfully!");
    
    // Wait 3 seconds before sending cancellation
    console.log("\nWaiting 3 seconds before sending cancellation...");
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Step 2: Send calendar cancellation
    console.log("\n2. Sending calendar cancellation via SendGrid...");
    const cancellationResult = await sendCalendarCancellation(
      calendarEvent, 
      "This was a test meeting that has been cancelled"
    );
    console.log("Calendar cancellation result:", JSON.stringify(cancellationResult, null, 2));
    
    if (!cancellationResult.success) {
      return {
        success: true, // Still consider partial success
        inviteResult,
        cancellationResult,
        error: "Calendar invite sent but cancellation failed"
      };
    }
    
    console.log("Calendar cancellation sent successfully!");
    console.log("=== TEST COMPLETED SUCCESSFULLY ===");
    
    return {
      success: true,
      inviteResult,
      cancellationResult
    };
  } catch (error) {
    console.error("Calendar test failed with error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}