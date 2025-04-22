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

// Validation functions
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

const router = express.Router();

// Auth middleware
const isAuthenticated = (req: Request, res: Response, next: express.NextFunction) => {
  if (req.isAuthenticated && req.isAuthenticated() && req.user) {
    return next();
  }
  res.status(401).json({ success: false, message: 'Not authenticated' });
};

// Get all plans
router.get('/', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'User not authenticated' });
    }

    // Get plans with explicit column selection
    const plans = await db.select({
      id: developmentPlans.id,
      title: developmentPlans.title,
      description: developmentPlans.description,
      userId: developmentPlans.userId,
      status: developmentPlans.status,
      startDate: developmentPlans.startDate,
      targetCompletionDate: developmentPlans.targetCompletionDate,
      duration: developmentPlans.duration,
      learningPathIds: developmentPlans.learningPathIds,
      focusAreas: developmentPlans.focusAreas,
      createdAt: developmentPlans.createdAt,
      updatedAt: developmentPlans.updatedAt
    })
    .from(developmentPlans)
    .where(eq(developmentPlans.userId, userId));
    
    // Get goals for each plan with explicit column selection
    const plansWithGoals = await Promise.all(
      plans.map(async (plan) => {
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

// Get one plan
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

    // Get the plan with explicit column selection
    const plans = await db.select({
      id: developmentPlans.id,
      title: developmentPlans.title,
      description: developmentPlans.description,
      userId: developmentPlans.userId,
      status: developmentPlans.status,
      startDate: developmentPlans.startDate,
      targetCompletionDate: developmentPlans.targetCompletionDate,
      duration: developmentPlans.duration,
      learningPathIds: developmentPlans.learningPathIds,
      focusAreas: developmentPlans.focusAreas,
      createdAt: developmentPlans.createdAt,
      updatedAt: developmentPlans.updatedAt
    })
    .from(developmentPlans)
    .where(and(
      eq(developmentPlans.id, planId),
      eq(developmentPlans.userId, userId)
    ));
    
    if (plans.length === 0) {
      return res.status(404).json({ success: false, message: 'Development plan not found' });
    }

    const plan = plans[0];

    // Get associated goals with explicit column selection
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

// Create a plan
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
    
    // Validate with custom validators
    const validatedStatus = validatePlanStatus(status);
    const validatedLearningPathIds = validateNumberArrayOrDefault(learningPathIds);
    const validatedFocusAreas = validateStringArrayOrDefault(focusAreas);
    
    // Convert arrays to PostgreSQL array format
    console.log('Learning path IDs before insert:', validatedLearningPathIds);
    console.log('Focus areas before insert:', validatedFocusAreas);
    
    // Create a fully parameterized SQL query without arrays first
    // We'll directly use array literals in SQL instead of parameterizing arrays
    const learningPathIdsValue = validatedLearningPathIds.length > 0 
      ? `ARRAY[${validatedLearningPathIds.join(',')}]::integer[]` 
      : 'NULL';
    
    const focusAreasValue = validatedFocusAreas.length > 0
      ? `ARRAY[${validatedFocusAreas.map(area => `'${area.replace(/'/g, "''")}'`).join(',')}]::text[]`
      : 'NULL';
    
    // Build a single SQL query with array literals directly embedded
    const insertSQL = `
      INSERT INTO development_plans 
      (title, description, user_id, status, start_date, target_completion_date, 
      learning_path_ids, focus_areas, duration, created_at, updated_at) 
      VALUES 
      ($1, $2, $3, $4, $5, $6, ${learningPathIdsValue}, ${focusAreasValue}, $7, now(), now())
      RETURNING *
    `;
    
    // Create the parameter array (without arrays to avoid type issues)
    const params = [
      otherBodyFields.title || '',
      otherBodyFields.description || null,
      userId,
      validatedStatus,
      startDate ? new Date(startDate) : null,
      targetCompletionDate ? new Date(targetCompletionDate) : null,
      duration ? Number(duration) : null
    ];
    
    // Debug output
    console.log("Insert SQL:", insertSQL);
    console.log("Params:", params);
    
    // Execute the query using SQL templates to avoid parameter issues
    const result = await db.execute(sql`
      INSERT INTO development_plans 
      (title, description, user_id, status, start_date, target_completion_date, 
      learning_path_ids, focus_areas, duration, created_at, updated_at) 
      VALUES 
      (${params[0]}, ${params[1]}, ${params[2]}, ${params[3]}, ${params[4]}, ${params[5]}, 
      ${sql.raw(learningPathIdsValue)}, ${sql.raw(focusAreasValue)}, ${params[6]}, 
      now(), now())
      RETURNING *
    `);
    
    // Extract the inserted record from the result
    const insertedPlan = result.rows[0];
    
    res.status(201).json(insertedPlan);
  } catch (error) {
    console.error('Error creating development plan:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ success: false, message: 'Invalid data format', errors: error.errors });
    }
    res.status(500).json({ success: false, message: 'Failed to create development plan' });
  }
});

