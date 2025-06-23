import { Router, Request, Response } from "express";
import { requireAuth } from "../middleware/auth";
import { db } from "../db";
import { eq } from "drizzle-orm";
import { webinars, coachingSessions } from "@shared/schema";
import { createTeamsMeeting, checkTeamsConfig, cancelTeamsMeeting } from "../utils/teams";
import { generateICalendarEvent, sendCalendarInvite, sendCalendarCancellation } from "../utils/calendar";
import type { CalendarEvent } from "../utils/calendar";
import type { Webinar, CoachingSession } from "@shared/schema";
import type { SessionData } from "../utils/session";

export const calendarRouter = Router();

// Middleware to check if calendar credentials are configured
function checkCalendarCredentials(req: Request, res: Response, next: Function) {
  if (!process.env.MICROSOFT_CLIENT_ID || 
      !process.env.MICROSOFT_CLIENT_SECRET || 
      !process.env.MICROSOFT_TENANT_ID) {
    return res.status(400).json({
      success: false,
      error: "Calendar integration is not configured",
      details: "Missing required Microsoft Teams configuration. Please set MICROSOFT_CLIENT_ID, MICROSOFT_CLIENT_SECRET, and MICROSOFT_TENANT_ID environment variables."
    });
  }
  next();
}

// Cancel calendar invite for a webinar
// This endpoint is called when a webinar is updated and the calendar invite needs to be cancelled
calendarRouter.post('/webinar/:id/cancel-calendar-invite', checkCalendarCredentials, async (req: Request, res: Response) => {
  try {
    console.log(`==== WEBINAR CALENDAR CANCELLATION REQUEST START ====`);
    const webinarId = parseInt(req.params.id);
    console.log(`Cancelling calendar invite for webinar ID: ${webinarId}`);
    
    const webinar = await db.query.webinars.findFirst({
      where: (webinars, { eq }) => eq(webinars.id, webinarId)
    });

    if (!webinar) {
      console.log(`Webinar not found with ID: ${webinarId}`);
      return res.status(404).json({ 
        success: false, 
        error: "Webinar not found" 
      });
    }

    console.log(`Webinar found: ${webinar.title}`);
    console.log(`Current meeting details: ID=${webinar.meetingId || 'None'}, URL=${webinar.meetingUrl || 'None'}, Calendar=${webinar.calendarEventId || 'None'}`);
    
    // Check if the webinar has a meeting ID, but don't fail if it doesn't
    // We want to allow cancellation even if the meeting ID is missing to reset database state
    if (!webinar.meetingId && !webinar.calendarEventId && !webinar.meetingUrl) {
      console.log(`No meeting details found for webinar ${webinarId}. Clearing meeting fields anyway.`);
      
      // Update webinar to remove any meeting details just to be safe
      await db.update(webinars).set({
        meetingUrl: null,
        meetingId: null,
        calendarEventId: null
      }).where(eq(webinars.id, webinarId));
      
      console.log(`Database updated to clear meeting details for webinar ${webinarId}`);
      console.log(`==== WEBINAR CALENDAR CANCELLATION REQUEST END ====`);
      
      return res.json({
        success: true,
        message: "No meetings found to cancel, but database cleared for new meeting creation",
        teamsCancellation: false,
        emailCancellation: false
      });
    }

    console.log(`Cancelling Teams meeting for webinar ${webinarId} with meeting ID ${webinar.meetingId || 'None'}`);

    // First, try to cancel the Teams meeting
    let teamsCancellationResult = false;
    try {
      // Make sure we only pass non-null meeting IDs to the cancellation function
      if (webinar.meetingId) {
        console.log(`Attempting to cancel Teams meeting with ID: ${webinar.meetingId}`);
        teamsCancellationResult = await cancelTeamsMeeting(webinar.meetingId);
        console.log(`Teams meeting cancellation result: ${teamsCancellationResult ? 'Success' : 'Failed'}`);
      } else {
        console.log("No valid meeting ID to cancel - skipping Teams cancellation API call");
      }
    } catch (teamsError) {
      console.error("Error cancelling Teams meeting:", teamsError);
      console.log(`Teams cancellation failed with error: ${(teamsError as Error).message}`);
      // Continue even if Teams cancellation fails
    }

    // Create calendar event for cancellation notification
    const startTime = new Date(webinar.scheduledAt);
    const endTime = new Date(new Date(webinar.scheduledAt).getTime() + (webinar.duration * 60000));

    // Attempt to send cancellation emails
    try {
      // Get attendees for the cancellation notice
      // FIXED: Use the same logic as the calendar invite to ensure consistency
      const attendees: { name: string; email: string }[] = [];
      
      // Include some fixed recipients
      if (process.env.SMTP_USER) {
        attendees.push({
          name: 'System Account',
          email: process.env.SMTP_USER
        });
      }
      
      // Include admin user if available
      const currentUser = await db.query.users.findFirst({
        where: (users, { eq }) => eq(users.id, (req.session as SessionData).userId || 1)
      });
      
      if (currentUser?.email) {
        attendees.push({
          name: currentUser.displayName || 'Admin User',
          email: currentUser.email
        });
      }
      
      // Add only Nirmalya as a required recipient
      attendees.push({ name: 'Nirmalya Ghosh', email: 'nirmalya@smartgenlearn.com' });

      // Create calendar event for cancellation
      const calendarEvent: CalendarEvent = {
        title: webinar.title,
        description: webinar.description || "",
        startTime,
        endTime,
        location: webinar.meetingUrl || "Online Meeting",
        url: webinar.meetingUrl || undefined,
        organizer: {
          name: "Learning Management System",
          email: process.env.SMTP_USER || "noreply@example.com"
        },
        attendees
      };

      // Send cancellation emails
      console.log("Preparing to send calendar cancellation emails");
      console.log(`Event details: ${calendarEvent.title}, starting at ${calendarEvent.startTime.toISOString()}`);
      console.log(`Number of attendees for cancellation: ${calendarEvent.attendees.length}`);
      
      const cancellationResult = await sendCalendarCancellation(
        calendarEvent, 
        "Webinar details have been updated. A new calendar invite will be sent shortly.",
        {
          method: 'CANCEL',
          sequenceNumber: 2
        }
      );
      
      console.log(`Calendar cancellation email result: ${cancellationResult.success ? 'Success' : 'Failed'}`);
      if (!cancellationResult.success) {
        console.log(`Cancellation error: ${cancellationResult.message}`);
        if (cancellationResult.details) {
          console.log(`Cancellation details: ${JSON.stringify(cancellationResult.details)}`);
        }
      }

      // Update webinar to remove meeting details
      console.log(`Updating database to clear meeting details for webinar ${webinarId}`);
      await db.update(webinars).set({
        meetingUrl: null,
        meetingId: null,
        calendarEventId: null
      }).where(eq(webinars.id, webinarId));
      
      console.log(`Database updated successfully - meeting details cleared for webinar ${webinarId}`);
      console.log(`==== WEBINAR CALENDAR CANCELLATION REQUEST END ====`);

      return res.json({
        success: true,
        teamsCancellation: teamsCancellationResult,
        emailCancellation: cancellationResult.success,
        message: "Calendar invite cancelled successfully"
      });
    } catch (error) {
      console.error("Error sending calendar cancellation:", error);
      
      return res.status(500).json({
        success: false,
        error: "Failed to send calendar cancellation",
        details: (error as Error).message
      });
    }
  } catch (error) {
    console.error("Error cancelling calendar invite:", error);
    
    return res.status(500).json({
      success: false,
      error: "Failed to cancel calendar invite",
      details: (error as Error).message
    });
  }
});

