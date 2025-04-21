import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { sendCalendarInvite, sendCalendarCancellation, generateConsistentEventUid } from '../utils/calendar';
import type { CalendarEvent } from '../utils/calendar';

export const testRouter = Router();

// Test whitelist filtering for calendar invites
testRouter.post('/test-whitelist-filtering', requireAuth, async (req: Request, res: Response) => {
  try {
    console.log('==== TESTING EMAIL WHITELIST FILTERING ====');
    
    // Create a test event with mixed emails
    const testEvent: CalendarEvent = {
      title: "Test Whitelist Filtering",
      description: "This is a test event to verify the whitelist filtering logic.",
      startTime: new Date(Date.now() + 3600000), // 1 hour from now
      endTime: new Date(Date.now() + 7200000),   // 2 hours from now
      location: "Online",
      url: "https://meet.a3cend.com/test-meeting",
      organizer: {
        name: "Test Organizer",
        email: "noreply@a3cend.com"
      },
      attendees: [
        // Valid emails (should be kept)
        {
          name: "Nirmalya",
          email: "nirmalya@smartgenlearn.com"
        },
        {
          name: "A3cend Admin",
          email: "admin@a3cend.com"
        },
        // Invalid emails (should be filtered out)
        {
          name: "Random User",
          email: "user@example.com"
        },
        {
          name: "Little Leagues",
          email: "littleleagueslive@gmail.com"
        },
        {
          name: "Harisadhan",
          email: "harisadhan.sengupta@gmail.com"
        }
      ]
    };
    
    console.log("Created test event with mixed emails");
    console.log("Total attendees before filtering:", testEvent.attendees.length);
    console.log("Original email list:", testEvent.attendees.map(a => a.email).join(", "));
    
    // Test calendar invitation
    console.log("\nTesting calendar invitation with whitelist filtering:");
    const inviteResult = await sendCalendarInvite(testEvent);
    
    // Test calendar cancellation
    console.log("\nTesting calendar cancellation with whitelist filtering:");
    const cancelResult = await sendCalendarCancellation(testEvent, "Testing cancellation whitelist filtering");
    
    console.log("\n==== WHITELIST FILTERING TEST COMPLETE ====");
    
    return res.json({
      success: true,
      message: "Calendar whitelist test completed",
      results: {
        invitation: inviteResult,
        cancellation: cancelResult
      }
    });
  } catch (error) {
    console.error("Test error:", error);
    
    return res.status(500).json({
      success: false,
      message: "Error testing calendar whitelist filtering",
      error: (error as Error).message
    });
  }
});

// Test endpoint to verify Gmail compatibility properties
testRouter.post('/test-gmail-properties', requireAuth, async (req: Request, res: Response) => {
  try {
    console.log('==== TESTING GMAIL COMPATIBILITY PROPERTIES ====');
    
    // Create a test event with Gmail/Microsoft specific headers
    const testEvent: CalendarEvent = {
      title: "Gmail Compatibility Test",
      description: "This event tests Gmail and Microsoft compatibility properties.",
      startTime: new Date(Date.now() + 3600000), // 1 hour from now
      endTime: new Date(Date.now() + 7200000),   // 2 hours from now
      location: "Online",
      url: "https://meet.a3cend.com/test-meeting",
      organizer: {
        name: "Test Organizer",
        email: "noreply@a3cend.com"
      },
      attendees: [
        {
          name: "Nirmalya",
          email: "nirmalya@smartgenlearn.com"
        }
      ]
    };
    
    // Test calendar invitation
    const inviteResult = await sendCalendarInvite(testEvent);
    
    // Test calendar cancellation with a higher sequence number
    const cancelResult = await sendCalendarCancellation(testEvent, "Testing Gmail cancellation properties", {
      sequenceNumber: 5 // Use a higher sequence number to ensure it overrides
    });
    
    console.log("\n==== GMAIL COMPATIBILITY TEST COMPLETE ====");
    
    return res.json({
      success: true,
      message: "Gmail compatibility test completed",
      results: {
        invitation: inviteResult,
        cancellation: cancelResult
      }
    });
  } catch (error) {
    console.error("Test error:", error);
    
    return res.status(500).json({
      success: false,
      message: "Error testing Gmail compatibility properties",
      error: (error as Error).message
    });
  }
});

