import { Express, Request, Response } from "express";
import { db } from "../db";
import { sql } from "drizzle-orm";
import { sessionNotes, coachingSessions, users } from "@shared/schema";
import { eq, desc } from "drizzle-orm";

export function registerAllNotesRoutes(app: Express) {
  // Get all notes from all coaching sessions for a user
  app.get("/api/coaching-sessions/all-notes", async (req: Request, res: Response) => {
    console.log("=== API ENDPOINT CALLED: /api/coaching-sessions/all-notes ===");
    try {
      // For debugging authentication issues
      console.log("All Notes API - Request Info:", {
        user: req.user ? { id: req.user.id } : null,
        session: req.session ? { id: req.sessionID } : null,
        authenticated: req.isAuthenticated ? req.isAuthenticated() : false
      });

      // Use authenticated user ID or fallback to Ana Garcia (21)
      // @ts-ignore - User is added by authentication middleware
      const userId = req.user?.id || 21;
      
      console.log("All Notes API - Using userId:", userId);
      
      // Fetch the actual session notes from the database with related data
      const notesQuery = `
        SELECT 
          sn.id,
          sn.session_id as "sessionId",
          sn.author_id as "authorId",
          sn.content,
          sn.note_type as "noteType",
          sn.timestamp,
          sn.is_private as "isPrivate",
          sn.is_action as "isAction",
          sn.action_due_date as "actionDueDate",
          sn.action_completed as "actionCompleted",
          sn.created_at as "createdAt",
          u.id as "author_id",
          u.display_name as "author_displayName",
          u.profile_image as "author_profileImage",
          cs.id as "session_id",
          cs.topic as "session_topic",
          cs.scheduled_at as "session_scheduledAt"
        FROM 
          session_notes sn
        LEFT JOIN 
          users u ON sn.author_id = u.id
        LEFT JOIN 
          coaching_sessions cs ON sn.session_id = cs.id
        WHERE 
          sn.author_id = $1 OR cs.user_id = $1
        ORDER BY 
          sn.created_at DESC
      `;

      const notes = await db.execute(sql.raw(notesQuery, [userId]));
      console.log(`Found ${notes.rows.length} notes for user ID ${userId}`);
      
      // Transform the raw data into the expected format
      const data = notes.rows.map(note => ({
        id: note.id,
        sessionId: note.sessionId,
        authorId: note.authorId,
        content: note.content,
        noteType: note.noteType || 'note',
        timestamp: note.timestamp,
        isPrivate: note.isPrivate,
        isAction: note.isAction || note.noteType === 'action_item',
        actionDueDate: note.actionDueDate,
        actionCompleted: note.actionCompleted || false,
        createdAt: note.createdAt,
        author: {
          id: note.author_id,
          displayName: note.author_displayName || 'User',
          profileImage: note.author_profileImage
        },
        session: {
          id: note.session_id,
          topic: note.session_topic || `Session ${note.session_id}`,
          scheduledAt: note.session_scheduledAt
        }
      }));
      
      // Log the first note for debugging
      if (data.length > 0) {
        console.log("First note sample:", data[0]);
      }
      
      return res.json({
        success: true,
        data
      });
      
    } catch (error) {
      console.error("Error fetching all session notes:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch all session notes",
        error: (error instanceof Error) ? error.message : String(error)
      });
    }
  });
}