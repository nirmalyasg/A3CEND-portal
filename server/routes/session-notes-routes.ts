import { Express, Request, Response } from "express";
import { db, pool } from "../db";
import { sessionNotes, users, insertSessionNoteSchema } from "@shared/schema";
import { eq, sql } from "drizzle-orm";
import { storage } from "../storage";

export function registerSessionNotesRoutes(app: Express) {
  // Create structured coaching session notes with specific progress stage
  app.post(
    "/api/coaching-sessions/:sessionId/structured-notes",
    async (req: Request, res: Response) => {
      try {
        const { sessionId } = req.params;

        // @ts-ignore - User is added by authentication middleware
        if (!req.user) {
          return res
            .status(401)
            .json({ success: false, message: "Unauthorized" });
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
          customFields, // Any additional custom fields
        } = req.body;

        if (!progressStage || progressStage < 1 || progressStage > 5) {
          return res.status(400).json({
            success: false,
            message: "Invalid progress stage. Must be between 1 and 5.",
          });
        }

        // Validate required fields based on progress stage
        const validationErrors = [];

        // Stage 1 requires feedback and goals
        if (progressStage === 1) {
          if (!feedback)
            validationErrors.push("Feedback is required for stage 1");
          if (!goals) validationErrors.push("Goals are required for stage 1");
        }

        // Stage 2 requires a goal and action plan
        if (progressStage === 2) {
          if (!newGoal)
            validationErrors.push("New goal is required for stage 2");
          if (!actionPlan)
            validationErrors.push("Action plan is required for stage 2");
        }

        // Stages 3-4 require previous goal progress, new goal, and action plan
        if (progressStage === 3 || progressStage === 4) {
          if (!previousGoalProgress)
            validationErrors.push(
              `Previous goal progress is required for stage ${progressStage}`,
            );
          if (!newGoal)
            validationErrors.push(
              `New goal is required for stage ${progressStage}`,
            );
          if (!actionPlan)
            validationErrors.push(
              `Action plan is required for stage ${progressStage}`,
            );
        }

        // Stage 5 requires previous goal progress, new goal, action plan AND project review
        if (progressStage === 5) {
          if (!previousGoalProgress)
            validationErrors.push(
              "Previous goal progress is required for stage 5",
            );
          if (!newGoal)
            validationErrors.push("New goal is required for stage 5");
          if (!actionPlan)
            validationErrors.push("Action plan is required for stage 5");
          if (!projectReview)
            validationErrors.push("Project review is required for stage 5");
        }

        if (validationErrors.length > 0) {
          return res.status(400).json({
            success: false,
            message: "Validation errors",
            errors: validationErrors,
          });
        }

        // Determine the appropriate note type based on the progress stage
        let noteType = "note";
        let stageLabel = "";

        if (progressStage === 1) {
          // Stage 1: Feedback & Goals finalized
          noteType = "feedback";
          stageLabel = "Feedback & Goals finalized";
        } else if (progressStage === 2) {
          // Stage 2: Goal addressed and Action plan finalized
          noteType = "goal";
          stageLabel = "Goal addressed and Action plan finalized";
        } else if (progressStage === 3 || progressStage === 4) {
          // Stages 3-4: Progress of previous goal, new goal and action plan finalized
          noteType = "progress";
          stageLabel =
            "Progress of previous goal, new goal and action plan finalized";
        } else if (progressStage === 5) {
          // Stage 5: Final progress review
          noteType = "review";
          stageLabel =
            "Progress of previous goal, new goal and action plan finalized with Project progress review";
        }

        // Build session structure based on the progress stage with metadata
        const sessionStructure = {
          feedback: feedback || undefined,
          goals: goals || undefined,
          previousGoalProgress: previousGoalProgress || undefined,
          newGoal: newGoal || undefined,
          actionPlan: actionPlan || undefined,
          projectReview:
            progressStage === 5 ? projectReview || undefined : undefined,
          // Removed actionStartDate and actionEndDate fields
          resourceLink: req.body.resourceLink || undefined,
          stageLabel,
          stageNumber: progressStage,
          sessionCount: sessionCount || progressStage, // Default to progressStage if not provided
          customFields: customFields || undefined,
        };

        // Create content based on structure
        let content = "";

        if (feedback) content += `**Feedback:**\n${feedback}\n\n`;
        if (goals) content += `**Goals:**\n${goals}\n\n`;
        if (previousGoalProgress)
          content += `**Progress on Previous Goal:**\n${previousGoalProgress}\n\n`;
        if (newGoal) content += `**New Goal:**\n${newGoal}\n\n`;
        if (actionPlan) content += `**Action Plan:**\n${actionPlan}\n\n`;
        if (progressStage === 5 && projectReview)
          content += `**Project Review:**\n${projectReview}\n\n`;

        // Trim trailing newlines
        content = content.trim();

        // Set up the parameters for the note
        const sessionIdNum = parseInt(sessionId, 10);
        const authorId = req.user.id;
        const timestamp = new Date();

        // Get the coaching session to find the coach and user IDs
        const sessionResult = await db.execute(sql`
        SELECT 
          coach_id as "coachId", 
          user_id as "userId"
        FROM coaching_sessions
        WHERE id = ${sessionIdNum}
        LIMIT 1
      `);

        // Set action_assignee to both coach and user IDs if the action plan includes action items
        let actionAssignee = null;
        if (sessionResult.rows.length > 0 && actionPlan) {
          const { coachId, userId } = sessionResult.rows[0];
          actionAssignee = JSON.stringify([coachId, userId]);
        }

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
          resource_link,
          action_assignee,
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
          ${req.body.resourceLink || null},
          ${actionAssignee},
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
            message: "Failed to create structured note - no data returned",
          });
        }

        // ACTIVITY TRACKING: Track coaching session completion when notes are created
        try {
          if (sessionResult.rows.length > 0) {
            const { coachId, userId } = sessionResult.rows[0];
            
            // Get coaching session details for activity metadata
            const sessionDetailsResult = await db.execute(sql`
              SELECT 
                cs.*, 
                c.name as coach_name,
                u.display_name as user_name
              FROM coaching_sessions cs
              LEFT JOIN coaches c ON cs.coach_id = c.id
              LEFT JOIN users u ON cs.user_id = u.id
              WHERE cs.id = ${sessionIdNum}
              LIMIT 1
            `);
            
            if (sessionDetailsResult.rows.length > 0) {
              const sessionDetails = sessionDetailsResult.rows[0];
              
              const activityData = {
                userId: userId,
                activityType: 'coaching_session_attend',
                description: `Completed coaching session with ${sessionDetails.coach_name || 'Coach'}`,
                metadata: {
                  coachingSessionId: sessionIdNum,
                  coachId: coachId,
                  coachName: sessionDetails.coach_name,
                  sessionTitle: sessionDetails.title || 'Coaching Session',
                  progressStage: progressStage,
                  stageLabel: stageLabel,
                  sessionCount: sessionCount || progressStage,
                  noteType: noteType,
                  sessionDate: sessionDetails.scheduled_at || sessionDetails.created_at,
                  completionDate: new Date().toISOString(),
                  sessionDuration: sessionDetails.duration || 60,
                  hasActionPlan: !!actionPlan,
                  hasGoals: !!goals || !!newGoal,
                  hasProjectReview: progressStage === 5 && !!projectReview
                },
                duration: sessionDetails.duration || 60,
                sourceSystem: 'coaching_session_notes'
              };
              
              // Create activity record for the learner/user
              const createdActivity = await storage.createUserActivity(activityData);
              
              // Queue for AI processing to map to development goals
              await storage.addToAIProcessingQueue(userId, createdActivity.id);
              
              console.log(`[Activity Tracking] Coaching session completion activity created for user ${userId}, session ${sessionIdNum}, stage ${progressStage}`);
            }
          }
        } catch (activityError) {
          // Don't fail the note creation if activity tracking fails
          console.error("[Activity Tracking] Error creating coaching session activity:", activityError);
        }

        // Return the created note
        return res.status(201).json({
          success: true,
          data: newNote,
        });
      } catch (error) {
        console.error("Error creating structured session note:", error);
        return res.status(500).json({
          success: false,
          message: "Failed to create structured session note",
          error: (error as Error).message,
        });
      }
    },
  );

  // Get structured notes for a coaching session grouped by progress stage
  app.get(
    "/api/coaching-sessions/:sessionId/structured-notes",
    async (req: Request, res: Response) => {
      try {
        const { sessionId } = req.params;

        // @ts-ignore - User is added by authentication middleware
        if (!req.user) {
          return res
            .status(401)
            .json({ success: false, message: "Unauthorized" });
        }

        // Use raw SQL to get structured notes with session structure
        const result = await db.execute(sql`
        SELECT 
          sn.id,
          sn.goal_id as "goalId",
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
            };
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
              description:
                "Initial coaching session to establish feedback and set goals",
              requiredFields: ["feedback", "goals"],
            },
            "2": {
              label: "Goal addressed and Action plan finalized",
              description:
                "Second session focused on addressing goals and creating an action plan",
              requiredFields: ["newGoal", "actionPlan"],
            },
            "3": {
              label:
                "Progress of previous goal, new goal and action plan finalized",
              description: "Third session to review progress and set new goals",
              requiredFields: ["previousGoalProgress", "newGoal", "actionPlan"],
            },
            "4": {
              label:
                "Progress of previous goal, new goal and action plan finalized",
              description:
                "Fourth session to review progress and set new goals",
              requiredFields: ["previousGoalProgress", "newGoal", "actionPlan"],
            },
            "5": {
              label:
                "Progress of previous goal, new goal and action plan finalized with Project progress review",
              description:
                "Final session to review all progress and complete project review",
              requiredFields: [
                "previousGoalProgress",
                "newGoal",
                "actionPlan",
                "projectReview",
              ],
            },
          },
        };

        // Process each note and add to the appropriate progress stage group
        result.rows.forEach((row) => {
          const stage = row.progressStage || 1;

          const note = {
            id: row.id,
            goalId: row.goalId,
            sessionId: row.sessionId,
            authorId: row.authorId,
            content: row.content,
            noteType: row.noteType || "note",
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
              profileImage: row.author_profileImage,
            },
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
          data: structuredNotes,
        });
      } catch (error) {
        console.error("Error fetching structured session notes:", error);
        return res.status(500).json({
          success: false,
          message: "Failed to fetch structured session notes",
          error: (error as Error).message,
        });
      }
    },
  );
  // Get notes for a specific coaching session
  app.get(
    "/api/coaching-sessions/:sessionId/notes",
    async (req: Request, res: Response) => {
      try {
        const { sessionId } = req.params;

        // @ts-ignore - User is added by authentication middleware
        if (!req.user) {
          return res
            .status(401)
            .json({ success: false, message: "Unauthorized" });
        }

        // Use raw SQL to avoid ORM issues - only selecting columns that exist in DB
        const result = await db.execute(sql`
        SELECT 
          sn.id,
          sn.goal_id as "goalId",
          sn.session_id as "sessionId",
          sn.author_id as "authorId",
          sn.content,
          sn.note_type as "noteType",
          sn.progress_stage as "progressStage",
          sn.timestamp,
          sn.is_private as "isPrivate",
          CASE WHEN sn.note_type = 'action_item' THEN true ELSE false END as "isAction",
          sn.action_due_date as "actionDueDate",
          sn.resource_link as "resourceLink",
          sn.action_assignee as "actionAssignee",
          sn.action_completed as "actionCompleted",
          sn.session_structure as "sessionStructure",
          sn.created_at as "createdAt",
          sn.updated_at as "updatedAt",
          u.id as "author_id",
          u.display_name as "author_displayName",
          u.profile_image as "author_profileImage",
          g.id as "developmentGoalId",
          g.title as "goalTitle",
          g.description as "goalDescription"
        FROM session_notes sn
        LEFT JOIN users u ON sn.author_id = u.id
        LEFT JOIN development_goals g ON sn.goal_id = g.id
        WHERE sn.session_id = ${parseInt(sessionId, 10)}
        ORDER BY sn.timestamp
      `);

        // Format notes with proper structure
        const notes = result.rows.map((row) => {
          // Determine if it's an action based on noteType
          const isAction = row.noteType === "action_item" || row.isAction;

          return {
            id: row.id,
            goalId: row.goalId,
            sessionId: row.sessionId,
            authorId: row.authorId,
            content: row.content,
            noteType: row.noteType || "note",
            progressStage: row.progressStage || 1,
            timestamp: row.timestamp,
            isPrivate: row.isPrivate,
            isAction: isAction,
            actionDueDate: row.actionDueDate,
            resourceLink: row.resourceLink,
            actionAssignee: row.actionAssignee,
            actionCompleted: row.actionCompleted || false,
            sessionStructure: row.sessionStructure,
            createdAt: row.createdAt,
            updatedAt: row.updatedAt,
            author: {
              id: row.author_id,
              displayName: row.author_displayName,
              profileImage: row.author_profileImage,
            },
            goal: row.goalId
              ? {
                  id: row.developmentGoalId,
                  title: row.goalTitle,
                  description: row.goalDescription,
                }
              : null
          };
        });

        // Return the notes
        return res.json({
          success: true,
          data: notes,
        });
      } catch (error) {
        console.error("Error fetching session notes:", error);
        return res.status(500).json({
          success: false,
          message: "Failed to fetch session notes",
          error: (error as Error).message,
        });
      }
    },
  );

  // Create a new note for a coaching session
  app.post(
    "/api/coaching-sessions/:sessionId/notes",
    async (req: Request, res: Response) => {
      try {
        const { sessionId } = req.params;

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
            JSON.stringify(validationResult.error.errors),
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
        const sessionIdNum = parseInt(sessionId, 10);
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

        // Get the coaching session to find the coach and user IDs
        const sessionResult = await db.execute(sql`
        SELECT 
          coach_id as "coachId", 
          user_id as "userId"
        FROM coaching_sessions
        WHERE id = ${sessionIdNum}
        LIMIT 1
      `);

        // Set action_assignee to both coach and user IDs if this is an action item
        let actionAssignee = null;
        if (
          sessionResult.rows.length > 0 &&
          (isAction || noteType === "action_item")
        ) {
          const { coachId, userId } = sessionResult.rows[0];
          actionAssignee = JSON.stringify([coachId, userId]);
        }

        // Insert the note using raw SQL with only columns that exist in DB
        // If it's an action, set note_type to 'action_item'
        const finalNoteType = isAction ? "action_item" : noteType || "note";

        const result = await db.execute(sql`
        INSERT INTO session_notes (
          goal_id,
          session_id, 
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
          created_at
        ) VALUES (
          ${goalId},
          ${sessionIdNum}, 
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
          NOW()
        ) 
        RETURNING 
          id, 
          goal_id as "goalId",
          session_id as "sessionId", 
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

  // // Update a note (e.g., toggle action completion status)
  // app.patch(
  //   "/api/coaching-sessions/:sessionId/notes/:noteId",
  //   async (req: Request, res: Response) => {
  //     try {
  //       const { sessionId, noteId } = req.params;

  //       // @ts-ignore - User is added by authentication middleware
  //       if (!req.user) {
  //         return res
  //           .status(401)
  //           .json({ success: false, message: "Unauthorized" });
  //       }

  //       // Get the note to check ownership using raw SQL
  //       const noteResult = await db.execute(sql`
  //       SELECT 
  //         session_notes.id,
  //         session_notes.author_id AS "authorId",
  //         cs.coach_id AS "coachId"
  //       FROM session_notes
  //       LEFT JOIN coaching_sessions cs ON cs.id = session_notes.session_id
  //       WHERE session_notes.id = ${parseInt(noteId, 10)}
  //       LIMIT 1
  //     `);

  //       if (noteResult.rows.length === 0) {
  //         return res.status(404).json({
  //           success: false,
  //           message: "Note not found",
  //         });
  //       }

  //       const note = noteResult.rows[0];

  //       // Only allow updates if user is the author or an admin
  //       // @ts-ignore - User is added by authentication middleware
  //       if (
  //         note?.coachId !== req.user.id &&
  //         note.authorId !== req.user.id &&
  //         !req.user.isAdmin
  //       ) {
  //         return res.status(403).json({
  //           success: false,
  //           message: "You don't have permission to update this note",
  //         });
  //       }

  //       // Extract fields to update from request body - including all available fields
  //       const {
  //         noteType,
  //         content,
  //         isPrivate,
  //         isAction,
  //         actionDueDate,
  //         resourceLink,
  //         actionAssignee,
  //         actionCompleted,
  //         progressStage,
  //         sessionStructure,
  //       } = req.body;
  //       const goalId = req.body.goalId || null;
  //       // Build the SET clause for the SQL dynamically based on what fields are provided
  //       let setClauses = [];
  //       let params = [];
  //       let index = 1;
  //       if (goalId !== undefined) {
  //         setClauses.push(`goal_id = $${index}`);
  //         params.push(goalId);
  //         index++;
  //       }
  //       if (content !== undefined) {
  //         setClauses.push(`content = $${index}`);
  //         params.push(content);
  //         index++;
  //       }

  //       if (noteType !== undefined) {
  //         setClauses.push(`note_type = $${index}`);
  //         params.push(noteType);
  //         index++;
  //       }

  //       if (isPrivate !== undefined) {
  //         setClauses.push(`is_private = $${index}`);
  //         params.push(isPrivate);
  //         index++;
  //       }

  //       // Handle action flag
  //       if (isAction !== undefined) {
  //         // Only update note_type to match action status
  //         // setClauses.push(`note_type = ${index}`);
  //         // params.push(isAction ? "action_item" : "note");
  //         // index++;

  //         // Also update note_type to match action status
  //         setClauses.push(`note_type = $${index}`);
  //         params.push(isAction ? "action_item" : "note");
  //         index++;
  //       }

  //       // Handle the new fields
  //       if (actionDueDate !== undefined) {
  //         setClauses.push(`action_due_date = $${index}`);
  //         params.push(actionDueDate ? new Date(actionDueDate) : null);
  //         index++;
  //       }

  //       // Removed action_start_date and action_end_date fields

  //       if (resourceLink !== undefined) {
  //         setClauses.push(`resource_link = $${index}`);
  //         params.push(resourceLink);
  //         index++;
  //       }

  //       if (actionAssignee !== undefined) {
  //         setClauses.push(`action_assignee = $${index}`);
  //         params.push(actionAssignee);
  //         index++;
  //       }

  //       if (actionCompleted !== undefined) {
  //         setClauses.push(`action_completed = $${index}`);
  //         params.push(actionCompleted);
  //         index++;
  //       }

  //       if (progressStage !== undefined) {
  //         setClauses.push(`progress_stage = $${index}`);
  //         params.push(progressStage);
  //         index++;
  //       }

  //       if (sessionStructure !== undefined) {
  //         setClauses.push(`session_structure = $${index}`);
  //         params.push(JSON.stringify(sessionStructure));
  //         index++;
  //       }

  //       // If no fields to update were provided, return an error
  //       if (setClauses.length === 0) {
  //         return res.status(400).json({
  //           success: false,
  //           message: "No fields to update were provided",
  //         });
  //       }

  //       // Update the note using raw SQL with prepared parameters
  //       const setClauseString = setClauses.join(", ");
  //       const query = `
  //       UPDATE session_notes
  //       SET ${setClauseString}, updated_at = NOW()
  //       WHERE id = $${index}
  //       RETURNING 
  //         id, 
  //         goal_id as "goalId", 
  //         session_id as "sessionId", 
  //         author_id as "authorId", 
  //         content,
  //         note_type as "noteType",
  //         progress_stage as "progressStage",
  //         timestamp, 
  //         is_private as "isPrivate",
  //         (CASE WHEN note_type = 'action_item' THEN true ELSE false END) as "isAction",
  //         action_due_date as "actionDueDate",
  //         resource_link as "resourceLink",
  //         action_assignee as "actionAssignee",
  //         action_completed as "actionCompleted",
  //         session_structure as "sessionStructure",
  //         created_at as "createdAt",
  //         updated_at as "updatedAt"
  //     `;

  //       params.push(parseInt(noteId, 10));

  //       // Use a different approach with db.execute and a raw SQL string
  //       const rawQuery = sql.raw(query);
  //       const result = await db.execute(rawQuery);
  //       const updatedNote = result.rows.length > 0 ? result.rows[0] : null;

  //       if (!updatedNote) {
  //         return res.status(500).json({
  //           success: false,
  //           message: "Failed to update note",
  //         });
  //       }

  //       return res.json({
  //         success: true,
  //         message: "Note updated successfully",
  //         data: updatedNote,
  //       });
  //     } catch (error) {
  //       console.error("Error updating session note:", error);
  //       return res.status(500).json({
  //         success: false,
  //         message: "Failed to update session note",
  //         error: (error as Error).message,
  //       });
  //     }
  //   },
  // );



  // Update a note (e.g., toggle action completion status)
  // Update a note (e.g., toggle action completion status)
  // Update a note (e.g., toggle action completion status)
  app.patch(
    "/api/coaching-sessions/:sessionId/notes/:noteId",
    async (req: Request, res: Response) => {
      try {
        const { sessionId, noteId } = req.params;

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
          WHERE session_notes.id = ${parseInt(noteId, 10)}
          LIMIT 1
        `);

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
          WHERE id = ${parseInt(noteId, 10)}
          RETURNING 
            id, 
            goal_id as "goalId", 
            session_id as "sessionId", 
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
  app.delete(
    "/api/coaching-sessions/:sessionId/notes/:noteId",
    async (req: Request, res: Response) => {
      try {
        const { sessionId, noteId } = req.params;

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
          WHERE session_notes.id = ${parseInt(noteId, 10)}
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
        WHERE id = ${parseInt(noteId, 10)}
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

  // Get all notes for a coach (direct endpoint for new Notes and Actions pages)
  app.get("/api/direct-notes", async (req: Request, res: Response) => {
    console.log("=== SESSION-NOTES-ROUTES DIRECT NOTES ENDPOINT CALLED ===");
    try {
      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        console.log("No user found in request");
        return res
          .status(401)
          .json({ success: false, message: "Unauthorized" });
      }
      
      console.log(`User found: ${req.user.id} (${req.user.username}), userType: ${req.user.userType}`);

      // Get all notes for sessions where this user is either the coach or the learner
      console.log('Executing query to find notes for user:', req.user.id);
      const result = await db.execute(sql`
        SELECT 
          sn.id,
          sn.goal_id as "goalId",
          sn.session_id as "sessionId",
          sn.author_id as "authorId",
          sn.learner_id as "learnerId",
          sn.content,
          sn.note_type as "noteType",
          sn.progress_stage as "progressStage",
          sn.timestamp,
          sn.is_private as "isPrivate",
          CASE WHEN sn.note_type = 'action_item' THEN true ELSE false END as "isAction",
          sn.action_due_date as "actionDueDate",
          sn.resource_link as "resourceLink",
          sn.action_assignee as "actionAssignee",
          sn.action_completed as "actionCompleted",
          sn.session_structure as "sessionStructure",
          sn.created_at as "createdAt",
          sn.updated_at as "updatedAt",
          sn.template_id as "templateId",
          sn.template_data as "templateData",
          u.id as "author_id",
          u.display_name as "author_displayName",
          u.profile_image as "author_profileImage",
          learner.id as "learner_id",
          learner.display_name as "learner_displayName",
          learner.email as "learner_email",
          learner.profile_image as "learner_profileImage",
          g.id as "developmentGoalId",
          g.title as "goalTitle",
          g.description as "goalDescription",
          cs.topic as "sessionTopic",
          cs.scheduled_at as "sessionScheduledAt"
        FROM session_notes sn
        LEFT JOIN users u ON sn.author_id = u.id
        LEFT JOIN users learner ON sn.learner_id = learner.id
        LEFT JOIN development_goals g ON sn.goal_id = g.id
        LEFT JOIN coaching_sessions cs ON sn.session_id = cs.id
        LEFT JOIN coaches c ON cs.coach_id = c.id
        WHERE (c.user_id = ${req.user.id} OR cs.user_id = ${req.user.id} OR sn.learner_id = ${req.user.id} OR sn.author_id = ${req.user.id})
        ORDER BY sn.created_at DESC
      `);

      console.log(`Query result for user ${req.user.id}:`, result.rows.length, 'rows found');
      if (result.rows.length > 0) {
        console.log('First few rows:', result.rows.slice(0, 3));
      }

      // Format notes with proper structure
      const notes = result.rows.map((row) => {
        // Determine if it's an action based on noteType
        const isAction = row.noteType === "action_item" || row.isAction;

        return {
          id: row.id,
          goalId: row.goalId,
          sessionId: row.sessionId,
          authorId: row.authorId,
          learnerId: row.learnerId,
          content: row.content,
          noteType: row.noteType || "note",
          progressStage: row.progressStage || 1,
          timestamp: row.timestamp,
          isPrivate: row.isPrivate,
          isAction: isAction,
          actionDueDate: row.actionDueDate,
          resourceLink: row.resourceLink,
          actionAssignee: row.actionAssignee,
          actionCompleted: row.actionCompleted || false,
          sessionStructure: row.sessionStructure,
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
          templateId: row.templateId,
          templateData: row.templateData,
          author: {
            id: row.author_id,
            displayName: row.author_displayName,
            profileImage: row.author_profileImage,
          },
          learner: row.learner_id ? {
            id: row.learner_id,
            displayName: row.learner_displayName,
            email: row.learner_email,
            profileImage: row.learner_profileImage,
          } : null,
          goal: row.goalId
            ? {
                id: row.developmentGoalId,
                title: row.goalTitle,
                description: row.goalDescription,
              }
            : null,
          session: row.sessionId
            ? {
                id: row.sessionId,
                topic: row.sessionTopic,
                scheduledAt: row.sessionScheduledAt,
              }
            : null,
        };
      });

      return res.json({
        success: true,
        data: notes,
      });
    } catch (error) {
      console.error("Error fetching direct notes:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch notes",
        error: (error as Error).message,
      });
    }
  });
}
