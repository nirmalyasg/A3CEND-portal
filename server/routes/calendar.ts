import { Router, Request, Response } from 'express';
import { storage } from '../storage';
import { requireAuth } from '../middleware/auth';
import { 
  createWebinarMeeting, 
  createCoachingSessionMeeting, 
  sendCalendarInvite 
} from '../utils/calendar';
import { CalendarInviteResult } from '../types';

export const calendarRouter = Router();

// Middleware to check if needed API keys are set
function checkCalendarCredentials(req: Request, res: Response, next: Function) {
  // Check if MS Teams credentials are set (for example)
  if (req.query.meetingType === 'teams' && 
      (!process.env.MS_CLIENT_ID || !process.env.MS_CLIENT_SECRET || !process.env.MS_TENANT_ID)) {
    return res.status(400).json({
      success: false,
      message: 'Microsoft Teams API credentials are not configured. Please contact the administrator.'
    });
  }
  
  // Check if Zoom credentials are set
  if (req.query.meetingType === 'zoom' && 
      (!process.env.ZOOM_API_KEY || !process.env.ZOOM_API_SECRET || !process.env.ZOOM_USER_EMAIL)) {
    return res.status(400).json({
      success: false,
      message: 'Zoom API credentials are not configured. Please contact the administrator.'
    });
  }
  
  next();
}

// Create a calendar invite for a webinar
calendarRouter.post('/webinar/:id/calendar-invite', requireAuth, checkCalendarCredentials, async (req: Request, res: Response) => {
  try {
    const webinarId = parseInt(req.params.id);
    
    // Get webinar details
    const webinar = await storage.getWebinar(webinarId);
    if (!webinar) {
      return res.status(404).json({
        success: false,
        message: 'Webinar not found'
      });
    }
    
    // Get presenter details
    const presenter = await storage.getUser(webinar.presenterId);
    if (!presenter) {
      return res.status(404).json({
        success: false,
        message: 'Presenter not found'
      });
    }
    
    // Get attendees
    const registrations = await storage.getEventRegistrations(webinarId);
    const attendeePromises = registrations.map(async (registration) => {
      const user = await storage.getUser(registration.userId);
      return user ? { name: user.displayName || user.username, email: user.email } : null;
    });
    
    const attendees = (await Promise.all(attendeePromises)).filter(Boolean) as { name: string; email: string }[];
    
    // Create meeting with calendar invite
    const { webinar: updatedWebinar, calendarEvent } = await createWebinarMeeting(
      webinar,
      { name: presenter.displayName || presenter.username, email: presenter.email },
      attendees
    );
    
    // Update webinar with meeting details
    await storage.updateWebinar(webinarId, updatedWebinar);
    
    // Send calendar invites
    const emailPromises = attendees.map(attendee => 
      sendCalendarInvite(
        attendee.email,
        `Calendar Invite: ${webinar.title}`,
        calendarEvent
      )
    );
    
    await Promise.all(emailPromises);
    
    return res.status(200).json({
      success: true,
      message: 'Calendar invites sent successfully',
      details: {
        meetingUrl: updatedWebinar.meetingUrl,
      }
    } as CalendarInviteResult);
    
  } catch (error) {
    console.error('Error sending webinar calendar invites:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to send calendar invites'
    });
  }
});

// Create a calendar invite for a coaching session
calendarRouter.post('/coaching-session/:id/calendar-invite', requireAuth, checkCalendarCredentials, async (req: Request, res: Response) => {
  try {
    const sessionId = parseInt(req.params.id);
    
    // Get session details
    const session = await storage.getCoachingSession(sessionId);
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Coaching session not found'
      });
    }
    
    // Get coach details
    const coach = await storage.getCoach(session.coachId);
    if (!coach) {
      return res.status(404).json({
        success: false,
        message: 'Coach not found'
      });
    }
    
    // Get coach user details
    const coachUser = await storage.getUser(coach.userId);
    if (!coachUser) {
      return res.status(404).json({
        success: false,
        message: 'Coach user not found'
      });
    }
    
    // Get attendee (user) details
    const user = await storage.getUser(session.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Create meeting with calendar invite
    const { session: updatedSession, calendarEvent } = await createCoachingSessionMeeting(
      session,
      { name: coachUser.displayName || coachUser.username, email: coachUser.email },
      { name: user.displayName || user.username, email: user.email }
    );
    
    // Update session with meeting details
    await storage.updateCoachingSession(sessionId, updatedSession);
    
    // Send calendar invites
    await sendCalendarInvite(
      user.email,
      `Calendar Invite: Coaching Session`,
      calendarEvent
    );
    
    // Also send to coach
    await sendCalendarInvite(
      coachUser.email,
      `Calendar Invite: Coaching Session`,
      calendarEvent
    );
    
    return res.status(200).json({
      success: true,
      message: 'Calendar invites sent successfully',
      details: {
        meetingUrl: updatedSession.meetingUrl,
      }
    } as CalendarInviteResult);
    
  } catch (error) {
    console.error('Error sending coaching session calendar invites:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to send calendar invites'
    });
  }
});

// Check if Microsoft Graph API is properly configured
calendarRouter.get('/check-microsoft-teams-config', requireAuth, async (req: Request, res: Response) => {
  const isConfigured = !!(process.env.MS_CLIENT_ID && process.env.MS_CLIENT_SECRET && process.env.MS_TENANT_ID);
  
  return res.status(200).json({
    success: true,
    configured: isConfigured,
    message: isConfigured ? 
      'Microsoft Teams integration is properly configured' : 
      'Microsoft Teams integration is not configured'
  });
});

// Check if Zoom API is properly configured
calendarRouter.get('/check-zoom-config', requireAuth, async (req: Request, res: Response) => {
  const isConfigured = !!(process.env.ZOOM_API_KEY && process.env.ZOOM_API_SECRET && process.env.ZOOM_USER_EMAIL);
  
  return res.status(200).json({
    success: true,
    configured: isConfigured,
    message: isConfigured ? 
      'Zoom integration is properly configured' : 
      'Zoom integration is not configured'
  });
});