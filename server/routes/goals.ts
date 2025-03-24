import { Router, Request, Response } from "express";
import { storage } from "../storage";
import { userGoals, insertUserGoalSchema } from "../../shared/schema";
import { db } from "../db";
import { eq, desc } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";
import { ZodError } from "zod";

// Extend Request type to include user property
declare module "express-serve-static-core" {
  interface Request {
    user: {
      id: number;
      username: string;
      [key: string]: any;
    };
  }
}

export const goalsRouter = Router();

// Apply authentication middleware to all routes
goalsRouter.use(requireAuth);

// Get all goals for current user
goalsRouter.get('/', async (req: Request, res: Response) => {
  try {
    const goals = await db.query.userGoals.findMany({
      where: eq(userGoals.userId, req.user.id),
      orderBy: (goals) => [desc(goals.createdAt)],
      with: {
        learningPath: true // Include related learning path data
      }
    });
    
    res.json({
      success: true,
      data: goals
    });
  } catch (error) {
    console.error("Error fetching user goals:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch user goals"
    });
  }
});

// Get a specific goal by ID
goalsRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const goalId = parseInt(req.params.id);
    if (isNaN(goalId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid goal ID"
      });
    }

    const goal = await db.query.userGoals.findFirst({
      where: (goals) => {
        return eq(goals.id, goalId) && eq(goals.userId, req.user.id);
      },
      with: {
        learningPath: true // Include related learning path data
      }
    });

    if (!goal) {
      return res.status(404).json({
        success: false,
        message: "Goal not found"
      });
    }

    res.json({
      success: true,
      data: goal
    });
  } catch (error) {
    console.error("Error fetching goal details:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch goal details"
    });
  }
});

// Create a new goal
goalsRouter.post('/', async (req: Request, res: Response) => {
  try {
    const validatedData = insertUserGoalSchema.parse({
      ...req.body,
      userId: req.user.id
    });

    const goal = await db.insert(userGoals).values(validatedData).returning();

    res.status(201).json({
      success: true,
      data: goal[0],
      message: "Goal created successfully"
    });
  } catch (error) {
    console.error("Error creating goal:", error);
    if (error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: error.errors
      });
    }
    res.status(500).json({
      success: false,
      message: "Failed to create goal"
    });
  }
});

// Update an existing goal
goalsRouter.patch('/:id', async (req: Request, res: Response) => {
  try {
    const goalId = parseInt(req.params.id);
    if (isNaN(goalId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid goal ID"
      });
    }

    // First check if the goal exists and belongs to the user
    const existingGoal = await db.query.userGoals.findFirst({
      where: (goals) => {
        return eq(goals.id, goalId) && eq(goals.userId, req.user.id);
      }
    });

    if (!existingGoal) {
      return res.status(404).json({
        success: false,
        message: "Goal not found or does not belong to the user"
      });
    }

    // Update goal
    const updatedGoal = await db
      .update(userGoals)
      .set({
        ...req.body,
        updatedAt: new Date()
      })
      .where(eq(userGoals.id, goalId))
      .returning();

    res.json({
      success: true,
      data: updatedGoal[0],
      message: "Goal updated successfully"
    });
  } catch (error) {
    console.error("Error updating goal:", error);
    if (error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: error.errors
      });
    }
    res.status(500).json({
      success: false,
      message: "Failed to update goal"
    });
  }
});

// Delete a goal
goalsRouter.delete('/:id', async (req: Request, res: Response) => {
  try {
    const goalId = parseInt(req.params.id);
    if (isNaN(goalId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid goal ID"
      });
    }

    // Check if the goal exists and belongs to the user
    const existingGoal = await db.query.userGoals.findFirst({
      where: (goals) => {
        return eq(goals.id, goalId) && eq(goals.userId, req.user.id);
      }
    });

    if (!existingGoal) {
      return res.status(404).json({
        success: false,
        message: "Goal not found or does not belong to the user"
      });
    }

    // Delete the goal
    await db.delete(userGoals).where(eq(userGoals.id, goalId));

    res.json({
      success: true,
      message: "Goal deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting goal:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete goal"
    });
  }
});