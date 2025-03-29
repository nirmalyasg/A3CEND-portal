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
      console.log("Checking database table structure...");
      try {
        const tableInfo = await db.execute(sql`
          SELECT column_name, data_type 
          FROM information_schema.columns 
          WHERE table_name = 'session_notes'
        `);
        console.log("Session notes table structure:", tableInfo.rows);
      } catch (error) {
        console.error("Error checking table structure:", error);
      }

      console.log("Executing query for all notes...");
      
      // Simpler query that should work regardless of column names
      const notesQuery = `
        SELECT 
          sn.*,
          u.display_name as "author_displayName",
          u.profile_image as "author_profileImage",
          cs.topic as "session_topic",
          cs.scheduled_at as "session_scheduledAt"
        FROM 
          session_notes sn
        LEFT JOIN 
          users u ON sn.author_id = u.id
        LEFT JOIN 
          coaching_sessions cs ON sn.session_id = cs.id
        WHERE 
          sn.author_id = $1
        ORDER BY 
          sn.created_at DESC
      `;

      let notesResult;
      try {
        notesResult = await db.execute(sql.raw(notesQuery, [userId]));
        console.log(`Found ${notesResult.rows.length} notes for user ID ${userId}`);
        
        if (notesResult.rows.length > 0) {
          console.log("Sample note data:", JSON.stringify(notesResult.rows[0], null, 2));
        } else {
          console.log("No notes found for this user");
        }
      } catch (error) {
        console.error("Error executing notes query:", error);
        throw new Error(`Database query failed: ${error instanceof Error ? error.message : String(error)}`);
      }
      
      // Transform the raw data into the expected format
      const data = notesResult.rows.map(note => ({
        id: note.id,
        sessionId: note.session_id, // Use snake_case as it comes from DB
        authorId: note.author_id, // Use snake_case as it comes from DB
        content: note.content,
        noteType: note.note_type || 'note', // Use snake_case as it comes from DB
        timestamp: note.timestamp,
        isPrivate: note.is_private, // Use snake_case as it comes from DB
        isAction: note.is_action || note.note_type === 'action_item',
        actionDueDate: note.action_due_date, // Use snake_case as it comes from DB
        actionCompleted: note.action_completed || false, // Use snake_case as it comes from DB
        createdAt: note.created_at, // Use snake_case as it comes from DB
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