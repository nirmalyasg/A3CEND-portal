import { Express, Request, Response } from "express";
import { db } from "../db";
import { sql } from "drizzle-orm";

export function registerAllNotesRoutes(app: Express) {
  // Get all notes from all coaching sessions for a user
  app.get("/api/coaching-sessions/all-notes", async (req: Request, res: Response) => {
    try {
      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }
      
      // @ts-ignore - User is added by authentication middleware
      const userId = req.user.id;
      
      // Use raw SQL to fetch all notes from sessions where the user is involved
      const result = await db.execute(sql`
        SELECT 
          sn.id,
          sn.session_id as "sessionId",
          sn.author_id as "authorId",
          sn.content,
          sn.note_type as "noteType",
          sn.timestamp,
          sn.is_private as "isPrivate",
          sn.created_at as "createdAt",
          u.id as "author_id",
          u.display_name as "author_displayName",
          u.profile_image as "author_profileImage",
          cs.topic as "session_topic",
          cs.scheduled_at as "session_scheduledAt"
        FROM session_notes sn
        LEFT JOIN users u ON sn.author_id = u.id
        LEFT JOIN coaching_sessions cs ON sn.session_id = cs.id
        WHERE 
          cs.user_id = ${userId} OR 
          cs.coach_id = ${userId}
        ORDER BY sn.timestamp DESC
      `);
      
      // Format notes with proper structure
      const notes = result.rows.map(row => {
        // Determine if this is an action item based on note_type
        const isAction = row.noteType === 'action_item';
        
        return {
          id: row.id,
          sessionId: row.sessionId,
          authorId: row.authorId,
          content: row.content,
          noteType: row.noteType || 'note',
          timestamp: row.timestamp,
          isPrivate: row.isPrivate,
          isAction: isAction,
          // Action item properties will be derived from the note type
          actionDueDate: null, // Due date is not in database now
          actionCompleted: false, // Completed status is not in database now
          createdAt: row.createdAt,
          author: {
            id: row.author_id,
            displayName: row.author_displayName,
            profileImage: row.author_profileImage
          },
          session: {
            id: row.sessionId,
            topic: row.session_topic,
            scheduledAt: row.session_scheduledAt
          }
        };
      });

      return res.json({
        success: true,
        data: notes
      });
    } catch (error) {
      console.error("Error fetching all session notes:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch all session notes",
        error: (error as Error).message
      });
    }
  });
}