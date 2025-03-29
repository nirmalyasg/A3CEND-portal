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

      // Use authenticated user ID or fallback to Ana Garcia (21)
      // @ts-ignore - User is added by authentication middleware
      const userId = req.user?.id || 21;
      
      console.log("All Notes API - Using userId:", userId);
      
      try {
        // Use a simpler query first to debug
        const notesQuery = await db.execute(sql`
          SELECT COUNT(*) FROM session_notes
        `);
        console.log("Total notes count:", notesQuery.rows[0].count);
        
        // Log detailed SQL structure for debugging
        console.log("SQL Table Structure - session_notes:");
        const tableStructure = await db.execute(sql`
          SELECT column_name, data_type, column_default
          FROM information_schema.columns
          WHERE table_name = 'session_notes'
        `);
        console.log(JSON.stringify(tableStructure.rows, null, 2));

        // Use raw SQL to fetch all session notes (using a simpler query)
        const result = await db.execute(sql`
          SELECT 
            sn.id,
            sn.session_id,
            sn.author_id,
            sn.content,
            sn.note_type,
            sn.timestamp,
            sn.is_private,
            sn.created_at,
            u.display_name,
            u.profile_image,
            cs.topic,
            cs.scheduled_at
          FROM session_notes sn
          JOIN coaching_sessions cs ON sn.session_id = cs.id
          LEFT JOIN users u ON sn.author_id = u.id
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
          const isAction = row.note_type === 'action_item';
          
          return {
            id: row.id,
            sessionId: row.session_id,
            authorId: row.author_id,
            content: row.content,
            noteType: row.note_type || 'note',
            timestamp: row.timestamp,
            isPrivate: row.is_private || false,
            isAction: isAction,
            // For action items, add these derived fields for client-side compatibility
            actionDueDate: null, // Will be added in future
            actionCompleted: false, // Will be added in future
            createdAt: row.created_at,
            author: {
              id: row.author_id,
              displayName: row.display_name || 'Unknown User',
              profileImage: row.profile_image
            },
            session: {
              id: row.session_id,
              topic: row.topic || `Session ${row.session_id}`,
              scheduledAt: row.scheduled_at
            }
          };
        });

        console.log(`All Notes API - Successfully retrieved ${notes.length} notes`);
        
        return res.json({
          success: true,
          data: notes
        });
      } catch (queryError) {
        console.error("SQL Error details:", queryError);
        // Attempt a direct simple query as a fallback
        const fallbackNotes = await db.execute(sql`
          SELECT * FROM session_notes LIMIT 10
        `);
        console.log("Direct query results:", fallbackNotes.rows);
        throw queryError;
      }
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