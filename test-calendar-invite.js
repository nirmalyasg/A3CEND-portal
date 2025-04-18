/**
 * Test script to verify calendar invites include coach emails correctly
 * This script will simulate the calendar invite process with dummy data
 */

// Import required modules using ES modules syntax
import path from 'path';
// Import calendar utility directly
import { sendCalendarInvite } from './server/utils/calendar.js';

// Create a test event with a coach and learner
async function testCalendarInvite() {
  console.log("=== TESTING CALENDAR INVITES WITH COACH AND LEARNER ===");
  
  // Create a test event with coaching session details
  const testEvent = {
    title: 'Test Coaching Session',
    description: 'This is a test coaching session for debugging.',
    startTime: new Date(Date.now() + 3600000), // 1 hour from now
    endTime: new Date(Date.now() + 7200000),   // 2 hours from now
    location: 'https://example.com/coaching/sessions/123/meeting',
    url: 'https://example.com/coaching/sessions/123/meeting',
    organizer: {
      name: 'Test Coach',
      email: 'coach@example.com'
    },
    attendees: [
      {
        name: 'Test Coach',
        email: 'coach@example.com'
      },
      {
        name: 'Test Learner',
        email: 'learner@example.com'
      }
    ]
  };

  // Log the test event details
  console.log('Testing calendar invite with:', {
    title: testEvent.title,
    organizer: testEvent.organizer,
    attendees: testEvent.attendees.map(a => `${a.name} <${a.email}>`)
  });

  try {
    // This won't actually send emails since we don't have SMTP configured,
    // but it will log the attendees processing logic
    const result = await sendCalendarInvite(testEvent);
    console.log('Calendar invite processing complete. Result:', result);
    
    // Now test a case where coach is missing from attendees
    console.log("\n=== TESTING CALENDAR INVITES WITH MISSING COACH ===");
    const testEvent2 = {
      ...testEvent,
      attendees: [
        {
          name: 'Test Learner',
          email: 'learner@example.com'
        }
      ]
    };
    
    console.log('Testing calendar invite with missing coach:', {
      title: testEvent2.title,
      organizer: testEvent2.organizer,
      attendees: testEvent2.attendees.map(a => `${a.name} <${a.email}>`)
    });
    
    const result2 = await sendCalendarInvite(testEvent2);
    console.log('Calendar invite with missing coach - processing complete. Result:', result2);
    
  } catch (err) {
    console.error('Error in calendar invite test:', err);
  }
}

// Run the test
testCalendarInvite().then(() => {
  console.log('Test script completed successfully');
}).catch(err => {
  console.error('Test script failed:', err);
});