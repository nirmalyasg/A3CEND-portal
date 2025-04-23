import express, { Request, Response } from 'express';
import { sql } from 'drizzle-orm';
import { db } from '../db';

const router = express.Router();

// Middleware to check if user is authenticated
const isAuthenticated = (req: Request, res: Response, next: express.NextFunction) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ success: false, message: 'Unauthorized' });
};

// Get goals linked to coaching sessions for a specific learner
router.get('/learner/:learnerId', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const coachId = req.user?.id;
    const learnerId = parseInt(req.params.learnerId);

    if (!coachId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    if (isNaN(learnerId)) {
      return res.status(400).json({ success: false, message: 'Invalid learner ID' });
    }

    // First, check if the coach is assigned to this learner
    const checkAssignmentQuery = sql`
      SELECT 1 FROM coach_learner_assignments
      WHERE coach_id = (SELECT id FROM coaches WHERE user_id = ${coachId})
      AND learner_id = ${learnerId}
      LIMIT 1
    `;

    const assignmentCheck = await db.execute(checkAssignmentQuery);
    
    if (assignmentCheck.rows.length === 0) {
      return res.status(403).json({ 
        success: false, 
        message: 'You are not authorized to view this learner\'s goals' 
      });
    }

    // Fetch the goals linked to coaching sessions for this learner
    const linkedGoalsQuery = sql`
      SELECT g.id, g.title, g.description, g.status, g.priority, g.progress,
             g.start_date, g.target_completion_date, g.completed_date,
             g.specific, g.measurable, g.achievable, g.relevant, g.time_bound,
             p.id AS plan_id, p.title AS plan_title
      FROM development_goals g
      JOIN development_plans p ON g.plan_id = p.id
      WHERE p.user_id = ${learnerId}
      AND g.is_linked_to_coaching_sessions = true
      ORDER BY g.created_at DESC
    `;

    const result = await db.execute(linkedGoalsQuery);
    
    console.log(`Found ${result.rows.length} linked goals for learner ${learnerId}:`, 
                result.rows.map(g => ({ id: g.id, title: g.title })));
    
    // Transform the result to ensure dates are properly formatted
    const goals = result.rows.map(goal => ({
      id: goal.id,
      title: goal.title,
      description: goal.description,
      status: goal.status,
      priority: goal.priority,
      progress: goal.progress,
      startDate: goal.start_date,
      targetCompletionDate: goal.target_completion_date,
      completedDate: goal.completed_date,
      specific: goal.specific,
      measurable: goal.measurable,
      achievable: goal.achievable,
      relevant: goal.relevant,
      timeBound: goal.time_bound,
      planId: goal.plan_id,
      planTitle: goal.plan_title
    }));

    res.json({ 
      success: true, 
      goals 
    });
  } catch (error) {
    console.error('Error fetching linked goals for learner:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch linked goals' });
  }
});

// Get all learners' goals linked to coaching sessions for a coach
router.get('/', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const coachId = req.user?.id;

    if (!coachId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    // Get the coach record for this user
    const coachQuery = sql`
      SELECT id FROM coaches WHERE user_id = ${coachId}
    `;
    
    const coachResult = await db.execute(coachQuery);
    
    if (coachResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Coach profile not found' });
    }
    
    const coach = coachResult.rows[0];

    // Get all learners assigned to this coach
    const learnersQuery = sql`
      SELECT cl.learner_id, u.username, u.display_name as display_name
      FROM coach_learner_assignments cl
      JOIN users u ON cl.learner_id = u.id
      WHERE cl.coach_id = ${coach.id}
    `;
    
    const learnersResult = await db.execute(learnersQuery);
    
    if (learnersResult.rows.length === 0) {
      return res.json({ 
        success: true, 
        message: 'No learners assigned to this coach',
        learners: [] 
      });
    }
    
    // For each learner, get their goals linked to coaching sessions
    const learnerIds = learnersResult.rows.map(learner => learner.learner_id);
    
    const goalsQuery = sql`
      SELECT g.id, g.title, g.description, g.status, g.priority, g.progress,
             g.start_date, g.target_completion_date, g.completed_date,
             g.specific, g.measurable, g.achievable, g.relevant, g.time_bound,
             p.id AS plan_id, p.title AS plan_title, p.user_id AS learner_id,
             u.display_name, u.username
      FROM development_goals g
      JOIN development_plans p ON g.plan_id = p.id
      JOIN users u ON p.user_id = u.id
      WHERE p.user_id IN (${sql.raw(learnerIds.join(','))})
      AND g.is_linked_to_coaching_sessions = true
      ORDER BY u.display_name, g.created_at DESC
    `;
    
    const goalsResult = await db.execute(goalsQuery);
    
    // Transform and group the results by learner
    const learners = learnersResult.rows.map(learner => {
      const learnerGoals = goalsResult.rows
        .filter(goal => goal.learner_id === learner.learner_id)
        .map(goal => ({
          id: goal.id,
          title: goal.title,
          description: goal.description,
          status: goal.status,
          priority: goal.priority,
          progress: goal.progress,
          startDate: goal.start_date,
          targetCompletionDate: goal.target_completion_date,
          completedDate: goal.completed_date,
          specific: goal.specific,
          measurable: goal.measurable,
          achievable: goal.achievable,
          relevant: goal.relevant,
          timeBound: goal.time_bound,
          planId: goal.plan_id,
          planTitle: goal.plan_title
        }));
      
      return {
        id: learner.learner_id,
        username: learner.username,
        displayName: learner.display_name,
        goals: learnerGoals
      };
    });
    
    res.json({ 
      success: true, 
      learners
    });
  } catch (error) {
    console.error('Error fetching linked goals for coach:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch linked goals' });
  }
});

export default router;