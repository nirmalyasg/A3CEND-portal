/**
 * Enhanced test script for calendar cancellation functionality
 * This script directly tests the fixed calendar cancellation to verify it works correctly
 */

// Import dotenv to load environment variables
require('dotenv').config();

// Mock the SendGrid module to avoid actual API calls during testing
// when running isolated tests
const mockSendGridEmail = async (params) => {
  console.log("MOCK: SendGrid email would be sent with params:", {
    to: params.to,
    from: params.from,
    subject: params.subject,
    attachments: params.attachments ? params.attachments.length + " attachments" : "No attachments"
  });
  return true;
};

// Load the calendar module
const calendarModule = require('./server/utils/calendar');
const sendCalendarInvite = calendarModule.sendCalendarInvite;
const sendCalendarCancellation = calendarModule.sendCalendarCancellation;
const generateConsistentEventUid = calendarModule.generateConsistentEventUid;

// Define a test event for both invite and cancellation
const testEvent = {
  title: "Test Enhanced Cancellation Event",
  description: "This is a test event to verify that cancellation properly removes events from calendars",
  startTime: new Date(Date.now() + 3600000), // 1 hour from now
  endTime: new Date(Date.now() + 7200000),   // 2 hours from now
  location: "Virtual Meeting Room",
  url: "https://meeting.a3cend.com/test-session",
  organizer: {
    name: "Test Organizer",
    email: "noreply@a3cend.com" 
  },
  attendees: [
    {
      name: "Test User",
      email: process.env.TEST_EMAIL || "nirmalya@smartgenlearn.com"
    },
    {
      name: "Nirmalya Ghosh",
      email: "nirmalya@smartgenlearn.com"
    }
  ]
};

// Test function to send invite then cancellation
async function testEnhancedCancellation() {
  try {
    console.log("===== ENHANCED CALENDAR CANCELLATION TEST =====");
    console.log(`Testing with event: ${testEvent.title}`);
    console.log(`Start time: ${testEvent.startTime.toISOString()}`);
    console.log(`Test attendees: ${testEvent.attendees.map(a => a.email).join(', ')}`);
    console.log(`Using SendGrid API key: ${process.env.SENDGRID_API_KEY ? "Configured" : "Not configured"}`);

    // Step 1: Send the initial calendar invite
    console.log("\n=== STEP 1: SENDING INITIAL INVITE ===");
    
    // Generate a consistent UID to use for both invite and cancellation
    const eventUid = generateConsistentEventUid(testEvent);
    console.log(`Using consistent event UID: ${eventUid}`);
    
    const inviteResult = await sendCalendarInvite(testEvent, {
      forceUid: eventUid,
      sequenceNumber: 0,
      method: 'REQUEST'
    });
    
    console.log("Calendar invite result:", inviteResult);
    
    if (!inviteResult.success) {
      throw new Error(`Failed to send initial invite: ${inviteResult.message}`);
    }
    
    console.log("Calendar invite sent successfully!");
    
    // Step 2: Wait a bit then send cancellation
    console.log("\n=== STEP 2: WAITING BEFORE CANCELLATION ===");
    await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
    
    console.log("\n=== STEP 3: SENDING CANCELLATION ===");
    // Send the cancellation using the exact same event details and UID
    const cancellationResult = await sendCalendarCancellation(
      testEvent, 
      "Test cancellation - this meeting is no longer needed",
      {
        forceUid: eventUid,
        sequenceNumber: 1,
        method: 'CANCEL'
      }
    );
    
    console.log("Calendar cancellation result:", cancellationResult);
    
    if (!cancellationResult.success) {
      throw new Error(`Failed to send cancellation: ${cancellationResult.message}`);
    }
    
    console.log("Calendar cancellation sent successfully!");
    console.log("\n===== TEST COMPLETED SUCCESSFULLY =====");
    console.log("If all went well, you should see the event disappear from your calendar.");
    
  } catch (error) {
    console.error("ERROR during calendar test:", error);
  }
}

// Run the test
testEnhancedCancellation();