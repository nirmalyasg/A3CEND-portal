import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { sendCalendarInvite, sendCalendarCancellation } from '../utils/calendar';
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