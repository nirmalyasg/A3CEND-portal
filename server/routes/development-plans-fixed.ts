import express, { Request, Response } from 'express';
import { db } from '../db';
import { developmentPlans, developmentGoals, insertDevelopmentPlanSchema, insertDevelopmentGoalSchema } from '../../shared/schema';
import { eq, and, SQL } from 'drizzle-orm';
import { z } from 'zod';

// Helper function types
type PlanStatus = "draft" | "in_progress" | "completed";
type GoalStatus = "not_started" | "in_progress" | "completed";
type GoalPriority = "low" | "medium" | "high";

// Helper functions to validate and cast enum values
function validatePlanStatus(status: unknown): PlanStatus {
  if (status === "draft" || status === "in_progress" || status === "completed") {
    return status as PlanStatus;
  }
  return "draft"; // Default value
}

function validateGoalStatus(status: unknown): GoalStatus {
  if (status === "not_started" || status === "in_progress" || status === "completed") {
    return status as GoalStatus;
  }
  return "not_started"; // Default value
}

function validateGoalPriority(priority: unknown): GoalPriority {
  if (priority === "low" || priority === "medium" || priority === "high") {
    return priority as GoalPriority;
  }
  return "medium"; // Default value
}

// Helper function to validate array fields
function validateNumberArrayOrDefault(value: unknown): number[] {
  if (Array.isArray(value) && value.every(item => typeof item === 'number')) {
    return value as number[];
  }
  return [];
}

function validateStringArrayOrDefault(value: unknown): string[] {
  if (Array.isArray(value) && value.every(item => typeof item === 'string')) {
    return value as string[];
  }
  return [];
}

export const router = express.Router();

// Helper to check if user is authenticated
const isAuthenticated = (req: Request, res: Response, next: express.NextFunction) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ success: false, message: 'Not authenticated' });
};

// Get all development plans for the current user
router.get('/', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'User not authenticated' });
    }

    // Simplified query to avoid issues with column mismatch
    const plans = await db.select()
      .from(developmentPlans)
      .where(eq(developmentPlans.userId, userId));
    
    // Then get goals in a separate query
    const plansWithGoals = await Promise.all(
      plans.map(async (plan) => {
        const goals = await db.select()
          .from(developmentGoals)
          .where(eq(developmentGoals.planId, plan.id));
        return {
          ...plan,
          goals
        };
      })
    );

    res.json(plansWithGoals);
  } catch (error) {
    console.error('Error fetching development plans:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch development plans' });
  }
});

// Get a specific development plan by ID
router.get('/:id', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const planId = parseInt(req.params.id);

    if (!userId) {
      return res.status(401).json({ success: false, message: 'User not authenticated' });
    }

    if (isNaN(planId)) {
      return res.status(400).json({ success: false, message: 'Invalid plan ID' });
    }

    // Get plan details
    const plans = await db.select()
      .from(developmentPlans)
      .where(and(
        eq(developmentPlans.id, planId),
        eq(developmentPlans.userId, userId)
      ));
    
    if (plans.length === 0) {
      return res.status(404).json({ success: false, message: 'Development plan not found' });
    }

    const plan = plans[0];

    // Get associated goals
    const goals = await db.select()
      .from(developmentGoals)
      .where(eq(developmentGoals.planId, planId));

    // Combine plan with goals
    const planWithGoals = {
      ...plan,
      goals
    };

    res.json(planWithGoals);
  } catch (error) {
    console.error('Error fetching development plan:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch development plan' });
  }
});

// Create a new development plan
router.post('/', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'User not authenticated' });
    }

    // Extract and validate fields
    let { 
      status, 
      startDate, 
      targetCompletionDate, 
      learningPathIds, 
      focusAreas, 
      duration,
      ...otherBodyFields 
    } = req.body;
    
    // Validate fields with custom validators
    const validatedStatus = validatePlanStatus(status);
    const validatedLearningPathIds = validateNumberArrayOrDefault(learningPathIds);
    const validatedFocusAreas = validateStringArrayOrDefault(focusAreas);
    
    // Convert ISO string dates to Date objects for database
    const validatedData = insertDevelopmentPlanSchema.parse({
      ...otherBodyFields,
      status: validatedStatus,
      startDate: startDate ? new Date(startDate) : null,
      targetCompletionDate: targetCompletionDate ? new Date(targetCompletionDate) : null,
      learningPathIds: validatedLearningPathIds,
      focusAreas: validatedFocusAreas,
      duration: duration ? Number(duration) : null,
      userId
    });

    // Force to use the array format expected by Drizzle
    const result = await db.insert(developmentPlans).values([validatedData]).returning();
    res.status(201).json(result[0]);
  } catch (error) {
    console.error('Error creating development plan:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ success: false, message: 'Invalid data format', errors: error.errors });
    }
    res.status(500).json({ success: false, message: 'Failed to create development plan' });
  }
});