// Send calendar invite for a webinar
// Use custom auth check to handle direct API calls that might come from other endpoints
calendarRouter.post('/webinar/:id/calendar-invite', checkCalendarCredentials, async (req: Request, res: Response) => {
  try {
    const webinarId = parseInt(req.params.id);
    const webinar = await db.query.webinars.findFirst({
      where: (webinars, { eq }) => eq(webinars.id, webinarId)
    });

    if (!webinar) {
      return res.status(404).json({ 
        success: false, 
        error: "Webinar not found" 
      });
    }

    // Log SMTP configuration for troubleshooting (without revealing sensitive details)
    console.log("SMTP Configuration for calendar invites:", {
      host: process.env.SMTP_HOST || "Not configured",
      port: process.env.SMTP_PORT || "Not configured",
      userConfigured: Boolean(process.env.SMTP_USER)
    });

    // Log attendees for debugging
    console.log("Webinar attendees IDs:", webinar.attendees);
    console.log("Webinar cohorts IDs:", webinar.cohorts);
    
    // FIXED: Improved attendee lookup from hrmsProfiles and user tables
    const attendees = await Promise.all([
      // Get individual attendees - could be either employeeIds or userIds
      ...(webinar.attendees || []).map(async (id) => {
        // Try multiple ways to find the attendee's email
        
        // 1. First try to find in hrmsProfiles by ID (most likely)
        const employeeById = await db.query.hrmsProfiles.findFirst({
          where: (profiles, { eq }) => eq(profiles.id, id)
        });
        
        if (employeeById?.email) {
          console.log(`Found employee by ID ${id} with email: ${employeeById.email}`);
          return { 
            name: `${employeeById.firstName} ${employeeById.lastName}`.trim(),
            email: employeeById.email 
          };
        }
        
        // 2. Try looking by employeeId string
        const employeeByEmployeeId = await db.query.hrmsProfiles.findFirst({
          where: (profiles, { eq }) => eq(profiles.employeeId, id.toString())
        });
        
        if (employeeByEmployeeId?.email) {
          console.log(`Found employee by employeeId ${id} with email: ${employeeByEmployeeId.email}`);
          return { 
            name: `${employeeByEmployeeId.firstName} ${employeeByEmployeeId.lastName}`.trim(),
            email: employeeByEmployeeId.email 
          };
        }
        
        // 3. Fallback to users table if not found in hrmsProfiles
        const user = await db.query.users.findFirst({
          where: (users, { eq }) => eq(users.id, id)
        });
        
        if (user?.email) {
          console.log(`Found user ${id} with email: ${user.email}`);
          return { 
            name: user.displayName || user.email.split('@')[0],
            email: user.email 
          };
        } 
        
        console.log(`⚠️ Could not find email for attendee ID: ${id}`);
        return null;
      }),
      
      // Get cohort attendees by getting the cohort with employeeIds
      ...(webinar.cohorts || []).map(async (cohortId) => {
        // Get the employee cohort record with its employeeIds array
        const cohort = await db.query.employeeCohorts.findFirst({
          where: (cohorts, { eq }) => eq(cohorts.id, cohortId)
        });
        
        if (!cohort || !cohort.employeeIds || cohort.employeeIds.length === 0) {
          console.log(`No employees found for cohort ${cohortId}`);
          return [];
        }
        
        console.log(`Fetching ${cohort.employeeIds.length} employees from cohort ${cohortId}`);
        
        // Fetch the employee profiles for those IDs
        const employees = await Promise.all(
          cohort.employeeIds.map(async (employeeId) => {
            return await db.query.hrmsProfiles.findFirst({
              where: (profiles, { eq }) => eq(profiles.id, employeeId)
            });
          })
        );
        
        // Map to complete attendee objects and filter out undefined/null
        const cohortAttendees = employees
          .filter((emp): emp is NonNullable<typeof emp> => Boolean(emp && emp.email))
          .map(emp => ({ 
            name: `${emp.firstName} ${emp.lastName}`.trim(),
            email: emp.email
          }));
          
        console.log(`Found ${cohortAttendees.length} valid emails from cohort ${cohortId}`);
        return cohortAttendees;
      })
    ]);

    // Flatten the attendees array and filter out any null/undefined emails
    // Get current user (admin) email to ensure they're included in the meeting
    const currentUser = await db.query.users.findFirst({
      where: (users, { eq }) => eq(users.id, (req.session as SessionData).userId || 1)
    });
    
    // FIXED: Combine all attendees including the admin user with proper name handling
    const validAttendees = [
      // Include current admin user if available, but only if email is defined
      ...(currentUser?.email ? [{ 
        name: currentUser.displayName || 'Admin User',
        email: currentUser.email 
      }] : []),
      // Include SMTP user as fallback if specified
      ...(process.env.SMTP_USER && (!currentUser?.email || currentUser.email !== process.env.SMTP_USER) ? [{ 
        name: 'System Account',
        email: process.env.SMTP_USER 
      }] : []),
      // Process all other attendees from the flattened array
      ...attendees
        .flat()
        .filter(Boolean) // Remove any null/undefined entries
        .filter(attendee => typeof attendee?.email === 'string' && attendee.email.length > 0)
        .map(attendee => {
          // Safely extract the email username for the name if needed
          const emailUsername = attendee?.email && typeof attendee.email === 'string' 
            ? attendee.email.split('@')[0] 
            : '';
            
          return {
            // Ensure name is always a string, never undefined
            name: String(attendee?.name || emailUsername || 'Attendee'),
            email: String(attendee?.email || '')
          };
        })
    ].filter((value, index, self) => 
      // Remove duplicates based on email
      index === self.findIndex((t) => t.email === value.email));

    console.log(`Creating meeting for webinar with ${validAttendees.length} attendees`);
    // Log detailed attendee information for troubleshooting
    validAttendees.forEach((attendee, index) => {
      console.log(`Attendee ${index + 1}: ${attendee.name} <${attendee.email}>`);
    });

    // Make sure webinar doesn't have existing meeting details
    // This is a final safety check to ensure we don't create duplicate meetings
    if (webinar.meetingId || webinar.meetingUrl || webinar.calendarEventId) {
      console.log(`WARNING: Webinar ${webinarId} already has meeting details but cancel endpoint wasn't called first.`);
      console.log(`Existing meeting ID: ${webinar.meetingId}, URL: ${webinar.meetingUrl}`);
      
      // Update webinar to remove meeting details just to be safe
      await db.update(webinars).set({
        meetingUrl: null,
        meetingId: null,
        calendarEventId: null
      }).where(eq(webinars.id, webinarId));
      
      console.log("Cleared existing meeting details from database before creating new meeting");
    }
    
    try {
      // Create Teams meeting
      // Ensure all attendees have valid emails before creating Teams meeting
      const validTeamsAttendees = validAttendees
        .filter((attendee): attendee is {name: string, email: string} => 
          typeof attendee.email === 'string' && attendee.email.length > 0
        );
        
      console.log(`Starting Teams meeting creation for webinar ${webinarId}`);
      const meeting = await createTeamsMeeting(
        webinar.title,
        webinar.description || "",
        new Date(webinar.scheduledAt),
        new Date(new Date(webinar.scheduledAt).getTime() + (webinar.duration * 60000)),
        validTeamsAttendees
      );

      // Create calendar event
      const calendarEvent: CalendarEvent = {
        title: webinar.title,
        description: webinar.description || "",
        startTime: new Date(webinar.scheduledAt),
        endTime: new Date(new Date(webinar.scheduledAt).getTime() + (webinar.duration * 60000)),
        location: meeting.meetingJoinUrl,
        url: meeting.meetingJoinUrl,
        organizer: {
          name: "Learning Management System",
          email: process.env.SMTP_USER || "noreply@example.com" 
        },
        attendees: validTeamsAttendees.map(a => ({ 
          name: a.name,
          email: a.email 
        }))
      };

      // Update webinar with meeting details
      await db.update(webinars).set({
        meetingUrl: meeting.meetingJoinUrl,
        meetingId: meeting.meetingId,
        calendarEventId: meeting.conferenceId
      }).where(eq(webinars.id, webinarId));

      // Send calendar invites
      const result = await sendCalendarInvite(calendarEvent);

      return res.json({
        success: true,
        meeting: {
          meetingUrl: meeting.meetingJoinUrl,
          meetingId: meeting.meetingId
        },
        calendarInvite: result
      });
    } catch (meetingError) {
      console.error("Error creating Teams meeting:", meetingError);
      return res.status(400).json({
        success: false,
        error: "Failed to create Teams meeting",
        details: (meetingError as Error).message
      });
    }
  } catch (error) {
    console.error("Error creating calendar invite:", error);
    const errorMessage = (error as Error).message;
    
    // Check if it's a Microsoft Teams auth error
    if (errorMessage.includes("Microsoft Teams") || errorMessage.includes("MICROSOFT_")) {
      return res.status(400).json({
        success: false,
        error: "Microsoft Teams integration not properly configured",
        details: errorMessage
      });
    }
    
    return res.status(500).json({
      success: false,
      error: "Failed to create calendar invite",
      details: errorMessage
    });
  }
});