// Update a plan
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

    // Verify the plan exists and belongs to the user
    const existingPlans = await db.select({
      id: developmentPlans.id
    })
    .from(developmentPlans)
    .where(and(
      eq(developmentPlans.id, planId),
      eq(developmentPlans.userId, userId)
    ));

    if (existingPlans.length === 0) {
      return res.status(404).json({ success: false, message: 'Development plan not found' });
    }

    // Extract fields to update
    const { 
      title,
      description,
      status, 
      startDate, 
      targetCompletionDate, 
      learningPathIds,
      focusAreas,
      duration
    } = req.body;
    
    // Build update parts conditionally
    let updateParts = [];
    let params = [];
    
    if (title !== undefined) {
      updateParts.push('title = ?');
      params.push(title);
    }
    
    if (description !== undefined) {
      updateParts.push('description = ?');
      params.push(description);
    }
    
    if (status !== undefined) {
      updateParts.push('status = ?');
      params.push(validatePlanStatus(status));
    }
    
    if (startDate !== undefined) {
      updateParts.push('start_date = ?');
      params.push(startDate ? new Date(startDate) : null);
    }
    
    if (targetCompletionDate !== undefined) {
      updateParts.push('target_completion_date = ?');
      params.push(targetCompletionDate ? new Date(targetCompletionDate) : null);
    }
    
    // We'll handle arrays separately with direct SQL instead of the parameterized approach
    let hasLearningPathIds = false;
    let validatedIds: number[] = [];
    if (learningPathIds !== undefined) {
      validatedIds = validateNumberArrayOrDefault(learningPathIds);
      console.log('Updating learning path IDs:', validatedIds);
      hasLearningPathIds = true;
    }
    
    let hasFocusAreas = false;
    let validatedAreas: string[] = [];
    if (focusAreas !== undefined) {
      validatedAreas = validateStringArrayOrDefault(focusAreas);
      console.log('Updating focus areas:', validatedAreas);
      hasFocusAreas = true;
    }
    
    if (duration !== undefined) {
      updateParts.push('duration = ?');
      params.push(duration ? Number(duration) : null);
    }
    
    // Always update updatedAt
    updateParts.push('updated_at = now()');
    
    if (updateParts.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update' });
    }

    // Create and execute update SQL
    const updateSql = `
      UPDATE development_plans 
      SET ${updateParts.join(', ')} 
      WHERE id = ? AND user_id = ?
      RETURNING *
    `;
    
    // Add the ID and userId to params
    params.push(planId);
    params.push(userId);
    
    // We'll build a custom SQL update query with proper array handling
    let sqlParts = [];
    let queryParams = [];
    let paramIndex = 1;
    
    for (const part of updateParts) {
      if (part === 'updated_at = now()') {
        sqlParts.push('updated_at = now()');
      } else {
        const fieldName = part.split(' = ')[0];
        if (params.length >= paramIndex) {
          sqlParts.push(`${fieldName} = $${paramIndex}`);
          queryParams.push(params[paramIndex - 1]);
          paramIndex++;
        }
      }
    }
    
    // Add array fields if they were specified
    if (hasLearningPathIds) {
      sqlParts.push(`learning_path_ids = ARRAY[${validatedIds.join(',')}]::integer[]`);
    }
    
    if (hasFocusAreas) {
      // For a string array, we need to quote each value
      const quotedAreas = validatedAreas.map(area => `'${area.replace(/'/g, "''")}'`);
      sqlParts.push(`focus_areas = ARRAY[${quotedAreas.join(',')}]::text[]`);
    }
    
    // Construct the final SQL with proper parameters
    const finalSql = `
      UPDATE development_plans 
      SET ${sqlParts.join(', ')} 
      WHERE id = $${paramIndex} AND user_id = $${paramIndex + 1}
      RETURNING *
    `;
    
    // Add the ID and userId to params
    queryParams.push(planId);
    queryParams.push(userId);
    
    console.log("Update SQL:", finalSql);
    console.log("Update params:", queryParams);
    
    // Execute the update using raw SQL to ensure proper array handling
    const result = await db.execute(sql`${sql.raw(finalSql)}`); // Don't pass queryParams here - they're already in finalSql
    const updatedPlan = result.rows[0];
    
    if (!updatedPlan) {
      return res.status(500).json({ success: false, message: 'Failed to update plan' });
    }
    
    // Get associated goals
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
    .where(eq(developmentGoals.planId, planId));
    
    // Combine plan with goals
    const planWithGoals = {
      ...updatedPlan,
      goals
    };
    
    res.json(planWithGoals);
  } catch (error) {
    console.error('Error updating development plan:', error);
    res.status(500).json({ success: false, message: 'Failed to update development plan' });
  }
});

