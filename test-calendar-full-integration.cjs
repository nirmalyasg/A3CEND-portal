/**
 * Comprehensive test for the calendar integration
 * This test verifies both Teams meeting creation and calendar invite functionality
 */

require('dotenv').config();
const { MailService } = require('@sendgrid/mail');
const icalGenerator = require('ical-generator').default;
const { createHash } = require('crypto');

// Initialize SendGrid mail service
if (!process.env.SENDGRID_API_KEY) {
  console.error("SENDGRID_API_KEY environment variable is required");
  process.exit(1);
}

const mailService = new MailService();
mailService.setApiKey(process.env.SENDGRID_API_KEY);

// Generate a calendar event for testing (similar to our calendar.ts implementation)
function generateCalendarEvent() {
  // Create event with dates in the future
  const startTime = new Date();
  startTime.setHours(startTime.getHours() + 2); // Start in 2 hours
  
  const endTime = new Date(startTime);
  endTime.setHours(endTime.getHours() + 1); // Last for 1 hour
  
  // Create unique session ID for testing
  const sessionId = Math.floor(Math.random() * 10000);
  
  // Mock Teams meeting URL
  const meetingUrl = `https://teams.microsoft.com/l/meetup-join/19%3ameeting_${sessionId}`;
  
  return {
    title: "Test Coaching Session",
    description: "This is a test coaching session created by the integration test script.",
    startTime,
    endTime,
    location: "Microsoft Teams",
    url: meetingUrl,
    organizer: {
      name: "Test Coach",
      email: "test-coach@example.com"
    },
    attendees: [
      {
        name: "Test Learner",
        email: "nirmalya@smartgenlearn.com"  // Admin email for testing
      }
    ]
  };
}

// Generate a consistent event UID (same as in calendar.ts)
function generateConsistentEventUid(event) {
  try {
    // Extract a session ID from the URL if available
    let sessionId = "";
    if (event.url) {
      const matches = event.url.match(/sessions\/(\d+)/);
      if (matches && matches[1]) {
        sessionId = matches[1];
      }
    }
    
    // Use session ID if available, otherwise create a stable identifier
    let baseTitle = "";
    if (event.title) {
      baseTitle = event.title.replace(/^(?:UPDATED:|CANCELLED:|RESCHEDULED:|UPDATE:|CANCEL:|\[.*?\])\s*/i, "").trim();
    }
    
    // Combine attendees to create a more stable identity
    const attendeeEmails = event.attendees?.map(a => a.email).join('|') || '';
    
    // Use session ID if available, otherwise create a stable identifier
    const uniqueIdentifier = sessionId 
      ? `coaching-session-${sessionId}-${event.organizer.email}`
      : `meeting-${baseTitle.toLowerCase().replace(/\s+/g, '-')}-${attendeeEmails}-${event.organizer.email}`;
    
    // Create a stable hash
    const hash = createHash('md5').update(uniqueIdentifier).digest('hex').substring(0, 16);
    
    // Format as a proper UID with domain
    return `lms-event-${hash}@a3cend.com`;
  } catch (error) {
    console.error("Error generating event UID:", error);
    return `lms-event-fallback-${Date.now()}-${Math.random().toString(36).substring(2, 10)}@a3cend.com`;
  }
}

