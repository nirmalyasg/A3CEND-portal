import { Router } from "express";
import { storage } from "../storage";
import { requireAuth, requireCoach } from "../middleware/auth";
import { insertUserActivitySchema, insertGoalActivityMappingSchema } from "@shared/schema";
import { db } from "../db";
import { developmentPlans } from "@shared/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { 
  processActivityImmediate, 
  processActivityQueue, 
  getGoalActivityInsights 
} from "../services/activity-ai-service";

// Validation schemas for query parameters
const goalIdSchema = z.object({
  goalId: z.coerce.number().int().positive()
});

const activityTypeSchema = z.object({
  activityType: z.enum([
    "login", "logout", "course_start", "course_complete", "course_progress",
    "assessment_start", "assessment_complete", "webinar_attend", "webinar_complete",
    "coaching_session_attend", "goal_created", "goal_updated", "goal_completed",
    "profile_updated", "learning_path_enrolled", "learning_path_completed",
    "content_viewed", "content_downloaded", "practice_session", "reflection_entry",
    "peer_interaction", "mentor_session", "skill_assessment", "feedback_given",
    "feedback_received", "badge_earned", "milestone_reached", "study_group_join",
    "study_group_participate", "forum_post", "forum_comment", "search_activity",
    "recommendation_followed", "reminder_set", "reminder_completed", "note_created",
    "note_updated", "calendar_event_created", "calendar_event_attended", "other"
  ])
});

const dateRangeSchema = z.object({
  startDate: z.string().refine((date) => !isNaN(new Date(date).getTime()), {
    message: "Invalid start date format"
  }).transform((date) => new Date(date)),
  endDate: z.string().refine((date) => !isNaN(new Date(date).getTime()), {
    message: "Invalid end date format"
  }).transform((date) => new Date(date))
});

const limitSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50)
});

const periodSchema = z.object({
  period: z.enum(["day", "week", "month"])
});

// Helper function to check if user has access to a goal
async function checkGoalAccess(userId: number, goalId: number): Promise<boolean> {
  try {
    const goal = await storage.getDevelopmentGoalById(goalId);
    if (!goal) return false;
    
    // Check if user owns the goal
    if (goal.userId === userId) return true;
    
    // Check if user is a coach with access to this learner's goals
    // This would need additional implementation based on your coach-learner relationship model
    // For now, only allow goal owners
    return false;
  } catch (error) {
    console.error("[Activity Tracking] Error checking goal access:", error);
    return false;
  }
}

const router = Router();

// ===============================
// User Activity Tracking Routes
// ===============================