// Send calendar invite for a coaching session
calendarRouter.post('/coaching-session/:id/calendar-invite', requireAuth, async (req: Request, res: Response) => {
  try {
    const sessionId = parseInt(req.params.id);
    
    // Use a direct SQL query instead of relations to avoid Drizzle ORM mapping issues
    // First get the coaching session
    const { pool } = await import('../db');
    
    const sessionResult = await pool.query(`
      SELECT 
        id, 
        coach_id as "coachId", 
        user_id as "userId", 
        scheduled_at as "scheduledAt",
        duration,
        status,
        notes,
        topic,
        meeting_type as "meetingType" 
      FROM coaching_sessions 
      WHERE id = $1
    `, [sessionId]);
    
    if (!sessionResult?.rows?.length) {
      return res.status(404).json({ 
        success: false, 
        error: "Coaching session not found" 
      });
    }
    
    const session = sessionResult.rows[0];
    
    // Get coach data
    const coachResult = await pool.query(`
      SELECT 
        c.id,
        c.name,
        c.user_id as "userId",
        u.email,
        u.display_name as "displayName"
      FROM coaches c
      JOIN users u ON u.id = c.user_id
      WHERE c.id = $1
    `, [session.coachId]);
    
    if (!coachResult?.rows?.length) {
      return res.status(404).json({ 
        success: false, 
        error: "Coach not found" 
      });
    }
    
    const coach = coachResult.rows[0];

    // Get user information
    const userResult = await pool.query(`
      SELECT 
        id,
        email,
        display_name as "displayName"
      FROM users
      WHERE id = $1
    `, [session.userId]);
    
    if (!userResult?.rows?.length || !userResult.rows[0].email) {
      return res.status(400).json({ 
        success: false, 
        error: "User email not found" 
      });
    }
    
    const user = userResult.rows[0];
    
    // Get current user (admin) email
    const currentUserResult = await pool.query(`
      SELECT 
        id,
        email,
        display_name as "displayName",
        user_type as "userType"
      FROM users
      WHERE id = $1
    `, [(req.session as SessionData).userId || 1]);
    
    const currentUser = currentUserResult?.rows?.[0] || {};
    
    // Log details for debugging
    console.log(`==== CALENDAR INVITE GENERATION DEBUG INFO ====`);
    console.log(`Session ID: ${sessionId}`);
    console.log(`Session owner (learner) ID: ${session.userId}`);
    console.log(`Session owner email: ${user.email}`);
    console.log(`Coach ID: ${session.coachId}`);
    console.log(`Coach email: ${coach.email}`);
    console.log(`Current user (requester) ID: ${currentUser.id}`);
    console.log(`Current user email: ${currentUser.email}`);
    console.log(`Current user type: ${currentUser.userType}`);
    console.log(`Session scheduled at: ${session.scheduledAt}`);
    console.log(`=============================================`);
    
    // FIXED: Ensure all relevant people are included in the meeting but use fixed recipients for email
    const attendees = [
      // Include current user if available
      ...(currentUser.email ? [{ 
        name: currentUser.displayName || 'Admin User',
        email: currentUser.email 
      }] : []),
      // Include SMTP user as fallback if current user email is missing or different
      ...(process.env.SMTP_USER && (!currentUser.email || currentUser.email !== process.env.SMTP_USER) ? [{ 
        name: 'System Account',
        email: process.env.SMTP_USER 
      }] : []),
      // Include coach and user (learner)
      ...(coach.email ? [{ 
        name: coach.displayName || coach.name || coach.email.split('@')[0],
        email: coach.email 
      }] : []),
      ...(user.email ? [{ 
        name: user.displayName || user.email.split('@')[0],
        email: user.email 
      }] : []),
      // Always include Nirmalya as a required recipient
      { name: 'Nirmalya Ghosh', email: 'nirmalya@smartgenlearn.com' }
    ].filter((value, index, self) => 
      // Remove duplicates based on email
      index === self.findIndex((t) => t.email === value.email));

    console.log(`Creating coaching session meeting with ${attendees.length} attendees`);

    // Check if we're using Jitsi or Teams
    if (session.meetingType === 'jitsi') {
      try {
        // Generate a Jitsi room name based on the session details
        const jitsiRoomName = `coaching-session-${sessionId}-${session.coachId}-${session.userId}`;
        
        // Create in-app meeting URL that routes back to our application
        // Using the baseUrl from the request to handle different environments
        const baseUrl = `${req.protocol}://${req.get('host')}`;
        const appMeetingUrl = `${baseUrl}/coaching/sessions/${sessionId}/meeting`;
        
        // NOTE: We no longer use direct Jitsi URLs in any user-facing interfaces
        // Instead, we always route through our application's meeting interface
        
        // Create calendar event for Jitsi, using ONLY the in-app meeting URL
        const calendarEvent: CalendarEvent = {
          title: `Coaching Session: ${session.topic || 'General Coaching'}`,
          description: `${session.notes || ''}\n\nJoin In-App Meeting: ${appMeetingUrl}\n\nPlease use this in-app link instead of connecting to Jitsi directly.`,
          startTime: new Date(session.scheduledAt),
          endTime: new Date(new Date(session.scheduledAt).getTime() + (session.duration * 60000)),
          location: appMeetingUrl,
          url: appMeetingUrl,
          organizer: {
            name: coach.displayName || coach.email.split('@')[0],
            email: process.env.SMTP_USER || "noreply@a3cend.com"
          },
          attendees: attendees.map(a => ({
            name: a.email.split('@')[0],
            email: a.email
          }))
        };
      
        // Update coaching session with meeting details
        // Store both the Jitsi room name (for the component) and the in-app URL (for navigation)
        await pool.query(`
          UPDATE coaching_sessions
          SET 
            meeting_url = $1,
            meeting_id = $2,
            calendar_event_id = $3,
            calendar_invite_sent = true,
            meeting_needs_update = false
          WHERE id = $4
        `, [
          appMeetingUrl, // Use in-app URL instead of direct Jitsi link
          jitsiRoomName, 
          jitsiRoomName, // Use the room name as the calendar event ID
          sessionId
        ]);

        // Send calendar invites if SMTP is configured
        let calendarResult = null;
        if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
          calendarResult = await sendCalendarInvite(calendarEvent);
        }

        return res.json({
          success: true,
          meeting: {
            meetingUrl: appMeetingUrl, // Return the in-app meeting URL
            meetingId: jitsiRoomName,
            jitsiRoomName: jitsiRoomName // Include the room name for reference
          },
          calendarInvite: calendarResult
        });
      } catch (jitsiError) {
        console.error("Error creating Jitsi meeting:", jitsiError);
        return res.status(400).json({
          success: false,
          error: "Failed to create Jitsi meeting",
          details: (jitsiError as Error).message
        });
      }
    } else {
      // This is for Microsoft Teams meetings (traditional path)
      // Check if credentials are configured for Teams
      if (!process.env.MICROSOFT_CLIENT_ID || 
          !process.env.MICROSOFT_CLIENT_SECRET || 
          !process.env.MICROSOFT_TENANT_ID) {
        return res.status(400).json({
          success: false,
          error: "Calendar integration is not configured",
          details: "Missing required Microsoft Teams configuration. Please set MICROSOFT_CLIENT_ID, MICROSOFT_CLIENT_SECRET, and MICROSOFT_TENANT_ID environment variables."
        });
      }
      
      try {
        // Create Teams meeting
        const meeting = await createTeamsMeeting(
          `Coaching Session: ${session.topic || 'General Coaching'}`,
          session.notes || '',
          new Date(session.scheduledAt),
          new Date(new Date(session.scheduledAt).getTime() + (session.duration * 60000)),
          attendees
        );

        // Create calendar event
        const calendarEvent: CalendarEvent = {
          title: `Coaching Session: ${session.topic || 'General Coaching'}`,
          description: session.notes || '',
          startTime: new Date(session.scheduledAt),
          endTime: new Date(new Date(session.scheduledAt).getTime() + (session.duration * 60000)),
          location: meeting.meetingJoinUrl,
          url: meeting.meetingJoinUrl,
          organizer: {
            name: coach.displayName || coach.email.split('@')[0],
            email: process.env.SMTP_USER || "noreply@example.com"  // Use SMTP_USER as the organizer email
          },
          attendees: attendees.map(a => ({
            name: a.email.split('@')[0],
            email: a.email
          }))
        };

        // Update coaching session with meeting details using direct SQL query
        await pool.query(`
          UPDATE coaching_sessions
          SET 
            meeting_url = $1,
            meeting_id = $2,
            calendar_event_id = $3,
            calendar_invite_sent = true,
            meeting_needs_update = false
          WHERE id = $4
        `, [
          meeting.meetingJoinUrl,
          meeting.meetingId, 
          meeting.conferenceId,
          sessionId
        ]);

      
        // Send calendar invites
        const result = await sendCalendarInvite(calendarEvent);

        return res.json({
          success: true,
          meeting: {
            meetingUrl: meeting.meetingJoinUrl,
            meetingId: meeting.meetingId
          },
          calendarInvite: result
        });
      } catch (meetingError) {
        console.error("Error creating Teams meeting:", meetingError);
        return res.status(400).json({
          success: false,
          error: "Failed to create Teams meeting",
          details: (meetingError as Error).message
        });
      }
    }
  } catch (error) {
    console.error("Error creating calendar invite:", error);
    const errorMessage = (error as Error).message;
    
    // Check if it's a Microsoft Teams auth error
    if (errorMessage.includes("Microsoft Teams") || errorMessage.includes("MICROSOFT_")) {
      return res.status(400).json({
        success: false,
        error: "Microsoft Teams integration not properly configured",
        details: errorMessage
      });
    }
    
    return res.status(500).json({
      success: false,
      error: "Failed to create calendar invite",
      details: errorMessage
    });
  }
});

