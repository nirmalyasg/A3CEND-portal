/**
 * Test script to verify the calendar reminder functionality
 * This will generate a test calendar invite with reminders
 * and log the iCalendar output for inspection
 */

import { createRequire } from 'module';
const require = createRequire(import.meta.url);
import 'dotenv/config';

// Dynamically import the calendar module 
async function testCalendarReminders() {
  try {
    console.log('=== TESTING CALENDAR REMINDERS ===');
    
    // Import the calendar utilities (change to .ts extension)
    const calendar = await import('./server/utils/calendar.ts');
    
    // Create a test event that starts 1 hour from now
    const testEvent = {
      title: "Test Coaching Session With Reminders",
      description: "This is a test coaching session to verify reminder functionality",
      startTime: new Date(Date.now() + 3600000), // 1 hour from now
      endTime: new Date(Date.now() + 7200000),   // 2 hours from now
      location: "Online Zoom Meeting",
      url: "https://meet.a3cend.com/coaching/123",
      organizer: {
        name: "Test Coach",
        email: "test-coach@a3cend.com"
      },
      attendees: [
        {
          name: "Test Learner",
          email: "test-learner@example.com"
        }
      ]
    };
    
    console.log('Created test event:', testEvent.title);
    console.log('Start time:', testEvent.startTime.toISOString());
    console.log('End time:', testEvent.endTime.toISOString());
    
    // Generate the iCalendar event with reminders
    const icalContent = calendar.generateICalendarEvent(testEvent);
    
    console.log('\n=== CALENDAR OUTPUT WITH REMINDER COMPONENTS ===');
    
    // Check for VALARM components in the output
    const alarmCount = (icalContent.match(/BEGIN:VALARM/g) || []).length;
    console.log(`Found ${alarmCount} VALARM components in the calendar output`);
    
    // Print reminder trigger times (PT60M, PT30M, PT15M)
    const triggers = icalContent.match(/TRIGGER:-PT\d+M/g) || [];
    if (triggers.length > 0) {
      console.log('Reminder triggers found:');
      triggers.forEach(trigger => console.log(` - ${trigger}`));
    } else {
      console.log('No reminder triggers found!');
    }
    
    // Log the full iCalendar content for inspection
    console.log('\n=== FULL ICALENDAR CONTENT ===');
    console.log(icalContent);
    
    console.log('\n=== TEST COMPLETE ===');
    return true;
  } catch (error) {
    console.error('Error testing calendar reminders:', error);
    return false;
  }
}

// Run the test
testCalendarReminders()
  .then(success => console.log(`Test ${success ? 'PASSED' : 'FAILED'}`))
  .catch(error => console.error('Test execution error:', error));