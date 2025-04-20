/**
 * Test script to directly test calendar invite functionality
 * This will create a test calendar invite and send it directly using the SendGrid API
 * Run with: npx tsx test-calendar-invite-direct.js
 */
import 'dotenv/config';
import { promises as fs } from 'fs';

async function testCalendarInvite() {
  console.log("=== TESTING CALENDAR INVITE FUNCTIONALITY ===");

  try {
    // Import the calendar module from ESM
    const { sendCalendarInvite } = await import('./server/utils/calendar.ts');

    // Create a test event (similar to what's created in the coaching routes)
    const startTime = new Date();
    startTime.setHours(startTime.getHours() + 1); // 1 hour from now
    const endTime = new Date(startTime);
    endTime.setHours(endTime.getHours() + 1); // 2 hours from now

    // Test event details
    const testEvent = {
      title: "Test Coaching Session Invite",
      description: "This is a test calendar invite to verify the functionality.",
      startTime: startTime,
      endTime: endTime,
      location: "https://meet.a3cend.com/test-invite-meeting",
      url: "https://meet.a3cend.com/test-invite-meeting",
      organizer: {
        name: "Test Coach",
        email: "noreply@a3cend.com"
      },
      attendees: [
        {
          name: "Test Learner",
          email: "nirmalya@smartgenlearn.com" // Use a whitelisted email
        },
        {
          name: "Test Coach",
          email: "noreply@a3cend.com"
        }
      ]
    };

    console.log(`Created test event with title: ${testEvent.title}`);
    console.log(`Start time: ${testEvent.startTime.toISOString()}`);
    console.log(`End time: ${testEvent.endTime.toISOString()}`);
    console.log(`Attendees: ${testEvent.attendees.map(a => a.email).join(', ')}`);

    // Send the calendar invite
    console.log("\nSending calendar invitation...");
    const result = await sendCalendarInvite(testEvent);

    // Print the result
    console.log("\nCalendar invite result:");
    console.log(JSON.stringify(result, null, 2));

    if (result.success) {
      console.log("\n✅ Calendar invite sent successfully!");
    } else {
      console.log("\n❌ Failed to send calendar invite:", result.message);
    }
  } catch (error) {
    console.error("Error testing calendar invite:", error);
  }

  console.log("\n=== CALENDAR INVITE TEST COMPLETE ===");
}

// Run the test
testCalendarInvite();