// Delete a plan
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
    const existingPlans = await db.select({
      id: developmentPlans.id
    })
    .from(developmentPlans)
    .where(and(
      eq(developmentPlans.id, planId),
      eq(developmentPlans.userId, userId)
    ));

    if (existingPlans.length === 0) {
      return res.status(404).json({ success: false, message: 'Development plan not found' });
    }

    // Delete associated goals first with direct SQL
    await db.execute(sql`DELETE FROM development_goals WHERE plan_id = ${planId}`);

    // Then delete the plan with direct SQL
    await db.execute(sql`DELETE FROM development_plans WHERE id = ${planId} AND user_id = ${userId}`);

    res.json({ success: true, message: 'Development plan deleted successfully' });
  } catch (error) {
    console.error('Error deleting development plan:', error);
    res.status(500).json({ success: false, message: 'Failed to delete development plan' });
  }
});

// Create a goal for a plan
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
    const existingPlans = await db.select({
      id: developmentPlans.id
    })
    .from(developmentPlans)
    .where(and(
      eq(developmentPlans.id, planId),
      eq(developmentPlans.userId, userId)
    ));

    if (existingPlans.length === 0) {
      return res.status(404).json({ success: false, message: 'Development plan not found' });
    }

    // Extract fields
    const { 
      title,
      description,
      status, 
      priority,
      progress,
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
      timeBound
    } = req.body;
    
    // Insert the goal with direct SQL to avoid schema mismatches - including competencies, skills, and learning paths
    const insertSql = `
      INSERT INTO development_goals 
      (title, description, plan_id, status, priority, progress, 
       start_date, target_completion_date, completed_date, 
       specific, measurable, achievable, relevant, time_bound,
       learning_path_id, related_competency, related_skill,
       created_at, updated_at
      ) 
      VALUES 
      ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, now(), now())
      RETURNING *
    `;
    
    // Validate IDs - if they're not valid numbers or are 0, convert to null
    const validatedLearningPathId = learningPathId && !isNaN(Number(learningPathId)) && Number(learningPathId) > 0 
      ? Number(learningPathId) 
      : null;
    
    const validatedCompetencyId = competencyId && !isNaN(Number(competencyId)) && Number(competencyId) > 0 
      ? Number(competencyId) 
      : null;
    
    const validatedSkillId = skillId && !isNaN(Number(skillId)) && Number(skillId) > 0 
      ? Number(skillId) 
      : null;
      
    const params = [
      title || '',
      description || null,
      planId,
      validateGoalStatus(status),
      validateGoalPriority(priority),
      progress ? Number(progress) : 0,
      startDate ? new Date(startDate) : null,
      targetCompletionDate ? new Date(targetCompletionDate) : null,
      completedDate ? new Date(completedDate) : null,
      specific || null,
      measurable || null,
      achievable || null,
      relevant || null,
      timeBound || null,
      validatedLearningPathId,
      validatedCompetencyId,
      validatedSkillId
    ];
    
    // Convert the query to a standard SQL template without parameterized arguments
    console.log("Creating goal with params:", params);
    
    // Create a dynamic query using sql template literals
    const result = await db.execute(sql`
      INSERT INTO development_goals 
      (title, description, plan_id, status, priority, progress, 
       start_date, target_completion_date, completed_date, 
       specific, measurable, achievable, relevant, time_bound,
       learning_path_id, related_competency, related_skill,
       created_at, updated_at
      ) 
      VALUES 
      (${params[0]}, ${params[1]}, ${params[2]}, ${params[3]}, ${params[4]}, ${params[5]}, 
       ${params[6]}, ${params[7]}, ${params[8]}, ${params[9]}, ${params[10]}, ${params[11]}, 
       ${params[12]}, ${params[13]}, ${params[14]}, ${params[15]}, ${params[16]}, 
       now(), now())
      RETURNING *
    `);
    const createdGoal = result.rows[0];
    
    res.status(201).json(createdGoal);
  } catch (error) {
    console.error('Error creating development goal:', error);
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

    // Get the goal
    const goalResults = await db.execute(sql`
      SELECT g.* FROM development_goals g
      JOIN development_plans p ON g.plan_id = p.id
      WHERE g.id = ${goalId} AND p.user_id = ${userId}
    `);
    
    if (goalResults.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Goal not found' });
    }
    
    const existingGoal = goalResults.rows[0];
    
    // Extract fields to update
    const { 
      title,
      description,
      status, 
      priority,
      progress,
      startDate, 
      targetCompletionDate, 
      completedDate,
      specific,
      measurable,
      achievable,
      relevant,
      timeBound,
      learningPathId,
      competencyId,
      skillId
    } = req.body;
    
    // Build update parts and params
    let updateParts = [];
    let params = [];
    
    if (title !== undefined) {
      updateParts.push('title = ?');
      params.push(title);
    }
    
    if (description !== undefined) {
      updateParts.push('description = ?');
      params.push(description);
    }
    
    if (status !== undefined) {
      updateParts.push('status = ?');
      params.push(validateGoalStatus(status));
    }
    
    if (priority !== undefined) {
      updateParts.push('priority = ?');
      params.push(validateGoalPriority(priority));
    }
    
    if (progress !== undefined) {
      updateParts.push('progress = ?');
      params.push(Number(progress));
    }
    
    if (startDate !== undefined) {
      updateParts.push('start_date = ?');
      params.push(startDate ? new Date(startDate) : null);
    }
    
    if (targetCompletionDate !== undefined) {
      updateParts.push('target_completion_date = ?');
      params.push(targetCompletionDate ? new Date(targetCompletionDate) : null);
    }
    
    if (completedDate !== undefined) {
      updateParts.push('completed_date = ?');
      params.push(completedDate ? new Date(completedDate) : null);
    }
    
    // SMART fields
    if (specific !== undefined) {
      updateParts.push('specific = ?');
      params.push(specific || null);
    }
    
    if (measurable !== undefined) {
      updateParts.push('measurable = ?');
      params.push(measurable || null);
    }
    
    if (achievable !== undefined) {
      updateParts.push('achievable = ?');
      params.push(achievable || null);
    }
    
    if (relevant !== undefined) {
      updateParts.push('relevant = ?');
      params.push(relevant || null);
    }
    
    if (timeBound !== undefined) {
      updateParts.push('time_bound = ?');
      params.push(timeBound || null);
    }
    
    // Handle relationship IDs
    if (learningPathId !== undefined) {
      updateParts.push('learning_path_id = ?');
      const validatedLearningPathId = learningPathId && !isNaN(Number(learningPathId)) && Number(learningPathId) > 0 
        ? Number(learningPathId) 
        : null;
      params.push(validatedLearningPathId);
    }
    
    if (competencyId !== undefined) {
      updateParts.push('related_competency = ?');
      const validatedCompetencyId = competencyId && !isNaN(Number(competencyId)) && Number(competencyId) > 0 
        ? Number(competencyId) 
        : null;
      params.push(validatedCompetencyId);
    }
    
    if (skillId !== undefined) {
      updateParts.push('related_skill = ?');
      const validatedSkillId = skillId && !isNaN(Number(skillId)) && Number(skillId) > 0 
        ? Number(skillId) 
        : null;
      params.push(validatedSkillId);
    }
    
    // Always update updatedAt
    updateParts.push('updated_at = now()');
    
    if (updateParts.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update' });
    }
    
    // Create SQL for update
    const updateSql = `
      UPDATE development_goals 
      SET ${updateParts.join(', ')} 
      WHERE id = ?
      RETURNING *
    `;
    
    // Add the goal ID to params
    params.push(goalId);
    
    // For debugging
    console.log("Updating goal with params:", params);
    
    // Build dynamic query parts
    const setStatements = [];
    let paramIndex = 0;
    
    // Add each field's update
    for (const part of updateParts) {
      if (part !== 'updated_at = now()') {  // Skip the timestamp field which doesn't need a param
        const fieldName = part.split(' = ')[0];
        setStatements.push(`${fieldName} = ${params[paramIndex] === null ? 'NULL' : '$' + (paramIndex + 1)}`);
        paramIndex++;
      } else {
        setStatements.push(part);
      }
    }
    
    // Create SQL statement
    const updateQuery = sql`
      UPDATE development_goals 
      SET ${sql.raw(setStatements.join(', '))}
      WHERE id = ${goalId} AND plan_id IN (
        SELECT id FROM development_plans WHERE user_id = ${userId}
      )
      RETURNING *
    `;
    
    // Execute the query
    const result = await db.execute(updateQuery);
    
    if (result.rows.length === 0) {
      return res.status(500).json({ success: false, message: 'Failed to update goal' });
    }
    
    const updatedGoal = result.rows[0];
    res.json(updatedGoal);
  } catch (error) {
    console.error('Error updating development goal:', error);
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

    // Delete the goal after verifying ownership
    const result = await db.execute(sql`
      DELETE FROM development_goals
      WHERE id = ${goalId} 
      AND plan_id IN (
        SELECT id FROM development_plans WHERE user_id = ${userId}
      )
      RETURNING id
    `);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Goal not found or not authorized' });
    }
    
    res.json({ success: true, message: 'Goal deleted successfully' });
  } catch (error) {
    console.error('Error deleting development goal:', error);
    res.status(500).json({ success: false, message: 'Failed to delete development goal' });
  }
});

