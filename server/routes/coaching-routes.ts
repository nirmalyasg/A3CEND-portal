import express, { Router, Request, Response } from 'express';
import { db } from '../db';
import { coachingSessions, coaches } from '@shared/schema';
import { eq, inArray, desc } from 'drizzle-orm';
import { requireAuth } from '../middleware/auth';

export const coachingRouter = Router();

// Get all coaching sessions for the current user
coachingRouter.get('/', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    
    // Simplified query without using the relations to avoid the map issue
    const sessions = await db.select().from(coachingSessions)
      .where(eq(coachingSessions.userId, userId))
      .orderBy(desc(coachingSessions.scheduledAt));
    
    if (!sessions) {
      return res.json({
        success: true,
        data: []
      });
    }
    
    // Find all the coach IDs we need to fetch
    const coachIds = [...new Set(sessions.map(s => s.coachId))];
    
    // Fetch coaches in a separate query
    const coachesData = coachIds.length > 0 ? 
      await db.query.coaches.findMany({
        where: inArray(coaches.id, coachIds),
        with: {
          user: true
        }
      }) : [];
    
    // Map coaches to sessions
    const sessionsWithCoaches = sessions.map(session => {
      const coach = coachesData.find(c => c.id === session.coachId);
      return {
        ...session,
        coach
      };
    });
    
    return res.json({
      success: true,
      data: sessionsWithCoaches
    });
  } catch (error) {
    console.error('[Coaching] Error fetching coaching sessions:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch coaching sessions',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get a specific coaching session
coachingRouter.get('/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const sessionId = parseInt(req.params.id);
    if (isNaN(sessionId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid session ID'
      });
    }
    
    const session = await db.query.coachingSessions.findFirst({
      where: eq(coachingSessions.id, sessionId),
      with: {
        coach: {
          with: {
            user: true
          }
        },
        user: true
      }
    });

    if (!session) {
      return res.status(404).json({ 
        success: false, 
        message: 'Coaching session not found' 
      });
    }

    // Check permissions - only admin or the session participants can view it
    const userId = req.user.id;
    if (!req.user.isAdmin && session.userId !== userId && session.coach.userId !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You don\'t have permission to view this coaching session'
      });
    }

    res.json({
      success: true,
      data: session
    });
  } catch (error) {
    console.error('Error fetching coaching session:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch coaching session',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Create a new coaching session
coachingRouter.post('/', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const { coachId, scheduledAt, duration, topic, meetingType } = req.body;

    if (!coachId || !scheduledAt || !duration || !topic || !meetingType) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // Create a new coaching session
    const newSession = await db.insert(coachingSessions).values({
      coachId: parseInt(coachId), 
      userId, 
      scheduledAt: new Date(scheduledAt),
      duration: parseInt(duration),
      status: 'scheduled',
      topic,
      meetingType,
      createdAt: new Date()
    }).returning();

    return res.json({
      success: true,
      data: newSession[0]
    });
  } catch (error) {
    console.error('[Coaching] Error creating coaching session:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create coaching session',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Update an existing coaching session
coachingRouter.patch('/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const sessionId = parseInt(req.params.id);
    const { 
      status, 
      notes, 
      scheduledAt, 
      duration, 
      topic, 
      meetingType 
    } = req.body;

    if (isNaN(sessionId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid session ID'
      });
    }

    // Get the session to verify ownership
    const session = await db.query.coachingSessions.findFirst({
      where: eq(coachingSessions.id, sessionId)
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Coaching session not found'
      });
    }

    // Only allow users to update their own sessions or admins to update any session
    if (session.userId !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update this session'
      });
    }

    // Check if time or date was changed
    const timeChanged = scheduledAt && new Date(scheduledAt).getTime() !== new Date(session.scheduledAt).getTime();
    const durationChanged = duration && duration !== session.duration;
    const detailsChanged = 
      (topic && topic !== session.topic) || 
      (meetingType && meetingType !== session.meetingType);
    
    // Only reset the calendar invite flag if time or other important details changed
    const shouldResetCalendarInvite = timeChanged || durationChanged || detailsChanged;
    
    // Flag to track if we need to regenerate calendar invites
    const needsCalendarUpdate = shouldResetCalendarInvite && session.calendarInviteSent;

    // Update the session
    const updatedSession = await db.update(coachingSessions)
      .set({ 
        status: status || session.status,
        notes: notes !== undefined ? notes : session.notes,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : session.scheduledAt,
        duration: duration || session.duration,
        topic: topic || session.topic,
        meetingType: meetingType || session.meetingType,
        // Reset calendar invite flag if scheduling changed
        ...(shouldResetCalendarInvite && { calendarInviteSent: false }),
        ...(shouldResetCalendarInvite && { meetingNeedsUpdate: true })
      })
      .where(eq(coachingSessions.id, sessionId))
      .returning();

    // For meeting updates, automatically trigger a calendar update if invites were previously sent
    if (needsCalendarUpdate && session.meetingUrl) {
      try {
        // Call the calendar invite endpoint to regenerate the invite
        const updateResponse = await fetch(`${req.protocol}://${req.get('host')}/api/calendar/coaching-session/${sessionId}/calendar-invite`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Cookie': req.headers.cookie || ''
          }
        });
        
        const updateResult = await updateResponse.json();
        
        // If calendar update was successful, include the details in the response
        if (updateResult.success) {
          return res.json({
            success: true,
            data: updatedSession[0],
            calendarUpdate: {
              success: true,
              message: 'Calendar invite has been updated and sent to participants',
              details: updateResult.meeting
            }
          });
        }
      } catch (calendarError) {
        console.error('[Coaching] Error regenerating calendar invite:', calendarError);
        // We continue even if calendar update fails - the main update was successful
      }
    }

    return res.json({
      success: true,
      data: updatedSession[0],
      ...(needsCalendarUpdate && !session.meetingUrl ? {
        message: 'Session updated. Calendar invite needs to be generated.'
      } : {})
    });
  } catch (error) {
    console.error('[Coaching] Error updating coaching session:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update coaching session',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});