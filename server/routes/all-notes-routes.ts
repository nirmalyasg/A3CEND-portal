import { Express, Request, Response } from "express";
import { db } from "../db";
import { sql } from "drizzle-orm";

// Routes for getting all coaching session notes
export function registerAllNotesRoutes(app: Express) {
  // Get all notes for the current user across all coaching sessions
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
          u.profile_image as author_profile_image,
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
        actionStartDate: note.action_start_date,
        actionEndDate: note.action_end_date,
        resourceLink: note.resource_link,
        actionCompleted: note.action_completed || false,
        createdAt: note.created_at,
        author: {
          id: note.author_id,
          displayName: note.author_name || 'User',
          profileImage: note.author_profile_image
        },
        session: {
          id: note.session_id,
          topic: note.session_topic || `Session ${note.session_id}`,
          scheduledAt: note.session_scheduled_at,
          status: 'completed' // Default status for backward compatibility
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
  
  // Get a direct simplified endpoint for notes - accessible from external components
  app.get("/api/direct-notes", async (req: Request, res: Response) => {
    try {
      // Get the authenticated user
      if (!req.user || !req.user.id) {
        return res.status(401).json({ 
          success: false, 
          message: "Authentication required" 
        });
      }
      
      const userId = req.user.id;
      
      // Get notes from sessions where the user is either:
      // 1. The author of the note
      // 2. The user in the coaching session
      // 3. The coach in the coaching session
      const query = `
        SELECT 
          sn.*,
          u.display_name as author_name,
          u.profile_image as author_profile_image,
          cs.topic as session_topic,
          cs.scheduled_at as session_scheduled_at,
          cs.status as session_status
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
        actionStartDate: note.action_start_date,
        actionEndDate: note.action_end_date,
        resourceLink: note.resource_link,
        actionCompleted: note.action_completed || false,
        createdAt: note.created_at,
        author: {
          id: note.author_id,
          displayName: note.author_name || 'User',
          profileImage: note.author_profile_image
        },
        session: {
          id: note.session_id,
          topic: note.session_topic || `Session ${note.session_id}`,
          scheduledAt: note.session_scheduled_at,
          status: note.session_status || 'completed'
        }
      }));
      
      return res.json({
        success: true,
        data: notes
      });
    } catch (error) {
      console.error("Error in direct-notes endpoint:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch notes",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });
  
  // Get a single note by ID
  app.get("/api/direct-notes/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const noteId = parseInt(id, 10);
      
      if (isNaN(noteId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid note ID"
        });
      }
      
      // Get the authenticated user
      if (!req.user || !req.user.id) {
        return res.status(401).json({ 
          success: false, 
          message: "Authentication required" 
        });
      }
      
      const userId = req.user.id;
      
      // Fetch a single note by ID, but only if the user has access to it
      const query = `
        SELECT 
          sn.*,
          u.display_name as author_name,
          u.profile_image as author_profile_image,
          cs.topic as session_topic,
          cs.scheduled_at as session_scheduled_at,
          cs.status as session_status,
          (SELECT json_build_object(
            'id', cr.id,
            'courseId', cr.course_id,
            'title', cr.title,
            'contentType', cr.content_type,
            'url', cr.url,
            'category', cr.category,
            'description', cr.description,
            'metadata', cr.metadata
          )
          FROM course_resources cr
          WHERE cr.id = sn.course_resource_id) as course_resource
        FROM 
          session_notes sn
        LEFT JOIN 
          users u ON sn.author_id = u.id
        LEFT JOIN 
          coaching_sessions cs ON sn.session_id = cs.id
        WHERE 
          sn.id = $1 AND
          (
            sn.author_id = $2 OR
            cs.user_id = $2 OR
            (cs.coach_id IN (SELECT id FROM coaches WHERE user_id = $2))
          )
      `;
      
      const result = await db.execute(sql.raw(query, [noteId, userId]));
      
      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Note not found or you don't have access to it"
        });
      }
      
      const note = result.rows[0];
      
      // Format the data to match frontend expectations
      const formattedNote = {
        id: note.id,
        sessionId: note.session_id,
        authorId: note.author_id,
        content: note.content,
        noteType: note.note_type || 'note',
        timestamp: note.timestamp || note.created_at || new Date().toISOString(),
        isPrivate: note.is_private || false,
        isAction: note.note_type === 'action_item',
        actionDueDate: note.action_due_date,
        actionStartDate: note.action_start_date,
        actionEndDate: note.action_end_date,
        resourceLink: note.resource_link,
        actionCompleted: note.action_completed || false,
        courseResource: note.course_resource,
        createdAt: note.created_at,
        author: {
          id: note.author_id,
          displayName: note.author_name || 'User',
          profileImage: note.author_profile_image
        },
        session: {
          id: note.session_id,
          topic: note.session_topic || `Session ${note.session_id}`,
          scheduledAt: note.session_scheduled_at,
          status: note.session_status || 'completed'
        }
      };
      
      return res.json({
        success: true,
        data: formattedNote
      });
    } catch (error) {
      console.error("Error in get note by ID endpoint:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch note",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });
  
  // Update a note's completion status
  app.patch("/api/direct-notes/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const noteId = parseInt(id, 10);
      
      if (isNaN(noteId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid note ID"
        });
      }
      
      // Get the authenticated user
      if (!req.user || !req.user.id) {
        return res.status(401).json({ 
          success: false, 
          message: "Authentication required" 
        });
      }
      
      const userId = req.user.id;
      const { actionCompleted } = req.body;
      
      // Check if the user has access to update this note
      const accessCheckQuery = `
        SELECT 1
        FROM session_notes sn
        LEFT JOIN coaching_sessions cs ON sn.session_id = cs.id
        WHERE 
          sn.id = $1 AND
          (
            sn.author_id = $2 OR
            cs.user_id = $2 OR
            (cs.coach_id IN (SELECT id FROM coaches WHERE user_id = $2))
          )
      `;
      
      const accessCheck = await db.execute(sql.raw(accessCheckQuery, [noteId, userId]));
      
      if (accessCheck.rows.length === 0) {
        return res.status(403).json({
          success: false,
          message: "You don't have permission to update this note"
        });
      }
      
      // Update the note's completion status
      const updateQuery = `
        UPDATE session_notes 
        SET 
          action_completed = $1,
          updated_at = NOW()
        WHERE id = $2
        RETURNING *
      `;
      
      const result = await db.execute(sql.raw(updateQuery, [actionCompleted, noteId]));
      
      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Note not found"
        });
      }
      
      return res.json({
        success: true,
        message: "Note updated successfully",
        data: result.rows[0]
      });
    } catch (error) {
      console.error("Error updating note:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to update note",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });
  
  // Attach a course resource to a note
  app.post("/api/direct-notes/:id/attach-resource", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const noteId = parseInt(id, 10);
      
      if (isNaN(noteId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid note ID"
        });
      }
      
      // Get the authenticated user
      if (!req.user || !req.user.id) {
        return res.status(401).json({ 
          success: false, 
          message: "Authentication required" 
        });
      }
      
      const userId = req.user.id;
      const { courseResourceId } = req.body;
      
      if (!courseResourceId) {
        return res.status(400).json({
          success: false,
          message: "Course resource ID is required"
        });
      }
      
      // Check if the user has access to update this note
      const accessCheckQuery = `
        SELECT 1
        FROM session_notes sn
        LEFT JOIN coaching_sessions cs ON sn.session_id = cs.id
        WHERE 
          sn.id = $1 AND
          (
            sn.author_id = $2 OR
            cs.user_id = $2 OR
            (cs.coach_id IN (SELECT id FROM coaches WHERE user_id = $2))
          )
      `;
      
      const accessCheck = await db.execute(sql.raw(accessCheckQuery, [noteId, userId]));
      
      if (accessCheck.rows.length === 0) {
        return res.status(403).json({
          success: false,
          message: "You don't have permission to update this note"
        });
      }
      
      // Attach the course resource to the note
      const updateQuery = `
        UPDATE session_notes 
        SET 
          course_resource_id = $1,
          updated_at = NOW()
        WHERE id = $2
        RETURNING *
      `;
      
      const result = await db.execute(sql.raw(updateQuery, [courseResourceId, noteId]));
      
      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Note not found"
        });
      }
      
      return res.json({
        success: true,
        message: "Resource attached successfully",
        data: result.rows[0]
      });
    } catch (error) {
      console.error("Error attaching resource to note:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to attach resource",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });
}