// Generate iCalendar content (similar to our calendar.ts implementation)
function generateICalendarEvent(event, options = {}) {
  try {
    // Create calendar
    const calendar = icalGenerator({ name: 'Learning Management System Calendar' });
    calendar.timezone('Asia/Kolkata');
    
    // Create the event
    const calendarEvent = calendar.createEvent({
      start: event.startTime,
      end: event.endTime,
      summary: options.method === 'CANCEL' ? `[CANCELLED] ${event.title}` : event.title,
      description: event.description,
      location: event.location || 'Online',
      url: event.url,
      timezone: 'Asia/Kolkata'
    });
    
    // Set UID
    const eventUid = options.forceUid || generateConsistentEventUid(event);
    calendarEvent.uid(eventUid);
    
    // Set sequence number
    const sequenceNumber = options.sequenceNumber !== undefined ? options.sequenceNumber : 0;
    calendarEvent.sequence(sequenceNumber);
    
    // Add organizer
    calendarEvent.organizer({
      name: event.organizer.name,
      email: event.organizer.email
    });
    
    // Add attendees
    for (const attendee of event.attendees) {
      try {
        calendarEvent.createAttendee({
          name: attendee.name,
          email: attendee.email,
          rsvp: true
        });
      } catch (attendeeError) {
        console.warn(`Could not add attendee ${attendee.email}:`, attendeeError);
      }
    }
    
    // Add Teams-specific properties
    if (event.url && event.url.includes('teams.microsoft.com')) {
      calendarEvent.x('X-MICROSOFT-SKYPETEAMSMEETINGURL', event.url);
      calendarEvent.x('X-MICROSOFT-SCHEDULINGSERVICEUPDATEURL', event.url);
      calendarEvent.x('X-MICROSOFT-SKYPETEAMSPROPERTIES', 'isAutoAdmitted:True');
    }
    
    // Add Gmail and general calendar client compatibility properties
    calendarEvent.x('X-GOOGLE-CALENDAR-CONTENT-DISPLAY', 'CHIP');
    calendarEvent.x('X-GOOGLE-CALENDAR-CONTENT-ICON', 'CHIP');
    calendarEvent.x('X-MICROSOFT-CDO-IMPORTANCE', 'High');
    calendarEvent.x('X-CALENDARSERVER-ACCESS', 'PUBLIC');
    calendarEvent.x('X-MICROSOFT-CDO-APPT-SEQUENCE', sequenceNumber.toString());
    
    // If this is a cancellation
    if (options.method === 'CANCEL') {
      calendarEvent.status('cancelled');
      calendarEvent.x('X-MICROSOFT-CDO-BUSYSTATUS', 'FREE');
      calendarEvent.x('X-MICROSOFT-CDO-INTENDEDSTATUS', 'CANCELLED');
      calendarEvent.x('X-MICROSOFT-DISALLOW-COUNTER', 'TRUE');
      calendarEvent.x('X-GOOGLE-CALENDAR-STATUS', 'CANCELLED');
    }
    
    // Set method
    const method = options.method || 'REQUEST';
    const calendarString = calendar.toString();
    const calendarWithMethod = calendarString.replace(
      'BEGIN:VCALENDAR', 
      `BEGIN:VCALENDAR\nMETHOD:${method}`
    );
    
    return calendarWithMethod;
  } catch (error) {
    console.error("Error generating iCalendar:", error);
    return null;
  }
}

