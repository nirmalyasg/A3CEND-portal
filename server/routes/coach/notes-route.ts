import { Router } from "express";
import { storage } from "../../storage";
import { requireCoach } from "../../middleware/coach-auth";
import { eq, and, or } from "drizzle-orm";
import { coachingSessions, sessionNotes, users } from "@shared/schema";
import { db } from "../../db";
import { sql } from "drizzle-orm";

const router = Router();

// Get all notes for sessions where the user is the coach
router.get("/notes", requireCoach, async (req, res) => {
  try {
    const userId = req.user!.id;
    const coach = await storage.getCoachByUserId(userId);

    if (!coach) {
      return res.status(404).json({
        success: false,
        message: "Coach profile not found",
      });
    }

    // Get all sessions for this coach
    // const sessions = await db
    //   .select()
    //   .from(coachingSessions)
    //   .where(eq(coachingSessions.coachId, coach.id));

    // if (!sessions || sessions.length === 0) {
    //   return res.json({
    //     success: true,
    //     data: [],
    //   });
    // }

    // // Get session IDs
    // const sessionIds = sessions.map((session) => session.id);

    // Use a simpler query approach to avoid schema issues
    const result = await db.execute(sql`
      SELECT 
        sn.*,
        u.display_name as author_display_name,
        u.profile_image as author_profile_image,
        cs.topic as session_topic,
        cs.scheduled_at as session_scheduled_at,
        cs.user_id as coaching_session_learner_id,
        lu.display_name as learner_display_name,
        lu.email as learner_email,
        lu.profile_image as learner_profile_image,
        learner.display_name as notes_learner_display_name,
        learner.email as notes_learner_email,
        learner.profile_image as notes_learner_profile_image
      FROM 
        session_notes sn
      LEFT JOIN 
        users u ON sn.author_id = u.id
      LEFT JOIN 
        users learner ON sn.learner_id = u.id
      LEFT JOIN 
        coaching_sessions cs ON sn.session_id = cs.id
      LEFT JOIN
        users lu ON cs.user_id = lu.id
      WHERE 
        cs.coach_id = ${coach.id} OR sn.author_id = ${userId}
      ORDER BY 
        sn.timestamp DESC
    `);
    // sn.session_id IN (${sql.join(sessionIds, sql`, `)})
    if (!result || result.length === 0) {
      return res.json({
        success: true,
        data: [],
      });
    }
    // Process the raw SQL results into properly structured objects
    const notes = result.rows.map((row) => ({
      id: row.id,
      sessionId: row.session_id,
      authorId: row.author_id,
      content: row.content,
      noteType: row.note_type,
      timestamp: row.timestamp,
      isPrivate: row.is_private,
      actionDueDate: row.action_due_date,
      actionCompleted: row.action_completed,
      author: {
        id: row.author_id,
        displayName: row.author_display_name,
        profileImage: row.author_profile_image,
      },
      session: {
        id: row.session_id,
        topic: row.session_topic,
        scheduledAt: row.session_scheduled_at,
      },
      learner:
        row.learner_id || row.coaching_session_learner_id
          ? {
              id: row.learner_id || row.coaching_session_learner_id,
              name: row.learner_display_name || row.notes_learner_display_name,
              email: row.learner_email || row.notes_learner_email,
              profileImage:
                row.learner_profile_image || row.notes_learner_profile_image,
            }
          : undefined,
    }));

    return res.json({
      success: true,
      data: notes,
    });
  } catch (error) {
    console.error("[Coach Notes] Error getting coach notes:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while retrieving coach notes",
    });
  }
});

// POST endpoint for creating coach notes
router.post("/notes", requireCoach, async (req, res) => {
  try {
    const userId = req.user!.id;
    const coach = await storage.getCoachByUserId(userId);

    if (!coach) {
      return res.status(404).json({
        success: false,
        message: "Coach profile not found",
      });
    }

    // Validate request body
    const { content, noteType, isPrivate, sessionId, goalId, coacheeId } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Note content is required",
      });
    }

    // Insert the note into the database
    const result = await db.execute(sql`
      INSERT INTO session_notes (
        author_id,
        content,
        note_type,
        is_private,
        session_id,
        goal_id,
        learner_id,
        timestamp,
        created_at,
        updated_at
      ) VALUES (
        ${userId},
        ${content},
        ${noteType || 'note'},
        ${isPrivate || false},
        ${sessionId || null},
        ${goalId || null},
        ${coacheeId || null},
        ${new Date().toISOString()},
        ${new Date().toISOString()},
        ${new Date().toISOString()}
      )
      RETURNING *
    `);

    const createdNote = result.rows[0];

    return res.status(201).json({
      success: true,
      data: {
        id: createdNote.id,
        content: createdNote.content,
        noteType: createdNote.note_type,
        isPrivate: createdNote.is_private,
        sessionId: createdNote.session_id,
        goalId: createdNote.goal_id,
        coacheeId: createdNote.learner_id,
        timestamp: createdNote.timestamp,
        createdAt: createdNote.created_at,
        author: {
          id: userId,
          displayName: req.user!.displayName || req.user!.email,
        },
      },
    });
  } catch (error) {
    console.error("[Coach Notes] Error creating note:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while creating note",
      error: error instanceof Error ? error.message : String(error),
    });
  }
});

export default router;
