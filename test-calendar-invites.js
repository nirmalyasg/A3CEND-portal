/**
 * Test script to verify that the calendar invites are using in-app meeting URLs
 * instead of direct Jitsi URLs
 */

import { generateICalendarEvent } from './server/utils/calendar.js';

async function testCalendarInvites() {
  console.log("Testing calendar invite URL handling with actual implementation...");
  
  // Create a test event with in-app meeting URL
  const event = {
    title: "Test Coaching Session",
    description: "This is a test coaching session to verify URL handling in calendar invites",
    startTime: new Date(),
    endTime: new Date(Date.now() + 60 * 60 * 1000), // 1 hour from now
    location: "https://ascend-learning.replit.app/coaching/sessions/123/meeting",
    url: "https://ascend-learning.replit.app/coaching/sessions/123/meeting",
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
  
  try {
    // Generate the iCalendar event
    const icalContent = generateICalendarEvent(event);
    
    console.log("=== Generated iCalendar Content ===");
    console.log(icalContent);
    console.log("===================================");
    
    // Check if direct Jitsi URLs are present
    const containsJitsiUrl = icalContent.includes('meet.jit.si');
    console.log(`Calendar contains direct Jitsi URL: ${containsJitsiUrl ? 'YES (Problem!)' : 'NO (Good!)'}`);
    
    // Check if in-app meeting URL is present
    const containsInAppUrl = icalContent.includes('coaching/sessions');
    console.log(`Calendar contains in-app meeting URL: ${containsInAppUrl ? 'YES (Good!)' : 'NO (Problem!)'}`);
    
    // Check if URL is duplicated in description
    const urlInDescription = icalContent.includes('Join URL:');
    console.log(`Calendar has duplicated URL in description: ${urlInDescription ? 'YES (Problem!)' : 'NO (Good!)'}`);
    
    return {
      success: !containsJitsiUrl && containsInAppUrl && !urlInDescription,
      message: !containsJitsiUrl && containsInAppUrl && !urlInDescription 
        ? "All tests passed! Calendar invites are correctly using in-app meeting URLs"
        : "Tests failed! Calendar invites might still have issues with meeting URLs"
    };
  } catch (error) {
    console.error("Error testing calendar invite generation:", error);
    return {
      success: false,
      message: `Error during testing: ${error.message}`
    };
  }
}

// Run the test
testCalendarInvites().then(result => {
  console.log(`\nTest result: ${result.success ? 'PASSED' : 'FAILED'}`);
  console.log(result.message);
}).catch(error => {
  console.error("Test failed with error:", error);
});