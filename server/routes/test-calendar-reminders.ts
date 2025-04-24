import { Router, Request, Response } from 'express';
import { CalendarEvent, generateICalendarEvent } from '../utils/calendar';

export const testCalendarRemindersRouter = Router();

/**
 * GET /api/test/calendar-reminders
 * Endpoint to test the calendar reminder functionality
 * Generates a test calendar invite with reminders and returns it
 */
testCalendarRemindersRouter.get('/calendar-reminders', async (req: Request, res: Response) => {
  try {
    console.log('Test calendar reminder endpoint called');
    
    // Create a test event that starts 1 hour from now
    const testEvent: CalendarEvent = {
      title: "Test Coaching Session With Reminders",
      description: "This is a test coaching session to verify reminder functionality",
      startTime: new Date(Date.now() + 3600000), // 1 hour from now
      endTime: new Date(Date.now() + 7200000),   // 2 hours from now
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
    
    // Generate the iCalendar event with explicit reminders
    const icalContent = generateICalendarEvent(testEvent, {
      reminders: [
        { minutes: 60, description: "Reminder: Coaching session in 60 minutes" },
        { minutes: 30, description: "Reminder: Coaching session in 30 minutes" },
        { minutes: 15, description: "Reminder: Coaching session in 15 minutes" }
      ]
    });
    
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