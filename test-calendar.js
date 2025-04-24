// Direct test script for calendar functionality
import { generateICalendarEvent } from './server/utils/calendar.ts';

async function testCalendar() {
  try {
    console.log("Testing calendar functionality...");
    
    // Create test event
    const testEvent = {
      title: 'Test Coaching Session',
      description: 'This is a test session with reminders',
      startTime: new Date(Date.now() + 3600000), // 1 hour from now
      endTime: new Date(Date.now() + 7200000),   // 2 hours from now
      location: 'Zoom Meeting Room',
      url: 'https://zoom.us/j/123456789',
      organizer: {
        name: 'Test Coach',
        email: 'coach@example.com'
      },
      attendees: [
        {
          name: 'Test Learner',
          email: 'learner@example.com'
        }
      ]
    };
    
    console.log("Created test event:", testEvent);
    
    // Generate the calendar file
    const icalContent = generateICalendarEvent(testEvent);
    
    // Check for proper formatting (CRLF line endings)
    const hasCRLF = icalContent.includes('\r\n');
    console.log('iCalendar has CRLF line endings:', hasCRLF);
    
    // Count VALARM components (reminders)
    const alarmCount = (icalContent.match(/BEGIN:VALARM/g) || []).length;
    console.log(`Found ${alarmCount} reminders in the calendar file.`);
    
    // Check for reminder triggers
    const triggers = icalContent.match(/TRIGGER.*;?-PT\d+M/g) || [];
    console.log('Reminder triggers found:', triggers);
    
    // Check specific reminder details
    console.log("\nSample of calendar content:");
    console.log(icalContent.slice(0, 500) + "...");
    
    return true;
  } catch (error) {
    console.error('Error testing calendar:', error);
    return false;
  }
}

testCalendar()
  .then(success => console.log("Test completed. Success:", success))
  .catch(err => console.error("Test failed with error:", err));
