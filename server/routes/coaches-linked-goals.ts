import express, { Request, Response } from 'express';
import { db } from '../db';
import { developmentGoals, developmentPlans, coachLearnerAssignments, users } from '../../shared/schema';
import { eq, and, SQL, sql } from 'drizzle-orm';

const router = express.Router();

// Auth middleware
const isAuthenticated = (req: Request, res: Response, next: express.NextFunction) => {
  if (req.isAuthenticated && req.isAuthenticated() && req.user) {
    return next();
  }
  return res.status(401).json({ success: false, message: 'Not authenticated' });
};

// Get linked goals for a specific learner that a coach is assigned to
router.get('/learner/:learnerId', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const coachId = req.user!.id;
    const learnerId = parseInt(req.params.learnerId);

    if (isNaN(learnerId)) {
      return res.status(400).json({ success: false, message: 'Invalid learner ID' });
    }

    // First, verify that the coach is actually assigned to this learner
    const assignments = await db.select()
      .from(coachLearnerAssignments)
      .where(
        and(
          eq(coachLearnerAssignments.coachId, coachId),
          eq(coachLearnerAssignments.learnerId, learnerId)
        )
      );

    if (assignments.length === 0) {
      return res.status(403).json({ 
        success: false, 
        message: 'You are not assigned as a coach to this learner' 
      });
    }

    // Get the learner's development plans
    const plans = await db.select({
      id: developmentPlans.id,
      title: developmentPlans.title,
      status: developmentPlans.status
    })
    .from(developmentPlans)
    .where(eq(developmentPlans.userId, learnerId));

    // Get all linked goals for this learner
    const linkedGoals = await db.select({
      id: developmentGoals.id,
      title: developmentGoals.title,
      description: developmentGoals.description,
      status: developmentGoals.status,
      priority: developmentGoals.priority,
      progress: developmentGoals.progress,
      planId: developmentGoals.planId,
      specific: developmentGoals.specific,
      measurable: developmentGoals.measurable,
      achievable: developmentGoals.achievable,
      relevant: developmentGoals.relevant,
      timeBound: developmentGoals.timeBound,
      startDate: developmentGoals.startDate,
      targetCompletionDate: developmentGoals.targetCompletionDate,
      completedDate: developmentGoals.completedDate
    })
    .from(developmentGoals)
    .innerJoin(
      developmentPlans,
      eq(developmentGoals.planId, developmentPlans.id)
    )
    .where(
      and(
        eq(developmentPlans.userId, learnerId),
        eq(developmentGoals.isLinkedToCoachingSessions, true)
      )
    );

    // Enhance the goals with plan information
    const goalsWithPlanInfo = linkedGoals.map(goal => {
      const plan = plans.find(p => p.id === goal.planId);
      return {
        ...goal,
        planTitle: plan ? plan.title : 'Unknown Plan',
        planStatus: plan ? plan.status : 'unknown'
      };
    });

    // Get learner information
    const learnerInfo = await db.select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      email: users.email,
      profileImage: users.profileImage
    })
    .from(users)
    .where(eq(users.id, learnerId))
    .limit(1);

    res.json({
      success: true,
      data: {
        learner: learnerInfo.length > 0 ? learnerInfo[0] : null,
        goals: goalsWithPlanInfo
      }
    });
  } catch (error) {
    console.error('Error fetching linked goals:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch linked goals' });
  }
});

// Get all linked goals for all learners that a coach is assigned to
router.get('/', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const coachId = req.user!.id;

    // Get all learners assigned to this coach
    const assignments = await db.select({
      id: coachLearnerAssignments.id,
      learnerId: coachLearnerAssignments.learnerId
    })
    .from(coachLearnerAssignments)
    .where(eq(coachLearnerAssignments.coachId, coachId));

    if (assignments.length === 0) {
      return res.json({ 
        success: true, 
        data: [] 
      });
    }

    // Get all learner IDs assigned to this coach
    const learnerIds = assignments.map(assignment => assignment.learnerId);

    // Get learner information for all assigned learners
    const learners = await db.select({
      id: users.id,
      displayName: users.displayName,
      email: users.email,
      username: users.username,
      profileImage: users.profileImage
    })
    .from(users)
    .where(sql`${users.id} IN (${learnerIds.join(',')})`);

    // Get all linked goals for these learners
    const linkedGoals = await db.select({
      id: developmentGoals.id,
      title: developmentGoals.title,
      description: developmentGoals.description,
      status: developmentGoals.status,
      priority: developmentGoals.priority,
      progress: developmentGoals.progress,
      planId: developmentGoals.planId,
      specific: developmentGoals.specific,
      measurable: developmentGoals.measurable,
      achievable: developmentGoals.achievable,
      relevant: developmentGoals.relevant,
      timeBound: developmentGoals.timeBound,
      startDate: developmentGoals.startDate,
      targetCompletionDate: developmentGoals.targetCompletionDate,
      completedDate: developmentGoals.completedDate
    })
    .from(developmentGoals)
    .innerJoin(
      developmentPlans,
      eq(developmentGoals.planId, developmentPlans.id)
    )
    .where(
      and(
        sql`${developmentPlans.userId} IN (${learnerIds.join(',')})`,
        eq(developmentGoals.isLinkedToCoachingSessions, true)
      )
    );

    // Get all plans for these learners
    const plans = await db.select({
      id: developmentPlans.id,
      userId: developmentPlans.userId,
      title: developmentPlans.title,
      status: developmentPlans.status
    })
    .from(developmentPlans)
    .where(sql`${developmentPlans.userId} IN (${learnerIds.join(',')})`);

    // Group goals by learner
    const goalsByLearner = learners.map(learner => {
      // Find all plans for this learner
      const learnerPlans = plans.filter(plan => plan.userId === learner.id);
      
      // Find all goals for this learner
      const learnerGoals = linkedGoals.filter(goal => {
        // Find the plan for this goal
        const plan = plans.find(p => p.id === goal.planId);
        // Check if the plan belongs to this learner
        return plan && plan.userId === learner.id;
      });

      // Enhance the goals with plan information
      const goalsWithPlanInfo = learnerGoals.map(goal => {
        const plan = learnerPlans.find(p => p.id === goal.planId);
        return {
          ...goal,
          planTitle: plan ? plan.title : 'Unknown Plan',
          planStatus: plan ? plan.status : 'unknown'
        };
      });

      return {
        learner,
        goals: goalsWithPlanInfo
      };
    });

    res.json({
      success: true,
      data: goalsByLearner
    });
  } catch (error) {
    console.error('Error fetching linked goals for all learners:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch linked goals' });
  }
});

export default router;