// Cancel calendar invite for a coaching session - POST version
calendarRouter.post('/coaching-session/:id/cancel-calendar-invite', requireAuth, async (req: Request, res: Response) => {
  try {
    const sessionId = parseInt(req.params.id);
    
    console.log(`[Calendar] Cancelling calendar invite for coaching session ${sessionId} via ${req.method}`);
    
    // Use a direct SQL query to get the coaching session
    const { pool } = await import('../db');
    
    const sessionResult = await pool.query(`
      SELECT 
        id, 
        coach_id as "coachId", 
        user_id as "userId", 
        scheduled_at as "scheduledAt",
        duration,
        status,
        notes,
        topic,
        meeting_type as "meetingType",
        meeting_url as "meetingUrl",
        meeting_id as "meetingId",
        calendar_event_id as "calendarEventId",
        calendar_invite_sent as "calendarInviteSent"
      FROM coaching_sessions 
      WHERE id = $1
    `, [sessionId]);
    
    if (!sessionResult?.rows?.length) {
      return res.status(404).json({ 
        success: false, 
        error: "Coaching session not found" 
      });
    }
    
    const session = sessionResult.rows[0];
    
    // Check if the session has a meeting URL or calendar event ID
    if (!session.calendarInviteSent || (!session.meetingUrl && !session.calendarEventId)) {
      console.log(`No calendar invite found for coaching session ${sessionId}. Updating database anyway.`);
      
      // Update the session to clear any meeting details
      await pool.query(`
        UPDATE coaching_sessions
        SET 
          meeting_url = null,
          meeting_id = null,
          calendar_event_id = null,
          calendar_invite_sent = false,
          meeting_needs_update = false
        WHERE id = $1
      `, [sessionId]);
      
      return res.json({
        success: true,
        message: "No calendar invite to cancel, but database updated successfully",
        inviteCancelled: false
      });
    }
    
    // Get coach data
    const coachResult = await pool.query(`
      SELECT 
        c.id,
        c.name,
        c.user_id as "userId",
        u.email,
        u.display_name as "displayName"
      FROM coaches c
      JOIN users u ON u.id = c.user_id
      WHERE c.id = $1
    `, [session.coachId]);
    
    if (!coachResult?.rows?.length) {
      return res.status(404).json({ 
        success: false, 
        error: "Coach not found" 
      });
    }
    
    const coach = coachResult.rows[0];

    // Get user information
    const userResult = await pool.query(`
      SELECT 
        id,
        email,
        display_name as "displayName"
      FROM users
      WHERE id = $1
    `, [session.userId]);
    
    if (!userResult?.rows?.length || !userResult.rows[0].email) {
      return res.status(400).json({ 
        success: false, 
        error: "User email not found" 
      });
    }
    
    const user = userResult.rows[0];
    
    // Get current user (admin) email
    const currentUserResult = await pool.query(`
      SELECT 
        id,
        email,
        display_name as "displayName",
        user_type as "userType"
      FROM users
      WHERE id = $1
    `, [(req.session as SessionData).userId || 1]);
    
    const currentUser = currentUserResult?.rows?.[0] || {};
    
    console.log(`==== CALENDAR INVITE CANCELLATION DEBUG INFO ====`);
    console.log(`Session ID: ${sessionId}`);
    console.log(`Cancelling calendar invite for coaching session ${sessionId}`);
    console.log(`Coach email: ${coach.email}`);
    console.log(`User email: ${user.email}`);
    
    // Create list of attendees for the cancellation
    const attendees = [
      // Include current user if available
      ...(currentUser.email ? [{ 
        name: currentUser.displayName || 'Admin User',
        email: currentUser.email 
      }] : []),
      // Include coach and user (learner)
      { 
        name: coach.displayName || coach.name || coach.email.split('@')[0],
        email: coach.email 
      },
      { 
        name: user.displayName || user.email.split('@')[0],
        email: user.email 
      },
      // Always include Nirmalya as a required recipient
      { name: 'Nirmalya Ghosh', email: 'nirmalya@smartgenlearn.com' }
    ].filter((value, index, self) => 
      // Remove duplicates based on email
      index === self.findIndex((t) => t.email === value.email));
    
    // Create calendar event for cancellation
    const calendarEvent: CalendarEvent = {
      title: `Coaching Session: ${session.topic || 'General Coaching'}`,
      description: session.notes || '',
      startTime: new Date(session.scheduledAt),
      endTime: new Date(new Date(session.scheduledAt).getTime() + (session.duration * 60000)),
      location: session.meetingUrl,
      url: session.meetingUrl,
      organizer: {
        name: coach.displayName || coach.name || 'Coach',
        email: coach.email
      },
      attendees: attendees
    };
    
    // Send the cancellation
    console.log("Sending calendar cancellation...");
    const cancellationResult = await sendCalendarCancellation(
      calendarEvent, 
      "The coaching session has been cancelled",
      {
        method: 'CANCEL',
        sequenceNumber: 2
      }
    );
    
    console.log("Calendar cancellation result:", cancellationResult);
    
    // Update the session to remove meeting details
    await pool.query(`
      UPDATE coaching_sessions
      SET 
        meeting_url = null,
        meeting_id = null,
        calendar_event_id = null,
        calendar_invite_sent = false,
        meeting_needs_update = false
      WHERE id = $1
    `, [sessionId]);
    
    return res.json({
      success: true,
      message: "Calendar invite cancelled successfully",
      inviteCancelled: cancellationResult.success,
      details: cancellationResult
    });
  } catch (error) {
    console.error("Error cancelling calendar invite:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to cancel calendar invite",
      details: (error as Error).message
    });
  }
});

