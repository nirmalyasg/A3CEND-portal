/**
 * Test script to verify SendGrid calendar invite functionality
 * This test will:
 * 1. Create a test calendar event
 * 2. Send a calendar invite via SendGrid
 * 3. Send a calendar cancellation via SendGrid
 * 
 * Run with: node test-sendgrid-calendar.mjs
 */

// Import required modules - .mjs extension explicitly marks this as an ES module
import dotenv from 'dotenv';
dotenv.config();

// Dynamic import for calendar utils
async function runTest() {
  try {
    // Dynamically import the calendar utils (needed because they are TypeScript)
    const calendarModule = await import('./server/utils/calendar.js');
    const { sendCalendarInvite, sendCalendarCancellation } = calendarModule;

    console.log("Testing SendGrid calendar invite functionality");
    console.log("SENDGRID_API_KEY configured:", !!process.env.SENDGRID_API_KEY);
    
    // Validate SendGrid API key
    if (!process.env.SENDGRID_API_KEY) {
      console.error("ERROR: SENDGRID_API_KEY not configured in .env file");
      console.log("Please set SENDGRID_API_KEY environment variable before running this test");
      process.exit(1);
    }
    
    // Set up a test email address (use your own email for testing)
    const testEmail = process.env.TEST_EMAIL || "your-email@example.com";
    console.log(`Using test email: ${testEmail}`);
    console.log("NOTE: Please replace with your actual email in TEST_EMAIL env var for proper testing");
    
    // Create test calendar event (starting in 1 hour, lasting 30 minutes)
    const startTime = new Date();
    startTime.setHours(startTime.getHours() + 1);
    startTime.setMinutes(0); // Start at the next hour
    
    const endTime = new Date(startTime);
    endTime.setMinutes(endTime.getMinutes() + 30); // 30 minute meeting
    
    const calendarEvent = {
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
      endTime: calendarEvent.endTime.toISOString(),
      attendees: calendarEvent.attendees.map(a => a.email).join(", ")
    });
    
    // Step 1: Send calendar invite
    console.log("\n1. Sending calendar invite via SendGrid...");
    const inviteResult = await sendCalendarInvite(calendarEvent);
    console.log("Calendar invite result:", JSON.stringify(inviteResult, null, 2));
    
    if (!inviteResult.success) {
      console.error("Calendar invite failed to send");
      process.exit(1);
    }
    
    console.log("Calendar invite sent successfully!");
    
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
      console.error("Calendar cancellation failed to send");
      process.exit(1);
    }
    
    console.log("Calendar cancellation sent successfully!");
    console.log("\nTest completed successfully!");
  } catch (error) {
    console.error("Test failed with error:", error);
    process.exit(1);
  }
}

// Run the test
runTest();