// Update a development plan
router.patch('/:id', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const planId = parseInt(req.params.id);

    if (!userId) {
      return res.status(401).json({ success: false, message: 'User not authenticated' });
    }

    if (isNaN(planId)) {
      return res.status(400).json({ success: false, message: 'Invalid plan ID' });
    }

    // Verify the plan belongs to the user
    const existingPlan = await db.query.developmentPlans.findFirst({
      where: and(
        eq(developmentPlans.id, planId),
        eq(developmentPlans.userId, userId)
      )
    });

    if (!existingPlan) {
      return res.status(404).json({ success: false, message: 'Development plan not found' });
    }

    // Remove any fields that shouldn't be updated
    const { 
      id, 
      userId: _, 
      createdAt, 
      startDate, 
      targetCompletionDate, 
      learningPathIds,
      focusAreas,
      duration,
      ...otherUpdateData 
    } = req.body;
    
    // Prepare update data with proper type conversions
    let updateData = { ...otherUpdateData };
    
    // Validate fields
    if (updateData.status) {
      updateData.status = validatePlanStatus(updateData.status);
    }
    
    if (learningPathIds !== undefined) {
      updateData.learningPathIds = validateNumberArrayOrDefault(learningPathIds);
    }
    
    if (focusAreas !== undefined) {
      updateData.focusAreas = validateStringArrayOrDefault(focusAreas);
    }
    
    if (duration !== undefined) {
      updateData.duration = duration ? Number(duration) : null;
    }
    
    // Convert date strings to Date objects
    if (startDate) {
      updateData.startDate = new Date(startDate);
    }
    
    if (targetCompletionDate) {
      updateData.targetCompletionDate = new Date(targetCompletionDate);
    }

    const validatedData = insertDevelopmentPlanSchema.partial().parse(updateData);

    await db.update(developmentPlans)
      .set({ ...validatedData, updatedAt: new Date() })
      .where(and(
        eq(developmentPlans.id, planId),
        eq(developmentPlans.userId, userId)
      ));

    // Get the updated plan 
    const plans = await db.select()
      .from(developmentPlans)
      .where(eq(developmentPlans.id, planId));
    
    const updatedPlan = plans[0];
    
    // Get associated goals
    const goals = await db.select()
      .from(developmentGoals)
      .where(eq(developmentGoals.planId, planId));
    
    // Combine plan with goals
    const planWithGoals = {
      ...updatedPlan,
      goals
    };

    res.json(planWithGoals);
  } catch (error) {
    console.error('Error updating development plan:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ success: false, message: 'Invalid data format', errors: error.errors });
    }
    res.status(500).json({ success: false, message: 'Failed to update development plan' });
  }
});

// Delete a development plan
router.delete('/:id', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const planId = parseInt(req.params.id);

    if (!userId) {
      return res.status(401).json({ success: false, message: 'User not authenticated' });
    }

    if (isNaN(planId)) {
      return res.status(400).json({ success: false, message: 'Invalid plan ID' });
    }

    // Verify the plan belongs to the user
    const existingPlan = await db.query.developmentPlans.findFirst({
      where: and(
        eq(developmentPlans.id, planId),
        eq(developmentPlans.userId, userId)
      )
    });

    if (!existingPlan) {
      return res.status(404).json({ success: false, message: 'Development plan not found' });
    }

    // Delete all associated goals first
    await db.delete(developmentGoals)
      .where(eq(developmentGoals.planId, planId));

    // Then delete the plan
    await db.delete(developmentPlans)
      .where(and(
        eq(developmentPlans.id, planId),
        eq(developmentPlans.userId, userId)
      ));

    res.json({ success: true, message: 'Development plan deleted successfully' });
  } catch (error) {
    console.error('Error deleting development plan:', error);
    res.status(500).json({ success: false, message: 'Failed to delete development plan' });
  }
});

// Create a new goal for a development plan
router.post('/:planId/goals', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const planId = parseInt(req.params.planId);

    if (!userId) {
      return res.status(401).json({ success: false, message: 'User not authenticated' });
    }

    if (isNaN(planId)) {
      return res.status(400).json({ success: false, message: 'Invalid plan ID' });
    }

    // Verify the plan belongs to the user
    const existingPlan = await db.query.developmentPlans.findFirst({
      where: and(
        eq(developmentPlans.id, planId),
        eq(developmentPlans.userId, userId)
      )
    });

    if (!existingPlan) {
      return res.status(404).json({ success: false, message: 'Development plan not found' });
    }

    // Extract and validate fields
    let { 
      status, 
      priority, 
      startDate, 
      targetCompletionDate, 
      completedDate, 
      learningPathId, 
      competencyId, 
      skillId, 
      specific,
      measurable,
      achievable,
      relevant,
      timeBound,
      ...otherBodyFields 
    } = req.body;
    
    // Handle nullable foreign key references
    const validatedData = insertDevelopmentGoalSchema.parse({
      ...otherBodyFields,
      status: validateGoalStatus(status),
      priority: validateGoalPriority(priority),
      startDate: startDate ? new Date(startDate) : null,
      targetCompletionDate: targetCompletionDate ? new Date(targetCompletionDate) : null,
      completedDate: completedDate ? new Date(completedDate) : null,
      // SMART objective fields
      specific: specific || null,
      measurable: measurable || null,
      achievable: achievable || null,
      relevant: relevant || null,
      timeBound: timeBound || null,
      planId,
      // Only include these foreign keys if they have valid values
      ...(learningPathId ? { learningPathId } : {}),
      ...(competencyId ? { competencyId } : {}),
      ...(skillId ? { skillId } : {})
    });

    // Force to use the array format expected by Drizzle
    const result = await db.insert(developmentGoals).values([validatedData]).returning();
    res.status(201).json(result[0]);
  } catch (error) {
    console.error('Error creating development goal:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ success: false, message: 'Invalid data format', errors: error.errors });
    }
    res.status(500).json({ success: false, message: 'Failed to create development goal' });
  }
});

