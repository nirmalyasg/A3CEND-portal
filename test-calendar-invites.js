/**
 * Test script to verify calendar invites/cancellations are being sent properly
 * This script creates a test session and verifies that invites are sent correctly to all participants
 */

import { sendCalendarInvite, sendCalendarCancellation } from './server/utils/calendar.js';

// Setup test event
const testEvent = {
  title: "Test Calendar Session",
  description: "This is a test session to verify calendar invites are working correctly",
  startTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
  endTime: new Date(Date.now() + 25 * 60 * 60 * 1000), // Tomorrow + 1 hour
  location: "Teams Meeting",
  url: "https://teams.microsoft.com/l/meetup-join/test-session",
  organizer: {
    name: "Test Coach",
    email: "nirmalya@smartgenlearn.com" // Coach email
  },
  attendees: [
    {
      name: "Learner",
      email: "harisadhan.sengupta@gmail.com" // Learner email
    },
    {
      name: "Coach",  
      email: "nirmalya@smartgenlearn.com" // Coach email
    },
    {
      name: "Admin",
      email: "nirmalya@smartgenlearn.com" // Admin email
    }
  ]
};

async function testCalendarInvite() {
  console.log("===== TESTING CALENDAR INVITE =====");
  console.log(`Test event: ${testEvent.title}`);
  console.log(`Start: ${testEvent.startTime}`);
  console.log(`Attendees: ${testEvent.attendees.map(a => a.email).join(', ')}`);
  
  try {
    // Send calendar invite
    console.log("Sending calendar invite...");
    const inviteResult = await sendCalendarInvite(testEvent);
    console.log("Calendar invite result:", JSON.stringify(inviteResult, null, 2));
    
    // Wait 5 seconds before sending cancellation
    console.log("Waiting 5 seconds before sending cancellation...");
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Send calendar cancellation
    console.log("===== TESTING CALENDAR CANCELLATION =====");
    console.log("Sending calendar cancellation...");
    const cancelResult = await sendCalendarCancellation(
      testEvent,
      "This test session has been cancelled",
      {
        method: 'CANCEL',
        sequenceNumber: 3
      }
    );
    console.log("Calendar cancellation result:", JSON.stringify(cancelResult, null, 2));
    
    console.log("===== TEST COMPLETED =====");
    console.log("Check your email to verify that both invite and cancellation were received");
  } catch (error) {
    console.error("Error testing calendar functionality:", error);
  }
}

testCalendarInvite().catch(console.error);