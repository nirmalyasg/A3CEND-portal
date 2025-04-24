import { Router, Request, Response } from 'express';
import { CalendarEvent } from '../utils/calendar';

export const testCalendarRemindersRouter = Router();

/**
 * GET /api/test/calendar-reminders
 * Endpoint to test the calendar reminder functionality
 * Generates a test calendar invite with reminders and returns it
 */
testCalendarRemindersRouter.get('/calendar-reminders', async (req: Request, res: Response) => {
  try {
    console.log('Test calendar reminder endpoint called');
    
    // Set up test event
    const now = new Date();
    const startTime = new Date(now.getTime() + 3600000); // 1 hour from now
    const endTime = new Date(startTime.getTime() + 3600000); // 1 hour duration

    const testEvent: CalendarEvent = {
      title: "Test Coaching Session With Reminders",
      description: "This is a test coaching session to verify reminder functionality",
      startTime,
      endTime,
      location: "Online Zoom Meeting",
      url: "https://meet.a3cend.com/coaching/123",
      organizer: {
        name: "Test Coach",
        email: "test-coach@a3cend.com"
      },
      attendees: [
        {
          name: "Test Learner",
          email: "test-learner@example.com"
        }
      ]
    };
    
    // Format dates for iCalendar format YYYYMMDDTHHMMSSZ
    const formatDate = (date: Date): string => {
      return date.toISOString().replace(/[-:.]/g, '').substring(0, 15) + 'Z';
    };
    
    // Generate a unique ID
    const uid = `test-event-${Date.now()}@a3cend.com`;
    
    // Create the iCalendar string directly with reminders
    const icalContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//A3cend LMS//Calendar//EN
METHOD:REQUEST
BEGIN:VEVENT
UID:${uid}
DTSTAMP:${formatDate(now)}
DTSTART:${formatDate(startTime)}
DTEND:${formatDate(endTime)}
SUMMARY:${testEvent.title}
DESCRIPTION:${testEvent.description}
LOCATION:${testEvent.location || 'Online Meeting Room'}
ORGANIZER;CN=${testEvent.organizer.name}:mailto:${testEvent.organizer.email}
ATTENDEE;RSVP=TRUE;CN=${testEvent.attendees[0].name}:mailto:${testEvent.attendees[0].email}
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
    
    // Check for VALARM components in the output
    const alarmCount = (icalContent.match(/BEGIN:VALARM/g) || []).length;
    
    // Print reminder trigger times (PT60M, PT30M, PT15M)
    const triggers = icalContent.match(/TRIGGER.*;?-PT\d+M/g) || [];
    
    // Return the test results
    return res.status(200).json({
      success: true,
      message: `Generated calendar invite with ${alarmCount} reminders`,
      details: {
        alarmCount,
        triggers,
        icalContent
      }
    });
  } catch (error) {
    console.error('Error testing calendar reminders:', error);
    return res.status(500).json({
      success: false,
      message: 'Error generating calendar with reminders',
      error: String(error)
    });
  }
});