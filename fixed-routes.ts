import express, { Express, Request, Response, NextFunction } from 'express';
import { createServer, Server } from 'http';
import session, { Session } from 'express-session';
import * as schema from '@shared/schema';
import { SessionData } from './utils/session';
import { db } from './db';
import { 
  coachingSessions,
  eq
} from '@shared/schema';

export function registerRoutes(app: Express): Server {
  // Your existing routes here...

  // Coaching sessions endpoints
  app.get('/api/coaching-sessions', async (req: Request, res: Response) => {
    try {
      if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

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

  app.get('/api/coaching-sessions/:id', async (req: Request, res: Response) => {
    try {
      if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({
          success: false, 
          message: 'Authentication required' 
        });
      }
      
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

      res.json(session);
    } catch (error) {
      console.error('Error fetching coaching session:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch coaching session',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.post('/api/coaching-sessions', async (req: Request, res: Response) => {
    try {
      if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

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

  app.patch('/api/coaching-sessions/:id', async (req: Request, res: Response) => {
    try {
      if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const sessionId = parseInt(req.params.id);
      const { status, notes, scheduledAt, duration, topic, meetingType } = req.body;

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

      // Future session date validation
      let newScheduledAt = session.scheduledAt;
      if (scheduledAt) {
        const proposedDate = new Date(scheduledAt);
        const now = new Date();
        
        if (isNaN(proposedDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: 'Invalid date format for scheduledAt'
          });
        }
        
        if (proposedDate < now) {
          return res.status(400).json({
            success: false,
            message: 'Scheduled date must be in the future'
          });
        }
        
        newScheduledAt = proposedDate;
      }

      // Duration validation (if provided)
      let newDuration = session.duration;
      if (duration !== undefined) {
        const durationValue = parseInt(duration);
        if (isNaN(durationValue) || durationValue < 15) {
          return res.status(400).json({
            success: false,
            message: 'Duration must be at least 15 minutes'
          });
        }
        newDuration = durationValue;
      }

      // Reset calendar invite flag if schedule changed
      const calendarInviteSent = 
        (scheduledAt || duration || meetingType) ? 
        false : 
        session.calendarInviteSent;

      // Update the session
      const updatedSession = await db.update(coachingSessions)
        .set({ 
          status: status || session.status,
          notes: notes !== undefined ? notes : session.notes,
          scheduledAt: newScheduledAt,
          duration: newDuration,
          topic: topic !== undefined ? topic : session.topic,
          meetingType: meetingType || session.meetingType,
          calendarInviteSent: calendarInviteSent,
          updatedAt: new Date()
        })
        .where(eq(coachingSessions.id, sessionId))
        .returning();

      return res.json({
        success: true,
        data: updatedSession[0]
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

  // Rest of the routes remain unchanged
  
  const httpServer = createServer(app);
  return httpServer;
}