// Track a new user activity
router.post("/activity", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    const validated = insertUserActivitySchema.parse({
      ...req.body,
      userId,
    });

    const activity = await storage.createUserActivity(validated);
    
    res.json({
      success: true,
      data: activity,
      message: "Activity tracked successfully"
    });
  } catch (error) {
    console.error("[Activity Tracking] Error creating activity:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity data",
        errors: error.errors
      });
    }
    res.status(500).json({
      success: false,
      message: "Failed to track activity",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get user activities with pagination
router.get("/activities", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    const validated = limitSchema.parse(req.query);
    const activities = await storage.getUserActivities(userId, validated.limit);
    
    res.json({
      success: true,
      data: activities,
      count: activities.length
    });
  } catch (error) {
    console.error("[Activity Tracking] Error fetching activities:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid limit parameter",
        errors: error.errors
      });
    }
    res.status(500).json({
      success: false,
      message: "Failed to fetch activities",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get user activities by type
router.get("/activities/type/:activityType", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    const validated = activityTypeSchema.parse(req.params);
    const activities = await storage.getUserActivitiesByType(userId, validated.activityType);
    
    res.json({
      success: true,
      data: activities,
      count: activities.length,
      activityType: validated.activityType
    });
  } catch (error) {
    console.error("[Activity Tracking] Error fetching activities by type:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity type",
        errors: error.errors
      });
    }
    res.status(500).json({
      success: false,
      message: "Failed to fetch activities by type",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get user activities by date range
router.get("/activities/date-range", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    const validated = dateRangeSchema.parse(req.query);
    const activities = await storage.getUserActivitiesByDateRange(userId, validated.startDate, validated.endDate);
    
    res.json({
      success: true,
      data: activities,
      count: activities.length,
      dateRange: { startDate: validated.startDate, endDate: validated.endDate }
    });
  } catch (error) {
    console.error("[Activity Tracking] Error fetching activities by date range:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format. Use ISO date strings.",
        errors: error.errors
      });
    }
    res.status(500).json({
      success: false,
      message: "Failed to fetch activities by date range",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get user activity summary for a period
router.get("/summary/:period", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    const validated = periodSchema.parse(req.params);
    const summary = await storage.getUserActivitySummary(userId, validated.period);
    
    res.json({
      success: true,
      data: summary,
      period: validated.period
    });
  } catch (error) {
    console.error("[Activity Tracking] Error fetching activity summary:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid period. Must be 'day', 'week', or 'month'.",
        errors: error.errors
      });
    }
    res.status(500).json({
      success: false,
      message: "Failed to fetch activity summary",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// ===============================
// Goal-Activity Mapping Routes
// ===============================

// Create goal-activity mapping
router.post("/goal-mapping", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    const validated = insertGoalActivityMappingSchema.parse(req.body);
    
    // Check if user has access to this goal
    const hasAccess = await checkGoalAccess(userId, validated.goalId);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You do not have permission to create mappings for this goal."
      });
    }

    // SECURITY: Verify activity ownership before creating mapping
    const activity = await storage.getUserActivityById(validated.activityId);
    if (!activity) {
      return res.status(404).json({
        success: false,
        message: "Activity not found."
      });
    }
    
    if (activity.userId !== userId) {
      return res.status(403).json({
        success: false,
        message: "Access denied. This activity does not belong to you."
      });
    }

    const mapping = await storage.createGoalActivityMapping(validated);
    
    res.json({
      success: true,
      data: mapping,
      message: "Goal-activity mapping created successfully"
    });
  } catch (error) {
    console.error("[Activity Tracking] Error creating goal mapping:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid mapping data",
        errors: error.errors
      });
    }
    res.status(500).json({
      success: false,
      message: "Failed to create goal-activity mapping",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get all goal-activity mappings for the current user
router.get("/goal-mappings", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    const mappings = await storage.getAllGoalActivityMappingsForUser(userId);
    
    res.json({
      success: true,
      data: mappings,
      count: mappings.length
    });
  } catch (error) {
    console.error("[Activity Tracking] Error fetching user goal mappings:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch goal mappings",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get goal-activity mappings for a specific goal
router.get("/goal/:goalId/mappings", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    const validated = goalIdSchema.parse(req.params);
    const goalId = validated.goalId;
    
    // Check if user has access to this goal
    const hasAccess = await checkGoalAccess(userId, goalId);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You do not have permission to view this goal's mappings."
      });
    }

    const mappings = await storage.getGoalActivityMappings(goalId);
    
    res.json({
      success: true,
      data: mappings,
      count: mappings.length,
      goalId
    });
  } catch (error) {
    console.error("[Activity Tracking] Error fetching goal mappings:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid goal ID",
        errors: error.errors
      });
    }
    res.status(500).json({
      success: false,
      message: "Failed to fetch goal mappings",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get goal progress from activities
router.get("/goal/:goalId/progress", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    const validated = goalIdSchema.parse(req.params);
    const goalId = validated.goalId;
    
    // Check if user has access to this goal
    const hasAccess = await checkGoalAccess(userId, goalId);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You do not have permission to view this goal's progress."
      });
    }

    const progress = await storage.getGoalProgressFromActivities(goalId);
    
    res.json({
      success: true,
      data: progress,
      goalId
    });
  } catch (error) {
    console.error("[Activity Tracking] Error fetching goal progress:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid goal ID",
        errors: error.errors
      });
    }
    res.status(500).json({
      success: false,
      message: "Failed to fetch goal progress",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Bulk create goal-activity mappings
router.post("/goal-mappings/bulk", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    const mappingsData = z.array(insertGoalActivityMappingSchema).parse(req.body.mappings);
    
    // Check access for all goals being mapped
    const goalIds = [...new Set(mappingsData.map(m => m.goalId))];
    for (const goalId of goalIds) {
      const hasAccess = await checkGoalAccess(userId, goalId);
      if (!hasAccess) {
        return res.status(403).json({
          success: false,
          message: `Access denied. You do not have permission to create mappings for goal ID ${goalId}.`
        });
      }
    }

    const mappings = await storage.bulkCreateGoalActivityMappings(mappingsData);
    
    res.json({
      success: true,
      data: mappings,
      count: mappings.length,
      message: "Goal-activity mappings created successfully"
    });
  } catch (error) {
    console.error("[Activity Tracking] Error creating bulk goal mappings:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid mapping data",
        errors: error.errors
      });
    }
    res.status(500).json({
      success: false,
      message: "Failed to create goal-activity mappings",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// ===============================
// AI Processing Queue Routes
// ===============================

// Get next activities for AI processing (ADMIN/SYSTEM ONLY)
router.get("/ai-queue/next", requireAuth, async (req, res) => {
  try {
    // Restrict to admin users only - check user type
    const userType = req.user?.userType;
    if (userType !== 'admin' && userType !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: "Access denied. This endpoint is restricted to administrators."
      });
    }

    const validated = limitSchema.parse(req.query);
    const activities = await storage.getNextActivitiesForAIProcessing(validated.limit);
    
    res.json({
      success: true,
      data: activities,
      count: activities.length
    });
  } catch (error) {
    console.error("[Activity Tracking] Error fetching AI queue:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid limit parameter",
        errors: error.errors
      });
    }
    res.status(500).json({
      success: false,
      message: "Failed to fetch AI processing queue",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Update AI processing status (ADMIN/SYSTEM ONLY)
router.patch("/ai-queue/:queueId/status", requireAuth, async (req, res) => {
  try {
    // Restrict to admin users only
    const userType = req.user?.userType;
    if (userType !== 'admin' && userType !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: "Access denied. This endpoint is restricted to administrators."
      });
    }

    const queueIdSchema = z.object({
      queueId: z.string().transform((val) => {
        const num = parseInt(val);
        if (isNaN(num) || num <= 0) {
          throw new Error("Invalid queue ID");
        }
        return num;
      })
    });
    
    const validated = queueIdSchema.parse(req.params);
    const { status, error } = req.body;
    const updatedQueue = await storage.updateAIProcessingQueueStatus(validated.queueId, status, error);
    
    res.json({
      success: true,
      data: updatedQueue,
      message: "AI processing status updated"
    });
  } catch (error) {
    console.error("[Activity Tracking] Error updating AI queue status:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid queue ID",
        errors: error.errors
      });
    }
    res.status(500).json({
      success: false,
      message: "Failed to update AI processing status",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Mark activity as AI processed (ADMIN/SYSTEM ONLY)
router.patch("/activity/:activityId/ai-processed", requireAuth, async (req, res) => {
  try {
    // Restrict to admin users only
    const userType = req.user?.userType;
    if (userType !== 'admin' && userType !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: "Access denied. This endpoint is restricted to administrators."
      });
    }

    const activityIdSchema = z.object({
      activityId: z.string().transform((val) => {
        const num = parseInt(val);
        if (isNaN(num) || num <= 0) {
          throw new Error("Invalid activity ID");
        }
        return num;
      })
    });
    
    const validated = activityIdSchema.parse(req.params);
    const { insights } = req.body;
    const updatedActivity = await storage.markActivityAsAIProcessed(validated.activityId, insights);
    
    res.json({
      success: true,
      data: updatedActivity,
      message: "Activity marked as AI processed"
    });
  } catch (error) {
    console.error("[Activity Tracking] Error marking activity as AI processed:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity ID",
        errors: error.errors
      });
    }
    res.status(500).json({
      success: false,
      message: "Failed to mark activity as AI processed",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// AI Processing Endpoints

// Process activity immediately with AI
router.post("/process-activity/:activityId", requireAuth, async (req, res) => {
  try {
    const activityId = Number(req.params.activityId);
    if (isNaN(activityId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid activity ID"
      });
    }

    // Verify activity ownership
    const activity = await storage.getUserActivityById(activityId);
    if (!activity) {
      return res.status(404).json({
        success: false,
        error: "Activity not found"
      });
    }

    if (activity.userId !== req.user!.id) {
      return res.status(403).json({
        success: false,
        error: "Access denied. This activity does not belong to you."
      });
    }

    const result = await processActivityImmediate(req.user!.id, activityId);
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('[API] Error processing activity:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Failed to process activity"
    });
  }
});

// Process AI queue (admin only)
router.post("/process-queue", requireCoach, async (req, res) => {
  try {
    const { limit = 10 } = req.body;
    
    const result = await processActivityQueue(limit);
    
    res.json({
      success: true,
      data: result,
      message: `Processed ${result.processed} activities, ${result.errors} failed`
    });
  } catch (error) {
    console.error('[API] Error processing AI queue:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Failed to process queue"
    });
  }
});

// Get goal activity insights
router.get("/goal-insights/:goalId", requireAuth, async (req, res) => {
  try {
    const goalId = Number(req.params.goalId);
    if (isNaN(goalId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid goal ID"
      });
    }

    // Verify goal ownership by checking if it belongs to user's plans
    const goal = await storage.getDevelopmentGoalById(goalId);
    if (!goal) {
      return res.status(404).json({
        success: false,
        error: "Goal not found"
      });
    }

    // Get the goal's plan to verify ownership
    const userPlans = await storage.getDevelopmentPlansByUserId(req.user!.id);
    const userGoals = userPlans.flatMap(plan => plan.goals || []);
    const hasAccess = userGoals.some(userGoal => userGoal.id === goalId);

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        error: "Access denied. This goal does not belong to you."
      });
    }

    const insights = await getGoalActivityInsights(goalId);
    
    res.json({
      success: true,
      data: insights
    });
  } catch (error) {
    console.error('[API] Error getting goal insights:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Failed to get goal insights"
    });
  }
});

