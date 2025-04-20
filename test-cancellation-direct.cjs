/**
 * Direct test script for calendar cancellation functionality
 * This bypasses module imports and directly tests the key functionality
 */
require('dotenv').config();

const fs = require('fs');
const ical = require('ical-generator').default;
const crypto = require('crypto');
const sgMail = require('@sendgrid/mail');

// Check for SendGrid API key
if (!process.env.SENDGRID_API_KEY) {
  console.error("ERROR: SENDGRID_API_KEY environment variable is not set");
  process.exit(1);
}

// Set up SendGrid with API key
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

// UID Generation - copied from calendar.ts
function generateConsistentEventUid(event, attendeeEmail, type) {
  let uidSource = '';
  
  // If all necessary fields exist in the event, use them
  if (event.startTime && event.organizer && event.organizer.email) {
    const startTime = event.startTime.toISOString();
    const organizerEmail = event.organizer.email;
    const title = event.title || 'Event';
    
    // For maximum compatibility, create a string using core event properties
    uidSource = `${startTime}-${title}-${organizerEmail}`;
    
    // If a specific attendee email is provided, include it for user-specific UIDs
    if (attendeeEmail) {
      uidSource += `-${attendeeEmail}`;
    }
    
    // If a type identifier is provided, include it
    if (type) {
      uidSource += `-${type}`;
    }
  } else {
    // Fallback to a combination of current time and random string
    uidSource = `${Date.now()}-${Math.random().toString(36).substring(2, 10)}`;
  }
  
  // Create a consistent UID using a hash function
  const hash = crypto.createHash('md5').update(uidSource).digest('hex');
  
  // Format as a standard UID with domain
  return `${hash}@a3cend.com`;
}

