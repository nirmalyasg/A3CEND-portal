import { Express, Request, Response } from "express";
import { db } from "../db";
import { sql } from "drizzle-orm";

// Routes for getting all coaching session notes
export function registerAllNotesRoutes(app: Express) {
  app.get("/api/coaching-sessions/all-notes", async (req: Request, res: Response) => {
    console.log("=== API ENDPOINT CALLED: /api/coaching-sessions/all-notes ===");
    try {
      // Get the authenticated user
      if (!req.user || !req.user.id) {
        return res.status(401).json({ 
          success: false, 
          message: "Authentication required" 
        });
      }
      
      const userId = req.user.id;
      console.log("Using authenticated user ID:", userId);
      
      // Get notes from sessions where the user is either:
      // 1. The author of the note
      // 2. The user in the coaching session
      // 3. The coach in the coaching session
      const query = `
        SELECT 
          sn.*,
          u.display_name as author_name,
          cs.topic as session_topic,
          cs.scheduled_at as session_scheduled_at,
          cs.user_id as session_user_id,
          cs.coach_id as session_coach_id
        FROM 
          session_notes sn
        LEFT JOIN 
          users u ON sn.author_id = u.id
        LEFT JOIN 
          coaching_sessions cs ON sn.session_id = cs.id
        WHERE 
          sn.author_id = $1 OR
          cs.user_id = $1 OR
          (cs.coach_id IN (SELECT id FROM coaches WHERE user_id = $1))
      `;
      
      const result = await db.execute(sql.raw(query, [userId]));
      console.log(`Found ${result.rows.length} notes for user ${userId}`);
      
      if (result.rows.length > 0) {
        console.log("First note:", result.rows[0]);
      }
      
      // Format the data to match frontend expectations
      const notes = result.rows.map(note => ({
        id: note.id,
        sessionId: note.session_id,
        authorId: note.author_id,
        content: note.content,
        noteType: note.note_type || 'note',
        timestamp: note.timestamp || note.created_at || new Date().toISOString(),
        isPrivate: note.is_private || false,
        isAction: note.note_type === 'action_item',
        actionDueDate: note.action_due_date,
        actionCompleted: note.action_completed || false,
        createdAt: note.created_at,
        author: {
          id: note.author_id,
          displayName: note.author_name || 'User'
        },
        session: {
          id: note.session_id,
          topic: note.session_topic || `Session ${note.session_id}`,
          scheduledAt: note.session_scheduled_at
        }
      }));
      
      return res.json({
        success: true,
        data: notes
      });
    } catch (error) {
      console.error("Error in all-notes endpoint:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch notes",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });
}