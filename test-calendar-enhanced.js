/**
 * Test script for enhanced calendar functionality
 * This script tests the calendar invite/update/cancel functionality with
 * the improved UID generation and sequence handling.
 */

import * as dotenv from 'dotenv';
import { MailService } from '@sendgrid/mail';
import ical from 'ical-generator';

// Initialize environment variables
dotenv.config();

// Test function 
async function testEnhancedCalendar() {
  console.log("Testing enhanced calendar functionality...");
  
  // Import the calendar utility
  const { 
    sendCalendarInvite, 
    sendCalendarCancellation,
    generateICalendarEvent,
    generateConsistentEventUid 
  } = await import('./server/utils/calendar.ts');
  
  // Create test event
  const testEvent = {
    title: "Enhanced Calendar Test",
    description: "Testing the improved calendar functionality with sequence management",
    startTime: new Date(Date.now() + 3600000), // 1 hour from now
    endTime: new Date(Date.now() + 7200000),  // 2 hours from now 
    location: "Online Meeting",
    url: "https://meet.a3cend.com/test-enhanced-calendar",
    organizer: {
      name: "Test Organizer",
      email: "test@a3cend.com"
    },
    attendees: [
      {
        name: "Test Attendee",
        email: "test-recipient@example.com" // Replace with a valid test email
      }
    ]
  };
  
  // Generate a consistent UID
  const eventUid = generateConsistentEventUid(testEvent);
  console.log("Generated consistent UID:", eventUid);
  
  // Step 1: Send initial calendar invite
  console.log("\n=== STEP 1: Sending initial calendar invite ===");
  const inviteResult = await sendCalendarInvite(testEvent);
  console.log("Invite result:", inviteResult);
  
  // Step 2: Update the event (change time)
  console.log("\n=== STEP 2: Updating event (changing time) ===");
  const updatedEvent = {
    ...testEvent,
    title: "UPDATED: Enhanced Calendar Test",
    startTime: new Date(Date.now() + 4800000), // 1.5 hours from now
    endTime: new Date(Date.now() + 8400000),   // 2.5 hours from now
  };
  
  // Verify the UIDs are the same despite time change (they should be with our improved logic)
  const updatedUid = generateConsistentEventUid(updatedEvent);
  console.log("Original UID:", eventUid);
  console.log("Updated event UID:", updatedUid);
  console.log("UIDs match:", eventUid === updatedUid ? "YES (success)" : "NO (error)");
  
  // Send the update
  const updateResult = await sendCalendarInvite(updatedEvent);
  console.log("Update result:", updateResult);
  
  // Step 3: Cancel the event
  console.log("\n=== STEP 3: Cancelling the event ===");
  const cancelResult = await sendCalendarCancellation(
    updatedEvent, 
    "Testing cancellation with enhanced calendar functionality"
  );
  console.log("Cancellation result:", cancelResult);
  
  console.log("\nEnhanced calendar test completed!");
}

// Run the test
console.log("Starting enhanced calendar test...");
testEnhancedCalendar()
  .then(() => console.log("Test complete!"))
  .catch(error => console.error("Test failed:", error));