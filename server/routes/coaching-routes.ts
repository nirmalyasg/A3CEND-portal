import express, { Router, Request, Response } from 'express';
import { db } from '../db';
import { coachingSessions, coaches, users } from '@shared/schema';
import { eq } from 'drizzle-orm';
import { requireAuth } from '../middleware/auth';
import { sendCalendarInvite } from '../utils/calendar';
import type { CalendarEvent } from '../utils/calendar';

export const coachingRouter = Router();

// Get all coaching sessions for the current user
coachingRouter.get('/', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const sessions = await db.query.coachingSessions.findMany({
      where: (sessions, { eq }) => eq(sessions.userId, userId),
      with: {
        coach: {
          with: {
            user: true
          }
        }
      },
      orderBy: (sessions, { desc }) => [desc(sessions.scheduledAt)]
    });
    
    return res.json({
      success: true,
      data: sessions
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

    // Check if time or date was changed - convert both to ISO string for consistent comparison
    const scheduledAtDate = scheduledAt ? new Date(scheduledAt) : null;
    const sessionScheduledDate = new Date(session.scheduledAt);
    
    console.log('Original session date:', sessionScheduledDate.toISOString());
    console.log('New session date:', scheduledAtDate ? scheduledAtDate.toISOString() : 'unchanged');
    
    // Compare dates using ISO strings for more accurate comparison
    const timeChanged = scheduledAtDate && 
      scheduledAtDate.toISOString() !== sessionScheduledDate.toISOString();
    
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
        // Get the coach and user information for the calendar invite
        const coach = await db.query.coaches.findFirst({
          where: eq(coaches.id, session.coachId),
          with: {
            user: true
          }
        });

        const user = await db.query.users.findFirst({
          where: eq(users.id, session.userId)
        });

        if (coach?.user && user) {
          // Create the calendar event data
          const calendarEvent: CalendarEvent = {
            title: `Coaching Session: ${updatedSession[0].topic || 'Discussion'}`,
            description: updatedSession[0].notes || '',
            startTime: new Date(updatedSession[0].scheduledAt),
            endTime: new Date(new Date(updatedSession[0].scheduledAt).getTime() + updatedSession[0].duration * 60000),
            location: session.meetingUrl,
            url: session.meetingUrl,
            organizer: {
              name: coach.user.displayName || coach.user.username,
              email: coach.user.email
            },
            attendees: [
              {
                name: user.displayName || user.username,
                email: user.email
              }
            ]
          };

          // Send updated calendar invite
          const result = await sendCalendarInvite(calendarEvent);
          
          if (result.success) {
            // Reset the meetingNeedsUpdate flag
            await db.update(coachingSessions)
              .set({ meetingNeedsUpdate: false })
              .where(eq(coachingSessions.id, sessionId));
              
            return res.json({
              success: true,
              data: {...updatedSession[0], meetingNeedsUpdate: false},
              calendarUpdate: {
                success: true,
                message: 'Calendar invite has been updated and sent to participants'
              }
            });
          }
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