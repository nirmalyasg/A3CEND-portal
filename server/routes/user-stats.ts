import express, { Request, Response } from 'express';
import { eq, and, count, sql } from 'drizzle-orm';
import { db } from '../db';
import { developmentPlans, developmentGoals, assessmentAssignments } from '../../shared/schema';

const router = express.Router();

// Middleware to check if user is authenticated
const isAuthenticated = (req: Request, res: Response, next: express.NextFunction) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ success: false, message: 'Not authenticated' });
};

/**
 * Get user statistics including assessment status, goals progress, and development plans
 */
router.get('/', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ success: false, message: 'User not authenticated' });
    }

    console.log(`Fetching user stats for user ID: ${userId}`);
    
    // Get assessment status
    const assessmentResult = await db.execute(sql`
      SELECT 
        COUNT(*) as total_assessments,
        COUNT(CASE WHEN aa.status = 'completed' THEN 1 END) as completed_assessments,
        COUNT(CASE WHEN aa.status = 'in_progress' THEN 1 END) as in_progress_assessments,
        STRING_AGG(aa.status, ', ') as status_list
      FROM assessment_assignments aa
      WHERE aa.assigned_to_user_id = ${userId}
    `);
    
    console.log("Assessment result raw:", assessmentResult.rows?.[0]);

    // Get development plans
    const plansResult = await db.execute(sql`
      SELECT 
        COUNT(*) as total_plans,
        COUNT(CASE WHEN dp.status = 'draft' THEN 1 END) as draft_plans,
        COUNT(CASE WHEN dp.status = 'in_progress' THEN 1 END) as in_progress_plans,
        COUNT(CASE WHEN dp.status = 'completed' THEN 1 END) as completed_plans
      FROM development_plans dp
      WHERE dp.user_id = ${userId}
    `);

    // Get goals progress
    const goalsResult = await db.execute(sql`
      SELECT 
        COUNT(*) as total_goals,
        COUNT(CASE WHEN g.status = 'not_started' THEN 1 END) as not_started_goals,
        COUNT(CASE WHEN g.status = 'in_progress' THEN 1 END) as in_progress_goals,
        COUNT(CASE WHEN g.status = 'completed' THEN 1 END) as completed_goals,
        AVG(g.progress) as average_progress
      FROM development_goals g
      JOIN development_plans p ON g.plan_id = p.id
      WHERE p.user_id = ${userId}
    `);

    // Format the results
    const stats = {
      assessments: {
        total: Number(assessmentResult.rows?.[0]?.total_assessments) || 0,
        completed: Number(assessmentResult.rows?.[0]?.completed_assessments) || 0,
        inProgress: Number(assessmentResult.rows?.[0]?.in_progress_assessments) || 0,
        status: getAssessmentStatus(
          Number(assessmentResult.rows?.[0]?.completed_assessments) || 0,
          Number(assessmentResult.rows?.[0]?.in_progress_assessments) || 0
        )
      },
      plans: {
        total: Number(plansResult.rows?.[0]?.total_plans) || 0,
        draft: Number(plansResult.rows?.[0]?.draft_plans) || 0,
        inProgress: Number(plansResult.rows?.[0]?.in_progress_plans) || 0,
        completed: Number(plansResult.rows?.[0]?.completed_plans) || 0,
        active: (Number(plansResult.rows?.[0]?.draft_plans) || 0) + (Number(plansResult.rows?.[0]?.in_progress_plans) || 0)
      },
      goals: {
        total: Number(goalsResult.rows?.[0]?.total_goals) || 0,
        notStarted: Number(goalsResult.rows?.[0]?.not_started_goals) || 0,
        inProgress: Number(goalsResult.rows?.[0]?.in_progress_goals) || 0,
        completed: Number(goalsResult.rows?.[0]?.completed_goals) || 0,
        averageProgress: Math.round(Number(goalsResult.rows?.[0]?.average_progress) || 0),
        // Determine overall status
        status: getGoalsStatus(
          Number(goalsResult.rows?.[0]?.total_goals) || 0,
          Number(goalsResult.rows?.[0]?.completed_goals) || 0,
          Number(goalsResult.rows?.[0]?.not_started_goals) || 0
        )
      }
    };

    console.log(`User stats for ${userId}:`, stats);
    
    res.json({ success: true, data: stats });
    
  } catch (error) {
    console.error('Error fetching user stats:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch user statistics' });
  }
});

// Helper function to determine overall goals status
function getGoalsStatus(total: number, completed: number, notStarted: number): string {
  if (total === 0) {
    return 'None';
  }
  if (completed === total) {
    return 'Completed';
  }
  if (notStarted === total) {
    return 'Not Started';
  }
  return 'In Progress';
}

// Helper function to determine assessment status
function getAssessmentStatus(completed: number, inProgress: number): string {
  if (completed > 0) {
    return 'Completed';
  }
  if (inProgress > 0) {
    return 'In Progress';
  }
  return 'Not Started';
}

export default router;