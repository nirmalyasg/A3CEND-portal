import { Router, Request, Response } from 'express';
import { storage } from '../storage';
import { requireAuth } from '../middleware/auth';
import {
  createWebinarMeeting,
  createCoachingSessionMeeting,
  sendCalendarInvite
} from '../utils/calendar';

export const calendarRouter = Router();

// Helper function to check if calendar credentials are set up
function checkCalendarCredentials(req: Request, res: Response, next: Function) {
  const teamsConfigured = process.env.MS_CLIENT_ID && process.env.MS_CLIENT_SECRET && process.env.MS_TENANT_ID;
  const zoomConfigured = process.env.ZOOM_API_KEY && process.env.ZOOM_API_SECRET && process.env.ZOOM_USER_EMAIL;
  
  if (!teamsConfigured && !zoomConfigured) {
    return res.status(400).json({
      success: false,
      message: "Calendar integration is not configured. Please set up MS Teams or Zoom credentials."
    });
  }
  
  next();
}

// Create calendar invite for a webinar
calendarRouter.post('/webinar/:id/calendar-invite', requireAuth, checkCalendarCredentials, async (req: Request, res: Response) => {
  try {
    const webinarId = parseInt(req.params.id);
    if (isNaN(webinarId)) {
      return res.status(400).json({ success: false, message: "Invalid webinar ID" });
    }

    // Get the webinar details
    const webinar = await storage.getWebinar(webinarId);
    if (!webinar) {
      return res.status(404).json({ success: false, message: "Webinar not found" });
    }

    // Get presenter (usually the creator)
    const presenter = await storage.getUser(webinar.presenterId);
    if (!presenter) {
      return res.status(404).json({ success: false, message: "Presenter not found" });
    }

    // Get attendees from request body
    const { attendeeIds, cohortIds } = req.body;
    if ((!attendeeIds || !attendeeIds.length) && (!cohortIds || !cohortIds.length)) {
      return res.status(400).json({ success: false, message: "No attendees or cohorts specified" });
    }

    // Collect all attendees
    let attendees: { name: string; email: string }[] = [];

    // Add individual employee attendees
    if (attendeeIds && attendeeIds.length) {
      for (const employeeId of attendeeIds) {
        const employee = await storage.getEmployeeByEmployeeId(employeeId);
        if (employee && employee.email) {
          attendees.push({
            name: `${employee.firstName} ${employee.lastName}`,
            email: employee.email
          });
        }
      }
    }

    // Add cohort employees
    if (cohortIds && cohortIds.length) {
      for (const cohortId of cohortIds) {
        const cohort = await storage.getEmployeeCohort(parseInt(cohortId));
        if (cohort && cohort.employees) {
          for (const employee of cohort.employees) {
            if (employee.email) {
              attendees.push({
                name: `${employee.firstName} ${employee.lastName}`,
                email: employee.email
              });
            }
          }
        }
      }
    }

    if (!attendees.length) {
      return res.status(400).json({ success: false, message: "No valid attendees found" });
    }

    // Create the meeting and calendar invite
    const presenterInfo = {
      name: presenter.displayName || `${presenter.username}`,
      email: presenter.email || 'no-reply@learningcatalyst.com'
    };

    const result = await createWebinarMeeting(webinar, presenterInfo, attendees);

    // Update the webinar with meeting details
    const updatedWebinar = await storage.updateWebinar(webinarId, result.webinar);

    // Send calendar invites to all attendees
    const inviteSubject = `Webinar Invitation: ${webinar.title}`;
    
    // Track successful and failed invites
    const inviteResults = [];
    for (const attendee of attendees) {
      try {
        const sent = await sendCalendarInvite(attendee.email, inviteSubject, result.calendarEvent);
        inviteResults.push({
          email: attendee.email,
          success: sent
        });
      } catch (error) {
        console.error(`Failed to send invite to ${attendee.email}:`, error);
        inviteResults.push({
          email: attendee.email,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    res.json({
      success: true,
      webinar: updatedWebinar,
      invites: inviteResults
    });
  } catch (error) {
    console.error("Error creating calendar invite for webinar:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create calendar invite",
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Create calendar invite for a coaching session
calendarRouter.post('/coaching-session/:id/calendar-invite', requireAuth, checkCalendarCredentials, async (req: Request, res: Response) => {
  try {
    const sessionId = parseInt(req.params.id);
    if (isNaN(sessionId)) {
      return res.status(400).json({ success: false, message: "Invalid session ID" });
    }

    // Find coaching session by coach ID
    // First get all coaches
    const coaches = await storage.getAllCoaches();
    if (!coaches || !coaches.length) {
      return res.status(404).json({ success: false, message: "No coaches found in the system" });
    }
    
    // Loop through coaches to find sessions
    let coachingSession = null;
    let coachId = null;
    
    for (const coach of coaches) {
      const sessions = await storage.getCoachingSessions(coach.id);
      const session = sessions.find(s => s.id === sessionId);
      if (session) {
        coachingSession = session;
        coachId = coach.id;
        break;
      }
    }
    
    if (!coachingSession) {
      return res.status(404).json({ success: false, message: "Coaching session not found" });
    }

    // Get coach details
    const coach = await storage.getCoach(coachingSession.coachId);
    if (!coach) {
      return res.status(404).json({ success: false, message: "Coach not found" });
    }

    // Get coach's user profile
    const coachUser = await storage.getUser(coach.userId);
    if (!coachUser) {
      return res.status(404).json({ success: false, message: "Coach user profile not found" });
    }

    // Get attendee (usually the employee)
    const user = await storage.getUser(coachingSession.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // Create the meeting and calendar invite
    const coachInfo = {
      name: coachUser.displayName || `${coachUser.username}`,
      email: coachUser.email || 'no-reply@learningcatalyst.com'
    };

    const attendeeInfo = {
      name: user.displayName || `${user.username}`,
      email: user.email || 'no-reply@learningcatalyst.com'
    };

    const result = await createCoachingSessionMeeting(coachingSession, coachInfo, attendeeInfo);

    // Update the coaching session with meeting details
    const updatedSession = { 
      meetingUrl: result.session.meetingUrl,
      meetingId: result.session.meetingId,
      meetingPassword: result.session.meetingPassword,
      calendarEventId: result.session.calendarEventId,
      calendarInviteSent: true
    };
    
    // Note: We would normally update the coaching session with the meeting details
    // but since there's no direct updateCoachingSession method in the storage interface,
    // we'll need to implement that functionality in the storage class
    console.log("Coaching session meeting details ready for update:", updatedSession);

    // Send calendar invite to the attendee
    const inviteSubject = `Coaching Session: ${coachingSession.topic || 'Coaching Discussion'}`;
    
    const sent = await sendCalendarInvite(attendeeInfo.email, inviteSubject, result.calendarEvent);

    res.json({
      success: true,
      session: {
        ...coachingSession,
        ...updatedSession
      },
      invite: {
        email: attendeeInfo.email,
        success: sent
      }
    });
  } catch (error) {
    console.error("Error creating calendar invite for coaching session:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create calendar invite",
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Check if Microsoft Teams integration is configured
calendarRouter.get('/check-microsoft-teams-config', requireAuth, async (req: Request, res: Response) => {
  const teamsConfigured = process.env.MS_CLIENT_ID && process.env.MS_CLIENT_SECRET && process.env.MS_TENANT_ID;
  
  res.json({
    success: true,
    configured: !!teamsConfigured,
    provider: 'Microsoft Teams'
  });
});

// Check if Zoom integration is configured
calendarRouter.get('/check-zoom-config', requireAuth, async (req: Request, res: Response) => {
  const zoomConfigured = process.env.ZOOM_API_KEY && process.env.ZOOM_API_SECRET && process.env.ZOOM_USER_EMAIL;
  
  res.json({
    success: true,
    configured: !!zoomConfigured,
    provider: 'Zoom'
  });
});