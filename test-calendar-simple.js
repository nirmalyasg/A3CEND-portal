/**
 * Simple test script for calendar functionality
 * This script uses the ESM format to match project configuration
 */

// Import required modules
import dotenv from 'dotenv';
import { readFile } from 'fs/promises';

// Load environment variables
dotenv.config();

async function main() {
  try {
    console.log('=== SIMPLIFIED CALENDAR TEST ===');
    
    // Dynamically import calendar utils to handle ESM <-> CJS interoperability
    const { default: calendarModule } = await import('./server/utils/calendar.js');
    const { sendCalendarInvite, sendCalendarCancellation } = calendarModule;
    
    // Create a test event
    const testEvent = {
      title: "Calendar Whitelist Test",
      description: "Testing email whitelist filtering for calendar invites",
      startTime: new Date(Date.now() + 3600000), // 1 hour from now
      endTime: new Date(Date.now() + 7200000),   // 2 hours from now
      location: "Online Meeting",
      url: "https://meet.a3cend.com/test-meeting",
      organizer: {
        name: "Test Organizer",
        email: "noreply@a3cend.com"
      },
      attendees: [
        // Whitelisted emails
        {
          name: "Nirmalya",
          email: "nirmalya@smartgenlearn.com"
        },
        {
          name: "A3cend Admin",
          email: "admin@a3cend.com" 
        },
        // Non-whitelisted emails
        {
          name: "External User",
          email: "user@example.com"
        }
      ]
    };
    
    console.log('Created test event with attendees:');
    testEvent.attendees.forEach(a => console.log(` - ${a.name} <${a.email}>`));
    
    // First, test calendar invite
    console.log('\nSending calendar invite...');
    try {
      const inviteResult = await sendCalendarInvite(testEvent);
      console.log('Calendar invite result:', inviteResult);
    } catch (inviteError) {
      console.error('Error sending calendar invite:', inviteError);
    }
    
    // Then, test calendar cancellation
    console.log('\nSending calendar cancellation...');
    try {
      const cancelResult = await sendCalendarCancellation(testEvent, "Testing cancellation functionality");
      console.log('Calendar cancellation result:', cancelResult);
    } catch (cancelError) {
      console.error('Error sending calendar cancellation:', cancelError);
    }
    
    console.log('\n=== CALENDAR TEST COMPLETE ===');
  } catch (error) {
    console.error('Test error:', error);
  }
}

// Execute the test
main()
  .then(() => console.log('Test completed successfully'))
  .catch(err => console.error('Test failed:', err));