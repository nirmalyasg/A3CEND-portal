import { Router } from "express";
import { db } from "../db";
import { sql } from "drizzle-orm";
import { insertSessionNoteSchema } from "@shared/schema";

const router = Router();

// Endpoint to update an action item's completion status
router.patch("/:id/complete", async (req, res) => {
  try {
    const { id } = req.params;
    const { completed } = req.body;
    
    console.log("Update action item request:", { id, completed });
    
    if (completed === undefined) {
      return res.status(400).json({
        success: false,
        message: "Missing required field: completed"
      });
    }
    
    // Update the action_completed status in the database
    const result = await db.execute(
      sql`
        UPDATE session_notes
        SET action_completed = ${completed}
        WHERE id = ${id}
        RETURNING id, action_completed, note_type, content, goal_id
      `);
    
    const updatedNote = result.rows[0];
     const goalId = updatedNote?.goal_id
    if(goalId){
      const notesResult = await db.execute(
        sql`
          SELECT n.id as "noteId",
              n.goal_id as "goalId",
              n.action_completed as "actionCompleted",
  g.progress
  FROM session_notes n 
  LEFT JOIN development_goals g ON n.goal_id = g.id
  WHERE n.goal_id IS NOT NULL AND n.goal_id = ${goalId};
        `);
         const notes = notesResult.rows
      if(notes?.length){
        // Calculate total progress
        const totalProgress = notes.reduce((sum, note) => {
          const progress = note.actionCompleted ? 100 : 50;
          return sum + progress;
        }, 0);

        if(goalId){
          const averageProgress = totalProgress>0?totalProgress / notes.length:totalProgress
          const goalUpdateResult = await db.execute(
            sql`
              UPDATE development_goals
              SET progress = ${averageProgress}
              WHERE id = ${goalId}
              RETURNING id, progress
            `);
          const updatedGoal = goalUpdateResult.rows[0];
         }
      }
      
    }
    // Set proper Content-Type header
    res.setHeader('Content-Type', 'application/json');
    
    return res.json({
      success: true,
      message: `Action item ${completed ? 'marked as completed' : 'marked as incomplete'}`,
      data: updatedNote
    });
  } catch (error) {
    console.error("Error updating action item completion status:", error);
    
    // Set proper Content-Type header
    res.setHeader('Content-Type', 'application/json');
    
    return res.status(500).json({
      success: false,
      message: "Failed to update action item",
      error: error instanceof Error ? error.message : String(error)
    });
  }
});

