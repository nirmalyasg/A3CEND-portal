import { Express, Request, Response } from "express";
import { db } from "../db";
import { sessionNotes, users, insertSessionNoteSchema } from "@shared/schema";
import { eq, sql } from "drizzle-orm";

export function registerSessionNotesRoutes(app: Express) {
  // Get notes for a specific coaching session
  app.get("/api/coaching-sessions/:sessionId/notes", async (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;
      
      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      // Use raw SQL to avoid ORM issues
      const result = await db.execute(sql`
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
          sn.action_assignee as "actionAssignee",
          sn.action_completed as "actionCompleted",
          sn.created_at as "createdAt",
          u.id as "author_id",
          u.display_name as "author_displayName",
          u.profile_image as "author_profileImage"
        FROM session_notes sn
        LEFT JOIN users u ON sn.author_id = u.id
        WHERE sn.session_id = ${parseInt(sessionId, 10)}
        ORDER BY sn.timestamp
      `);
      
      // Format notes with proper structure
      const notes = result.rows.map(row => {
        return {
          id: row.id,
          sessionId: row.sessionId,
          authorId: row.authorId,
          content: row.content,
          noteType: row.noteType || 'note',
          timestamp: row.timestamp,
          isPrivate: row.isPrivate,
          isAction: row.isAction || false,
          actionDueDate: row.actionDueDate,
          actionAssignee: row.actionAssignee,
          actionCompleted: row.actionCompleted || false,
          createdAt: row.createdAt,
          author: {
            id: row.author_id,
            displayName: row.author_displayName,
            profileImage: row.author_profileImage
          }
        };
      });

      // Return the notes
      return res.json({
        success: true,
        data: notes
      });
    } catch (error) {
      console.error("Error fetching session notes:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch session notes",
        error: (error as Error).message
      });
    }
  });

  // Create a new note for a coaching session
  app.post("/api/coaching-sessions/:sessionId/notes", async (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;
      
      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      // Validate request body using the insert schema
      const validationResult = insertSessionNoteSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid request body",
          errors: validationResult.error.errors
        });
      }

      // Parse the input data
      const sessionIdNum = parseInt(sessionId, 10);
      const authorId = req.user.id;
      const content = validationResult.data.content;
      const timestamp = new Date(validationResult.data.timestamp || new Date());
      const isPrivate = validationResult.data.isPrivate || false;
      const noteType = validationResult.data.noteType || 'note';
      const isAction = validationResult.data.isAction || false;
      const actionDueDate = validationResult.data.actionDueDate ? new Date(validationResult.data.actionDueDate) : null;
      const actionAssignee = validationResult.data.actionAssignee || null;
      const actionCompleted = validationResult.data.actionCompleted || false;

      // Insert the note using raw SQL to avoid ORM issues - including all relevant fields
      const result = await db.execute(sql`
        INSERT INTO session_notes (
          session_id, 
          author_id, 
          content,
          note_type, 
          timestamp, 
          is_private,
          is_action,
          action_due_date,
          action_assignee,
          action_completed,
          created_at
        ) VALUES (
          ${sessionIdNum}, 
          ${authorId}, 
          ${content},
          ${noteType},
          ${timestamp}, 
          ${isPrivate},
          ${isAction},
          ${actionDueDate},
          ${actionAssignee},
          ${actionCompleted},
          NOW()
        ) 
        RETURNING 
          id, 
          session_id as "sessionId", 
          author_id as "authorId", 
          content,
          note_type as "noteType",
          timestamp, 
          is_private as "isPrivate",
          is_action as "isAction",
          action_due_date as "actionDueDate",
          action_assignee as "actionAssignee",
          action_completed as "actionCompleted",
          created_at as "createdAt"
      `);
      
      // Get the newly inserted note from the result
      const newNote = result.rows.length > 0 ? result.rows[0] : null;
      
      if (!newNote) {
        return res.status(500).json({
          success: false,
          message: "Failed to create note - no data returned"
        });
      }

      // Return the created note
      return res.status(201).json({
        success: true,
        data: newNote
      });
    } catch (error) {
      console.error("Error creating session note:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to create session note",
        error: (error as Error).message
      });
    }
  });

  // Update a note (e.g., toggle action completion status)
  app.patch("/api/coaching-sessions/:sessionId/notes/:noteId", async (req: Request, res: Response) => {
    try {
      const { sessionId, noteId } = req.params;
      
      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      // Get the note to check ownership using raw SQL
      const noteResult = await db.execute(sql`
        SELECT 
          id,
          author_id as "authorId"
        FROM session_notes
        WHERE id = ${parseInt(noteId, 10)}
        LIMIT 1
      `);

      if (noteResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Note not found"
        });
      }

      const note = noteResult.rows[0];
      
      // Only allow updates if user is the author or an admin
      // @ts-ignore - User is added by authentication middleware
      if (note.authorId !== req.user.id && !req.user.isAdmin) {
        return res.status(403).json({
          success: false,
          message: "You don't have permission to update this note"
        });
      }

      // Extract fields to update from request body - including all available fields
      const {
        noteType,
        content,
        isPrivate,
        isAction,
        actionDueDate,
        actionAssignee,
        actionCompleted
      } = req.body;

      // Build the SET clause for the SQL dynamically based on what fields are provided
      let setClauses = [];
      let params = [];
      let index = 1;

      if (content !== undefined) {
        setClauses.push(`content = $${index}`);
        params.push(content);
        index++;
      }

      if (noteType !== undefined) {
        setClauses.push(`note_type = $${index}`);
        params.push(noteType);
        index++;
      }

      if (isPrivate !== undefined) {
        setClauses.push(`is_private = $${index}`);
        params.push(isPrivate);
        index++;
      }
      
      // Handle action-related fields properly
      if (isAction !== undefined) {
        setClauses.push(`is_action = $${index}`);
        params.push(isAction);
        index++;
        
        // Also update note_type to match action status
        setClauses.push(`note_type = $${index}`);
        params.push(isAction ? 'action_item' : 'note');
        index++;
      }
      
      if (actionDueDate !== undefined) {
        setClauses.push(`action_due_date = $${index}`);
        params.push(actionDueDate ? new Date(actionDueDate) : null);
        index++;
      }
      
      if (actionAssignee !== undefined) {
        setClauses.push(`action_assignee = $${index}`);
        params.push(actionAssignee);
        index++;
      }
      
      if (actionCompleted !== undefined) {
        setClauses.push(`action_completed = $${index}`);
        params.push(actionCompleted);
        index++;
      }

      // If no fields to update were provided, return an error
      if (setClauses.length === 0) {
        return res.status(400).json({
          success: false,
          message: "No fields to update were provided"
        });
      }

      // Update the note using raw SQL with prepared parameters
      const setClauseString = setClauses.join(", ");
      const query = `
        UPDATE session_notes
        SET ${setClauseString}, updated_at = NOW()
        WHERE id = $${index}
        RETURNING 
          id, 
          session_id as "sessionId", 
          author_id as "authorId", 
          content,
          note_type as "noteType",
          timestamp, 
          is_private as "isPrivate",
          is_action as "isAction",
          action_due_date as "actionDueDate",
          action_assignee as "actionAssignee",
          action_completed as "actionCompleted",
          created_at as "createdAt",
          updated_at as "updatedAt"
      `;
      
      params.push(parseInt(noteId, 10));
      
      const result = await db.query(query, params);
      const updatedNote = result.rows.length > 0 ? result.rows[0] : null;
      
      if (!updatedNote) {
        return res.status(500).json({
          success: false,
          message: "Failed to update note"
        });
      }

      return res.json({
        success: true,
        message: "Note updated successfully",
        data: updatedNote
      });
    } catch (error) {
      console.error("Error updating session note:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to update session note",
        error: (error as Error).message
      });
    }
  });

  // Delete a note
  app.delete("/api/coaching-sessions/:sessionId/notes/:noteId", async (req: Request, res: Response) => {
    try {
      const { sessionId, noteId } = req.params;
      
      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      // Get the note to check ownership using raw SQL
      const noteResult = await db.execute(sql`
        SELECT 
          id,
          author_id as "authorId"
        FROM session_notes
        WHERE id = ${parseInt(noteId, 10)}
        LIMIT 1
      `);

      if (noteResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Note not found"
        });
      }

      const note = noteResult.rows[0];
      
      // Only allow deletion if user is the author or an admin
      // @ts-ignore - User is added by authentication middleware
      if (note.authorId !== req.user.id && !req.user.isAdmin) {
        return res.status(403).json({
          success: false,
          message: "You don't have permission to delete this note"
        });
      }

      // Delete the note using raw SQL
      await db.execute(sql`
        DELETE FROM session_notes
        WHERE id = ${parseInt(noteId, 10)}
      `);

      return res.json({
        success: true,
        message: "Note deleted successfully"
      });
    } catch (error) {
      console.error("Error deleting session note:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to delete session note",
        error: (error as Error).message
      });
    }
  });
}