import { Express, Request, Response } from "express";
import { db, pool } from "../db";
import { sessionNotes, users, insertSessionNoteSchema } from "@shared/schema";
import { eq, sql } from "drizzle-orm";

export function registerSessionNotesRoutes(app: Express) {
  
  // Create structured coaching session notes with specific progress stage
  app.post("/api/coaching-sessions/:sessionId/structured-notes", async (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;
      
      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      // Validate request body
      const { 
        progressStage,
        feedback,
        goals,
        previousGoalProgress,
        newGoal,
        actionPlan,
        projectReview,
        sessionCount, // Added to track which session number this is
        customFields   // Any additional custom fields
      } = req.body;
      
      if (!progressStage || progressStage < 1 || progressStage > 5) {
        return res.status(400).json({
          success: false,
          message: "Invalid progress stage. Must be between 1 and 5."
        });
      }
      
      // Validate required fields based on progress stage
      const validationErrors = [];
      
      // Stage 1 requires feedback and goals
      if (progressStage === 1) {
        if (!feedback) validationErrors.push("Feedback is required for stage 1");
        if (!goals) validationErrors.push("Goals are required for stage 1");
      }
      
      // Stage 2 requires a goal and action plan
      if (progressStage === 2) {
        if (!newGoal) validationErrors.push("New goal is required for stage 2");
        if (!actionPlan) validationErrors.push("Action plan is required for stage 2");
      }
      
      // Stages 3-4 require previous goal progress, new goal, and action plan
      if (progressStage === 3 || progressStage === 4) {
        if (!previousGoalProgress) validationErrors.push(`Previous goal progress is required for stage ${progressStage}`);
        if (!newGoal) validationErrors.push(`New goal is required for stage ${progressStage}`);
        if (!actionPlan) validationErrors.push(`Action plan is required for stage ${progressStage}`);
      }
      
      // Stage 5 requires previous goal progress, new goal, action plan AND project review
      if (progressStage === 5) {
        if (!previousGoalProgress) validationErrors.push("Previous goal progress is required for stage 5");
        if (!newGoal) validationErrors.push("New goal is required for stage 5");
        if (!actionPlan) validationErrors.push("Action plan is required for stage 5");
        if (!projectReview) validationErrors.push("Project review is required for stage 5");
      }
      
      if (validationErrors.length > 0) {
        return res.status(400).json({
          success: false,
          message: "Validation errors",
          errors: validationErrors
        });
      }
      
      // Determine the appropriate note type based on the progress stage
      let noteType = 'note';
      let stageLabel = '';
      
      if (progressStage === 1) {
        // Stage 1: Feedback & Goals finalized
        noteType = 'feedback';
        stageLabel = 'Feedback & Goals finalized';
      } else if (progressStage === 2) {
        // Stage 2: Goal addressed and Action plan finalized
        noteType = 'goal';
        stageLabel = 'Goal addressed and Action plan finalized';
      } else if (progressStage === 3 || progressStage === 4) {
        // Stages 3-4: Progress of previous goal, new goal and action plan finalized
        noteType = 'progress';
        stageLabel = 'Progress of previous goal, new goal and action plan finalized';
      } else if (progressStage === 5) {
        // Stage 5: Final progress review
        noteType = 'review';
        stageLabel = 'Progress of previous goal, new goal and action plan finalized with Project progress review';
      }
      
      // Build session structure based on the progress stage with metadata
      const sessionStructure = {
        feedback: feedback || undefined,
        goals: goals || undefined,
        previousGoalProgress: previousGoalProgress || undefined,
        newGoal: newGoal || undefined,
        actionPlan: actionPlan || undefined,
        projectReview: progressStage === 5 ? (projectReview || undefined) : undefined,
        actionStartDate: req.body.actionStartDate || undefined,
        actionEndDate: req.body.actionEndDate || undefined,
        resourceLink: req.body.resourceLink || undefined,
        stageLabel,
        stageNumber: progressStage,
        sessionCount: sessionCount || progressStage, // Default to progressStage if not provided
        customFields: customFields || undefined
      };
      
      // Create content based on structure
      let content = '';
      
      if (feedback) content += `**Feedback:**\n${feedback}\n\n`;
      if (goals) content += `**Goals:**\n${goals}\n\n`;
      if (previousGoalProgress) content += `**Progress on Previous Goal:**\n${previousGoalProgress}\n\n`;
      if (newGoal) content += `**New Goal:**\n${newGoal}\n\n`;
      if (actionPlan) content += `**Action Plan:**\n${actionPlan}\n\n`;
      if (progressStage === 5 && projectReview) content += `**Project Review:**\n${projectReview}\n\n`;
      
      // Trim trailing newlines
      content = content.trim();
      
      // Set up the parameters for the note
      const sessionIdNum = parseInt(sessionId, 10);
      const authorId = req.user.id;
      const timestamp = new Date();
      
      // Insert the note using raw SQL
      const result = await db.execute(sql`
        INSERT INTO session_notes (
          session_id, 
          author_id, 
          content,
          note_type, 
          progress_stage,
          timestamp, 
          is_private,
          session_structure,
          action_start_date,
          action_end_date,
          resource_link,
          created_at
        ) VALUES (
          ${sessionIdNum}, 
          ${authorId}, 
          ${content},
          ${noteType},
          ${progressStage},
          ${timestamp}, 
          false,
          ${JSON.stringify(sessionStructure)},
          ${req.body.actionStartDate ? new Date(req.body.actionStartDate) : null},
          ${req.body.actionEndDate ? new Date(req.body.actionEndDate) : null},
          ${req.body.resourceLink || null},
          NOW()
        ) 
        RETURNING 
          id, 
          session_id as "sessionId", 
          author_id as "authorId", 
          content,
          note_type as "noteType",
          progress_stage as "progressStage",
          timestamp, 
          is_private as "isPrivate",
          (CASE WHEN note_type = 'action_item' THEN true ELSE false END) as "isAction",
          action_due_date as "actionDueDate",
          action_start_date as "actionStartDate",
          action_end_date as "actionEndDate",
          resource_link as "resourceLink",
          action_assignee as "actionAssignee",
          action_completed as "actionCompleted",
          session_structure as "sessionStructure",
          created_at as "createdAt",
          updated_at as "updatedAt"
      `);
      
      // Get the newly inserted note from the result
      const newNote = result.rows.length > 0 ? result.rows[0] : null;
      
      if (!newNote) {
        return res.status(500).json({
          success: false,
          message: "Failed to create structured note - no data returned"
        });
      }

      // Return the created note
      return res.status(201).json({
        success: true,
        data: newNote
      });
    } catch (error) {
      console.error("Error creating structured session note:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to create structured session note",
        error: (error as Error).message
      });
    }
  });
  
  // Get structured notes for a coaching session grouped by progress stage
  app.get("/api/coaching-sessions/:sessionId/structured-notes", async (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;
      
      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      // Use raw SQL to get structured notes with session structure
      const result = await db.execute(sql`
        SELECT 
          sn.id,
          sn.session_id as "sessionId",
          sn.author_id as "authorId",
          sn.content,
          sn.note_type as "noteType",
          sn.progress_stage as "progressStage",
          sn.timestamp,
          sn.is_private as "isPrivate",
          CASE WHEN sn.note_type = 'action_item' THEN true ELSE false END as "isAction",
          sn.session_structure as "sessionStructure",
          sn.created_at as "createdAt",
          sn.updated_at as "updatedAt",
          u.id as "author_id",
          u.display_name as "author_displayName",
          u.profile_image as "author_profileImage"
        FROM session_notes sn
        LEFT JOIN users u ON sn.author_id = u.id
        WHERE 
          sn.session_id = ${parseInt(sessionId, 10)} AND
          sn.progress_stage IS NOT NULL
        ORDER BY sn.progress_stage, sn.timestamp
      `);
      
      // Define structured notes interface with both numeric keys and metadata
      interface StructuredNotes {
        1: any[];
        2: any[];
        3: any[];
        4: any[];
        5: any[];
        stageInfo: {
          [key: string]: {
            label: string;
            description: string;
            requiredFields: string[];
          }
        };
      }
      
      // Format notes with proper structure and group by progress stage with enhanced metadata
      const structuredNotes: StructuredNotes = {
        1: [], // Feedback & Goals finalized
        2: [], // Goal addressed and Action plan finalized
        3: [], // Progress stage 3
        4: [], // Progress stage 4
        5: [], // Progress stage 5 with project review
        stageInfo: {
          "1": {
            label: "Feedback & Goals finalized",
            description: "Initial coaching session to establish feedback and set goals",
            requiredFields: ["feedback", "goals"]
          },
          "2": {
            label: "Goal addressed and Action plan finalized",
            description: "Second session focused on addressing goals and creating an action plan",
            requiredFields: ["newGoal", "actionPlan"]
          },
          "3": {
            label: "Progress of previous goal, new goal and action plan finalized",
            description: "Third session to review progress and set new goals",
            requiredFields: ["previousGoalProgress", "newGoal", "actionPlan"]
          },
          "4": {
            label: "Progress of previous goal, new goal and action plan finalized",
            description: "Fourth session to review progress and set new goals",
            requiredFields: ["previousGoalProgress", "newGoal", "actionPlan"]
          },
          "5": {
            label: "Progress of previous goal, new goal and action plan finalized with Project progress review",
            description: "Final session to review all progress and complete project review",
            requiredFields: ["previousGoalProgress", "newGoal", "actionPlan", "projectReview"]
          }
        }
      };
      
      // Process each note and add to the appropriate progress stage group
      result.rows.forEach(row => {
        const stage = row.progressStage || 1;
        
        const note = {
          id: row.id,
          sessionId: row.sessionId,
          authorId: row.authorId,
          content: row.content,
          noteType: row.noteType || 'note',
          progressStage: stage,
          timestamp: row.timestamp,
          isPrivate: row.isPrivate,
          isAction: row.isAction,
          sessionStructure: row.sessionStructure,
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
          author: {
            id: row.author_id,
            displayName: row.author_displayName,
            profileImage: row.author_profileImage
          }
        };
        
        // Add to the appropriate group
        const stageNum = Number(stage);
        if (stageNum >= 1 && stageNum <= 5) {
          // Convert to typed index (1-5)
          const validStage = stageNum as 1 | 2 | 3 | 4 | 5;
          structuredNotes[validStage].push(note);
        }
      });

      // Return the grouped notes
      return res.json({
        success: true,
        data: structuredNotes
      });
    } catch (error) {
      console.error("Error fetching structured session notes:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch structured session notes",
        error: (error as Error).message
      });
    }
  });
  // Get notes for a specific coaching session
  app.get("/api/coaching-sessions/:sessionId/notes", async (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;
      
      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      // Use raw SQL to avoid ORM issues - only selecting columns that exist in DB
      const result = await db.execute(sql`
        SELECT 
          sn.id,
          sn.session_id as "sessionId",
          sn.author_id as "authorId",
          sn.content,
          sn.note_type as "noteType",
          sn.progress_stage as "progressStage",
          sn.timestamp,
          sn.is_private as "isPrivate",
          CASE WHEN sn.note_type = 'action_item' THEN true ELSE false END as "isAction",
          sn.action_due_date as "actionDueDate",
          sn.action_start_date as "actionStartDate",
          sn.action_end_date as "actionEndDate",
          sn.resource_link as "resourceLink",
          sn.action_completed as "actionCompleted",
          sn.session_structure as "sessionStructure",
          sn.created_at as "createdAt",
          sn.updated_at as "updatedAt",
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
        // Determine if it's an action based on noteType
        const isAction = row.noteType === 'action_item' || row.isAction;
        
        return {
          id: row.id,
          sessionId: row.sessionId,
          authorId: row.authorId,
          content: row.content,
          noteType: row.noteType || 'note',
          progressStage: row.progressStage || 1,
          timestamp: row.timestamp,
          isPrivate: row.isPrivate,
          isAction: isAction,
          actionDueDate: row.actionDueDate,
          actionStartDate: row.actionStartDate,
          actionEndDate: row.actionEndDate,
          resourceLink: row.resourceLink,
          actionAssignee: row.actionAssignee,
          actionCompleted: row.actionCompleted || false,
          sessionStructure: row.sessionStructure,
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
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
      const actionStartDate = validationResult.data.actionStartDate ? new Date(validationResult.data.actionStartDate) : null;
      const actionEndDate = validationResult.data.actionEndDate ? new Date(validationResult.data.actionEndDate) : null;
      const resourceLink = validationResult.data.resourceLink || null;
      // Removed action_assignee as it's not in the database schema
      // const actionAssignee = validationResult.data.actionAssignee || null;
      const actionCompleted = validationResult.data.actionCompleted || false;
      const progressStage = validationResult.data.progressStage || 1;
      const sessionStructure = validationResult.data.sessionStructure || null;

      // Insert the note using raw SQL with only columns that exist in DB
      // If it's an action, set note_type to 'action_item' 
      const finalNoteType = isAction ? 'action_item' : (noteType || 'note');
      
      const result = await db.execute(sql`
        INSERT INTO session_notes (
          session_id, 
          author_id, 
          content,
          note_type, 
          progress_stage,
          timestamp, 
          is_private,
          action_due_date,
          action_start_date,
          action_end_date,
          resource_link,
          action_completed,
          session_structure,
          created_at
        ) VALUES (
          ${sessionIdNum}, 
          ${authorId}, 
          ${content},
          ${finalNoteType},
          ${progressStage},
          ${timestamp}, 
          ${isPrivate},
          ${actionDueDate},
          ${actionStartDate},
          ${actionEndDate},
          ${resourceLink},
          ${actionCompleted},
          ${sessionStructure ? JSON.stringify(sessionStructure) : null},
          NOW()
        ) 
        RETURNING 
          id, 
          session_id as "sessionId", 
          author_id as "authorId", 
          content,
          note_type as "noteType",
          progress_stage as "progressStage",
          timestamp, 
          is_private as "isPrivate",
          (CASE WHEN note_type = 'action_item' THEN true ELSE false END) as "isAction",
          action_due_date as "actionDueDate",
          action_start_date as "actionStartDate",
          action_end_date as "actionEndDate",
          resource_link as "resourceLink",
          action_assignee as "actionAssignee",
          action_completed as "actionCompleted",
          session_structure as "sessionStructure",
          created_at as "createdAt",
          updated_at as "updatedAt"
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
        actionStartDate,
        actionEndDate,
        resourceLink,
        actionAssignee,
        actionCompleted,
        progressStage,
        sessionStructure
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
      
      // Handle action flag
      if (isAction !== undefined) {
        // Only update note_type to match action status
        setClauses.push(`note_type = ${index}`);
        params.push(isAction ? 'action_item' : 'note');
        index++;
        
        // Also update note_type to match action status
        setClauses.push(`note_type = $${index}`);
        params.push(isAction ? 'action_item' : 'note');
        index++;
      }
      
      // Handle the new fields
      if (actionDueDate !== undefined) {
        setClauses.push(`action_due_date = $${index}`);
        params.push(actionDueDate ? new Date(actionDueDate) : null);
        index++;
      }
      
      if (actionStartDate !== undefined) {
        setClauses.push(`action_start_date = $${index}`);
        params.push(actionStartDate ? new Date(actionStartDate) : null);
        index++;
      }
      
      if (actionEndDate !== undefined) {
        setClauses.push(`action_end_date = $${index}`);
        params.push(actionEndDate ? new Date(actionEndDate) : null);
        index++;
      }
      
      if (resourceLink !== undefined) {
        setClauses.push(`resource_link = $${index}`);
        params.push(resourceLink);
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
      
      if (progressStage !== undefined) {
        setClauses.push(`progress_stage = $${index}`);
        params.push(progressStage);
        index++;
      }
      
      if (sessionStructure !== undefined) {
        setClauses.push(`session_structure = $${index}`);
        params.push(JSON.stringify(sessionStructure));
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
          progress_stage as "progressStage",
          timestamp, 
          is_private as "isPrivate",
          (CASE WHEN note_type = 'action_item' THEN true ELSE false END) as "isAction",
          action_due_date as "actionDueDate",
          action_start_date as "actionStartDate",
          action_end_date as "actionEndDate",
          resource_link as "resourceLink",
          action_assignee as "actionAssignee",
          action_completed as "actionCompleted",
          session_structure as "sessionStructure",
          created_at as "createdAt",
          updated_at as "updatedAt"
      `;
      
      params.push(parseInt(noteId, 10));
      
      // Use a different approach with db.execute and a raw SQL string
      const rawQuery = sql.raw(query);
      const result = await db.execute(rawQuery);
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