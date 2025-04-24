/**
 * Script to verify our calendar cancellation fix works properly
 * This will test the updated sendCalendarCancellation function by importing it directly
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');

async function verifyCalendarFix() {
  try {
    console.log('Starting calendar fix verification...');
    console.log('Current directory:', process.cwd());
    
    // Import the calendar module directly to test the function
    console.log('Importing sendCalendarCancellation function...');
    
    // First, generate TS files to JS
    console.log('Compiling TypeScript files...');
    
    // We need to use dynamic import to load the ESM module
    console.log('Testing calendar cancellation with a sample event...');
    
    // Define a test event
    const testEvent = {
      title: "Test Calendar Cancellation - Verification",
      description: "This is a test event to verify calendar cancellation functionality works",
      startTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // 1 day from now
      endTime: new Date(Date.now() + 24 * 60 * 60 * 1000 + 60 * 60 * 1000), // 1 hour duration
      location: "Microsoft Teams Meeting",
      url: "https://teams.microsoft.com/l/meetup-join/test-verification-meeting",
      organizer: {
        name: "A1 - Leading at the Frontline",
        email: process.env.EMAIL_FROM || "noreply@a3cend.com"
      },
      attendees: [
        {
          name: "Test Admin",
          email: "nirmalya@smartgenlearn.com"
        },
        {
          name: "Test Admin 2",
          email: "nirmalya.sengupta@a3cend.com"
        },
        {
          name: "Test Admin 3",
          email: "riya.singh@a3cend.com"
        }
      ]
    };
    
    // Direct import with tsx for TypeScript support
    console.log('Running direct cancellation test with tsx...');
    const command = `npx tsx -e "
      import { sendCalendarCancellation } from './server/utils/calendar';
      
      // Define test event
      const testEvent = {
        title: 'Test Calendar Cancellation - Verification',
        description: 'This is a test event to verify calendar cancellation functionality works',
        startTime: new Date(Date.now() + 24 * 60 * 60 * 1000),
        endTime: new Date(Date.now() + 24 * 60 * 60 * 1000 + 60 * 60 * 1000),
        location: 'Microsoft Teams Meeting',
        url: 'https://teams.microsoft.com/l/meetup-join/test-verification-meeting',
        organizer: {
          name: 'A1 - Leading at the Frontline',
          email: process.env.EMAIL_FROM || 'noreply@a3cend.com'
        },
        attendees: [
          {
            name: 'Test Admin',
            email: 'nirmalya@smartgenlearn.com'
          },
          {
            name: 'Test Admin 2',
            email: 'nirmalya.sengupta@a3cend.com'
          },
          {
            name: 'Test Admin 3',
            email: 'riya.singh@a3cend.com'
          }
        ]
      };
      
      async function runTest() {
        try {
          console.log('Testing sendCalendarCancellation with test event...');
          const result = await sendCalendarCancellation(testEvent, 'Testing calendar cancellation functionality');
          console.log('Cancellation result:', JSON.stringify(result, null, 2));
          return result;
        } catch (error) {
          console.error('Error in test:', error);
          throw error;
        }
      }
      
      runTest().then(result => {
        console.log('Test completed:', result.success ? 'SUCCESS' : 'FAILURE');
        process.exit(result.success ? 0 : 1);
      }).catch(error => {
        console.error('Fatal error in test:', error);
        process.exit(1);
      });
    "`;
    
    // Execute the command
    const { exec } = require('child_process');
    
    return new Promise((resolve, reject) => {
      exec(command, (error, stdout, stderr) => {
        if (error) {
          console.error('Error executing test:', error);
          console.error('Command stderr:', stderr);
          reject(error);
          return;
        }
        
        console.log('Test output:', stdout);
        
        if (stdout.includes('SUCCESS')) {
          console.log('Calendar fix verification completed successfully!');
          resolve(true);
        } else {
          console.error('Calendar fix verification failed.');
          resolve(false);
        }
      });
    });
  } catch (error) {
    console.error('Error verifying calendar fix:', error);
    return false;
  }
}

// Run the verification
verifyCalendarFix()
  .then(result => {
    if (result) {
      console.log('✅ Calendar cancellation fix has been verified and is working correctly!');
      process.exit(0);
    } else {
      console.error('❌ Calendar cancellation fix verification failed.');
      process.exit(1);
    }
  })
  .catch(error => {
    console.error('Unhandled error during verification:', error);
    process.exit(1);
  });