// Endpoint to append additional content to an action item
router.patch("/:id/append", async (req, res) => {
  try {
    const { id } = req.params;
    const { additionalContent } = req.body;
    
    console.log("Append content to action item request:", { id, additionalContentLength: additionalContent?.length });
    
    if (!additionalContent || additionalContent.trim() === '') {
      return res.status(400).json({
        success: false,
        message: "Missing required field: additionalContent"
      });
    }
    
    // First get the current content
    const noteResult = await db.execute(
      sql`
        SELECT id, content 
        FROM session_notes
        WHERE id = ${id}
      `);
    
    if (noteResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Action item not found"
      });
    }
    
    const currentContent = noteResult.rows[0].content;
    
    // Append the new content to the existing content
    const updatedContent = currentContent + additionalContent;
    
    // Update the content in the database
    const result = await db.execute(
      sql`
        UPDATE session_notes
        SET content = ${updatedContent},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING id, content, note_type, action_completed, updated_at as "updatedAt"
      `);
    
    // Get the raw note data and manually construct a properly typed object
    const rawNote = result.rows[0];
    
    const updatedNote = {
      id: Number(rawNote.id),
      content: String(rawNote.content),
      note_type: String(rawNote.note_type),
      action_completed: Boolean(rawNote.action_completed),
      updatedAt: String(rawNote.updatedAt)
    };
    console.log("Updated action item with appended content:", { 
      id: updatedNote.id, 
      contentLength: updatedNote.content.length
    });
    
    // Set proper Content-Type header
    res.setHeader('Content-Type', 'application/json');
    
    return res.json({
      success: true,
      message: "Additional content appended to action item",
      data: updatedNote
    });
  } catch (error) {
    console.error("Error appending content to action item:", error);
    
    // Set proper Content-Type header
    res.setHeader('Content-Type', 'application/json');
    
    return res.status(500).json({
      success: false,
      message: "Failed to append content to action item",
      error: error instanceof Error ? error.message : String(error)
    });
  }
});
router.post("/",async (req, res) => {
    try {

      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res
          .status(401)
          .json({ success: false, message: "Unauthorized" });
      }

      // Validate request body using the insert schema
      console.log(
        "Request body for note creation:",
        JSON.stringify(req.body, null, 2),
      );
      const validationResult = insertSessionNoteSchema.safeParse(req.body);
      if (!validationResult.success) {
        console.error(
          "Validation failed:",
          JSON.stringify(validationResult.error.errors,null,2),
        );
        return res.status(400).json({
          success: false,
          message: "Invalid request body",
          errors: validationResult.error.errors,
        });
      }
      console.log(
        "Validation result:",
        JSON.stringify(validationResult, null, 2),
      );
      // Parse the input data
      const authorId = req.user.id;
      const content = validationResult.data.content;
      const goalId = validationResult.data?.goalId || null;
      // Use current timestamp for better consistency
      const timestamp = new Date();
      const isPrivate = validationResult.data.isPrivate || false;
      const noteType = validationResult.data.noteType || "note";
      const isAction = validationResult.data.isAction || false;
      const actionDueDate = validationResult.data.actionDueDate
        ? new Date(validationResult.data.actionDueDate)
        : null;
      // Removed action_start_date and action_end_date fields
      const resourceLink = validationResult.data.resourceLink || null;
      const actionCompleted = validationResult.data.actionCompleted || false;
      const progressStage = validationResult.data.progressStage || 1;
      const sessionStructure = validationResult.data.sessionStructure || null;
      
      // Template metadata fields
      const templateId = validationResult.data.templateId || null;
      const templateData = validationResult.data.templateData || null;

      
    const userId = req.user.id
      // Set action_assignee to both coach and user IDs if this is an action item
      let actionAssignee = null;
      if (
        (isAction || noteType === "action_item")
      ) {
        actionAssignee = JSON.stringify([userId]);
      }

      // Insert the note using raw SQL with only columns that exist in DB
      // If it's an action, set note_type to 'action_item'
      const finalNoteType = isAction ? "action_item" : noteType || "note";

      const result = await db.execute(sql`
      INSERT INTO session_notes (
        goal_id,
        author_id, 
        content,
        note_type, 
        progress_stage,
        timestamp, 
        is_private,
        action_due_date,
        resource_link,
        action_assignee,
        action_completed,
        session_structure,
        template_id,
        template_data,
        created_at
      ) VALUES (
        ${goalId},
        ${authorId}, 
        ${content},
        ${finalNoteType},
        ${progressStage},
        ${timestamp}, 
        ${isPrivate},
        ${actionDueDate},
        ${resourceLink},
        ${actionAssignee},
        ${actionCompleted},
        ${sessionStructure ? JSON.stringify(sessionStructure) : null},
        ${templateId},
        ${templateData ? JSON.stringify(templateData) : null},
        NOW()
      ) 
      RETURNING 
        id, 
        goal_id as "goalId",
        author_id as "authorId", 
        content,
        note_type as "noteType",
        progress_stage as "progressStage",
        timestamp, 
        is_private as "isPrivate",
        (CASE WHEN note_type = 'action_item' THEN true ELSE false END) as "isAction",
        action_due_date as "actionDueDate",
        resource_link as "resourceLink",
        action_assignee as "actionAssignee",
        action_completed as "actionCompleted",
        session_structure as "sessionStructure",
        template_id as "templateId",
        template_data as "templateData",
        created_at as "createdAt",
        updated_at as "updatedAt"
    `);

      // Get the newly inserted note from the result
      const newNote = result.rows.length > 0 ? result.rows[0] : null;

      if (!newNote) {
        return res.status(500).json({
          success: false,
          message: "Failed to create note - no data returned",
        });
      }

      // Return the created note
      return res.status(201).json({
        success: true,
        data: newNote,
      });
    } catch (error) {
      console.error("Error creating session note:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to create session note",
        error: (error as Error).message,
      });
    }
  },
);


