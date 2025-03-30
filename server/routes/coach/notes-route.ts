import { Router } from 'express';
import { storage } from '../../storage';
import { requireCoach } from '../../middleware/coach-auth';
import { eq, and, or } from 'drizzle-orm';
import { coachingSessions, sessionNotes, users } from '@shared/schema';
import { db } from '../../db';

const router = Router();

// Get all notes for sessions where the user is the coach
router.get('/notes', requireCoach, async (req, res) => {
  try {
    const userId = req.user!.id;
    const coach = await storage.getCoachByUserId(userId);
    
    if (!coach) {
      return res.status(404).json({
        success: false,
        message: 'Coach profile not found'
      });
    }
    
    // Get all sessions for this coach
    const sessions = await db.select().from(coachingSessions).where(eq(coachingSessions.coachId, coach.id));
    
    if (!sessions || sessions.length === 0) {
      return res.json({
        success: true,
        data: []
      });
    }
    
    // Get session IDs
    const sessionIds = sessions.map(session => session.id);
    
    // Get all notes for these sessions
    const notes = await db.query.sessionNotes.findMany({
      where: (notes, { inArray }) => inArray(notes.sessionId, sessionIds),
      with: {
        author: {
          columns: {
            id: true,
            displayName: true,
            email: true,
            profileImage: true
          }
        },
        session: {
          columns: {
            id: true,
            topic: true,
            scheduledAt: true
          }
        }
      },
      orderBy: (notes, { desc }) => [desc(notes.timestamp)]
    });
    
    return res.json({
      success: true,
      data: notes
    });
  } catch (error) {
    console.error('[Coach Notes] Error getting coach notes:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while retrieving coach notes'
    });
  }
});

export default router;