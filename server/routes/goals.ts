import { Router, Request, Response } from "express";
import { db } from "../db";
import { storage } from "../storage";
import { userGoals } from "@shared/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireAuth } from "../middleware/auth";

export const goalsRouter = Router();

// Goal validation schema
const goalSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  status: z.enum(["not_started", "in_progress", "completed", "deferred"]).default("not_started"),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  startDate: z.string().optional().nullable(),
  targetDate: z.string().optional().nullable(),
  learningPathId: z.number().optional().nullable(),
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

    const goals = await db.query.userGoals.findMany({
      where: eq(userGoals.userId, userId),
      orderBy: (goals, { desc }) => [desc(goals.createdAt)]
    });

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

    const goal = await db.query.userGoals.findFirst({
      where: (goals, { and, eq }) => and(
        eq(goals.id, goalId),
        eq(goals.userId, userId)
      )
    });

    if (!goal) {
      return res.status(404).json({
        success: false,
        message: "Goal not found"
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

    // Convert date strings to Date objects if they exist
    const goalData = {
      ...validatedData.data,
      userId,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Create the goal
    const [goal] = await db.insert(userGoals).values(goalData).returning();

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

    // Check if goal exists and belongs to user
    const existingGoal = await db.query.userGoals.findFirst({
      where: (goals, { and, eq }) => and(
        eq(goals.id, goalId),
        eq(goals.userId, userId)
      )
    });

    if (!existingGoal) {
      return res.status(404).json({
        success: false,
        message: "Goal not found"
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
    const [updatedGoal] = await db
      .update(userGoals)
      .set({
        ...validatedData.data,
        updatedAt: new Date()
      })
      .where(eq(userGoals.id, goalId))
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

    // Check if goal exists and belongs to user
    const existingGoal = await db.query.userGoals.findFirst({
      where: (goals, { and, eq }) => and(
        eq(goals.id, goalId),
        eq(goals.userId, userId)
      )
    });

    if (!existingGoal) {
      return res.status(404).json({
        success: false,
        message: "Goal not found"
      });
    }

    // Delete the goal
    await db
      .delete(userGoals)
      .where(eq(userGoals.id, goalId));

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

    const goals = await db.query.userGoals.findMany({
      where: (goals, { and, eq }) => and(
        eq(goals.userId, userId),
        eq(goals.learningPathId, learningPathId)
      ),
      orderBy: (goals, { desc }) => [desc(goals.createdAt)]
    });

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