// Get all competencies for dropdown
router.get('/competencies', isAuthenticated, async (req: Request, res: Response) => {
  try {
    // Fetch all active competency areas
    const results = await db.execute(sql`
      SELECT id, name, description 
      FROM competency_areas 
      WHERE is_active = true
      ORDER BY name ASC
    `);
    
    res.json(results.rows);
  } catch (error) {
    console.error('Error fetching competencies:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch competencies' });
  }
});

// Get all skills for dropdown
router.get('/skills', isAuthenticated, async (req: Request, res: Response) => {
  try {
    // Fetch all active skills
    const results = await db.execute(sql`
      SELECT id, name, description, competency_id 
      FROM skills 
      WHERE is_active = true
      ORDER BY name ASC
    `);
    
    res.json(results.rows);
  } catch (error) {
    console.error('Error fetching skills:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch skills' });
  }
});

// Get skills relevant to the current user (based on their assessments and profile)
router.get('/user-relevant-skills', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'User not authenticated' });
    }
    
    console.log('Fetching skills for user:', userId);
    
    // First, get the employee_id for this user
    const employeeResult = await db.execute(sql`
      SELECT employee_id 
      FROM hrms_profiles
      WHERE user_id = ${userId}
      LIMIT 1
    `);
    
    let employeeId = null;
    if (employeeResult.rows.length > 0) {
      employeeId = employeeResult.rows[0].employee_id;
      console.log('Found employee_id for user:', employeeId);
    } else {
      console.log('No employee_id found for user:', userId);
    }
    
    // Check if the user has any assigned learning paths
    let assignedLearningPathsResult = { rows: [] };
    if (employeeId) {
      console.log(`[SKILLS API] Checking learning path assignments for employee_id: ${employeeId}`);
      
      // First, check ALL assignments for this employee to see if they exist at all
      const checkAssignments = await db.execute(sql`
        SELECT * 
        FROM learning_path_assignments
        WHERE employee_id = ${employeeId}
      `);
      
      console.log(`[SKILLS API] Found ${checkAssignments.rows.length} total learning path assignments for employee`);
      if (checkAssignments.rows.length > 0) {
        console.log('[SKILLS API] Sample assignment:', JSON.stringify(checkAssignments.rows[0]));
      }
      
      // Get ALL learning path IDs, including completed ones
      assignedLearningPathsResult = await db.execute(sql`
        SELECT lpa.learning_path_id 
        FROM learning_path_assignments lpa
        WHERE lpa.employee_id = ${employeeId}
      `);
      
      console.log(`[SKILLS API] Found ALL ${assignedLearningPathsResult.rows.length} learning path assignments for this employee`);
    }
    
    // Define types for our variables
    interface Skill {
      id: number;
      name: string;
      description: string;
    }
    
    let skills: Skill[] = [];
    let assignedLearningPathIds: number[] = [];
    
    if (assignedLearningPathsResult.rows.length > 0) {
      // Extract ALL learning path IDs from assignments
      assignedLearningPathIds = assignedLearningPathsResult.rows.map((row: any) => row.learning_path_id);
      console.log('User has ALL assigned learning paths:', assignedLearningPathIds);
      
      // Get skills for ALL learning paths
      const learningPathResult = await db.execute(sql`
        SELECT skill_ids
        FROM learning_paths
        WHERE id = ANY(${assignedLearningPathIds})
        AND is_active = true
      `);
      
      // Collect ALL skill IDs from ALL learning paths
      let allSkillIds: number[] = [];
      if (learningPathResult.rows.length > 0) {
        // Aggregate all skill_ids from all learning paths into a single array
        learningPathResult.rows.forEach(path => {
          if (path.skill_ids && Array.isArray(path.skill_ids)) {
            allSkillIds = [...allSkillIds, ...path.skill_ids];
          }
        });
        
        // Remove duplicates from the skill IDs array
        allSkillIds = Array.from(new Set(allSkillIds));
        console.log('All unique skills mapped to ALL learning paths:', allSkillIds);
        
        if (allSkillIds.length > 0) {
          // Get skills that match the ids from ALL learning paths
          const skillsResult = await db.execute(sql`
            SELECT id, name, description
            FROM skills
            WHERE id = ANY(${allSkillIds})
            AND is_active = true
            ORDER BY name ASC
          `);
          
          skills = skillsResult.rows.map((skill: any): Skill => ({
            id: skill.id,
            name: skill.name,
            description: skill.description
          }));
        }
      }
    } else {
      // User doesn't have an assigned learning path, return all skills
      console.log('User has no assigned learning path, returning all skills');
      
      const skillResults = await db.execute(sql`
        SELECT id, name, description
        FROM skills 
        WHERE is_active = true
        ORDER BY name ASC
      `);
      
      skills = skillResults.rows.map((skill: any): Skill => ({
        id: skill.id,
        name: skill.name,
        description: skill.description
      }));
    }
    
    console.log('Skills data being returned (count):', skills.length);
    if (skills.length > 0) {
      console.log('Sample skills:', skills.slice(0, 2));
    }
    
    // Include information about whether user has an assigned learning path
    const response = {
      skills: skills,
      hasAssignedLearningPath: assignedLearningPathsResult.rows.length > 0,
      assignedLearningPathIds: assignedLearningPathIds
    };
    
    res.json(response);
  } catch (error) {
    console.error('Error fetching user-relevant skills:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch skills' });
  }
});

