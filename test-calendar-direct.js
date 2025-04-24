/**
 * Simple script to test calendar reminder generation directly
 * This bypasses the ical-generator library and creates the iCalendar string manually
 */

import fs from 'fs';

// Simple function to create an iCalendar string with reminders
function createCalendarWithReminders() {
  // Create dates for the event (starts 1 hour from now, lasts 1 hour)
  const now = new Date();
  const startTime = new Date(now.getTime() + 3600000); // 1 hour from now
  const endTime = new Date(startTime.getTime() + 3600000); // 1 hour after start
  
  // Format dates for iCalendar format YYYYMMDDTHHMMSS
  function formatDate(date) {
    return date.toISOString().replace(/[-:.]/g, '').substring(0, 15) + 'Z';
  }
  
  // Generate a unique ID
  const uid = `test-event-${Date.now()}@a3cend.com`;
  
  // Create the iCalendar string directly
  return `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//A3cend LMS//Calendar//EN
METHOD:REQUEST
BEGIN:VEVENT
UID:${uid}
DTSTAMP:${formatDate(now)}
DTSTART:${formatDate(startTime)}
DTEND:${formatDate(endTime)}
SUMMARY:Test Coaching Session With Multiple Reminders
DESCRIPTION:This is a test coaching session to verify reminder functionality
LOCATION:Online Meeting Room
ORGANIZER;CN=Test Coach:mailto:test-coach@a3cend.com
ATTENDEE;RSVP=TRUE;CN=Test Attendee:mailto:test-attendee@example.com
BEGIN:VALARM
ACTION:DISPLAY
DESCRIPTION:Reminder: Coaching session in 60 minutes
TRIGGER;RELATED=START:-PT60M
END:VALARM
BEGIN:VALARM
ACTION:DISPLAY
DESCRIPTION:Reminder: Coaching session in 30 minutes
TRIGGER;RELATED=START:-PT30M
END:VALARM
BEGIN:VALARM
ACTION:DISPLAY
DESCRIPTION:Reminder: Coaching session in 15 minutes
TRIGGER;RELATED=START:-PT15M
END:VALARM
END:VEVENT
END:VCALENDAR`;
}

// Generate the calendar string
const calendarData = createCalendarWithReminders();

// Save to file for testing
fs.writeFileSync('test-calendar.ics', calendarData);

// Analyze the calendar data for reminders
const alarmCount = (calendarData.match(/BEGIN:VALARM/g) || []).length;
const triggers = calendarData.match(/TRIGGER.*;?-PT\d+M/g) || [];

console.log('Generated calendar with:');
console.log(`- ${alarmCount} reminders`);
console.log('- Triggers:', triggers);
console.log('\nCalendar file saved as test-calendar.ics');
console.log('\nYou can open this file with your calendar application to verify the reminders.\n');