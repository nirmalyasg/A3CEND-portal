/**
 * Direct test script for SendGrid calendar functionality
 * This bypasses API endpoints and directly tests the calendar invite functions
 */

// CommonJS style script for testing
const dotenv = require('dotenv');
dotenv.config();

// Import directly from compiled JavaScript files
const calendar = require('./server/utils/calendar');
const { generateICalendarEvent, sendCalendarInvite } = calendar;

async function testCalendarEmails() {
  console.log("=== TESTING SENDGRID CALENDAR EMAILS ===");
  
  try {
    // Check SendGrid API key
    if (!process.env.SENDGRID_API_KEY) {
      console.error("❌ SENDGRID_API_KEY environment variable not set. Cannot test.");
      process.exit(1);
    }
    
    console.log("✅ SendGrid API key is set");
    
    // Create a test calendar event
    const testEvent = {
      title: "Test Coaching Session",
      description: "This is a test coaching session to verify SendGrid calendar functionality.",
      startTime: new Date(Date.now() + 3600000), // 1 hour from now
      endTime: new Date(Date.now() + 5400000),   // 1.5 hours from now
      location: "https://example.com/meeting-url",
      url: "https://example.com/meeting-url",
      organizer: {
        name: "Test Coach",
        email: "test.coach@example.com"
      },
      attendees: [
        {
          name: "Test Coach",
          email: "test.coach@example.com"
        },
        {
          name: "Test Learner",
          email: "test.learner@example.com"
        }
      ]
    };
    
    console.log("Created test event:", testEvent);
    
    // Generate iCalendar content
    console.log("\nGenerating iCalendar content...");
    const icalContent = generateICalendarEvent(testEvent);
    console.log(`Generated iCalendar content (${icalContent.length} bytes)`);
    console.log(icalContent.substring(0, 500) + "...");
    
    // Send calendar invite via SendGrid
    console.log("\nSending calendar invite via SendGrid...");
    const result = await sendCalendarInvite(testEvent);
    
    console.log("\nSendGrid calendar invite result:", result);
    
    if (result.success) {
      console.log("✅ Successfully sent calendar invite via SendGrid!");
    } else {
      console.error("❌ Failed to send calendar invite via SendGrid");
    }
    
  } catch (error) {
    console.error("Error testing calendar functionality:", error);
  }
}

// Run the test
testCalendarEmails();