// Get skills filtered by competency - Note: Leaving this endpoint for backwards compatibility
// But changed to filter by category instead since competency_id doesn't exist
router.get('/skills/by-competency/:competencyId', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const competencyId = parseInt(req.params.competencyId);
    
    if (isNaN(competencyId)) {
      return res.status(400).json({ success: false, message: 'Invalid competency ID' });
    }
    
    // Since competency_id doesn't exist in the schema, return all active skills
    // This keeps backward compatibility without breaking
    const results = await db.execute(sql`
      SELECT id, name, description 
      FROM skills 
      WHERE is_active = true
      ORDER BY name ASC
    `);
    
    // Map the skills to ensure proper format
    const formattedSkills = results.rows.map(skill => ({
      id: skill.id,
      name: skill.name,
      description: skill.description
    }));
    
    res.json(formattedSkills);
  } catch (error) {
    console.error('Error fetching skills by competency:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch skills' });
  }
});

// Get all learning paths for dropdown
router.get('/learning-paths', isAuthenticated, async (req: Request, res: Response) => {
  try {
    // Fetch all active learning paths
    const results = await db.execute(sql`
      SELECT id, title, description 
      FROM learning_paths 
      WHERE is_active = true
      ORDER BY title ASC
    `);
    
    // Map the learning paths to ensure proper format
    const formattedLearningPaths = results.rows.map(path => ({
      id: path.id,
      title: path.title,
      description: path.description
    }));
    
    res.json(formattedLearningPaths);
  } catch (error) {
    console.error('Error fetching learning paths:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch learning paths' });
  }
});

