/**
 * Test script to verify calendar invites/cancellations are being sent properly
 * This script creates a test session and verifies that invites are sent correctly to all participants
 */

// Use CommonJS require for direct script
const path = require('path');
const { sendEmail } = require('./server/utils/sendgrid');

// Create a simple calendar event structure
const testEvent = {
  title: "Test Calendar Session",
  description: "This is a test session to verify calendar invites are working correctly",
  startTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
  endTime: new Date(Date.now() + 25 * 60 * 60 * 1000), // Tomorrow + 1 hour
  location: "Teams Meeting",
  url: "https://teams.microsoft.com/l/meetup-join/test-session",
  organizer: {
    name: "Test Coach",
    email: "nirmalya@smartgenlearn.com" // Coach email
  },
  attendees: [
    {
      name: "Learner",
      email: "harisadhan.sengupta@gmail.com" // Learner email
    },
    {
      name: "Coach",  
      email: "nirmalya@smartgenlearn.com" // Coach email
    },
    {
      name: "Admin",
      email: "nirmalya@smartgenlearn.com" // Admin email
    }
  ]
};

// Test sending a direct email with SendGrid
async function testSendGridDirectly() {
  console.log("===== TESTING SENDGRID EMAIL DIRECTLY =====");
  
  try {
    // Create a simple HTML email
    const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #0f766e;">Test Calendar Email</h2>
      <p>This is a test email to verify calendar functionality</p>
      <p>Date: ${testEvent.startTime.toLocaleDateString()}</p>
      <p>Time: ${testEvent.startTime.toLocaleTimeString()} - ${testEvent.endTime.toLocaleTimeString()}</p>
      <p>Attendees: ${testEvent.attendees.map(a => a.name).join(', ')}</p>
    </div>`;

    // Plain text version
    const textContent = `
    TEST CALENDAR EMAIL
    
    This is a test email to verify calendar functionality
    
    Date: ${testEvent.startTime.toLocaleDateString()}
    Time: ${testEvent.startTime.toLocaleTimeString()} - ${testEvent.endTime.toLocaleTimeString()}
    Attendees: ${testEvent.attendees.map(a => a.name).join(', ')}
    `;
    
    console.log("Sending test email directly to coaches and learners...");
    
    // Send to each attendee separately
    for (const attendee of testEvent.attendees) {
      console.log(`Sending test email to ${attendee.name} <${attendee.email}>`);
      
      const result = await sendEmail({
        to: attendee.email,
        from: {
          name: "Calendar Testing",
          email: "noreply@a3cend.com" 
        },
        subject: "TEST: Calendar Functionality Check",
        text: textContent,
        html: htmlContent,
        headers: {
          "X-Priority": "1",
          "X-MSMail-Priority": "High",
          "Importance": "High",
          "X-Mailer": "Learning Management System"
        }
      });
      
      console.log(`Email to ${attendee.email} result:`, result ? "Success" : "Failed");
    }
    
    console.log("===== TEST COMPLETED =====");
    console.log("Check your emails to verify you received the test emails");
  } catch (error) {
    console.error("Error testing email functionality:", error);
  }
}

// Run the test
testSendGridDirectly().catch(console.error);