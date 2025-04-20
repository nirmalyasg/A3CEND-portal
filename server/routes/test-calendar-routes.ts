import { Router, Request, Response } from 'express';
import { CalendarEvent, generateICalendarEvent, sendCalendarInvite, sendCalendarCancellation, generateConsistentEventUid } from '../utils/calendar';

export const testCalendarRouter = Router();

/**
 * Test endpoint to send a calendar invite
 */
testCalendarRouter.post('/invite', async (req: Request, res: Response) => {
  try {
    const { attendeeEmail, attendeeName } = req.body;
    
    if (!attendeeEmail) {
      return res.status(400).json({
        success: false,
        message: 'Attendee email is required'
      });
    }
    
    // Create a test event for tomorrow at 10:00 AM
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0);
    
    const endTime = new Date(tomorrow.getTime() + (60 * 60 * 1000)); // 1 hour later
    
    // Create test calendar event
    const testEvent: CalendarEvent = {
      title: 'Test Calendar Invite',
      description: 'This is a test calendar invite to verify the calendar functionality.',
      startTime: tomorrow,
      endTime: endTime,
      location: 'Virtual Meeting',
      url: 'https://meet.example.com/test-meeting',
      organizer: {
        name: 'System Administrator',
        email: 'admin@example.com'
      },
      attendees: [
        {
          name: attendeeName || 'Test User',
          email: attendeeEmail
        }
      ]
    };
    
    // Generate and send the calendar invite with explicit METHOD
    const result = await sendCalendarInvite(testEvent, {
      method: 'REQUEST',
      sequenceNumber: 0
    });
    
    // Return the result
    return res.json({
      success: result.success,
      message: result.success ? 'Test calendar invite sent successfully' : 'Failed to send test calendar invite',
      details: result
    });
    
  } catch (error) {
    console.error('Error sending test calendar invite:', error);
    return res.status(500).json({
      success: false,
      message: 'Error sending test calendar invite',
      error: (error as Error).message
    });
  }
});

/**
 * Test endpoint to update a calendar invite
 */
testCalendarRouter.post('/update', async (req: Request, res: Response) => {
  try {
    const { attendeeEmail, attendeeName } = req.body;
    
    if (!attendeeEmail) {
      return res.status(400).json({
        success: false,
        message: 'Attendee email is required'
      });
    }
    
    // Create an updated test event for 2 days from now at 14:00
    const updatedDate = new Date();
    updatedDate.setDate(updatedDate.getDate() + 2);
    updatedDate.setHours(14, 0, 0, 0);
    
    const endTime = new Date(updatedDate.getTime() + (60 * 60 * 1000)); // 1 hour later
    
    // Create updated test calendar event
    const testEvent: CalendarEvent = {
      title: 'Test Calendar Invite (Updated)',
      description: 'This is an updated test calendar invite to verify the update functionality.',
      startTime: updatedDate,
      endTime: endTime,
      location: 'Virtual Meeting',
      url: 'https://meet.example.com/test-meeting-updated',
      organizer: {
        name: 'System Administrator',
        email: 'admin@example.com'
      },
      attendees: [
        {
          name: attendeeName || 'Test User',
          email: attendeeEmail
        }
      ]
    };
    
    // Force using the same UID as the original invite by using consistent parameters
    const uid = generateConsistentEventUid('test-calendar', attendeeEmail, 'test');
    
    // Generate and send the calendar invite with METHOD:REQUEST 
    const result = await sendCalendarInvite(testEvent, { 
      forceUid: uid,
      sequenceNumber: 1, // Increment the sequence number for the update
      method: 'REQUEST'
    });
    
    // Return the result
    return res.json({
      success: result.success,
      message: result.success ? 'Test calendar invite updated successfully' : 'Failed to update test calendar invite',
      details: result
    });
    
  } catch (error) {
    console.error('Error updating test calendar invite:', error);
    return res.status(500).json({
      success: false,
      message: 'Error updating test calendar invite',
      error: (error as Error).message
    });
  }
});

/**
 * Test endpoint to cancel a calendar invite
 */
