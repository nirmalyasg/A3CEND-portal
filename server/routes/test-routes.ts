/**
 * Test routes for debugging and verifying functionality
 * These routes are for development use only and should be disabled in production
 */

import { Request, Response, Router } from 'express';
import { 
  CalendarEvent, 
  sendCalendarInvite, 
  sendCalendarCancellation 
} from '../utils/calendar';

const router = Router();

// Test calendar invite functionality
router.post('/test-calendar-invite', async (req: Request, res: Response) => {
  try {
    const testEvent: CalendarEvent = {
      title: "Test Calendar Invite",
      description: "This is a test event created via the test API",
      startTime: new Date(Date.now() + 3600000), // 1 hour from now
      endTime: new Date(Date.now() + 7200000),   // 2 hours from now
      location: "Virtual Meeting Room",
      url: "https://meet.a3cend.com/test-meeting",
      organizer: {
        name: "Test API",
        email: "test@a3cend.com"
      },
      attendees: [
        {
          name: req.body.recipientName || "Test Recipient",
          email: req.body.recipientEmail || "test-recipient@example.com"
        }
      ]
    };
    
    const result = await sendCalendarInvite(testEvent);
    res.json({
      success: result.success,
      message: result.message,
      details: result.details,
      eventData: testEvent
    });
  } catch (error) {
    console.error("Error in test calendar route:", error);
    res.status(500).json({
      success: false,
      message: "Error processing test calendar invite",
      error: (error as Error).message
    });
  }
});

// Test calendar update functionality
router.post('/test-calendar-update', async (req: Request, res: Response) => {
  try {
    const originalEvent: CalendarEvent = {
      title: "Original Test Calendar Event",
      description: "This is the original test event",
      startTime: new Date(Date.now() + 3600000), // 1 hour from now
      endTime: new Date(Date.now() + 7200000),   // 2 hours from now
      location: "Virtual Meeting Room",
      url: "https://meet.a3cend.com/test-meeting-original",
      organizer: {
        name: "Test API",
        email: "test@a3cend.com"
      },
      attendees: [
        {
          name: req.body.recipientName || "Test Recipient",
          email: req.body.recipientEmail || "test-recipient@example.com"
        }
      ]
    };
    
    // Send the original invite
    const originalResult = await sendCalendarInvite(originalEvent);
    
    // Wait a moment
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Now update the event
    const updatedEvent: CalendarEvent = {
      ...originalEvent,
      title: "UPDATED: Original Test Calendar Event",
      description: originalEvent.description + "\n\nThis event has been updated.",
      startTime: new Date(Date.now() + 7200000), // 2 hours from now
      endTime: new Date(Date.now() + 10800000),  // 3 hours from now
    };
    
    const updateResult = await sendCalendarInvite(updatedEvent);
    
    res.json({
      success: updateResult.success,
      message: "Testing calendar update sequence",
      details: {
        originalInvite: originalResult,
        updatedInvite: updateResult
      },
      eventData: {
        original: originalEvent,
        updated: updatedEvent
      }
    });
  } catch (error) {
    console.error("Error in test calendar update route:", error);
    res.status(500).json({
      success: false,
      message: "Error processing test calendar update",
      error: (error as Error).message
    });
  }
});

// Test calendar cancellation functionality
router.post('/test-calendar-cancel', async (req: Request, res: Response) => {
  try {
    // First create an event
    const testEvent: CalendarEvent = {
      title: "Test Calendar Event to Cancel",
      description: "This event will be cancelled via the test API",
      startTime: new Date(Date.now() + 3600000), // 1 hour from now
      endTime: new Date(Date.now() + 7200000),   // 2 hours from now
      location: "Virtual Meeting Room",
      url: "https://meet.a3cend.com/test-meeting-cancel",
      organizer: {
        name: "Test API",
        email: "test@a3cend.com"
      },
      attendees: [
        {
          name: req.body.recipientName || "Test Recipient",
          email: req.body.recipientEmail || "test-recipient@example.com"
        }
      ]
    };
    
    // Send the invite
    const inviteResult = await sendCalendarInvite(testEvent);
    
    // Wait a moment
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Now cancel it
    const cancelResult = await sendCalendarCancellation(
      testEvent, 
      "This event was cancelled via the test API"
    );
    
    res.json({
      success: cancelResult.success,
      message: "Testing calendar cancellation sequence",
      details: {
        originalInvite: inviteResult,
        cancellation: cancelResult
      },
      eventData: testEvent
    });
  } catch (error) {
    console.error("Error in test calendar cancellation route:", error);
    res.status(500).json({
      success: false,
      message: "Error processing test calendar cancellation",
      error: (error as Error).message
    });
  }
});

// Test full calendar sequence
router.post('/test-calendar-sequence', async (req: Request, res: Response) => {
  try {
    // Step 1: Create an event
    const testEvent: CalendarEvent = {
      title: "Test Calendar Full Sequence",
      description: "Testing the complete calendar invite/update/cancel sequence",
      startTime: new Date(Date.now() + 3600000), // 1 hour from now
      endTime: new Date(Date.now() + 7200000),   // 2 hours from now
      location: "Virtual Meeting Room",
      url: "https://meet.a3cend.com/test-full-sequence",
      organizer: {
        name: "Test API",
        email: "test@a3cend.com"
      },
      attendees: [
        {
          name: req.body.recipientName || "Test Recipient",
          email: req.body.recipientEmail || "test-recipient@example.com"
        }
      ]
    };
    
    // Step 1: Create the event
    const inviteResult = await sendCalendarInvite(testEvent);
    
    // Wait a moment
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Step 2: Update the event
    const updatedEvent: CalendarEvent = {
      ...testEvent,
      title: "UPDATED: " + testEvent.title,
      description: testEvent.description + "\n\nThis event has been updated via the test API.",
      startTime: new Date(Date.now() + 7200000), // 2 hours from now
      endTime: new Date(Date.now() + 10800000),  // 3 hours from now
    };
    
    const updateResult = await sendCalendarInvite(updatedEvent);
    
    // Wait a moment
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Step 3: Cancel the event
    const cancelResult = await sendCalendarCancellation(
      updatedEvent, 
      "This event was cancelled via the test sequence API"
    );
    
    res.json({
      success: true,
      message: "Full calendar sequence test completed",
      details: {
        invite: inviteResult,
        update: updateResult,
        cancel: cancelResult
      }
    });
  } catch (error) {
    console.error("Error in test calendar sequence route:", error);
    res.status(500).json({
      success: false,
      message: "Error processing test calendar sequence",
      error: (error as Error).message
    });
  }
});

export default router;