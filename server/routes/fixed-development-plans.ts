import express, { Request, Response } from 'express';
import { eq, and, sql } from 'drizzle-orm';
import { db } from '../db';
import { developmentPlans, developmentGoals } from '../../shared/schema';
import { createInsertSchema } from 'drizzle-zod';
import { z } from 'zod';

// Define insert schemas
const insertDevelopmentPlanSchema = createInsertSchema(developmentPlans);
const insertDevelopmentGoalSchema = createInsertSchema(developmentGoals);

// Define the types for status/priority validation
type PlanStatus = "draft" | "in_progress" | "completed";
type GoalStatus = "not_started" | "in_progress" | "completed";
type GoalPriority = "low" | "medium" | "high";

// Validation functions for statuses
function validatePlanStatus(status: unknown): PlanStatus {
  if (!status || typeof status !== 'string') return 'draft';

  const normalized = status.trim().toLowerCase();
  if (normalized === 'in_progress' || normalized === 'in-progress') return 'in_progress';
  if (normalized === 'completed') return 'completed';
  return 'draft';
}

function validateGoalStatus(status: unknown): GoalStatus {
  if (!status || typeof status !== 'string') return 'not_started';

  const normalized = status.trim().toLowerCase();
  if (normalized === 'in_progress' || normalized === 'in-progress') return 'in_progress';
  if (normalized === 'completed') return 'completed';
  return 'not_started';
}

function validateGoalPriority(priority: unknown): GoalPriority {
  if (!priority || typeof priority !== 'string') return 'medium';

  const normalized = priority.trim().toLowerCase();
  if (normalized === 'low') return 'low';
  if (normalized === 'high') return 'high';
  return 'medium';
}

// Helper function to validate array fields
function validateNumberArrayOrDefault(value: unknown): number[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.filter(item => typeof item === 'number' || !isNaN(Number(item)))
      .map(item => typeof item === 'number' ? item : Number(item));
  }
  return [];
}

function validateStringArrayOrDefault(value: unknown): string[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.filter(item => typeof item === 'string').map(String);
  }
  return [];
}

export const router = express.Router();

// Authentication middleware
const isAuthenticated = (req: Request, res: Response, next: express.NextFunction) => {
  if (req.isAuthenticated && req.isAuthenticated() && req.user) {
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
    
    // Then get goals in a separate query with explicit column selection to avoid missing columns
    const plansWithGoals = await Promise.all(
      plans.map(async (plan) => {
        // Select only the columns we know exist
        const goals = await db.select({
          id: developmentGoals.id,
          title: developmentGoals.title,
          description: developmentGoals.description,
          planId: developmentGoals.planId,
          status: developmentGoals.status,
          priority: developmentGoals.priority,
          progress: developmentGoals.progress,
          startDate: developmentGoals.startDate,
          targetCompletionDate: developmentGoals.targetCompletionDate,
          completedDate: developmentGoals.completedDate,
          createdAt: developmentGoals.createdAt,
          updatedAt: developmentGoals.updatedAt
        })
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
    const existingPlans = await db.select()
      .from(developmentPlans)
      .where(and(
        eq(developmentPlans.id, planId),
        eq(developmentPlans.userId, userId)
      ));

    if (existingPlans.length === 0) {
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
    const existingPlans = await db.select()
      .from(developmentPlans)
      .where(and(
        eq(developmentPlans.id, planId),
        eq(developmentPlans.userId, userId)
      ));

    if (existingPlans.length === 0) {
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
    const existingPlans = await db.select()
      .from(developmentPlans)
      .where(and(
        eq(developmentPlans.id, planId),
        eq(developmentPlans.userId, userId)
      ));

    if (existingPlans.length === 0) {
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

    // Verify the goal belongs to one of the user's plans - use separate queries to avoid column mismatch
    const existingGoals = await db.select()
      .from(developmentGoals)
      .where(eq(developmentGoals.id, goalId));
    
    if (existingGoals.length === 0) {
      return res.status(404).json({ success: false, message: 'Goal not found' });
    }
    
    // Get the associated plan to check ownership
    const goalPlanId = existingGoals[0].planId;
    const plans = await db.select()
      .from(developmentPlans)
      .where(eq(developmentPlans.id, goalPlanId));
    
    if (plans.length === 0 || plans[0].userId !== userId) {
      return res.status(404).json({ success: false, message: 'Goal not found or unauthorized' });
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

    const updatedGoals = await db.select()
      .from(developmentGoals)
      .where(eq(developmentGoals.id, goalId));

    res.json(updatedGoals[0]);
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

    // Verify the goal belongs to one of the user's plans - use separate queries to avoid column mismatch
    const existingGoals = await db.select()
      .from(developmentGoals)
      .where(eq(developmentGoals.id, goalId));
    
    if (existingGoals.length === 0) {
      return res.status(404).json({ success: false, message: 'Goal not found' });
    }
    
    // Get the associated plan to check ownership
    const goalPlanId = existingGoals[0].planId;
    const plans = await db.select()
      .from(developmentPlans)
      .where(eq(developmentPlans.id, goalPlanId));
    
    if (plans.length === 0 || plans[0].userId !== userId) {
      return res.status(404).json({ success: false, message: 'Goal not found or unauthorized' });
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