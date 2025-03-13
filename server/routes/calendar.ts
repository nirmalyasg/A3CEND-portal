import { Router, Request, Response } from "express";
import { requireAuth } from "../middleware/auth";
import { createTeamsMeeting, checkTeamsConfig } from "../utils/teams";
import { DatabaseStorage } from "../storage";

export const calendarRouter = Router();
const storage = new DatabaseStorage();

function checkCalendarCredentials(req: Request, res: Response, next: Function) {
  // Verify Teams credentials are present
  if (!process.env.MICROSOFT_CLIENT_ID || !process.env.MICROSOFT_CLIENT_SECRET || !process.env.MICROSOFT_TENANT_ID) {
    return res.status(400).json({
      success: false,
      error: "Microsoft Teams credentials are not configured"
    });
  }
  next();
}

// Create Teams meeting for a webinar
calendarRouter.post('/webinar/:id/calendar-invite', requireAuth, checkCalendarCredentials, async (req: Request, res: Response) => {
  try {
    const webinarId = parseInt(req.params.id);
    const webinar = await storage.getWebinar(webinarId);
    
    if (!webinar) {
      return res.status(404).json({ success: false, error: "Webinar not found" });
    }

    // Get attendee information
    const attendees: { email: string }[] = [];
    
    // Add individual attendees
    if (webinar.attendeeIds?.length) {
      const employees = await storage.getAllEmployees();
      const selectedEmployees = employees.filter(emp => 
        webinar.attendeeIds?.includes(emp.id.toString())
      );
      attendees.push(...selectedEmployees.map(emp => ({ email: emp.email })));
    }

    // Add cohort members
    if (webinar.cohortIds?.length) {
      for (const cohortId of webinar.cohortIds) {
        const cohort = await storage.getEmployeeCohort(parseInt(cohortId));
        if (cohort?.employees) {
          attendees.push(...cohort.employees.map(emp => ({ email: emp.email })));
        }
      }
    }

    // Create Teams meeting
    const endTime = new Date(webinar.scheduledAt);
    endTime.setMinutes(endTime.getMinutes() + webinar.duration);

    const meeting = await createTeamsMeeting(
      webinar.title,
      webinar.scheduledAt,
      endTime,
      attendees
    );

    // Update webinar with meeting details
    await storage.updateWebinar(webinarId, {
      meetingUrl: meeting.meetingJoinUrl,
      meetingId: meeting.meetingId,
      meetingType: "teams",
      calendarEventId: meeting.meetingId
    });

    res.json({
      success: true,
      data: {
        meetingUrl: meeting.meetingJoinUrl,
        meetingId: meeting.meetingId
      }
    });
  } catch (error) {
    console.error("Error creating Teams meeting:", error);
    res.status(500).json({
      success: false,
      error: "Failed to create Teams meeting"
    });
  }
});

// Create Teams meeting for a coaching session
calendarRouter.post('/coaching-session/:id/calendar-invite', requireAuth, checkCalendarCredentials, async (req: Request, res: Response) => {
  try {
    const sessionId = parseInt(req.params.id);
    const session = await storage.getCoachingSession(sessionId);
    
    if (!session) {
      return res.status(404).json({ success: false, error: "Coaching session not found" });
    }

    // Get coach and participant information
    const coach = await storage.getCoach(session.coachId);
    const participant = await storage.getUser(session.userId);
    
    if (!coach || !participant) {
      return res.status(404).json({ success: false, error: "Coach or participant not found" });
    }

    const attendees = [
      { email: coach.email },
      { email: participant.email }
    ];

    // Create Teams meeting
    const endTime = new Date(session.scheduledAt);
    endTime.setMinutes(endTime.getMinutes() + session.duration);

    const meeting = await createTeamsMeeting(
      `Coaching Session: ${coach.name} with ${participant.displayName}`,
      session.scheduledAt,
      endTime,
      attendees
    );

    // Update session with meeting details
    await storage.updateCoachingSession(sessionId, {
      meetingUrl: meeting.meetingJoinUrl,
      meetingId: meeting.meetingId,
      meetingType: "teams",
      calendarEventId: meeting.meetingId
    });

    res.json({
      success: true,
      data: {
        meetingUrl: meeting.meetingJoinUrl,
        meetingId: meeting.meetingId
      }
    });
  } catch (error) {
    console.error("Error creating Teams meeting:", error);
    res.status(500).json({
      success: false,
      error: "Failed to create Teams meeting"
    });
  }
});

// Check Teams configuration
calendarRouter.get('/check-microsoft-teams-config', requireAuth, async (req: Request, res: Response) => {
  try {
    const result = await checkTeamsConfig();
    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Failed to check Teams configuration"
    });
  }
});