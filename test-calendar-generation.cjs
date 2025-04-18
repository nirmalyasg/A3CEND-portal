/**
 * Simple test for calendar generation - CommonJS version
 */

const icalGenerator = require('ical-generator').default;
const nodemailer = require('nodemailer');

// Simplified version of the generateICalendarEvent function
function generateICalendarEvent(event) {
  try {
    // Create calendar with simple config
    const calendar = icalGenerator({ name: 'Test Calendar' });
    
    // Create the event with basic properties
    const calendarEvent = calendar.createEvent({
      start: event.startTime,
      end: event.endTime,
      summary: event.title,
      description: event.description, // Don't append URL to description anymore
      location: event.location,
      url: event.url
    });
    
    // Generate a deterministic UID
    const eventKey = `${event.title}-${event.startTime.toISOString()}`;
    const deterministicUid = Buffer.from(eventKey).toString('base64').replace(/[^a-zA-Z0-9]/g, '');
    calendarEvent.uid(`test-meeting-${deterministicUid}@lms.example.com`);
    
    // Add organizer
    calendarEvent.organizer({
      name: event.organizer.name,
      email: event.organizer.email
    });
    
    // Add attendees
    for (const attendee of event.attendees) {
      calendarEvent.createAttendee({
        name: attendee.name,
        email: attendee.email,
        rsvp: true
      });
    }
    
    // Manually set the method to REQUEST
    const calendarString = calendar.toString();
    const calendarWithMethod = calendarString.replace(
      'BEGIN:VCALENDAR', 
      'BEGIN:VCALENDAR\nMETHOD:REQUEST'
    );
    
    return calendarWithMethod;
  } catch (error) {
    console.error("Error generating iCalendar event:", error);
    return null;
  }
}

// Test function
function testCalendarGeneration() {
  console.log("Testing calendar generation...");
  
  // Create a test event
  const event = {
    title: "Test Coaching Session",
    description: "This is a test coaching session with in-app meeting URL",
    startTime: new Date(),
    endTime: new Date(Date.now() + 60 * 60 * 1000), // 1 hour from now
    location: "https://replit.com/coaching/sessions/123/meeting",
    url: "https://replit.com/coaching/sessions/123/meeting",
    organizer: {
      name: "Test Coach",
      email: "coach@example.com"
    },
    attendees: [
      {
        name: "Test Learner",
        email: "learner@example.com"
      }
    ]
  };
  
  // Generate the iCalendar event
  const icalContent = generateICalendarEvent(event);
  
  if (!icalContent) {
    console.error("Failed to generate iCalendar content");
    return false;
  }
  
  console.log("=== Generated iCalendar Content ===");
  console.log(icalContent);
  console.log("===================================");
  
  // Check if direct Jitsi URLs are present
  const containsJitsiUrl = icalContent.includes('meet.jit.si');
  console.log(`Calendar contains direct Jitsi URL: ${containsJitsiUrl ? 'YES (Problem!)' : 'NO (Good!)'}`);
  
  // Check if in-app meeting URL is present correctly
  const containsInAppUrl = icalContent.includes('coaching/sessions');
  console.log(`Calendar contains in-app meeting URL: ${containsInAppUrl ? 'YES (Good!)' : 'NO (Problem!)'}`);
  
  // Check if URL is also in description (we don't want this)
  const urlInDescription = icalContent.includes('Join URL:');
  console.log(`Calendar has duplicated URL in description: ${urlInDescription ? 'YES (Problem!)' : 'NO (Good!)'}`);
  
  return !containsJitsiUrl && containsInAppUrl && !urlInDescription;
}

// Run the test
const result = testCalendarGeneration();
console.log(`\nTest result: ${result ? 'PASSED' : 'FAILED'}`);