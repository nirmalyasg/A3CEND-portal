/**
 * Test script to verify calendar invites include coach emails correctly
 * This script will simulate the calendar invite process with dummy data
 */

// Import required modules
const path = require('path');

// Mock the SMTP and other dependencies
process.env.SMTP_HOST = 'smtp.example.com';
process.env.SMTP_USER = 'test@example.com';
process.env.SMTP_PASSWORD = 'password';

// Mock the iCalendar content generation
const ical = {
  createEvent: () => {
    return {
      createAttendee: () => ({}),
      setSequence: () => {},
      setOrganizer: () => {},
      toString: () => "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nMETHOD:REQUEST\r\nEND:VCALENDAR"
    };
  }
};

// Mock nodemailer
const nodemailer = {
  createTransport: () => {
    return {
      verify: () => Promise.resolve(true),
      sendMail: (options) => {
        console.log("Sending mail to:", options.to);
        return Promise.resolve({ 
          messageId: "test-message-id",
          accepted: options.to.split(",").map(email => email.trim()),
          rejected: []
        });
      }
    };
  }
};

// Mock the calendar send function
async function sendCalendarInvite(event) {
  // Log the raw attendees array as received from the calendar event
  console.log(`==== CALENDAR INVITE DEBUG START ====`);
  console.log(`Raw attendees from event:`, event.attendees);
  
  // Get all valid attendee emails
  const attendeeEmails = event.attendees
    .map(a => a.email)
    .filter(email => Boolean(email) && email.includes('@')); // Filter out any invalid emails
  
  // IMPORTANT: Verify that we have coach email in the attendees list
  // This is critical to ensure coach receives the invite
  const hasCoachEmail = event.attendees.some(a => 
    a.email === event.organizer.email || // Coach might be the organizer
    (a.email && a.name && a.name.toLowerCase().includes('coach'))
  );
  
  if (!hasCoachEmail && event.organizer.email && event.organizer.email.includes('@')) {
    console.log(`Coach email not found in attendees list. Adding organizer email: ${event.organizer.email}`);
    attendeeEmails.push(event.organizer.email);
  }
  
  // For backwards compatibility, also include fixed recipients if in development mode
  let recipientEmails = [...attendeeEmails];
  
  // Original attendees list for logging
  const allAttendees = attendeeEmails.join(", ");
  
  console.log(`Calendar has ${attendeeEmails.length} attendees: ${allAttendees}`);
  console.log(`Sending calendar invites to all attendees: ${allAttendees}`);
  console.log(`FROM: "${event.organizer.name}" <${process.env.SMTP_USER}>"` );
  console.log(`SMTP Config:`, {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT || 587,
    user: process.env.SMTP_USER,
    passProvided: Boolean(process.env.SMTP_PASSWORD)
  });
  
  // More detailed logging of attendees
  console.log('Calendar attendees details (for iCal file only):', event.attendees.map(a => `${a.name} <${a.email}>`));
  console.log(`Calendar Event Title: ${event.title}`);
  console.log(`Calendar Event Start: ${event.startTime}`);
  console.log(`Calendar Event End: ${event.endTime}`);
  console.log(`Calendar Event Location: ${event.location}`);
  console.log(`Calendar Event URL: ${event.url || "Not available"}`);
  console.log(`==== CALENDAR INVITE DEBUG END ====`);

  // Simulate sending emails
  console.log(`Simulated email sending to: ${recipientEmails.join(", ")}`);
  
  return {
    success: true,
    message: "Simulated calendar invites sent successfully",
    details: {
      attendeeEmails,
      recipientEmails
    }
  };
}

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