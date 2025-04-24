/**
 * Test script for SendGrid calendar invite functionality
 * This directly tests the calendar invite generation and sending
 * without going through the API endpoints
 */

import 'dotenv/config';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);

// We need to use dynamic import since the calendar module is in CommonJS format
async function runTest() {
  const calendar = await import('./server/utils/calendar.js');
  const { sendCalendarInvite } = calendar;

async function testSendGridCalendarInvite() {
  console.log("=== Testing SendGrid Calendar Invite ===");
  
  // Check if SendGrid API key is set
  if (!process.env.SENDGRID_API_KEY) {
    console.error("SENDGRID_API_KEY is not set. Please make sure it's added to your environment variables.");
    return false;
  }
  
  console.log("SENDGRID_API_KEY is set, proceeding with test...");
  
  // Create a test calendar event
  const startTime = new Date();
  startTime.setMinutes(startTime.getMinutes() + 30); // 30 minutes from now
  
  const endTime = new Date(startTime);
  endTime.setMinutes(endTime.getMinutes() + 60); // 1 hour meeting
  
  // Create the test calendar event object
  const calendarEvent = {
    title: "Test Coaching Session - " + new Date().toISOString(),
    description: "This is a test calendar invite to verify SendGrid functionality. Please disregard this invitation.",
    startTime: startTime,
    endTime: endTime,
    location: "https://meeting.a3cend.com/test-meeting",
    url: "https://meeting.a3cend.com/test-meeting",
    organizer: {
      name: "Test Coach",
      email: "noreply@a3cend.com"
    },
    attendees: [
      {
        name: "Test User",
        email: "nirmalya@smartgenlearn.com" // Use a real email for testing
      }
    ]
  };
  
  console.log("Sending calendar invite with the following details:");
  console.log(`- Title: ${calendarEvent.title}`);
  console.log(`- Start Time: ${calendarEvent.startTime.toISOString()}`);
  console.log(`- End Time: ${calendarEvent.endTime.toISOString()}`);
  console.log(`- Organizer: ${calendarEvent.organizer.name} <${calendarEvent.organizer.email}>`);
  console.log(`- Attendees: ${calendarEvent.attendees.map(a => `${a.name} <${a.email}>`).join(', ')}`);
  
  try {
    // Send the calendar invite
    const result = await sendCalendarInvite(calendarEvent);
    
    console.log("\nCalendar invite send result:", result);
    
    if (result.success) {
      console.log("✅ Calendar invite sent successfully!");
      if (result.details?.invitesSent > 0) {
        console.log(`Sent ${result.details.invitesSent} invites successfully`);
      }
      if (result.details?.invitesFailed > 0) {
        console.log(`Failed to send ${result.details.invitesFailed} invites`);
      }
    } else {
      console.log("❌ Calendar invite failed to send!");
      console.log("Error details:", result.message);
      if (result.details?.error) {
        console.log("Error: ", result.details.error);
      }
    }
    
    return result.success;
  } catch (error) {
    console.error("Error sending calendar invite:", error);
    return false;
  }
}

// Execute the test
testSendGridCalendarInvite()
  .then(success => {
    console.log(`\nTest ${success ? 'PASSED ✅' : 'FAILED ❌'}`);
    if (!success) {
      process.exit(1);
    }
  })
  .catch(error => {
    console.error("Test execution error:", error);
    process.exit(1);
  });