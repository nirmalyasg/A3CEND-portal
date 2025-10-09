import { Router, Request, Response } from "express";
import { db } from "../db";
import { storage } from "../storage";
import { developmentGoals, developmentPlans } from "@shared/schema";
import { eq, and, sql } from "drizzle-orm";
import { z } from "zod";
import { requireAuth } from "../middleware/auth";

export const goalsRouter = Router();

// Goal validation schema
const goalSchema = z.object({
  title: z.string().min(1, "Title is required"),
  planId: z.number(), // Required - must be linked to a development plan
  description: z.string().optional(),
  status: z.enum(["not_started", "in_progress", "completed"]).default("not_started"),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  startDate: z.string().optional().nullable(),
  targetDate: z.string().optional().nullable(),
  learningPathId: z.number().optional().nullable(),
  skillId: z.number().optional().nullable(),
  competencyId: z.number().optional().nullable(),
  specific: z.string().optional().nullable(),
  measurable: z.string().optional().nullable(),
  achievable: z.string().optional().nullable(),
  relevant: z.string().optional().nullable(),
  timeBound: z.string().optional().nullable(),
  progress: z.number().min(0).max(100).default(0),
  metrics: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

// Get all goals for the current user
goalsRouter.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }

    // Try to get goals from both sources
    try {
      // First try from development plans (legacy)
      const userPlans = await db.query.developmentPlans.findMany({
        where: eq(developmentPlans.userId, userId),
        with: {
          goals: {
            orderBy: (goals, { desc }) => [desc(goals.createdAt)]
          }
        }
      });

      // Extract all goals from all plans
      let goals = userPlans.flatMap(plan => plan.goals);
      
      // Then try to get standalone goals from user_goals table
      try {
        const userGoalsResult = await db.execute(sql`
          SELECT * FROM user_goals 
          WHERE user_id = ${userId}
          ORDER BY created_at DESC
        `);
        
        // Combine both sources of goals
        if (userGoalsResult.rows.length > 0) {
          // Transform standalone goals to match the expected structure
          const standaloneGoals = userGoalsResult.rows.map(row => {
            return {
              id: row.id,
              title: row.title,
              // Map database field names to the names expected in the frontend
              specific: row.specific_objective,
              measurable: row.measurable_outcome,
              achievable: row.achievable_steps,
              relevant: row.relevance_explanation,
              isLinkedToCoachingSessions: row.is_linked_to_coaching_sessions,
              createdAt: row.created_at,
              updatedAt: row.updated_at,
              userId: row.user_id,
              // Include a flag to identify this is from the standalone table
              isStandaloneGoal: true
            };
          });
          
          goals = [...goals, ...standaloneGoals];
        }
      } catch (userGoalsError) {
        console.error("Error fetching from user_goals table:", userGoalsError);
        // Continue with just the development plan goals
      }

      return res.status(200).json({
        success: true,
        data: goals
      });
    } catch (error) {
      // If both approaches fail, try just the standalone table as a fallback
      console.error("Error fetching from both tables, trying just user_goals:", error);
      
      const result = await db.execute(sql`
        SELECT * FROM user_goals 
        WHERE user_id = ${userId}
        ORDER BY created_at DESC
      `);
      
      const goals = result.rows.map(row => {
        return {
          id: row.id,
          title: row.title,
          specific: row.specific_objective,
          measurable: row.measurable_outcome,
          achievable: row.achievable_steps,
          relevant: row.relevance_explanation,
          isLinkedToCoachingSessions: row.is_linked_to_coaching_sessions,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          userId: row.user_id,
          isStandaloneGoal: true
        };
      });
      
      return res.status(200).json({
        success: true,
        data: goals
      });
    }
  } catch (error) {
    console.error("Error fetching goals:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch goals",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get a single goal by ID
goalsRouter.get("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const goalId = parseInt(req.params.id);
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }

    if (isNaN(goalId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid goal ID"
      });
    }

    try {
      // First try fetching from development goals
      try {
        // Get the development goal directly
        const goal = await db.query.developmentGoals.findFirst({
          where: eq(developmentGoals.id, goalId),
          with: {
            plan: true
          }
        });
    
        // Check if the goal exists
        if (!goal) {
          throw new Error("Goal not found in developmentGoals table");
        }
        
        // Now check if this goal belongs to the user through its plan
        const plan = await db.query.developmentPlans.findFirst({
          where: and(
            eq(developmentPlans.id, goal.planId),
            eq(developmentPlans.userId, userId)
          )
        });
        
        if (!plan) {
          return res.status(404).json({
            success: false,
            message: "Goal not found or unauthorized"
          });
        }
    
        return res.status(200).json({
          success: true,
          data: goal
        });
      } catch (error) {
        console.error("Error fetching from developmentGoals table:", error);
        // Continue to try user_goals table
      }
      
      // Try fetching from user_goals table
      const result = await db.execute(sql`
        SELECT * FROM user_goals 
        WHERE id = ${goalId} AND user_id = ${userId}
      `);
      
      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Goal not found or unauthorized"
        });
      }
      
      // Format the goal to match expected structure
      const row = result.rows[0];
      const goal = {
        id: row.id,
        title: row.title,
        // Map database field names to the names expected in the frontend
        specific: row.specific_objective,
        measurable: row.measurable_outcome,
        achievable: row.achievable_steps,
        relevant: row.relevance_explanation,
        isLinkedToCoachingSessions: row.is_linked_to_coaching_sessions,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        userId: row.user_id,
        // Include a flag to identify this is from the standalone table
        isStandaloneGoal: true
      };
      
      return res.status(200).json({
        success: true,
        data: goal
      });
    } catch (error) {
      console.error("Error fetching goal:", error);
      return res.status(404).json({
        success: false,
        message: "Goal not found"
      });
    }
  } catch (error) {
    console.error("Error fetching goal:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch goal",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Create a new goal
goalsRouter.post("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }

    // Validate request body
    const validatedData = goalSchema.safeParse(req.body);
    
    if (!validatedData.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid goal data",
        errors: validatedData.error.format()
      });
    }

    // Make sure a plan ID is provided
    if (!validatedData.data.planId) {
      return res.status(400).json({
        success: false,
        message: "A development plan ID is required"
      });
    }

    // Verify the plan belongs to the user
    const plan = await db.query.developmentPlans.findFirst({
      where: and(
        eq(developmentPlans.id, validatedData.data.planId),
        eq(developmentPlans.userId, userId)
      )
    });

    if (!plan) {
      return res.status(404).json({
        success: false,
        message: "Development plan not found or unauthorized"
      });
    }

    // Create the goal
    const goalData = validatedData.data;
    
    // Try to insert into developmentGoals table first
    try {
      // For Drizzle schema
      const [goal] = await db.insert(developmentGoals).values({
        title: goalData.title,
        planId: goalData.planId,
        description: goalData.description,
        status: goalData.status,
        priority: goalData.priority,
        progress: goalData.progress,
        startDate: goalData.startDate ? new Date(goalData.startDate) : null,
        targetDate: goalData.targetDate ? new Date(goalData.targetDate) : null,
        learningPathId: goalData.learningPathId,
        relatedSkill: goalData.skillId?.toString(), // Convert to string since DB stores as text
        relatedCompetency: goalData.competencyId?.toString(), // Convert to string since DB stores as text
        // SMART objectives fields
        specific: goalData.specific,
        measurable: goalData.measurable,
        achievable: goalData.achievable,
        relevant: goalData.relevant,
        timeBound: goalData.timeBound,
        createdAt: new Date(),
        updatedAt: new Date()
      }).returning();
      
      // ACTIVITY TRACKING: Track goal creation
      try {
        const activityData = {
          userId: userId,
          activityType: 'goal_create',
          description: `Created development goal: ${goal.title}`,
          metadata: {
            goalId: goal.id,
            goalTitle: goal.title,
            planId: goal.planId,
            planTitle: plan.title,
            priority: goal.priority,
            status: goal.status,
            targetDate: goal.targetDate,
            skillId: goalData.skillId,
            competencyId: goalData.competencyId
          },
          duration: 0,
          sourceSystem: 'development_goal'
        };
        
        const createdActivity = await storage.createUserActivity(activityData);
        await storage.addToAIProcessingQueue(userId, createdActivity.id);
        
        console.log(`[Activity Tracking] Goal creation activity created for user ${userId}, goal ${goal.id}`);
      } catch (activityError) {
        console.error("[Activity Tracking] Error creating goal creation activity:", activityError);
      }
      
      return res.status(201).json({
        success: true,
        data: goal
      });
    } catch (error) {
      console.log("Error inserting into developmentGoals, trying user_goals table:", error);
      
      // If that fails, try the standalone user_goals table
      const result = await db.execute(sql`
        INSERT INTO user_goals (
          user_id, 
          title, 
          specific_objective, 
          measurable_outcome, 
          achievable_steps, 
          relevance_explanation, 
          is_linked_to_coaching_sessions
        ) 
        VALUES (
          ${userId}, 
          ${goalData.title}, 
          ${goalData.specific || null}, 
          ${goalData.measurable || null}, 
          ${goalData.achievable || null}, 
          ${goalData.relevant || null}, 
          ${false}
        )
        RETURNING *
      `);
      
      const goal = result.rows[0];
      
      // ACTIVITY TRACKING: Track goal creation (standalone table path)
      try {
        const activityData = {
          userId: userId,
          activityType: 'goal_create',
          description: `Created development goal: ${goal.title}`,
          metadata: {
            goalId: goal.id,
            goalTitle: goal.title,
            isStandaloneGoal: true
          },
          duration: 0,
          sourceSystem: 'development_goal'
        };
        
        const createdActivity = await storage.createUserActivity(activityData);
        await storage.addToAIProcessingQueue(userId, createdActivity.id);
        
        console.log(`[Activity Tracking] Goal creation activity created for user ${userId}, goal ${goal.id} (standalone)`);
      } catch (activityError) {
        console.error("[Activity Tracking] Error creating goal creation activity:", activityError);
      }
      
      return res.status(201).json({
        success: true,
        data: goal
      });
    }
  } catch (error) {
    console.error("Error creating goal:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create goal",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Update a goal
goalsRouter.patch("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const goalId = parseInt(req.params.id);
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }

    if (isNaN(goalId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid goal ID"
      });
    }

    // Try to verify if this is a goal in the developmentGoals table first
    try {
      // Get the goal first
      const existingGoal = await db.query.developmentGoals.findFirst({
        where: eq(developmentGoals.id, goalId),
        with: {
          plan: true
        }
      });
  
      if (!existingGoal) {
        // Not found in developmentGoals, will try user_goals next
        throw new Error("Goal not found in developmentGoals table");
      }
  
      // Verify the plan belongs to the user
      const userOwnsGoal = await db.query.developmentPlans.findFirst({
        where: and(
          eq(developmentPlans.id, existingGoal.planId),
          eq(developmentPlans.userId, userId)
        )
      });
  
      if (!userOwnsGoal) {
        return res.status(403).json({
          success: false,
          message: "Unauthorized to modify this goal"
        });
      }
    } catch (error) {
      // Check if this is a goal in the user_goals table
      const result = await db.execute(sql`
        SELECT * FROM user_goals 
        WHERE id = ${goalId} AND user_id = ${userId}
      `);
      
      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Goal not found"
        });
      }
      
      // Goal exists in user_goals table and belongs to the user
      // We'll continue with the update
    }

    // Validate request body
    const validatedData = goalSchema.partial().safeParse(req.body);
    
    if (!validatedData.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid goal data",
        errors: validatedData.error.format()
      });
    }

    // Update the goal
    const goalData = validatedData.data;
    
    // Try to update in developmentGoals table first
    try {
      const updateData: any = { updatedAt: new Date() };
      
      // Only add fields that were provided in the request
      if (goalData.title !== undefined) updateData.title = goalData.title;
      if (goalData.description !== undefined) updateData.description = goalData.description;
      if (goalData.status !== undefined) updateData.status = goalData.status;
      if (goalData.priority !== undefined) updateData.priority = goalData.priority;
      if (goalData.progress !== undefined) updateData.progress = goalData.progress;
      if (goalData.startDate !== undefined) updateData.startDate = goalData.startDate ? new Date(goalData.startDate) : null;
      if (goalData.targetDate !== undefined) updateData.targetDate = goalData.targetDate ? new Date(goalData.targetDate) : null;
      if (goalData.learningPathId !== undefined) updateData.learningPathId = goalData.learningPathId;
      if (goalData.skillId !== undefined) updateData.relatedSkill = goalData.skillId?.toString();
      if (goalData.competencyId !== undefined) updateData.relatedCompetency = goalData.competencyId?.toString();
      // SMART objectives fields
      if (goalData.specific !== undefined) updateData.specific = goalData.specific;
      if (goalData.measurable !== undefined) updateData.measurable = goalData.measurable;
      if (goalData.achievable !== undefined) updateData.achievable = goalData.achievable;
      if (goalData.relevant !== undefined) updateData.relevant = goalData.relevant;
      if (goalData.timeBound !== undefined) updateData.timeBound = goalData.timeBound;
      if (goalData.metrics !== undefined) updateData.metrics = goalData.metrics;
      if (goalData.notes !== undefined) updateData.notes = goalData.notes;
      
      const [updatedGoal] = await db
        .update(developmentGoals)
        .set(updateData)
        .where(eq(developmentGoals.id, goalId))
        .returning();
        
      return res.status(200).json({
        success: true,
        data: updatedGoal
      });
    } catch (error) {
      console.log("Error updating developmentGoals, trying user_goals table:", error);
      
      // If that fails, try the standalone user_goals table
      try {
        // Map SMART goal fields from request to DB column names 
        const result = await db.execute(sql`
          UPDATE user_goals SET
            title = COALESCE(${goalData.title}, title),
            specific_objective = COALESCE(${goalData.specific}, specific_objective),
            measurable_outcome = COALESCE(${goalData.measurable}, measurable_outcome),
            achievable_steps = COALESCE(${goalData.achievable}, achievable_steps),
            relevance_explanation = COALESCE(${goalData.relevant}, relevance_explanation),
            is_linked_to_coaching_sessions = COALESCE(${goalData.isLinkedToCoachingSessions !== undefined ? goalData.isLinkedToCoachingSessions : false}, is_linked_to_coaching_sessions),
            updated_at = NOW()
          WHERE id = ${goalId} AND user_id = ${userId}
          RETURNING *
        `);
        
        // Return the updated goal
        if (result.rows.length > 0) {
          return res.status(200).json({
            success: true,
            data: result.rows[0]
          });
        } else {
          return res.status(404).json({
            success: false,
            message: "Goal not found or not authorized to update"
          });
        }
      } catch (updateError) {
        console.error("Error updating goal in user_goals table:", updateError);
        throw updateError; // Let the outer catch handle it
      }
    }
  } catch (error) {
    console.error("Error updating goal:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update goal",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Delete a goal
goalsRouter.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const goalId = parseInt(req.params.id);
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }

    if (isNaN(goalId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid goal ID"
      });
    }

    // Try to verify if this is a goal in the developmentGoals table first
    try {
      // Get the goal first
      const existingGoal = await db.query.developmentGoals.findFirst({
        where: eq(developmentGoals.id, goalId),
        with: {
          plan: true
        }
      });
  
      if (!existingGoal) {
        // Not found in developmentGoals, will try user_goals next
        throw new Error("Goal not found in developmentGoals table");
      }
  
      // Verify the plan belongs to the user
      const userOwnsGoal = await db.query.developmentPlans.findFirst({
        where: and(
          eq(developmentPlans.id, existingGoal.planId),
          eq(developmentPlans.userId, userId)
        )
      });
  
      if (!userOwnsGoal) {
        return res.status(403).json({
          success: false,
          message: "Unauthorized to delete this goal"
        });
      }
    } catch (error) {
      // Check if this is a goal in the user_goals table
      const result = await db.execute(sql`
        SELECT * FROM user_goals 
        WHERE id = ${goalId} AND user_id = ${userId}
      `);
      
      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Goal not found"
        });
      }
      
      // Goal exists in user_goals table and belongs to the user
      // We'll continue with the delete operation
    }

    // Try to delete from developmentGoals table first
    try {
      await db
        .delete(developmentGoals)
        .where(eq(developmentGoals.id, goalId));
  
      return res.status(200).json({
        success: true,
        message: "Goal deleted successfully"
      });
    } catch (error) {
      console.log("Error deleting from developmentGoals, trying user_goals table:", error);
      
      // If that fails, try the standalone user_goals table
      try {
        const result = await db.execute(sql`
          DELETE FROM user_goals 
          WHERE id = ${goalId} AND user_id = ${userId}
          RETURNING id
        `);
        
        if (result.rows.length > 0) {
          return res.status(200).json({
            success: true,
            message: "Goal deleted successfully"
          });
        } else {
          return res.status(404).json({
            success: false,
            message: "Goal not found or not authorized to delete"
          });
        }
      } catch (deleteError) {
        console.error("Error deleting goal from user_goals table:", deleteError);
        throw deleteError; // Let the outer catch handle it
      }
    }
  } catch (error) {
    console.error("Error deleting goal:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete goal",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get all goals related to a learning path
goalsRouter.get("/learning-path/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const learningPathId = parseInt(req.params.id);
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }

    if (isNaN(learningPathId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid learning path ID"
      });
    }

    // First get all development plans for this user
    const userPlans = await db.query.developmentPlans.findMany({
      where: eq(developmentPlans.userId, userId),
      with: {
        goals: {
          where: eq(developmentGoals.learningPathId, learningPathId),
          orderBy: (goals, { desc }) => [desc(goals.createdAt)]
        }
      }
    });

    // Extract all goals related to this learning path from all plans
    const goals = userPlans.flatMap(plan => plan.goals);

    return res.status(200).json({
      success: true,
      data: goals
    });
  } catch (error) {
    console.error("Error fetching learning path goals:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch learning path goals",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});