// Get learning paths relevant to the current user
router.get('/user-relevant-learning-paths', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'User not authenticated' });
    }

    console.log('[DEV PLAN API] Fetching learning paths for user:', userId);
    
    // First, get the employee_id for this user
    const employeeResult = await db.execute(sql`
      SELECT employee_id 
      FROM hrms_profiles
      WHERE user_id = ${userId}
      LIMIT 1
    `);
    
    let employeeId = null;
    if (employeeResult.rows && employeeResult.rows.length > 0) {
      employeeId = employeeResult.rows[0].employee_id;
      console.log('[DEV PLAN API] Found employee_id for user:', employeeId);
    } else {
      console.log('[DEV PLAN API] No employee_id found for user:', userId);
    }
    
    // Get employee learning paths from different sources:
    // 1. Direct assignments
    // 2. Assignments through cohorts
    let directAssignments = { rows: [] };
    let cohortAssignments = { rows: [] };
    
    if (employeeId) {
      console.log(`[DEV PLAN API] Getting direct learning path assignments for employee_id: ${employeeId}`);
      
      // 1. Get direct learning path assignments
      directAssignments = await db.execute(sql`
        SELECT learning_path_id 
        FROM learning_path_assignments
        WHERE employee_id = ${employeeId}
      `);
      
      console.log(`[DEV PLAN API] Found ${directAssignments.rows?.length || 0} direct learning path assignments`);
      
      // 2. Get cohort assignments
      try {
        // First check if employee_cohorts table exists
        const tableCheckResult = await db.execute(sql`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_name = 'employee_cohorts'
          ) as exists
        `);
        
        const tableExists = tableCheckResult.rows?.[0]?.exists === true;
        console.log(`[DEV PLAN API] employee_cohorts table exists: ${tableExists}`);
        
        if (tableExists) {
          // First find cohorts the employee belongs to
          const employeeCohorts = await db.execute(sql`
            SELECT id 
            FROM employee_cohorts
            WHERE employee_ids @> ARRAY[${employeeId}::text]
          `);
          
          if (employeeCohorts.rows && employeeCohorts.rows.length > 0) {
            const cohortIds = employeeCohorts.rows.map(c => c.id);
            console.log(`[DEV PLAN API] Found employee in ${cohortIds.length} cohorts:`, cohortIds);
            
            // Check if cohort_learning_path_assignments table exists
            const cohortAssignTableCheck = await db.execute(sql`
              SELECT EXISTS (
                SELECT FROM information_schema.tables 
                WHERE table_name = 'cohort_learning_path_assignments'
              ) as exists
            `);
            
            const cohortAssignExists = cohortAssignTableCheck.rows?.[0]?.exists === true;
            console.log(`[DEV PLAN API] cohort_learning_path_assignments table exists: ${cohortAssignExists}`);
            
            // Get learning paths assigned to any of these cohorts
            if (cohortIds.length > 0 && cohortAssignExists) {
              cohortAssignments = await db.execute(sql`
                SELECT learning_path_id 
                FROM cohort_learning_path_assignments
                WHERE cohort_id = ANY(${cohortIds})
              `);
              
              console.log(`[DEV PLAN API] Found ${cohortAssignments.rows?.length || 0} learning paths assigned via cohorts`);
            }
          } else {
            console.log(`[DEV PLAN API] Employee not found in any cohorts`);
          }
        } else {
          console.log(`[DEV PLAN API] employee_cohorts table doesn't exist, skipping cohort assignments`);
        }
      } catch (cohortError) {
        console.error(`[DEV PLAN API] Error while getting cohort assignments:`, cohortError);
        // Continue execution even if there's an error with cohorts
      }
    }
    
    // Define interfaces for type safety
    interface LearningPath {
      id: number;
      title: string;
      description: string;
    }
    
    // Extract and combine all learning path IDs
    const directPathIds = (directAssignments.rows || [])
      .map((row: any) => row.learning_path_id)
      .filter(id => id !== null && id !== undefined);
      
    const cohortPathIds = (cohortAssignments.rows || [])
      .map((row: any) => row.learning_path_id)
      .filter(id => id !== null && id !== undefined);
    
    // Combine and deduplicate IDs
    const pathIdsSet = new Set([...directPathIds, ...cohortPathIds]);
    const assignedLearningPathIds = Array.from(pathIdsSet) as number[];
    
    console.log('[DEV PLAN API] Combined assigned learning path IDs:', assignedLearningPathIds);
    
    let learningPaths: LearningPath[] = [];
    
    // Always run a query to get learning paths, even if we didn't find any assignments
    // This is necessary to avoid errors in the UI
    const query = assignedLearningPathIds.length > 0 
      ? sql`
          SELECT id, title, description
          FROM learning_paths
          WHERE id = ANY(${assignedLearningPathIds})
          AND is_active = true
          ORDER BY title ASC
        `
      : sql`
          SELECT id, title, description 
          FROM learning_paths 
          WHERE is_active = true
          ORDER BY title ASC
        `;
    
    const pathsResult = await db.execute(query);
    
    // Map results to learning paths, handling potentially null values
    learningPaths = (pathsResult.rows || []).map((path: any): LearningPath => ({
      id: path.id,
      title: path.title || 'Untitled Learning Path',
      description: path.description || ''
    }));
    
    console.log('[DEV PLAN API] Returning learning paths count:', learningPaths.length);
    if (learningPaths.length > 0) {
      console.log('[DEV PLAN API] First learning path:', learningPaths[0]);
    }
    
    // Include information about the assigned learning paths
    const response = {
      learningPaths,
      assignedLearningPathIds,
      hasAssignedLearningPath: assignedLearningPathIds.length > 0
    };
    
    return res.json(response);
  } catch (error) {
    console.error('Error fetching user-relevant learning paths:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch learning paths',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get focus areas (skills) associated with a specific development plan
// Test endpoint without authentication to debug focus areas
router.get('/test-focus-areas/:planId', async (req: Request, res: Response) => {
  try {
    const planId = parseInt(req.params.planId);
    
    console.log('🧪 TEST: Fetching focus areas for plan ID:', planId);
    
    if (isNaN(planId)) {
      return res.status(400).json({ success: false, message: 'Invalid plan ID' });
    }

    // Use raw SQL query to properly handle PostgreSQL arrays
    const query = `
      SELECT id, user_id, focus_areas 
      FROM development_plans 
      WHERE id = $1
    `;
    
    // @ts-ignore Type issue with db.execute parameters
    const result = await db.execute(query, [planId]);
    console.log('🧪 TEST: Raw SQL Query result:', JSON.stringify(result.rows, null, 2));
    
    if (!result.rows || result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Development plan not found' });
    }

    const plan = result.rows[0];
    console.log('🧪 TEST: Raw focus areas from DB:', plan.focus_areas);
    
    // Convert PostgreSQL array format to JavaScript array
    let focusAreasArray: string[] = [];
    if (plan.focus_areas) {
      // Remove the curly braces and parse the array
      const arrayStr = plan.focus_areas.toString().replace(/^\{|\}$/g, '');
      console.log('🧪 TEST: Array string after brace removal:', arrayStr);
      
      // Fix for multi-word focus areas
      // First check if it's already an array in PostgreSQL text[] format with proper quotes
      if (arrayStr.includes('"')) {
        // Handle properly quoted PostgreSQL text[] format
        focusAreasArray = arrayStr
          .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)  // Split by comma, but not inside quotes
          .map(item => item.trim().replace(/^"|"$/g, '')); // Trim and remove quotes
      } else {
        // Try a different approach for unquoted but comma-separated values
        // Preserve all text including spaces when the text doesn't have quotes
        focusAreasArray = arrayStr.split(',').map(item => item.trim());
      }
      
      console.log('🧪 TEST: Array after splitting:', focusAreasArray);
    }
    
    console.log('🧪 TEST: Parsed focus areas array:', focusAreasArray);
    
    // Return the focus areas from the plan
    return res.json({
      success: true,
      focusAreas: focusAreasArray,
      planUserId: plan.user_id
    });
  } catch (error) {
    console.error('Error in test endpoint:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch focus areas' });
  }
});

