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

    // First get all development plans for this user
    const userPlans = await db.query.developmentPlans.findMany({
      where: eq(developmentPlans.userId, userId),
      with: {
        goals: {
          orderBy: (goals, { desc }) => [desc(goals.createdAt)]
        }
      }
    });

    // Extract all goals from all plans
    const goals = userPlans.flatMap(plan => plan.goals);

    return res.status(200).json({
      success: true,
      data: goals
    });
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

    // Get the development goal directly
    const goal = await db.query.developmentGoals.findFirst({
      where: eq(developmentGoals.id, goalId),
      with: {
        plan: true
      }
    });

    // Check if the goal exists
    if (!goal) {
      return res.status(404).json({
        success: false,
        message: "Goal not found"
      });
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

    return res.status(201).json({
      success: true,
      data: goal
    });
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

    // Get the goal first
    const existingGoal = await db.query.developmentGoals.findFirst({
      where: eq(developmentGoals.id, goalId),
      with: {
        plan: true
      }
    });

    if (!existingGoal) {
      return res.status(404).json({
        success: false,
        message: "Goal not found"
      });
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

    // Get the goal first
    const existingGoal = await db.query.developmentGoals.findFirst({
      where: eq(developmentGoals.id, goalId),
      with: {
        plan: true
      }
    });

    if (!existingGoal) {
      return res.status(404).json({
        success: false,
        message: "Goal not found"
      });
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

    // Delete the goal
    await db
      .delete(developmentGoals)
      .where(eq(developmentGoals.id, goalId));

    return res.status(200).json({
      success: true,
      message: "Goal deleted successfully"
    });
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