// Test endpoint for sending calendar invites directly from the test page
testRouter.post('/calendar-invite', requireAuth, async (req: Request, res: Response) => {
  try {
    console.log('==== DIRECT CALENDAR INVITE TEST ====');
    
    // Extract event data from request
    const { event } = req.body;
    
    if (!event || !event.title || !event.startTime || !event.endTime || !event.organizer) {
      return res.status(400).json({
        success: false,
        message: "Missing required event information"
      });
    }
    
    // Convert date strings to Date objects if needed
    if (typeof event.startTime === 'string') {
      event.startTime = new Date(event.startTime);
    }
    
    if (typeof event.endTime === 'string') {
      event.endTime = new Date(event.endTime);
    }
    
    console.log(`Sending calendar invite for "${event.title}"`);
    console.log(`Start: ${event.startTime}`);
    console.log(`End: ${event.endTime}`);
    console.log(`Organizer: ${event.organizer.name} <${event.organizer.email}>`);
    console.log(`Attendees: ${event.attendees ? event.attendees.length : 0}`);
    
    // Generate a consistent UID for this event
    const eventUid = generateConsistentEventUid(event);
    console.log(`Using event UID: ${eventUid}`);
    
    // Send the calendar invite
    const result = await sendCalendarInvite(event, {
      forceUid: eventUid,
      sequenceNumber: 1,
      method: 'REQUEST'
    });
    
    console.log('Calendar invite result:', result);
    console.log('==== DIRECT CALENDAR INVITE TEST COMPLETE ====');
    
    return res.json({
      success: true,
      message: "Calendar invite sent",
      result: result
    });
  } catch (error) {
    console.error("Calendar invite test error:", error);
    
    return res.status(500).json({
      success: false,
      message: "Error sending calendar invite",
      error: (error as Error).message
    });
  }
});

// Test endpoint for sending calendar cancellations directly from the test page
testRouter.post('/calendar-cancel', requireAuth, async (req: Request, res: Response) => {
  try {
    console.log('==== DIRECT CALENDAR CANCELLATION TEST ====');
    
    // Extract event data and cancellation reason from request
    const { event, reason } = req.body;
    
    if (!event || !event.title || !event.startTime || !event.endTime || !event.organizer) {
      return res.status(400).json({
        success: false,
        message: "Missing required event information"
      });
    }
    
    // Convert date strings to Date objects if needed
    if (typeof event.startTime === 'string') {
      event.startTime = new Date(event.startTime);
    }
    
    if (typeof event.endTime === 'string') {
      event.endTime = new Date(event.endTime);
    }
    
    console.log(`Sending calendar cancellation for "${event.title}"`);
    console.log(`Cancellation reason: ${reason || "No reason provided"}`);
    console.log(`Original start: ${event.startTime}`);
    console.log(`Original end: ${event.endTime}`);
    console.log(`Organizer: ${event.organizer.name} <${event.organizer.email}>`);
    console.log(`Attendees: ${event.attendees ? event.attendees.length : 0}`);
    
    // Generate a consistent UID for this event
    const eventUid = generateConsistentEventUid(event);
    console.log(`Using event UID: ${eventUid}`);
    
    // Send the calendar cancellation
    const result = await sendCalendarCancellation(
      event, 
      reason || "Event cancelled",
      {
        forceUid: eventUid,
        sequenceNumber: 2,  // Higher sequence number for cancellation
      }
    );
    
    console.log('Calendar cancellation result:', result);
    console.log('==== DIRECT CALENDAR CANCELLATION TEST COMPLETE ====');
    
    return res.json({
      success: true,
      message: "Calendar cancellation sent",
      result: result
    });
  } catch (error) {
    console.error("Calendar cancellation test error:", error);
    
    return res.status(500).json({
      success: false,
      message: "Error sending calendar cancellation",
      error: (error as Error).message
    });
  }
});