router.get('/plan-focus-areas/:planId', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const planId = parseInt(req.params.planId);
    
    console.log('🔎 Fetching focus areas for plan ID:', planId, 'User ID:', userId);
    
    if (!userId) {
      return res.status(401).json({ success: false, message: 'User not authenticated' });
    }

    if (isNaN(planId)) {
      return res.status(400).json({ success: false, message: 'Invalid plan ID' });
    }

    // Use SQL template from drizzle-orm to properly handle parameters
    console.log('🚨 FETCHING FOCUS AREAS FOR PLAN:', planId, 'User:', userId);
    
    // Use sql template instead of raw query with parameters
    const result = await db.execute(sql`
      SELECT id, focus_areas, title, start_date, target_completion_date
      FROM development_plans 
      WHERE id = ${planId} AND user_id = ${userId}
    `);
    // Log the query results to help debug
    console.log('🚨 Raw SQL Query result:', JSON.stringify(result.rows, null, 2));
    
    if (!result.rows || result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Development plan not found' });
    }

    const plan = result.rows[0];
    console.log('🔎 Raw focus areas from DB:', plan.focus_areas);
    
    // Convert PostgreSQL array format to JavaScript array
    let focusAreasArray: string[] = [];
    if (plan.focus_areas) {
      // Remove the curly braces and parse the array
      const arrayStr = plan.focus_areas.toString().replace(/^\{|\}$/g, '');
      console.log('🔎 Array string after brace removal:', arrayStr);
      
      // Fix for multi-word focus areas
      // First check if it's already an array in PostgreSQL text[] format with proper quotes
      if (arrayStr.includes('"')) {
        // Handle properly quoted PostgreSQL text[] format
        focusAreasArray = arrayStr
          .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)  // Split by comma, but not inside quotes
          .map(item => item.trim().replace(/^"|"$/g, '')); // Trim and remove quotes
      } else {
        // Try a different approach for unquoted but comma-separated values
        // Preserve all text including spaces when the text doesn't have quotes
        focusAreasArray = arrayStr.split(',').map(item => item.trim());
      }
      
      console.log('🔎 Array after splitting:', focusAreasArray);
    }
    
    console.log('🔎 Parsed focus areas array:', focusAreasArray);
    
    // Return the focus areas from the plan
    const response = {
      success: true,
      focusAreas: focusAreasArray,
      plan_id: plan.id,
      plan_title: plan.title,
      startDate: plan.start_date,
      endDate: plan.target_completion_date,
      debug: {
        raw_focus_areas: plan.focus_areas,
        after_parsing: focusAreasArray
      }
    };
    
    console.log('🚨 SENDING RESPONSE:', JSON.stringify(response, null, 2));
    
    return res.json(response);
  } catch (error) {
    console.error('Error fetching plan focus areas:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch focus areas' });
  }
});

export default router;