testCalendarRouter.post('/cancel', async (req: Request, res: Response) => {
  try {
    const { attendeeEmail, attendeeName, reason } = req.body;
    
    if (!attendeeEmail) {
      return res.status(400).json({
        success: false,
        message: 'Attendee email is required'
      });
    }
    
    // Use the same event details to ensure the UID matches
    const eventDate = new Date();
    eventDate.setDate(eventDate.getDate() + 2); // Use the updated event date
    eventDate.setHours(14, 0, 0, 0);
    
    const endTime = new Date(eventDate.getTime() + (60 * 60 * 1000));
    
    // Create test calendar event with same details
    const testEvent: CalendarEvent = {
      title: 'Test Calendar Invite (Updated)',
      description: 'This is an updated test calendar invite to verify the update functionality.',
      startTime: eventDate,
      endTime: endTime,
      location: 'Virtual Meeting',
      url: 'https://meet.example.com/test-meeting-updated',
      organizer: {
        name: 'System Administrator',
        email: 'admin@example.com'
      },
      attendees: [
        {
          name: attendeeName || 'Test User',
          email: attendeeEmail
        }
      ]
    };
    
    // Force using the same UID as the original invite
    const uid = generateConsistentEventUid('test-calendar', attendeeEmail, 'test');
    
    // Send the cancellation with explicit METHOD
    const result = await sendCalendarCancellation(
      testEvent,
      reason || 'Test cancellation',
      { 
        forceUid: uid,
        sequenceNumber: 2, // Increment sequence for cancellation
        method: 'CANCEL'
      }
    );
    
    // Return the result
    return res.json({
      success: result.success,
      message: result.success ? 'Test calendar invite cancelled successfully' : 'Failed to cancel test calendar invite',
      details: result
    });
    
  } catch (error) {
    console.error('Error cancelling test calendar invite:', error);
    return res.status(500).json({
      success: false,
      message: 'Error cancelling test calendar invite',
      error: (error as Error).message
    });
  }
});

/**
 * Test endpoint to run a complete sequence (invite, update, cancel)
 */
testCalendarRouter.post('/sequence', async (req: Request, res: Response) => {
  try {
    const { attendeeEmail, attendeeName } = req.body;
    
    if (!attendeeEmail) {
      return res.status(400).json({
        success: false,
        message: 'Attendee email is required'
      });
    }
    
    // Step 1: Send initial invite
    // Create a test event for tomorrow
    const eventDate = new Date();
    eventDate.setDate(eventDate.getDate() + 1);
    eventDate.setHours(10, 0, 0, 0);
    
    const endTime = new Date(eventDate.getTime() + (60 * 60 * 1000));
    
    // Create test calendar event
    const testEvent: CalendarEvent = {
      title: 'Sequence Test Invite',
      description: 'This is part of a sequence test (step 1: invite).',
      startTime: eventDate,
      endTime: endTime,
      location: 'Virtual Meeting',
      url: 'https://meet.example.com/sequence-test',
      organizer: {
        name: 'System Administrator',
        email: 'admin@example.com'
      },
      attendees: [
        {
          name: attendeeName || 'Test User',
          email: attendeeEmail
        }
      ]
    };
    
    // Force a known UID for the sequence
    const uid = generateConsistentEventUid('sequence-test', attendeeEmail, 'test');
    
    // Step 1: Send the initial invite
    console.log('SEQUENCE TEST: Sending initial invite...');
    const inviteResult = await sendCalendarInvite(testEvent, { 
      forceUid: uid,
      sequenceNumber: 0,
      method: 'REQUEST'
    });
    
    if (!inviteResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to send initial invite in sequence test',
        details: inviteResult
      });
    }
    
    // Wait 2 seconds before update
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Step 2: Update the invite
    console.log('SEQUENCE TEST: Updating invite...');
    // Create an updated test event
    const updatedEvent = {
      ...testEvent,
      title: 'Sequence Test Invite (Updated)',
      description: 'This is part of a sequence test (step 2: update).',
      startTime: new Date(eventDate.getTime() + (2 * 60 * 60 * 1000)), // 2 hours later
      endTime: new Date(eventDate.getTime() + (3 * 60 * 60 * 1000))
    };
    
    const updateResult = await sendCalendarInvite(updatedEvent, { 
      forceUid: uid,
      sequenceNumber: 1,
      method: 'REQUEST'
    });
    
    if (!updateResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to update invite in sequence test',
        details: {
          invite: inviteResult,
          update: updateResult
        }
      });
    }
    
    // Wait 2 seconds before cancellation
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Step 3: Cancel the invite
    console.log('SEQUENCE TEST: Cancelling invite...');
    const cancelResult = await sendCalendarCancellation(
      updatedEvent,
      'Sequence test completed',
      { 
        forceUid: uid,
        sequenceNumber: 2,
        method: 'CANCEL'
      }
    );
    
    // Return the combined results
    return res.json({
      success: cancelResult.success,
      message: 'Sequence test completed',
      details: {
        invite: inviteResult,
        update: updateResult,
        cancel: cancelResult
      }
    });
    
  } catch (error) {
    console.error('Error running sequence test:', error);
    return res.status(500).json({
      success: false,
      message: 'Error running sequence test',
      error: (error as Error).message
    });
  }
});