// Cancel calendar invite for a coaching session - GET version
calendarRouter.get('/coaching-session/:id/cancel-calendar-invite', requireAuth, async (req: Request, res: Response) => {
  try {
    const sessionId = parseInt(req.params.id);
    
    console.log(`[Calendar] Cancelling calendar invite for coaching session ${sessionId} via GET endpoint`);
    
    // Use a direct SQL query to get the coaching session
    const { pool } = await import('../db');
    
    const sessionResult = await pool.query(`
      SELECT 
        id, 
        coach_id as "coachId", 
        user_id as "userId", 
        scheduled_at as "scheduledAt",
        duration,
        status,
        notes,
        topic,
        meeting_type as "meetingType",
        meeting_url as "meetingUrl",
        meeting_id as "meetingId",
        calendar_event_id as "calendarEventId",
        calendar_invite_sent as "calendarInviteSent"
      FROM coaching_sessions 
      WHERE id = $1
    `, [sessionId]);
    
    if (!sessionResult?.rows?.length) {
      return res.status(404).json({ 
        success: false, 
        error: "Coaching session not found" 
      });
    }
    
    const session = sessionResult.rows[0];
    
    // Check if the session has a meeting URL or calendar event ID
    if (!session.calendarInviteSent || (!session.meetingUrl && !session.calendarEventId)) {
      console.log(`No calendar invite found for coaching session ${sessionId}. Updating database anyway.`);
      
      // Update the session to clear any meeting details
      await pool.query(`
        UPDATE coaching_sessions
        SET 
          meeting_url = null,
          meeting_id = null,
          calendar_event_id = null,
          calendar_invite_sent = false,
          meeting_needs_update = false
        WHERE id = $1
      `, [sessionId]);
      
      return res.json({
        success: true,
        message: "No calendar invite to cancel, but database updated successfully",
        inviteCancelled: false
      });
    }
    
    // Get coach data
    const coachResult = await pool.query(`
      SELECT 
        c.id,
        c.name,
        c.user_id as "userId",
        u.email,
        u.display_name as "displayName"
      FROM coaches c
      JOIN users u ON u.id = c.user_id
      WHERE c.id = $1
    `, [session.coachId]);
    
    if (!coachResult?.rows?.length) {
      return res.status(404).json({ 
        success: false, 
        error: "Coach not found" 
      });
    }
    
    const coach = coachResult.rows[0];

    // Get user information
    const userResult = await pool.query(`
      SELECT 
        id,
        email,
        display_name as "displayName"
      FROM users
      WHERE id = $1
    `, [session.userId]);
    
    if (!userResult?.rows?.length || !userResult.rows[0].email) {
      return res.status(400).json({ 
        success: false, 
        error: "User email not found" 
      });
    }
    
    const user = userResult.rows[0];
    
    // Get current user (admin) email
    const currentUserResult = await pool.query(`
      SELECT 
        id,
        email,
        display_name as "displayName",
        user_type as "userType"
      FROM users
      WHERE id = $1
    `, [(req.session as SessionData).userId || 1]);
    
    const currentUser = currentUserResult?.rows?.[0] || {};
    
    console.log(`==== CALENDAR INVITE CANCELLATION DEBUG INFO (GET) ====`);
    console.log(`Session ID: ${sessionId}`);
    console.log(`Cancelling calendar invite for coaching session ${sessionId}`);
    console.log(`Coach email: ${coach.email}`);
    console.log(`User email: ${user.email}`);
    
    // Create list of attendees for the cancellation
    const attendees = [
      // Include current user if available
      ...(currentUser.email ? [{ 
        name: currentUser.displayName || 'Admin User',
        email: currentUser.email 
      }] : []),
      // Include coach and user (learner)
      { 
        name: coach.displayName || coach.name || coach.email.split('@')[0],
        email: coach.email 
      },
      { 
        name: user.displayName || user.email.split('@')[0],
        email: user.email 
      }
    ].filter((value, index, self) => 
      // Remove duplicates based on email
      index === self.findIndex((t) => t.email === value.email));
    
    // Create calendar event for cancellation
    const calendarEvent: CalendarEvent = {
      title: `Coaching Session: ${session.topic || 'General Coaching'}`,
      description: session.notes || '',
      startTime: new Date(session.scheduledAt),
      endTime: new Date(new Date(session.scheduledAt).getTime() + (session.duration * 60000)),
      location: session.meetingUrl,
      url: session.meetingUrl,
      organizer: {
        name: coach.displayName || coach.name || 'Coach',
        email: coach.email
      },
      attendees: attendees
    };
    
    // Send the cancellation with detailed logging
    console.log("Sending calendar cancellation (GET)...");
    console.log("Calendar event details:", {
      title: calendarEvent.title,
      startTime: calendarEvent.startTime.toISOString(),
      endTime: calendarEvent.endTime.toISOString(),
      location: calendarEvent.location,
      organizer: calendarEvent.organizer,
      attendeeCount: calendarEvent.attendees.length,
      attendees: calendarEvent.attendees.map(a => `${a.name} <${a.email}>`)
    });
    
    // Use a higher sequence number to ensure it overrides previous invites
    const cancellationResult = await sendCalendarCancellation(
      calendarEvent, 
      "The coaching session has been cancelled",
      {
        method: 'CANCEL',
        sequenceNumber: 3  // Increased to ensure it's higher than any previous value
      }
    );
    
    console.log("Calendar cancellation result (GET):", cancellationResult);
    
    // Update the session to remove meeting details
    await pool.query(`
      UPDATE coaching_sessions
      SET 
        meeting_url = null,
        meeting_id = null,
        calendar_event_id = null,
        calendar_invite_sent = false,
        meeting_needs_update = false
      WHERE id = $1
    `, [sessionId]);
    
    return res.json({
      success: true,
      message: "Calendar invite cancelled successfully",
      inviteCancelled: cancellationResult.success,
      details: cancellationResult
    });
  } catch (error) {
    console.error("Error cancelling calendar invite (GET):", error);
    return res.status(500).json({
      success: false,
      error: "Failed to cancel calendar invite",
      details: (error as Error).message
    });
  }
});

// Check Microsoft Teams configuration
calendarRouter.get('/check-microsoft-teams-config', requireAuth, async (req: Request, res: Response) => {
  try {
    const result = await checkTeamsConfig();
    
    // Also check SMTP configuration
    const smtpConfigured = Boolean(
      process.env.SMTP_HOST && 
      process.env.SMTP_PORT && 
      process.env.SMTP_USER && 
      process.env.SMTP_PASS
    );
    
    return res.json({
      ...result,
      smtp: {
        configured: smtpConfigured,
        host: process.env.SMTP_HOST ? true : false,
        port: process.env.SMTP_PORT ? true : false,
        user: process.env.SMTP_USER ? true : false,
        password: process.env.SMTP_PASS ? true : false
      }
    });
  } catch (error) {
    console.error("Error checking Teams config:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to check Teams configuration",
      details: (error as Error).message
    });
  }
});