/**
 * Test routes for calendar functionality
 * These routes are for testing purposes only and should be disabled in production
 */
import express, { Request, Response } from 'express';
import { CalendarEvent, sendCalendarInvite, sendCalendarCancellation } from '../utils/calendar';

const router = express.Router();

// Route to test sending a new calendar invite
router.post('/invite', async (req: Request, res: Response) => {
  try {
    console.log('[Test Calendar] Testing calendar invite functionality');
    
    // Create a test calendar event
    const testEvent: CalendarEvent = {
      title: 'Test Coaching Session',
      description: 'This is a test coaching session to verify calendar invite functionality.',
      startTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
      endTime: new Date(Date.now() + 25 * 60 * 60 * 1000), // Tomorrow + 1 hour
      location: 'Virtual Meeting',
      url: 'https://meet.a3cend.com/coaching-session/12345',
      organizer: {
        name: req.body.organizerName || 'Test Coach',
        email: req.body.organizerEmail || 'coach@a3cend.com'
      },
      attendees: [
        {
          name: req.body.attendeeName || 'Test Attendee',
          email: req.body.attendeeEmail || 'attendee@example.com'
        }
      ]
    };
    
    // Send the calendar invite
    const result = await sendCalendarInvite(testEvent);
    
    console.log('[Test Calendar] Invite result:', result);
    
    return res.status(200).json({
      success: true,
      message: 'Test calendar invite sent successfully',
      result
    });
  } catch (error) {
    console.error('[Test Calendar] Error sending test invite:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to send test calendar invite',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Route to test updating a calendar invite
router.post('/update', async (req: Request, res: Response) => {
  try {
    console.log('[Test Calendar] Testing calendar update functionality');
    
    // Original event - use the same details as the invite test
    const originalEvent: CalendarEvent = {
      title: 'Test Coaching Session',
      description: 'This is a test coaching session to verify calendar invite functionality.',
      startTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
      endTime: new Date(Date.now() + 25 * 60 * 60 * 1000), // Tomorrow + 1 hour
      location: 'Virtual Meeting',
      url: 'https://meet.a3cend.com/coaching-session/12345',
      organizer: {
        name: req.body.organizerName || 'Test Coach',
        email: req.body.organizerEmail || 'coach@a3cend.com'
      },
      attendees: [
        {
          name: req.body.attendeeName || 'Test Attendee',
          email: req.body.attendeeEmail || 'attendee@example.com'
        }
      ]
    };
    
    // Updated event - same base data but with changes to title and time
    const updatedEvent: CalendarEvent = {
      title: 'UPDATED: Test Coaching Session',
      description: 'This is an updated test coaching session with a new time.',
      startTime: new Date(Date.now() + 48 * 60 * 60 * 1000), // 2 days from now
      endTime: new Date(Date.now() + 49 * 60 * 60 * 1000), // 2 days from now + 1 hour
      location: 'Virtual Meeting',
      url: 'https://meet.a3cend.com/coaching-session/12345',
      organizer: {
        name: req.body.organizerName || 'Test Coach',
        email: req.body.organizerEmail || 'coach@a3cend.com'
      },
      attendees: [
        {
          name: req.body.attendeeName || 'Test Attendee',
          email: req.body.attendeeEmail || 'attendee@example.com'
        }
      ]
    };

    // First, cancel the original event
    const cancelResult = await sendCalendarCancellation(
      originalEvent, 
      'Session rescheduled',
      {
        method: 'CANCEL',
        sequenceNumber: 2
      }
    );
    
    // Then, send the updated invite
    const updateResult = await sendCalendarInvite(updatedEvent);
    
    console.log('[Test Calendar] Update results:', { cancelResult, updateResult });
    
    return res.status(200).json({
      success: true,
      message: 'Test calendar update sent successfully',
      results: {
        cancellation: cancelResult,
        update: updateResult
      }
    });
  } catch (error) {
    console.error('[Test Calendar] Error during update test:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to complete calendar update test',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Route to test cancelling a calendar invite
router.post('/cancel', async (req: Request, res: Response) => {
  try {
    console.log('[Test Calendar] Testing calendar cancellation functionality');
    
    // Create a test calendar event - same as the invite test
    const testEvent: CalendarEvent = {
      title: 'Test Coaching Session',
      description: 'This is a test coaching session to verify calendar cancellation functionality.',
      startTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
      endTime: new Date(Date.now() + 25 * 60 * 60 * 1000), // Tomorrow + 1 hour
      location: 'Virtual Meeting',
      url: 'https://meet.a3cend.com/coaching-session/12345',
      organizer: {
        name: req.body.organizerName || 'Test Coach',
        email: req.body.organizerEmail || 'coach@a3cend.com'
      },
      attendees: [
        {
          name: req.body.attendeeName || 'Test Attendee',
          email: req.body.attendeeEmail || 'attendee@example.com'
        }
      ]
    };
    
    // Send the calendar cancellation
    const result = await sendCalendarCancellation(
      testEvent, 
      req.body.reason || 'Session cancelled for testing purposes',
      {
        method: 'CANCEL',
        sequenceNumber: 2
      }
    );
    
    console.log('[Test Calendar] Cancellation result:', result);
    
    return res.status(200).json({
      success: true,
      message: 'Test calendar cancellation sent successfully',
      result
    });
  } catch (error) {
    console.error('[Test Calendar] Error sending test cancellation:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to send test calendar cancellation',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Route to test the full sequence of operations (invite, update, cancel)
router.post('/sequence', async (req: Request, res: Response) => {
  try {
    console.log('[Test Calendar] Testing complete calendar sequence');
    
    // Original event
    const testEvent: CalendarEvent = {
      title: 'Test Coaching Session',
      description: 'This is a test coaching session to verify the full calendar sequence.',
      startTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
      endTime: new Date(Date.now() + 25 * 60 * 60 * 1000), // Tomorrow + 1 hour
      location: 'Virtual Meeting',
      url: 'https://meet.a3cend.com/coaching-session/12345',
      organizer: {
        name: req.body.organizerName || 'Test Coach',
        email: req.body.organizerEmail || 'coach@a3cend.com'
      },
      attendees: [
        {
          name: req.body.attendeeName || 'Test Attendee',
          email: req.body.attendeeEmail || 'attendee@example.com'
        }
      ]
    };
    
    // Updated event with just title change to verify our UID stays consistent
    const updatedEvent: CalendarEvent = {
      ...testEvent,
      title: 'UPDATED: Test Coaching Session',
      description: testEvent.description + ' This session has been updated.',
    };

    // Step 1: Send initial invite
    console.log('[Test Calendar] Step 1: Sending initial invite');
    const inviteResult = await sendCalendarInvite(testEvent);
    
    // Step 2: Update the invite
    console.log('[Test Calendar] Step 2: Updating invite');
    const cancelResult = await sendCalendarCancellation(
      testEvent, 
      'Session updated',
      {
        method: 'CANCEL',
        sequenceNumber: 2
      }
    );
    const updateResult = await sendCalendarInvite(updatedEvent);
    
    // Step 3: Cancel the session
    console.log('[Test Calendar] Step 3: Cancelling session');
    const finalCancelResult = await sendCalendarCancellation(
      updatedEvent, 
      'Session fully cancelled',
      {
        method: 'CANCEL',
        sequenceNumber: 3  // Increment the sequence number for this final cancellation
      }
    );
    
    return res.status(200).json({
      success: true,
      message: 'Full calendar sequence test completed successfully',
      results: {
        invite: inviteResult,
        update: {
          cancel: cancelResult,
          invite: updateResult
        },
        finalCancel: finalCancelResult
      }
    });
  } catch (error) {
    console.error('[Test Calendar] Error in sequence test:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to complete calendar sequence test',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Export the router
export default router;