// ===============================
// UNIFIED PROGRESS API ENDPOINTS
// ===============================

// Get activities with their goal connections and progress contributions
router.get("/activities/with-progress", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    const validated = limitSchema.parse(req.query);
    
    // Get activities with their AI-generated goal mappings
    const activities = await storage.getUserActivitiesWithProgress(userId, validated.limit);
    
    res.json({
      success: true,
      data: activities,
      count: activities.length,
      message: "Activities with progress data retrieved successfully"
    });
  } catch (error) {
    console.error("[Activity Tracking] Error fetching activities with progress:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid limit parameter",
        errors: error.errors
      });
    }
    res.status(500).json({
      success: false,
      message: "Failed to fetch activities with progress",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get comprehensive progress analytics for the user
router.get("/progress/analytics", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    // Get comprehensive progress analytics
    const analytics = await storage.getUserProgressAnalytics(userId);
    
    res.json({
      success: true,
      data: analytics,
      message: "Progress analytics retrieved successfully"
    });
  } catch (error) {
    console.error("[Activity Tracking] Error fetching progress analytics:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch progress analytics",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get real-time AI insights and recommendations for the user
router.get("/progress/insights", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    // Get AI-powered insights and recommendations
    const insights = await storage.getUserProgressInsights(userId);
    
    res.json({
      success: true,
      data: insights,
      message: "Progress insights retrieved successfully"
    });
  } catch (error) {
    console.error("[Activity Tracking] Error fetching progress insights:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch progress insights",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get activity-to-goal mapping details for a specific activity
router.get("/activity/:activityId/mappings", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    const activityId = Number(req.params.activityId);
    if (isNaN(activityId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity ID"
      });
    }

    // Verify activity ownership
    const activity = await storage.getUserActivityById(activityId);
    if (!activity || activity.userId !== userId) {
      return res.status(403).json({
        success: false,
        message: "Access denied. This activity does not belong to you."
      });
    }

    // Get goal mappings for this activity
    const mappings = await storage.getActivityGoalMappings(activityId);
    
    res.json({
      success: true,
      data: mappings,
      count: mappings.length,
      activityId
    });
  } catch (error) {
    console.error("[Activity Tracking] Error fetching activity mappings:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch activity mappings",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get progress summary for all development plans
router.get("/progress/plans-summary", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    // Get progress summary for all user's development plans
    const summary = await storage.getUserPlansProgressSummary(userId);
    
    res.json({
      success: true,
      data: summary,
      message: "Plans progress summary retrieved successfully"
    });
  } catch (error) {
    console.error("[Activity Tracking] Error fetching plans progress summary:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch plans progress summary",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// ===============================
// GOAL DETAILS & LINKED ACTIVITIES
// ===============================

// Get goal details with plan information
router.get("/goals/:goalId/details", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    const goalId = Number(req.params.goalId);
    if (isNaN(goalId)) {
      return res.status(400).json({ success: false, message: "Invalid goal ID" });
    }

    // Get goal with plan information
    const goal = await storage.getDevelopmentGoalById(goalId);
    if (!goal) {
      return res.status(404).json({ success: false, message: "Goal not found" });
    }

    // Get the plan to verify ownership
    const planResults = await db.select()
      .from(developmentPlans)
      .where(eq(developmentPlans.id, goal.planId));
    
    const plan = planResults[0];
    if (!plan || plan.userId !== userId) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    res.json({
      success: true,
      data: {
        id: goal.id,
        title: goal.title,
        description: goal.description,
        status: goal.status,
        priority: goal.priority,
        progress: goal.progress || 0,
        targetDate: goal.targetDate,
        planId: goal.planId,
        planTitle: plan.title,
        createdAt: goal.createdAt,
      }
    });
  } catch (error) {
    console.error("[Activity Tracking] Error fetching goal details:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch goal details",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get activities linked to a specific goal
router.get("/goals/:goalId/activities", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    const goalId = Number(req.params.goalId);
    if (isNaN(goalId)) {
      return res.status(400).json({ success: false, message: "Invalid goal ID" });
    }

    // Verify goal ownership
    const goal = await storage.getDevelopmentGoalById(goalId);
    if (!goal) {
      return res.status(404).json({ success: false, message: "Goal not found" });
    }

    const planResults = await db.select()
      .from(developmentPlans)
      .where(eq(developmentPlans.id, goal.planId));
    
    const plan = planResults[0];
    if (!plan || plan.userId !== userId) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    // Get activities linked to this goal
    const linkedActivities = await storage.getGoalLinkedActivities(goalId);
    
    res.json({
      success: true,
      data: {
        activities: linkedActivities,
        totalContribution: linkedActivities.reduce((sum, a) => sum + (a.progressContribution || 0), 0),
        activityCount: linkedActivities.length
      }
    });
  } catch (error) {
    console.error("[Activity Tracking] Error fetching goal activities:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch goal activities",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// ===============================
// AI Processing Trigger (USER)
// ===============================

// Trigger AI processing for user's pending activities
router.post("/process-pending-activities", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    console.log(`[Activity Tracking] User ${userId} requested AI processing of pending activities`);

    // Get user's pending activities from the AI processing queue
    const pendingQueue = await storage.getUserPendingAIProcessing(userId);
    
    if (!pendingQueue || pendingQueue.length === 0) {
      return res.json({
        success: true,
        data: [],
        message: "No pending activities to process",
        count: 0
      });
    }

    console.log(`[Activity Tracking] Found ${pendingQueue.length} pending activities for user ${userId}`);

    // Import the AI processing service
    const { processActivityImmediate } = await import("../services/activity-ai-service");
    
    const processedResults = [];
    const errors = [];

    // Process each activity using AI
    for (const queueItem of pendingQueue) {
      try {
        console.log(`[Activity Tracking] Processing activity ${queueItem.activityId} for user ${userId}`);
        
        const result = await processActivityImmediate(userId, queueItem.activityId);
        processedResults.push({
          activityId: queueItem.activityId,
          success: true,
          mappings: result.recommendedMappings?.length || 0,
          insights: result.overallInsights
        });

        // Mark queue item as processed
        await storage.markActivityQueueItemProcessed(queueItem.id);
        
      } catch (error) {
        console.error(`[Activity Tracking] Error processing activity ${queueItem.activityId}:`, error);
        errors.push({
          activityId: queueItem.activityId,
          error: error instanceof Error ? error.message : "Processing failed"
        });
      }
    }

    console.log(`[Activity Tracking] AI processing completed for user ${userId}: ${processedResults.length} successful, ${errors.length} errors`);

    res.json({
      success: true,
      data: {
        processed: processedResults,
        errors: errors,
        totalProcessed: processedResults.length,
        totalErrors: errors.length
      },
      message: `Successfully processed ${processedResults.length} activities with AI${errors.length > 0 ? ` (${errors.length} errors)` : ''}`
    });

  } catch (error) {
    console.error("[Activity Tracking] Error in AI processing trigger:", error);
    res.status(500).json({
      success: false,
      message: "Failed to process activities with AI",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// ===============================
// HISTORICAL DATA BACKFILL
// ===============================

// Backfill historical activities from all completed items
router.post("/backfill-historical-activities", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    const userType = req.user?.userType;
    
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    // Only allow admin or the user themselves to backfill
    const { targetUserId } = req.body;
    const effectiveUserId = targetUserId || userId;
    
    if (effectiveUserId !== userId && userType !== 'admin' && userType !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: "Access denied. You can only backfill your own activities."
      });
    }

    console.log(`[Activity Backfill] Starting backfill for user ${effectiveUserId}`);
    
    const { db } = await import('../db');
    const { 
      courseEnrollments, 
      webinarEnrollments, 
      assessmentAssignments,
      coachingSessions,
      roleplaySession,
      developmentGoals,
      hrmsProfiles
    } = await import('@shared/schema');
    const { eq, and, isNotNull } = await import('drizzle-orm');
    
    const results = {
      courses: 0,
      webinars: 0,
      assessments: 0,
      coachingSessions: 0,
      aiScenarios: 0,
      goals: 0,
      errors: [] as any[]
    };

    // Get employee ID for course/webinar lookups
    let employeeId = null;
    try {
      const employee = await storage.getEmployeeByUserId(effectiveUserId);
      employeeId = employee?.employeeId;
    } catch (err) {
      console.log('[Activity Backfill] Could not fetch employee ID:', err);
    }

    // 1. Backfill course completions
    if (employeeId) {
      try {
        const completedCourses = await db
          .select()
          .from(courseEnrollments)
          .where(
            and(
              eq(courseEnrollments.employeeId, employeeId),
              eq(courseEnrollments.status, 'completed')
            )
          );

        for (const enrollment of completedCourses) {
          try {
            const course = await storage.getCourseById(enrollment.courseId);
            const activityData = {
              userId: effectiveUserId,
              activityType: 'course_completion' as const,
              description: `Completed course: ${course?.title || 'Unknown Course'}`,
              metadata: {
                courseId: enrollment.courseId,
                courseTitle: course?.title,
                enrollmentId: enrollment.id,
                finalProgress: enrollment.progress,
                completedAt: enrollment.completedAt,
                backfilled: true
              },
              duration: 0,
              sourceSystem: 'course_enrollment',
              timestamp: enrollment.completedAt || enrollment.updatedAt || new Date()
            };

            await storage.createUserActivity(activityData);
            results.courses++;
          } catch (err) {
            results.errors.push({ type: 'course', id: enrollment.id, error: String(err) });
          }
        }
      } catch (err) {
        console.error('[Activity Backfill] Error backfilling courses:', err);
      }
    }

    // 2. Backfill webinar completions
    if (employeeId) {
      try {
        const completedWebinars = await db
          .select()
          .from(webinarEnrollments)
          .where(
            and(
              eq(webinarEnrollments.employeeId, employeeId),
              eq(webinarEnrollments.attendanceStatus, 'attended')
            )
          );

        for (const enrollment of completedWebinars) {
          try {
            const webinar = await storage.getWebinarById(enrollment.webinarId);
            const activityData = {
              userId: effectiveUserId,
              activityType: 'webinar_attend' as const,
              description: `Attended webinar: ${webinar?.title || 'Unknown Webinar'}`,
              metadata: {
                webinarId: enrollment.webinarId,
                webinarTitle: webinar?.title,
                enrollmentId: enrollment.id,
                attendanceStatus: enrollment.attendanceStatus,
                backfilled: true
              },
              duration: webinar?.duration || 0,
              sourceSystem: 'webinar_enrollment',
              timestamp: enrollment.updatedAt || new Date()
            };

            await storage.createUserActivity(activityData);
            results.webinars++;
          } catch (err) {
            results.errors.push({ type: 'webinar', id: enrollment.id, error: String(err) });
          }
        }
      } catch (err) {
        console.error('[Activity Backfill] Error backfilling webinars:', err);
      }
    }

    // 3. Backfill assessment completions
    try {
      const completedAssessments = await db
        .select()
        .from(assessmentAssignments)
        .where(
          and(
            eq(assessmentAssignments.assignedToUserId, effectiveUserId),
            eq(assessmentAssignments.status, 'completed')
          )
        );

      for (const assignment of completedAssessments) {
        try {
          const assessment = await storage.getAssessmentById(assignment.assessmentId);
          const activityData = {
            userId: effectiveUserId,
            activityType: 'assessment_completion' as const,
            description: `Completed assessment: ${assessment?.title || 'Unknown Assessment'}`,
            metadata: {
              assessmentId: assignment.assessmentId,
              assessmentTitle: assessment?.title,
              assessmentAssignmentId: assignment.id,
              completedAt: assignment.completedAt,
              backfilled: true
            },
            duration: 0,
            sourceSystem: 'assessment_360',
            timestamp: assignment.completedAt || assignment.updatedAt || new Date()
          };

          await storage.createUserActivity(activityData);
          results.assessments++;
        } catch (err) {
          results.errors.push({ type: 'assessment', id: assignment.id, error: String(err) });
        }
      }
    } catch (err) {
      console.error('[Activity Backfill] Error backfilling assessments:', err);
    }

    // 4. Backfill coaching session completions
    try {
      const completedSessions = await db
        .select()
        .from(coachingSessions)
        .where(
          and(
            eq(coachingSessions.userId, effectiveUserId),
            eq(coachingSessions.status, 'completed')
          )
        );

      for (const session of completedSessions) {
        try {
          const coach = await storage.getCoachById(session.coachId);
          const activityData = {
            userId: effectiveUserId,
            activityType: 'coaching_session_complete' as const,
            description: `Completed coaching session with ${coach?.name || 'coach'}`,
            metadata: {
              sessionId: session.id,
              coachId: session.coachId,
              coachName: coach?.name,
              topic: session.topic,
              duration: session.duration,
              scheduledAt: session.scheduledAt,
              backfilled: true
            },
            duration: session.duration || 0,
            sourceSystem: 'coaching_session',
            timestamp: session.updatedAt || new Date()
          };

          await storage.createUserActivity(activityData);
          results.coachingSessions++;
        } catch (err) {
          results.errors.push({ type: 'coaching_session', id: session.id, error: String(err) });
        }
      }
    } catch (err) {
      console.error('[Activity Backfill] Error backfilling coaching sessions:', err);
    }

    // 5. Backfill AI scenario completions
    try {
      const { transcripts } = await import('@shared/schema');
      
      const completedScenarios = await db
        .select()
        .from(roleplaySession)
        .where(eq(roleplaySession.userId, effectiveUserId));

      for (const session of completedScenarios) {
        try {
          // Extract avatar name from avatarId (e.g., "Graham_ProfessionalLook_public" -> "Graham")
          const avatarName = session.avatarId?.split('_')[0] || 'Unknown Avatar';
          
          // Try to get scenario context from transcripts
          let scenarioContext = null;
          try {
            const transcript = await db
              .select()
              .from(transcripts)
              .where(eq(transcripts.sessionId, session.id.toString()))
              .limit(1);
            
            if (transcript.length > 0 && transcript[0].context) {
              scenarioContext = transcript[0].context;
            }
          } catch (err) {
            console.log('[Backfill] Could not fetch transcript for session', session.id);
          }
          
          // Create description with scenario context if available
          const description = scenarioContext 
            ? `AI Roleplay with ${avatarName}: ${scenarioContext.length > 80 ? scenarioContext.substring(0, 77) + '...' : scenarioContext}`
            : `Completed AI roleplay session with ${avatarName}`;
          
          const activityData = {
            userId: effectiveUserId,
            activityType: 'ai_scenario_complete' as const,
            description: description,
            metadata: {
              roleplaySessionId: session.id,
              avatarId: session.avatarId,
              avatarName: avatarName,
              knowledgeId: session.knowledgeId,
              scenarioContext: scenarioContext,
              duration: session.duration,
              backfilled: true
            },
            duration: session.duration || 0,
            sourceSystem: 'ai_roleplay',
            timestamp: session.endTime || session.startTime || new Date()
          };

          await storage.createUserActivity(activityData);
          results.aiScenarios++;
        } catch (err) {
          results.errors.push({ type: 'ai_scenario', id: session.id, error: String(err) });
        }
      }
    } catch (err) {
      console.error('[Activity Backfill] Error backfilling AI scenarios:', err);
    }

    // 6. Backfill goal creations
    try {
      const userPlans = await storage.getDevelopmentPlansByUserId(effectiveUserId);
      const userGoals = userPlans.flatMap(plan => plan.goals || []);

      for (const goal of userGoals) {
        try {
          const plan = userPlans.find(p => p.id === goal.planId);
          const activityData = {
            userId: effectiveUserId,
            activityType: 'goal_create' as const,
            description: `Created development goal: ${goal.title}`,
            metadata: {
              goalId: goal.id,
              goalTitle: goal.title,
              planId: goal.planId,
              planTitle: plan?.title,
              priority: goal.priority,
              backfilled: true
            },
            duration: 0,
            sourceSystem: 'development_goal',
            timestamp: goal.createdAt || new Date()
          };

          await storage.createUserActivity(activityData);
          results.goals++;
        } catch (err) {
          results.errors.push({ type: 'goal', id: goal.id, error: String(err) });
        }
      }
    } catch (err) {
      console.error('[Activity Backfill] Error backfilling goals:', err);
    }

    console.log(`[Activity Backfill] Completed for user ${effectiveUserId}:`, results);

    // Queue all newly created activities for AI processing
    const totalActivities = results.courses + results.webinars + results.assessments + results.coachingSessions + results.aiScenarios + results.goals;
    if (totalActivities > 0) {
      try {
        console.log(`[Activity Backfill] Queueing ${totalActivities} activities for AI processing`);
        await processActivityQueue();
        console.log(`[Activity Backfill] Successfully queued activities for AI processing`);
      } catch (queueError) {
        console.error('[Activity Backfill] Error queueing activities for AI processing:', queueError);
        // Don't fail the backfill if queueing fails - activities are created
      }
    }

    res.json({
      success: true,
      data: {
        summary: {
          courses: results.courses,
          webinars: results.webinars,
          assessments: results.assessments,
          coachingSessions: results.coachingSessions,
          aiScenarios: results.aiScenarios,
          goals: results.goals,
          totalActivities,
          errors: results.errors.length
        },
        errors: results.errors
      },
      message: `Successfully backfilled ${totalActivities} historical activities and queued them for AI processing`
    });

  } catch (error) {
    console.error("[Activity Backfill] Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to backfill historical activities",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

export const activityTrackingRouter = router;