// Test function to send invite then cancellation
async function testDirectCancellation() {
  try {
    console.log("===== DIRECT CALENDAR CANCELLATION TEST =====");
    
    // Define a test event for both invite and cancellation
    const testEvent = {
      title: "Test Direct Cancellation Event",
      description: "This is a test event to verify that cancellation properly removes events from calendars",
      startTime: new Date(Date.now() + 3600000), // 1 hour from now
      endTime: new Date(Date.now() + 7200000),   // 2 hours from now
      location: "Virtual Meeting Room",
      url: "https://meeting.a3cend.com/test-session",
      organizer: {
        name: "Test Organizer",
        email: "noreply@a3cend.com" 
      },
      attendees: [
        {
          name: "Test User",
          email: "admin@a3cend.com" // Using a different email to avoid duplicates
        },
        {
          name: "Nirmalya Ghosh",
          email: "nirmalya@smartgenlearn.com"
        }
      ]
    };
    
    console.log(`Testing with event: ${testEvent.title}`);
    console.log(`Start time: ${testEvent.startTime.toISOString()}`);
    console.log(`Test attendees: ${testEvent.attendees.map(a => a.email).join(', ')}`);
    console.log(`Using SendGrid API key: ${process.env.SENDGRID_API_KEY ? "Configured" : "Not configured"}`);

    // Step 1: Send the initial calendar invite
    console.log("\n=== STEP 1: SENDING INITIAL INVITE ===");
    
    // Generate a consistent UID to use for both invite and cancellation
    const eventUid = generateConsistentEventUid(testEvent);
    console.log(`Using consistent event UID: ${eventUid}`);
    
    // Generate the invitation calendar data
    const inviteCalendar = ical({ name: 'Learning Management System Calendar' });
    const inviteCalEvent = inviteCalendar.createEvent({
      start: testEvent.startTime,
      end: testEvent.endTime,
      summary: testEvent.title,
      description: testEvent.description,
      location: testEvent.location,
      url: testEvent.url
    });
    
    // Set the UID and sequence
    inviteCalEvent.uid(eventUid);
    inviteCalEvent.sequence(0);
    
    // Add organizer
    inviteCalEvent.organizer({
      name: testEvent.organizer.name,
      email: testEvent.organizer.email
    });
    
    // Add attendees
    inviteCalEvent.attendees(testEvent.attendees.map(attendee => ({
      name: attendee.name,
      email: attendee.email,
      role: 'req-participant',
      rsvp: true,
      status: 'needs-action',
      type: 'individual'
    })));
    
    // Set METHOD:REQUEST
    let inviteIcalContent = inviteCalendar.toString();
    inviteIcalContent = inviteIcalContent.replace(
      'BEGIN:VCALENDAR', 
      'BEGIN:VCALENDAR\r\nMETHOD:REQUEST'
    );
    
    // Send the invitation
    const inviteResult = await sendEmailWithCalendar(
      testEvent.attendees.map(a => a.email),
      `Invitation: ${testEvent.title}`,
      `You are invited to ${testEvent.title} on ${testEvent.startTime.toLocaleDateString()} at ${testEvent.startTime.toLocaleTimeString()}`,
      `<h2>You are invited to ${testEvent.title}</h2><p>Date: ${testEvent.startTime.toLocaleDateString()}</p><p>Time: ${testEvent.startTime.toLocaleTimeString()}</p>`,
      inviteIcalContent,
      'REQUEST'
    );
    
    if (!inviteResult.success) {
      throw new Error(`Failed to send invitation: ${inviteResult.message}`);
    }
    
    console.log("Calendar invite sent successfully");
    
    // Step 2: Wait a bit then send cancellation
    console.log("\n=== STEP 2: WAITING BEFORE CANCELLATION ===");
    await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
    
    console.log("\n=== STEP 3: SENDING CANCELLATION ===");
    
    // Generate the cancellation calendar data
    const cancelCalendar = ical({ name: 'Learning Management System Calendar' });
    const cancelCalEvent = cancelCalendar.createEvent({
      start: testEvent.startTime,
      end: testEvent.endTime,
      summary: `[CANCELLED] ${testEvent.title}`,
      description: `${testEvent.description}\n\n[CANCELLED] This meeting has been cancelled.`,
      location: testEvent.location,
      url: testEvent.url
    });
    
    // Set the SAME UID for the event to ensure clients recognize it as an update
    cancelCalEvent.uid(eventUid);
    
    // Set the event status to cancelled
    cancelCalEvent.status('cancelled');
    
    // Add explicit cancellation properties for better compatibility
    cancelCalEvent.x('X-MICROSOFT-CDO-BUSYSTATUS', 'FREE');
    cancelCalEvent.x('X-MICROSOFT-CDO-INTENDEDSTATUS', 'CANCELLED');
    cancelCalEvent.x('X-MICROSOFT-DISALLOW-COUNTER', 'TRUE');
    
    // Higher sequence number to ensure it's processed as an update
    cancelCalEvent.sequence(1);
    
    // Add the same organizer
    cancelCalEvent.organizer({
      name: testEvent.organizer.name,
      email: testEvent.organizer.email
    });
    
    // Add attendees properly formatted for cancellation
    cancelCalEvent.attendees(testEvent.attendees.map(attendee => ({
      name: attendee.name,
      email: attendee.email,
      role: 'req-participant',
      rsvp: true,
      status: 'declined', // Set status to declined for cancellation
      type: 'individual'
    })));
    
    // Set METHOD:CANCEL
    let cancelIcalContent = cancelCalendar.toString();
    cancelIcalContent = cancelIcalContent.replace(
      'BEGIN:VCALENDAR', 
      'BEGIN:VCALENDAR\r\nMETHOD:CANCEL'
    );
    
    // Send the cancellation
    const cancelResult = await sendEmailWithCalendar(
      testEvent.attendees.map(a => a.email),
      `CANCELLED: ${testEvent.title}`,
      `The meeting ${testEvent.title} scheduled for ${testEvent.startTime.toLocaleDateString()} has been cancelled.`,
      `<h2 style="color: #dc2626;">Meeting Cancelled: ${testEvent.title}</h2>
       <p>The meeting scheduled for ${testEvent.startTime.toLocaleDateString()} at ${testEvent.startTime.toLocaleTimeString()} has been cancelled.</p>`,
      cancelIcalContent,
      'CANCEL'
    );
    
    if (!cancelResult.success) {
      throw new Error(`Failed to send cancellation: ${cancelResult.message}`);
    }
    
    console.log("Calendar cancellation sent successfully!");
    console.log("\n===== TEST COMPLETED SUCCESSFULLY =====");
    console.log("If all went well, you should see the event disappear from your calendar.");
    
  } catch (error) {
    console.error("ERROR during direct calendar test:", error);
  }
}

// Helper function to send an email with calendar attachment
async function sendEmailWithCalendar(recipients, subject, text, html, icalContent, method) {
  try {
    console.log(`Sending ${method} email to ${recipients.join(', ')}`);
    
    // Create email content
    const msg = {
      to: recipients,
      from: {
        email: 'noreply@a3cend.com',
        name: 'A3CEND Calendar Test'
      },
      subject: subject,
      text: text,
      html: html,
      attachments: [
        {
          filename: 'calendar.ics',
          content: Buffer.from(icalContent).toString('base64'),
          contentType: 'text/calendar; method=' + method,
          disposition: 'attachment'
        }
      ]
    };
    
    // Send email
    await sgMail.send(msg);
    return { success: true, message: 'Email sent successfully' };
  } catch (error) {
    console.error('SendGrid Error:', error);
    if (error.response) {
      console.error('Error Response Body:', error.response.body);
    }
    return { success: false, message: error.message };
  }
}

// Run the test
testDirectCancellation();