// Send calendar invite via SendGrid
async function sendCalendarEmail(event, options = {}) {
  try {
    const isCancel = options.method === 'CANCEL';
    console.log(`Generating calendar ${isCancel ? 'cancellation' : 'invitation'}...`);
    
    // Generate iCalendar content
    const icalContent = generateICalendarEvent(event, options);
    if (!icalContent) {
      throw new Error("Failed to generate iCalendar content");
    }
    
    // Prepare email for each attendee
    const emailPromises = event.attendees.map(async (attendee) => {
      try {
        // Email customization
        const isOrganizer = attendee.email === event.organizer.email;
        const emailSubject = `${isCancel ? '[CANCELLED] ' : ''}${isOrganizer ? 'Meeting scheduled: ' : 'Invitation: '}${event.title}`;
        
        // HTML email content
        const htmlContent = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2 style="color: #0f766e;">${isCancel ? 'Meeting Cancelled' : 'Meeting Invitation'}: ${event.title}</h2>
  
  <div style="background-color: #f0fdfa; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #0f766e;">
    <p style="margin-top: 0;"><strong>${isCancel ? 'This meeting has been cancelled.' : 'You\'re invited to a meeting.'}</strong></p>
    <p>${event.description}</p>
  </div>
  
  <div style="background-color: #f8f9fa; padding: 15px; border-radius: 6px; margin: 15px 0;">
    <div style="margin-bottom: 10px;">
      <strong>Date:</strong> ${event.startTime.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
    </div>
    <div>
      <strong>Time:</strong> ${event.startTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} - ${event.endTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} (IST)
    </div>
  </div>
  
  ${event.url && !isCancel ? `
  <div style="margin-top: 15px;">
    <a href="${event.url}" style="display: inline-block; background-color: #0f766e; color: white; padding: 10px 15px; text-decoration: none; border-radius: 4px; font-weight: bold;">
      Join Meeting
    </a>
    <p style="font-size: 12px; color: #666; margin-top: 5px;">
      Or copy this link: <a href="${event.url}" style="color: #0f766e; word-break: break-all;">${event.url}</a>
    </p>
  </div>
  ` : ''}
  
  <p style="color: #666; font-size: 12px; margin-top: 30px;">
    This ${isCancel ? 'cancellation' : 'invitation'} was sent from the Learning Management System.<br>
    Please check if the calendar attachment is working properly.
  </p>
</div>`;
        
        // Plain text version
        const textContent = `
==== ${isCancel ? 'MEETING CANCELLED' : 'MEETING INVITATION'}: ${event.title} ====

${isCancel ? 'This meeting has been cancelled.' : 'You\'re invited to the following meeting:'}

Date: ${event.startTime.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
Time: ${event.startTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} - ${event.endTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} (IST)
Location: ${event.location}
${event.url && !isCancel ? `Meeting Link: ${event.url}` : ''}

Description:
${event.description}

Organizer: ${event.organizer.name} (${event.organizer.email})

Attendees:
${event.attendees.map(a => `- ${a.name} (${a.email})`).join('\n')}

This ${isCancel ? 'cancellation' : 'invitation'} was sent from the Learning Management System.
Please check if the calendar attachment is working properly.`;
        
        // Headers for improved email client compatibility
        const headers = {
          'Content-class': 'urn:content-classes:calendarmessage',
          'X-MS-Exchange-CalendarItemType': 'Meeting',
          'X-Priority': '1',
          'X-MSMail-Priority': 'High',
          'Importance': 'High',
          'X-Mailer': 'Learning Management System'
        };
        
        // Send email with calendar attachment
        await mailService.send({
          to: attendee.email,
          from: {
            name: event.organizer.name,
            email: process.env.EMAIL_FROM || "noreply@a3cend.com"
          },
          subject: emailSubject,
          text: textContent,
          html: htmlContent,
          headers: headers,
          attachments: [
            {
              filename: isCancel ? 'cancellation.ics' : 'invite.ics',
              content: Buffer.from(icalContent).toString('base64'),
              contentType: `text/calendar; charset=utf-8; method=${isCancel ? 'CANCEL' : 'REQUEST'}`,
              disposition: 'attachment',
              contentId: isCancel ? 'calendar-cancellation' : 'calendar-invite'
            }
          ],
          customArgs: {
            "calendar-event-type": isCancel ? "CANCELLED" : "INVITATION"
          },
          mail_settings: {
            bypass_list_management: {
              enable: true
            },
            sandbox_mode: {
              enable: false
            }
          }
        });
        
        console.log(`Successfully sent ${isCancel ? 'cancellation' : 'invitation'} to ${attendee.email}`);
        return true;
      } catch (emailError) {
        console.error(`Error sending email to ${attendee.email}:`, emailError);
        return false;
      }
    });
    
    // Wait for all emails to be sent
    const results = await Promise.all(emailPromises);
    const successCount = results.filter(result => result).length;
    
    console.log(`✅ Successfully sent ${successCount} of ${results.length} ${isCancel ? 'cancellations' : 'invitations'}`);
    return successCount > 0;
  } catch (error) {
    console.error("Error in sendCalendarEmail:", error);
    return false;
  }
}

// Run a complete test sequence (create and then cancel)
async function runFullCalendarTest() {
  try {
    console.log("\n=== STARTING FULL CALENDAR TEST ===\n");
    
    // Generate a test event
    const event = generateCalendarEvent();
    console.log("Generated test event:");
    console.log(`- Title: ${event.title}`);
    console.log(`- Start time: ${event.startTime.toISOString()}`);
    console.log(`- End time: ${event.endTime.toISOString()}`);
    console.log(`- Organizer: ${event.organizer.name} <${event.organizer.email}>`);
    console.log(`- Attendees: ${event.attendees.map(a => `${a.name} <${a.email}>`).join(", ")}`);
    console.log(`- Meeting URL: ${event.url || 'None'}`);
    
    // Step 1: Send calendar invitation
    console.log("\n--- STEP 1: SENDING CALENDAR INVITATION ---");
    const inviteSuccess = await sendCalendarEmail(event, { method: 'REQUEST', sequenceNumber: 0 });
    
    if (!inviteSuccess) {
      console.error("\n❌ Calendar invitation failed. Stopping test.");
      return;
    }
    
    console.log("\n✅ Calendar invitation sent successfully!");
    
    // Wait a bit before sending cancellation
    console.log("\nWaiting 3 seconds before sending cancellation...");
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Step 2: Send calendar cancellation
    console.log("\n--- STEP 2: SENDING CALENDAR CANCELLATION ---");
    const cancelSuccess = await sendCalendarEmail(event, { method: 'CANCEL', sequenceNumber: 1 });
    
    if (!cancelSuccess) {
      console.error("\n❌ Calendar cancellation failed.");
      return;
    }
    
    console.log("\n✅ Calendar cancellation sent successfully!");
    console.log("\n=== FULL CALENDAR TEST COMPLETED SUCCESSFULLY ===");
    
  } catch (error) {
    console.error("\n❌ Calendar test failed with error:", error);
  }
}

// Execute the test
runFullCalendarTest();