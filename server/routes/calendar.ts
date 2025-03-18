import { Router, Request, Response } from "express";
import { requireAuth } from "../middleware/auth";
import { db } from "../db";
import { eq } from "drizzle-orm";
import { webinars, coachingSessions } from "@shared/schema";
import { createTeamsMeeting, checkTeamsConfig } from "../utils/teams";
import { generateICalendarEvent, sendCalendarInvite } from "../utils/calendar";
import type { CalendarEvent } from "../utils/calendar";
import type { Webinar, CoachingSession } from "@shared/schema";

export const calendarRouter = Router();

// Middleware to check if calendar credentials are configured
function checkCalendarCredentials(req: Request, res: Response, next: Function) {
  if (!process.env.MICROSOFT_CLIENT_ID || 
      !process.env.MICROSOFT_CLIENT_SECRET || 
      !process.env.MICROSOFT_TENANT_ID) {
    return res.status(400).json({
      success: false,
      error: "Calendar integration is not configured"
    });
  }
  next();
}

// Send calendar invite for a webinar
calendarRouter.post('/webinar/:id/calendar-invite', requireAuth, checkCalendarCredentials, async (req: Request, res: Response) => {
  try {
    const webinarId = parseInt(req.params.id);
    const webinar = await db.query.webinars.findFirst({
      where: (webinars, { eq }) => eq(webinars.id, webinarId)
    });

    if (!webinar) {
      return res.status(404).json({ success: false, error: "Webinar not found" });
    }

    const attendees = await Promise.all([
      // Get individual attendees
      ...(webinar.attendees || []).map(async (id) => {
        const user = await db.query.users.findFirst({
          where: (users, { eq }) => eq(users.id, id)
        });
        return { email: user?.email };
      }),
      // Get cohort attendees
      ...(webinar.cohorts || []).map(async (cohortId) => {
        const employeeCohort = await db.query.employeeCohorts.findFirst({
          where: (cohorts, { eq }) => eq(cohorts.id, cohortId),
          with: {
            employees: true
          }
        });
        return employeeCohort?.employees.map(emp => ({ email: emp.email })) || [];
      })
    ]);

    // Flatten the attendees array and filter out any null/undefined emails
    const validAttendees = attendees
      .flat()
      .filter((attendee): attendee is { email: string } => 
        Boolean(attendee?.email));

    // Create Teams meeting
    const meeting = await createTeamsMeeting(
      webinar.title,
      webinar.description,
      new Date(webinar.scheduledAt),
      new Date(new Date(webinar.scheduledAt).getTime() + (webinar.duration * 60000)),
      validAttendees
    );

    // Create calendar event
    const calendarEvent: CalendarEvent = {
      title: webinar.title,
      description: webinar.description,
      startTime: new Date(webinar.scheduledAt),
      endTime: new Date(new Date(webinar.scheduledAt).getTime() + (webinar.duration * 60000)),
      location: meeting.meetingJoinUrl,
      url: meeting.meetingJoinUrl,
      organizer: {
        name: "Learning Management System",
        email: process.env.MICROSOFT_CLIENT_ID!
      },
      attendees: validAttendees.map(a => ({ 
        name: a.email.split('@')[0],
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
      meeting,
      calendarInvite: result
    });
  } catch (error) {
    console.error("Error creating calendar invite:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to create calendar invite"
    });
  }
});

// Send calendar invite for a coaching session
calendarRouter.post('/coaching-session/:id/calendar-invite', requireAuth, checkCalendarCredentials, async (req: Request, res: Response) => {
  try {
    const sessionId = parseInt(req.params.id);
    // Fetch coaching session with its related coach
    const session = await db.query.coachingSessions.findFirst({
      where: (sessions, { eq }) => eq(sessions.id, sessionId),
      with: {
        coach: {
          with: {
            user: true
          }
        }
      }
    });

    if (!session) {
      return res.status(404).json({ success: false, error: "Coaching session not found" });
    }

    // Access coach user through relation
    const coachUser = session.coach.user;

    if (!coachUser?.email) {
      return res.status(400).json({ success: false, error: "Coach email not found" });
    }

    // Get user information
    const user = await db.query.users.findFirst({
      where: (users, { eq }) => eq(users.id, session.userId)
    });

    if (!user?.email) {
      return res.status(400).json({ success: false, error: "User email not found" });
    }

    const attendees = [
      { email: coachUser.email },
      { email: user.email }
    ].filter((a): a is { email: string } => Boolean(a.email));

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
        name: coachUser.displayName || coachUser.email.split('@')[0],
        email: coachUser.email
      },
      attendees: attendees.map(a => ({
        name: a.email.split('@')[0],
        email: a.email
      }))
    };

    // Update coaching session with meeting details
    await db.update(coachingSessions).set({
      meetingUrl: meeting.meetingJoinUrl,
      meetingId: meeting.meetingId,
      calendarEventId: meeting.conferenceId,
      calendarInviteSent: true
    }).where(eq(coachingSessions.id, sessionId));

    // Send calendar invites
    const result = await sendCalendarInvite(calendarEvent);

    return res.json({
      success: true,
      meeting,
      calendarInvite: result
    });
  } catch (error) {
    console.error("Error creating calendar invite:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to create calendar invite"
    });
  }
});

// Check Microsoft Teams configuration
calendarRouter.get('/check-microsoft-teams-config', requireAuth, async (req: Request, res: Response) => {
  try {
    const result = await checkTeamsConfig();
    return res.json(result);
  } catch (error) {
    console.error("Error checking Teams config:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to check Teams configuration"
    });
  }
});