// Update a goal
router.patch('/goals/:goalId', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const goalId = parseInt(req.params.goalId);

    if (!userId) {
      return res.status(401).json({ success: false, message: 'User not authenticated' });
    }

    if (isNaN(goalId)) {
      return res.status(400).json({ success: false, message: 'Invalid goal ID' });
    }

    // Verify the goal belongs to one of the user's plans
    const existingGoal = await db.query.developmentGoals.findFirst({
      where: eq(developmentGoals.id, goalId),
      with: {
        plan: true
      }
    });

    if (!existingGoal || existingGoal.plan.userId !== userId) {
      return res.status(404).json({ success: false, message: 'Goal not found' });
    }

    // Remove any fields that shouldn't be updated
    const { 
      id, 
      planId, 
      createdAt, 
      startDate, 
      targetCompletionDate, 
      completedDate, 
      learningPathId, 
      competencyId, 
      skillId, 
      specific,
      measurable,
      achievable,
      relevant,
      timeBound,
      ...otherUpdateData 
    } = req.body;
    
    // Prepare update data with proper type conversions
    let updateData = { ...otherUpdateData };
    
    // Validate status and priority fields if present
    if (updateData.status) {
      updateData.status = validateGoalStatus(updateData.status);
    }
    
    if (updateData.priority) {
      updateData.priority = validateGoalPriority(updateData.priority);
    }
    
    // Convert date strings to Date objects
    if (startDate) {
      updateData.startDate = new Date(startDate);
    }
    
    if (targetCompletionDate) {
      updateData.targetCompletionDate = new Date(targetCompletionDate);
    }
    
    if (completedDate) {
      updateData.completedDate = new Date(completedDate);
    }
    
    // Handle nullable foreign keys
    if (learningPathId !== undefined) {
      if (learningPathId) {
        updateData.learningPathId = learningPathId;
      } else {
        updateData.learningPathId = null;
      }
    }
    
    if (competencyId !== undefined) {
      if (competencyId) {
        updateData.competencyId = competencyId;
      } else {
        updateData.competencyId = null;
      }
    }
    
    if (skillId !== undefined) {
      if (skillId) {
        updateData.skillId = skillId;
      } else {
        updateData.skillId = null;
      }
    }
    
    // Handle SMART objective fields
    if (specific !== undefined) {
      updateData.specific = specific || null;
    }
    
    if (measurable !== undefined) {
      updateData.measurable = measurable || null;
    }
    
    if (achievable !== undefined) {
      updateData.achievable = achievable || null;
    }
    
    if (relevant !== undefined) {
      updateData.relevant = relevant || null;
    }
    
    if (timeBound !== undefined) {
      updateData.timeBound = timeBound || null;
    }

    const validatedData = insertDevelopmentGoalSchema.partial().parse(updateData);

    await db.update(developmentGoals)
      .set({ ...validatedData, updatedAt: new Date() })
      .where(eq(developmentGoals.id, goalId));

    const updatedGoal = await db.query.developmentGoals.findFirst({
      where: eq(developmentGoals.id, goalId)
    });

    res.json(updatedGoal);
  } catch (error) {
    console.error('Error updating development goal:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ success: false, message: 'Invalid data format', errors: error.errors });
    }
    res.status(500).json({ success: false, message: 'Failed to update development goal' });
  }
});

// Delete a goal
router.delete('/goals/:goalId', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const goalId = parseInt(req.params.goalId);

    if (!userId) {
      return res.status(401).json({ success: false, message: 'User not authenticated' });
    }

    if (isNaN(goalId)) {
      return res.status(400).json({ success: false, message: 'Invalid goal ID' });
    }

    // Verify the goal belongs to one of the user's plans
    const existingGoal = await db.query.developmentGoals.findFirst({
      where: eq(developmentGoals.id, goalId),
      with: {
        plan: true
      }
    });

    if (!existingGoal || existingGoal.plan.userId !== userId) {
      return res.status(404).json({ success: false, message: 'Goal not found' });
    }

    await db.delete(developmentGoals)
      .where(eq(developmentGoals.id, goalId));

    res.json({ success: true, message: 'Goal deleted successfully' });
  } catch (error) {
    console.error('Error deleting development goal:', error);
    res.status(500).json({ success: false, message: 'Failed to delete development goal' });
  }
});

export default router;