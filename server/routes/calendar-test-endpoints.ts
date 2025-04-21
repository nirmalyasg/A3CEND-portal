import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { sendCalendarInvite, sendCalendarCancellation } from '../utils/calendar';
import type { CalendarEvent } from '../utils/calendar';

export const calendarTestRouter = Router();

// Test endpoint for sending calendar invites directly from the test page
calendarTestRouter.post('/calendar-invite', requireAuth, async (req: Request, res: Response) => {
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
    
    // Create a stable UID for this event based on the title and start time
    const eventUid = `${event.title.replace(/[^a-zA-Z0-9]/g, '')}-${event.startTime.toISOString().split('T')[0]}`;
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
calendarTestRouter.post('/calendar-cancel', requireAuth, async (req: Request, res: Response) => {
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
    
    // Create a stable UID for this event based on the title and start time
    const eventUid = `${event.title.replace(/[^a-zA-Z0-9]/g, '')}-${event.startTime.toISOString().split('T')[0]}`;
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