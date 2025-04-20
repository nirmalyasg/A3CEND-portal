/**
 * Direct test script for calendar functionality
 * This file should be run with tsx (TypeScript Node.js executor) directly from the server directory
 */

// Import directly from the TypeScript files
import { sendCalendarInvite, sendCalendarCancellation } from './utils/calendar';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

async function testCalendarWhitelist() {
  console.log('=== TESTING CALENDAR WHITELIST FILTERING ===');
  
  // Create a test event with mixed email recipients
  const testEvent = {
    title: "Whitelist Test Event",
    description: "Testing the email whitelist filtering functionality",
    startTime: new Date(Date.now() + 3600000), // 1 hour from now
    endTime: new Date(Date.now() + 7200000),   // 2 hours from now
    location: "Online Meeting",
    url: "https://meet.a3cend.com/test-meeting",
    organizer: {
      name: "Test Organizer",
      email: "noreply@a3cend.com"
    },
    attendees: [
      // Whitelisted emails (should be kept)
      {
        name: "Nirmalya",
        email: "nirmalya@smartgenlearn.com"
      },
      {
        name: "A3cend Admin",
        email: "admin@a3cend.com" 
      },
      // Non-whitelisted emails (should be filtered out)
      {
        name: "External User",
        email: "user@example.com"
      },
      {
        name: "Gmail User",
        email: "user@gmail.com"
      }
    ]
  };
  
  console.log('Created test event with these attendees:');
  testEvent.attendees.forEach(a => console.log(` - ${a.name} <${a.email}>`));
  
  try {
    // Test calendar invitation
    console.log('\nSending calendar invitation...');
    const inviteResult = await sendCalendarInvite(testEvent);
    console.log('Invitation result:', inviteResult);
    
    // Test calendar cancellation
    console.log('\nSending calendar cancellation...');
    const cancelResult = await sendCalendarCancellation(testEvent, "Testing cancellation whitelist filtering");
    console.log('Cancellation result:', cancelResult);
    
    console.log('\n=== CALENDAR WHITELIST TEST COMPLETE ===');
  } catch (error) {
    console.error('Error during calendar test:', error);
  }
}

// Run the test
testCalendarWhitelist()
  .then(() => console.log('Test completed successfully'))
  .catch(error => console.error('Test failed:', error));