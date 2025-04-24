/**
 * Test script to verify both calendar invites and cancellations work properly
 * This script creates a test calendar event, sends an invite, and then cancels it
 */

require('dotenv').config();

async function importESM(modulePath) {
  return await import(modulePath);
}

async function testCalendarInviteAndCancel() {
  try {
    console.log("Testing calendar invite and cancellation sequence...");
    
    if (!process.env.SENDGRID_API_KEY) {
      console.error("SENDGRID_API_KEY environment variable is required");
      process.exit(1);
    }
    
    // Import calendar util (ESM module)
    const { sendCalendarInvite, sendCalendarCancellation } = await importESM('./server/dist/utils/calendar.js');
    
    // Create test event
    const startTime = new Date();
    startTime.setHours(startTime.getHours() + 2); // Meeting starts in two hours
    
    const endTime = new Date(startTime);
    endTime.setHours(endTime.getHours() + 1); // Meeting lasts one hour
    
    console.log(`Creating test calendar event from ${startTime.toISOString()} to ${endTime.toISOString()}`);
    
    // Create test event
    const event = {
      title: 'Test Invite & Cancel Sequence',
      description: 'This is a test calendar event that will be cancelled shortly',
      startTime: startTime,
      endTime: endTime,
      location: 'Online Meeting',
      url: 'https://microsoft.teams.com/l/meetup-join/test-meeting-url',
      organizer: {
        name: 'Test Organizer',
        email: 'test-organizer@example.com',
      },
      attendees: [
        {
          name: 'Test Attendee',
          email: 'test@example.com', // Replace with your email for testing
        },
        {
          name: 'Test Admin',
          email: 'nirmalya@smartgenlearn.com', // Admin email to see if it gets through
        },
      ],
    };
    
    console.log("Step 1: Sending calendar invite...");
    const inviteResult = await sendCalendarInvite(event);
    
    console.log("Calendar invite result:", JSON.stringify(inviteResult, null, 2));
    
    if (inviteResult.success) {
      console.log("✅ Calendar invite sent successfully!");
      
      // Wait 5 seconds before sending cancellation
      console.log("Waiting 5 seconds before sending cancellation...");
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      console.log("Step 2: Sending calendar cancellation...");
      const cancellationResult = await sendCalendarCancellation(event, "Test cancellation");
      
      console.log("Calendar cancellation result:", JSON.stringify(cancellationResult, null, 2));
      
      if (cancellationResult.success) {
        console.log("✅ Calendar cancellation sent successfully!");
      } else {
        console.error("❌ Failed to send calendar cancellation:", cancellationResult.message);
      }
      
    } else {
      console.error("❌ Failed to send calendar invite:", inviteResult.message);
    }
    
  } catch (error) {
    console.error("Error during test:", error);
  }
}

testCalendarInviteAndCancel();