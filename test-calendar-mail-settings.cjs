/**
 * Test script to verify calendar invites with mail settings are being sent properly
 * This script creates a test calendar event and verifies that invites are sent correctly
 */

require('dotenv').config();

async function importESM(modulePath) {
  return await import(modulePath);
}

async function testCalendarMailSettings() {
  try {
    console.log("Testing calendar invites with mail settings...");
    
    if (!process.env.SENDGRID_API_KEY) {
      console.error("SENDGRID_API_KEY environment variable is required");
      process.exit(1);
    }
    
    // Import calendar util (ESM module)
    const { sendCalendarInvite } = await importESM('./server/dist/utils/calendar.js');
    
    // Create test event
    const startTime = new Date();
    startTime.setHours(startTime.getHours() + 1); // Meeting starts in one hour
    
    const endTime = new Date(startTime);
    endTime.setHours(endTime.getHours() + 1); // Meeting lasts one hour
    
    console.log(`Creating test calendar event from ${startTime.toISOString()} to ${endTime.toISOString()}`);
    
    // Create test event
    const event = {
      title: 'Test Mail Settings Calendar Invite',
      description: 'This is a test calendar invite sent with mail_settings',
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
          name: 'Test Attendee 2',
          email: 'nirmalya@smartgenlearn.com', // Admin email to see if it gets through
        },
      ],
    };
    
    console.log("Sending calendar invite with enhanced mail settings...");
    const result = await sendCalendarInvite(event);
    
    console.log("Calendar invite result:", JSON.stringify(result, null, 2));
    
    if (result.success) {
      console.log("✅ Calendar invite sent successfully!");
    } else {
      console.error("❌ Failed to send calendar invite:", result.message);
    }
    
  } catch (error) {
    console.error("Error during test:", error);
  }
}

testCalendarMailSettings();