/**
 * Direct test script for calendar invite URL handling (CommonJS version)
 */

// Import necessary modules
const icalGenerator = require('ical-generator').default;
const nodemailer = require('nodemailer');

// Simplified direct implementation of the calendar event generation
function generateICalendarEvent(event) {
  try {
    // Create calendar with simple config
    const calendar = icalGenerator({ name: 'Test Calendar' });
    
    // Create the event with basic properties
    const calendarEvent = calendar.createEvent({
      start: event.startTime,
      end: event.endTime,
      summary: event.title,
      description: event.description, // Don't append URL to description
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
function runCalendarUrlTest() {
  console.log("Testing calendar URL handling in generated invites...");
  
  // Test scenarios with different URL types
  const scenarios = [
    {
      name: "In-app URL",
      url: "https://ascend-learning.replit.app/coaching/sessions/123/meeting",
      description: "This is a test coaching session using an in-app meeting URL",
      expectJitsi: false
    },
    {
      name: "Direct Jitsi URL",
      url: "https://meet.jit.si/ascend-session-123",
      description: "This is a test coaching session using a direct Jitsi URL",
      expectJitsi: true
    },
    {
      name: "No URL",
      url: "",
      description: "This is a test coaching session with no meeting URL",
      expectJitsi: false
    }
  ];
  
  // Run each test scenario
  for (const scenario of scenarios) {
    console.log(`\n--- Test Scenario: ${scenario.name} ---`);
    
    // Create a test event
    const event = {
      title: `Test Session: ${scenario.name}`,
      description: scenario.description,
      startTime: new Date(),
      endTime: new Date(Date.now() + 60 * 60 * 1000), // 1 hour from now
      location: scenario.url || "Online",
      url: scenario.url,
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
      console.error(`Failed to generate iCalendar content for "${scenario.name}"`);
      continue;
    }
    
    console.log("--- Generated iCalendar Content (partial) ---");
    // Only show relevant sections to keep output clean
    const lines = icalContent.split('\n');
    const relevantLines = lines.filter(line => 
      line.includes('DESCRIPTION') || 
      line.includes('URL') || 
      line.includes('LOCATION') ||
      line.includes('SUMMARY')
    );
    console.log(relevantLines.join('\n'));
    console.log("----------------------------------------------");
    
    // Perform checks
    const containsJitsiUrl = icalContent.includes('meet.jit.si');
    const containsJitsiInDescription = icalContent.includes('DESCRIPTION') && 
                                      icalContent.split('DESCRIPTION:')[1].includes('meet.jit.si');
    // More precise check for URLs duplicated in description
    const urlInDescription = icalContent.includes('Join URL:') || 
                            (icalContent.includes('DESCRIPTION') && 
                             icalContent.includes('DESCRIPTION:') &&
                             (icalContent.split('DESCRIPTION:')[1].split('\n')[0].includes('http') ||
                              icalContent.split('DESCRIPTION:')[1].includes('Join URL:')));
    
    // Log results
    console.log(`Contains Jitsi URL anywhere: ${containsJitsiUrl ? 'YES' : 'NO'}`);
    console.log(`Contains Jitsi URL in description: ${containsJitsiInDescription ? 'YES' : 'NO'}`);
    console.log(`Has URL duplicated in description: ${urlInDescription ? 'YES' : 'NO'}`);
    
    // Determine if this scenario passed
    const expectedJitsi = scenario.expectJitsi;
    const passedJitsiCheck = containsJitsiUrl === expectedJitsi;
    const passedDuplicationCheck = !urlInDescription;
    const testPassed = passedJitsiCheck && passedDuplicationCheck;
    
    console.log(`Scenario "${scenario.name}" ${testPassed ? 'PASSED' : 'FAILED'}`);
    
    if (!testPassed) {
      console.log("Issues found:");
      if (!passedJitsiCheck) {
        console.log(`- Jitsi URL ${expectedJitsi ? 'not found but expected' : 'found but not expected'}`);
      }
      if (!passedDuplicationCheck) {
        console.log("- URL is duplicated in the description");
      }
    }
  }
}

// Run all tests
runCalendarUrlTest();