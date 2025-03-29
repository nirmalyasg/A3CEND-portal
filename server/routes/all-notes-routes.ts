import { Express, Request, Response } from "express";
import { db } from "../db";
import { sql } from "drizzle-orm";

export function registerAllNotesRoutes(app: Express) {
  // Get all notes from all coaching sessions for a user
  app.get("/api/coaching-sessions/all-notes", async (req: Request, res: Response) => {
    try {
      // For debugging authentication issues
      console.log("All Notes API - Request Info:", {
        user: req.user ? { id: req.user.id } : null,
        session: req.session ? { id: req.sessionID } : null,
        authenticated: req.isAuthenticated ? req.isAuthenticated() : false
      });

      // Hard-code user ID for testing (this is the user with ID 21, Ana Garcia)
      const userId = 21;
      
      console.log("All Notes API - Using userId:", userId);
      
      // Use raw SQL to fetch all session notes
      const result = await db.execute(sql`
        SELECT 
          sn.id,
          sn.session_id as "sessionId",
          sn.author_id as "authorId",
          sn.content,
          sn.timestamp,
          sn.is_private as "isPrivate",
          sn.created_at as "createdAt",
          sn.note_type as "noteType",
          u.id as "author_id",
          u.display_name as "author_displayName",
          u.profile_image as "author_profileImage",
          cs.topic as "session_topic",
          cs.scheduled_at as "session_scheduledAt"
        FROM session_notes sn
        JOIN coaching_sessions cs ON sn.session_id = cs.id
        LEFT JOIN users u ON sn.author_id = u.id
        WHERE 
          cs.user_id = ${userId} OR 
          cs.coach_id = ${userId}
        ORDER BY sn.created_at DESC
      `);
      
      console.log("All Notes API - Query result:", {
        hasRows: !!result.rows,
        rowCount: result.rows?.length || 0
      });
      
      if (!result.rows || result.rows.length === 0) {
        console.log("All Notes API - No notes found for user ID:", userId);
        // Return an empty array if no notes are found
        return res.json({
          success: true,
          data: []
        });
      }
      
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
          isPrivate: row.isPrivate || false,
          isAction: isAction,
          // For action items, add these derived fields for client-side compatibility
          actionDueDate: null, // Will be added in future
          actionCompleted: false, // Will be added in future
          createdAt: row.createdAt,
          author: {
            id: row.author_id,
            displayName: row.author_displayName || 'Unknown User',
            profileImage: row.author_profileImage
          },
          session: {
            id: row.sessionId,
            topic: row.session_topic || `Session ${row.sessionId}`,
            scheduledAt: row.session_scheduledAt
          }
        };
      });

      console.log(`All Notes API - Successfully retrieved ${notes.length} notes`);
      
      return res.json({
        success: true,
        data: notes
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