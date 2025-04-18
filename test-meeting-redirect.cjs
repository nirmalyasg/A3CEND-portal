/**
 * Test script to validate meeting redirects are properly routing through the app
 */
const { createCoachingSession, updateCoachingSession } = require('./server/models/coaching-session');
const { generateICalendarEvent } = require('./server/utils/calendar');

// Mock event for testing calendar generation
const createTestCalendarEvent = (sessionId) => {
  return {
    title: "Test Coaching Session",
    description: "This is a test coaching session to verify URL handling",
    startTime: new Date(),
    endTime: new Date(Date.now() + 60 * 60 * 1000), // 1 hour from now
    // Use in-app URL for meeting
    location: `https://ascend-learning.replit.app/coaching/sessions/${sessionId}/meeting`,
    // Same URL in the url field
    url: `https://ascend-learning.replit.app/coaching/sessions/${sessionId}/meeting`,
    organizer: {
      name: "Test Coach",
      email: "coach@example.com"
    },
    attendees: [
      {
        name: "Test Learner",
        email: "learner@example.com"
      },
      {
        name: "Test Coach", 
        email: "coach@example.com"
      }
    ]
  };
}

// Verify calendar contents 
const verifyCalendarContent = (icalContent) => {
  console.log("Verifying calendar contents...");
  
  // Check for problematic URLs
  const hasJitsiUrl = icalContent.includes('meet.jit.si');
  const hasMsTeamsDirectUrl = icalContent.includes('teams.microsoft.com/l/meetup-join');
  
  // Check for expected URL patterns
  const hasAppUrl = icalContent.includes('coaching/sessions') && icalContent.includes('/meeting');
  
  // Check if all required attendees are present
  const hasCoachEmail = icalContent.includes('coach@example.com');
  const hasLearnerEmail = icalContent.includes('learner@example.com');
  
  console.log(`Calendar contains direct Jitsi URL: ${hasJitsiUrl ? 'YES (Problem!)' : 'NO (Good!)'}`);
  console.log(`Calendar contains direct Teams URL: ${hasMsTeamsDirectUrl ? 'YES (Only for Teams meetings)' : 'NO (Expected for Jitsi)'}`);
  console.log(`Calendar contains in-app meeting URL: ${hasAppUrl ? 'YES (Good!)' : 'NO (Problem!)'}`);
  console.log(`Calendar has coach email: ${hasCoachEmail ? 'YES (Good!)' : 'NO (Problem!)'}`);
  console.log(`Calendar has learner email: ${hasLearnerEmail ? 'YES (Good!)' : 'NO (Problem!)'}`);
  
  // Return true if all checks pass
  return !hasJitsiUrl && hasAppUrl && hasCoachEmail && hasLearnerEmail;
}

async function testMeetingRedirects() {
  try {
    console.log("=== TESTING MEETING REDIRECTS AND CALENDAR INVITES ===");
    
    // Create a test calendar event with in-app URL
    const testEvent = createTestCalendarEvent(999);
    
    // Generate an iCalendar event from it
    console.log("Generating iCalendar event...");
    const icalContent = generateICalendarEvent(testEvent);
    
    console.log("\n=== Generated iCalendar snippet (first 500 chars) ===");
    console.log(icalContent.substring(0, 500));
    console.log("...");
    console.log("=== Generated iCalendar snippet (last 500 chars) ===");
    console.log(icalContent.substring(icalContent.length - 500));
    console.log("===================================\n");
    
    // Verify the calendar content
    const calendarValid = verifyCalendarContent(icalContent);
    
    if (calendarValid) {
      console.log("\n✅ SUCCESS: Calendar invite is correctly using in-app meeting URLs");
      console.log("✅ SUCCESS: Calendar includes all required attendees\n");
    } else {
      console.log("\n❌ ERROR: Calendar invite has issues with URLs or missing attendees\n");
    }
    
    // Print step-by-step instructions for future manual testing
    console.log("=== MANUAL TESTING INSTRUCTIONS ===");
    console.log("1. Login as admin");
    console.log("2. Create a coaching session between a coach and learner");
    console.log("3. Verify both coach and learner receive email invites with calendar attachments");
    console.log("4. Check that the meeting link in emails and calendar invites is the in-app URL:");
    console.log("   /coaching/sessions/{sessionId}/meeting");
    console.log("5. When clicking this link, verify you're directed to the meeting page");
    console.log("6. For Teams meetings, the in-app page should redirect to Teams");
    console.log("7. For Jitsi meetings, the in-app page should show the embedded Jitsi meeting");
    console.log("===================================\n");
    
    return calendarValid;
  } catch (error) {
    console.error("Error testing meeting redirects:", error);
    return false;
  }
}

// Run the test
testMeetingRedirects()
  .then(success => {
    console.log(`Test ${success ? 'PASSED' : 'FAILED'}`);
    process.exit(success ? 0 : 1);
  })
  .catch(err => {
    console.error("Test error:", err);
    process.exit(1);
  });