router.patch(
  "/:id/edit",
  async (req, res) => {
    try {
      const { id } = req.params;

      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res
          .status(401)
          .json({ success: false, message: "Unauthorized" });
      }

      // Get the note to check ownership using raw SQL
      const noteResult = await db.execute(sql`
        SELECT 
          session_notes.id,
          session_notes.author_id AS "authorId",
          cs.coach_id AS "coachId"
        FROM session_notes
        LEFT JOIN coaching_sessions cs ON cs.id = session_notes.session_id
        WHERE session_notes.id = ${parseInt(id, 10)}
        LIMIT 1
      `);
console.log("Note result:", JSON.stringify(noteResult.rows, null, 2))
      if (noteResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Note not found",
        });
      }

      const note = noteResult.rows[0];

      // Only allow updates if user is the author or an admin
      // @ts-ignore - User is added by authentication middleware
      if (
        note?.coachId !== req.user.id &&
        note.authorId !== req.user.id &&
        !req.user.isAdmin
      ) {
        return res.status(403).json({
          success: false,
          message: "You don't have permission to update this note",
        });
      }

      // Extract fields to update from request body - including all available fields
      const {
        noteType,
        content,
        isPrivate,
        isAction,
        actionDueDate,
        resourceLink,
        actionAssignee,
        actionCompleted,
        progressStage,
        sessionStructure,
      } = req.body;
      const goalId = req.body.goalId || null;

      // Build a complete SQL template with all fields that need to be updated
      // Use a Set to track columns we've already added to prevent duplicates
      const updatedColumns = new Set();
      let updateParts = [];
      let updateValues = [];

      if (goalId !== undefined) {
        updatedColumns.add('goal_id');
        updateParts.push('goal_id');
        updateValues.push(goalId);
      }

      if (content !== undefined) {
        updatedColumns.add('content');
        updateParts.push('content');
        updateValues.push(content);
      }

      // Handle note_type - prioritize isAction over noteType if both are provided
      if (isAction !== undefined) {
        updatedColumns.add('note_type');
        updateParts.push('note_type');
        updateValues.push(isAction ? "action_item" : "note");
      } else if (noteType !== undefined && !updatedColumns.has('note_type')) {
        updatedColumns.add('note_type');
        updateParts.push('note_type');
        updateValues.push(noteType);
      }

      if (isPrivate !== undefined) {
        updatedColumns.add('is_private');
        updateParts.push('is_private');
        updateValues.push(isPrivate);
      }

      if (actionDueDate !== undefined) {
        updatedColumns.add('action_due_date');
        updateParts.push('action_due_date');
        updateValues.push(actionDueDate ? new Date(actionDueDate) : null);
      }

      if (resourceLink !== undefined) {
        updatedColumns.add('resource_link');
        updateParts.push('resource_link');
        updateValues.push(resourceLink);
      }

      if (actionAssignee !== undefined) {
        updatedColumns.add('action_assignee');
        updateParts.push('action_assignee');
        updateValues.push(actionAssignee);
      }

      if (actionCompleted !== undefined) {
        updatedColumns.add('action_completed');
        updateParts.push('action_completed');
        updateValues.push(actionCompleted);
      }

      if (progressStage !== undefined) {
        updatedColumns.add('progress_stage');
        updateParts.push('progress_stage');
        updateValues.push(progressStage);
      }

      if (sessionStructure !== undefined) {
        updatedColumns.add('session_structure');
        updateParts.push('session_structure');
        updateValues.push(JSON.stringify(sessionStructure));
      }

      // If no fields to update were provided, return an error
      if (updateParts.length === 0) {
        return res.status(400).json({
          success: false,
          message: "No fields to update were provided",
        });
      }

      // Build the complete SQL query dynamically
      const updateClause = updateParts.map((part, i) => {
        return sql`${sql.raw(part)} = ${updateValues[i]}`;
      });

      // Create the full SQL query
      const updateQuery = sql`
        UPDATE session_notes
        SET ${sql.join(updateClause, sql`, `)}, updated_at = NOW()
        WHERE id = ${parseInt(id, 10)}
        RETURNING 
          id, 
          goal_id as "goalId", 
          author_id as "authorId", 
          content,
          note_type as "noteType",
          progress_stage as "progressStage",
          timestamp, 
          is_private as "isPrivate",
          (CASE WHEN note_type = 'action_item' THEN true ELSE false END) as "isAction",
          action_due_date as "actionDueDate",
          resource_link as "resourceLink",
          action_assignee as "actionAssignee",
          action_completed as "actionCompleted",
          session_structure as "sessionStructure",
          created_at as "createdAt",
          updated_at as "updatedAt"
      `;

      // Execute the query
      const result = await db.execute(updateQuery);
      const updatedNote = result.rows.length > 0 ? result.rows[0] : null;

      if (!updatedNote) {
        return res.status(500).json({
          success: false,
          message: "Failed to update note",
        });
      }

      return res.json({
        success: true,
        message: "Note updated successfully",
        data: updatedNote,
      });
    } catch (error) {
      console.error("Error updating session note:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to update session note",
        error: (error as Error).message,
      });
    }
  },
);

// Delete a note
router.delete(
  "/:id/delete",
  async (req, res) => {
    try {
      const {   id } = req.params;

      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res
          .status(401)
          .json({ success: false, message: "Unauthorized" });
      }

      // Get the note to check ownership using raw SQL
      const noteResult = await db.execute(sql`
        SELECT 
          session_notes.id,
          session_notes.author_id AS "authorId",
          cs.coach_id AS "coachId"
        FROM session_notes
        LEFT JOIN coaching_sessions cs ON cs.id = session_notes.session_id
        WHERE session_notes.id = ${parseInt(id, 10)}
        LIMIT 1
      `);

      if (noteResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Note not found",
        });
      }

      const note = noteResult.rows[0];

      // Only allow deletion if user is the author or an admin
      // @ts-ignore - User is added by authentication middleware

      if (
        note?.coachId !== req.user.id &&
        note.authorId !== req.user.id &&
        !req.user.isAdmin
      ) {
        return res.status(403).json({
          success: false,
          message: "You don't have permission to delete this note",
        });
      }

      // Delete the note using raw SQL
      await db.execute(sql`
      DELETE FROM session_notes
      WHERE id = ${parseInt(id, 10)}
    `);

      return res.json({
        success: true,
        message: "Note deleted successfully",
      });
    } catch (error) {
      console.error("Error deleting session note:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to delete session note",
        error: (error as Error).message,
      });
    }
  },
);


export default router;