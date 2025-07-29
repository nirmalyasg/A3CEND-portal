import { Request, Response, Router } from "express";
import { requireAuth } from "../middleware/auth";
import { 
  createSessionSummary,
  generateReflectiveQuestions,
  createGoalReminderNudge,
  createMotivationalNudge,
  generateWeeklySnapshot,
  getUserAISettings,
  updateUserAISettings
} from "../utils/ai-assistant-service";
import { 
  aiSessionSummaries,
  aiReflectiveQuestions,
  aiNudges,
  aiWeeklySnapshots,
  aiAssistantSettings,
  insertAiReflectiveQuestionSchema,
  updateAiAssistantSettingsSchema
} from "@shared/schema";
import { db } from "../db";
import { eq, and, desc, gte, lte, sql } from "drizzle-orm";

const router = Router();

// =====================
// Session Summaries API
// =====================

// Generate AI summary for a coaching session
router.post("/sessions/:sessionId/summary", requireAuth, async (req: Request, res: Response) => {
  try {
    const sessionId = parseInt(req.params.sessionId);
    const authorId = req.user!.id;

    if (isNaN(sessionId)) {
      return res.status(400).json({ success: false, message: "Invalid session ID" });
    }

    // Check if summary already exists
    const existingSummary = await db
      .select()
      .from(aiSessionSummaries)
      .where(eq(aiSessionSummaries.sessionId, sessionId))
      .limit(1);

    if (existingSummary[0]) {
      return res.json({ 
        success: true, 
        summary: existingSummary[0],
        message: "Summary already exists" 
      });
    }

    // Generate new summary
    const summary = await createSessionSummary(sessionId, authorId);
    
    if (!summary) {
      return res.status(500).json({ 
        success: false, 
        message: "Failed to generate session summary" 
      });
    }

    res.json({ success: true, summary });
  } catch (error) {
    console.error("Error generating session summary:", error);
    res.status(500).json({ 
      success: false, 
      message: "Internal server error" 
    });
  }
});

// Get session summaries for a user
router.get("/sessions/summaries", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = parseInt(req.query.offset as string) || 0;

    const summaries = await db
      .select({
        summary: aiSessionSummaries,
        sessionTopic: sql<string>`coaching_sessions.topic`,
        sessionDate: sql<Date>`coaching_sessions.scheduled_at`
      })
      .from(aiSessionSummaries)
      .leftJoin(sql`coaching_sessions`, eq(aiSessionSummaries.sessionId, sql`coaching_sessions.id`))
      .where(eq(aiSessionSummaries.authorId, userId))
      .orderBy(desc(aiSessionSummaries.createdAt))
      .limit(limit)
      .offset(offset);

    res.json({ success: true, summaries });
  } catch (error) {
    console.error("Error fetching session summaries:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to fetch session summaries" 
    });
  }
});

// =====================
// Reflective Questions API
// =====================

// Generate reflective questions for a user
router.post("/questions/generate", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const { context } = req.body;

    const questions = await generateReflectiveQuestions(userId, context || {});
    
    // Save questions to database
    const questionRecords = questions.map(questionText => ({
      userId,
      questionText,
      questionType: context?.type || "general" as const,
      relatedSkillId: context?.skillId || null,
      relatedGoalId: context?.goalId || null,
      context: context || {},
      status: "draft" as const
    }));

    const savedQuestions = await db
      .insert(aiReflectiveQuestions)
      .values(questionRecords)
      .returning();

    res.json({ success: true, questions: savedQuestions });
  } catch (error) {
    console.error("Error generating reflective questions:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to generate reflective questions" 
    });
  }
});

// Get reflective questions for a user
router.get("/questions", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const status = req.query.status as string;
    const limit = parseInt(req.query.limit as string) || 10;

    let query = db
      .select()
      .from(aiReflectiveQuestions)
      .where(eq(aiReflectiveQuestions.userId, userId));

    if (status) {
      query = query.where(eq(aiReflectiveQuestions.status, status as any));
    }

    const questions = await query
      .orderBy(desc(aiReflectiveQuestions.createdAt))
      .limit(limit);

    res.json({ success: true, questions });
  } catch (error) {
    console.error("Error fetching reflective questions:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to fetch reflective questions" 
    });
  }
});

// Answer a reflective question
router.post("/questions/:questionId/answer", requireAuth, async (req: Request, res: Response) => {
  try {
    const questionId = parseInt(req.params.questionId);
    const { answer } = req.body;
    const userId = req.user!.id;

    if (isNaN(questionId) || !answer) {
      return res.status(400).json({ 
        success: false, 
        message: "Invalid question ID or missing answer" 
      });
    }

    const [updatedQuestion] = await db
      .update(aiReflectiveQuestions)
      .set({
        userResponse: answer,
        answeredAt: new Date(),
        status: "answered",
        updatedAt: new Date()
      })
      .where(
        and(
          eq(aiReflectiveQuestions.id, questionId),
          eq(aiReflectiveQuestions.userId, userId)
        )
      )
      .returning();

    if (!updatedQuestion) {
      return res.status(404).json({ 
        success: false, 
        message: "Question not found" 
      });
    }

    res.json({ success: true, question: updatedQuestion });
  } catch (error) {
    console.error("Error answering reflective question:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to answer question" 
    });
  }
});

// =====================
// Nudges API
// =====================

// Get nudges for a user
router.get("/nudges", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const status = req.query.status as string;
    const type = req.query.type as string;
    const limit = parseInt(req.query.limit as string) || 20;

    let query = db
      .select()
      .from(aiNudges)
      .where(eq(aiNudges.userId, userId));

    if (status) {
      query = query.where(eq(aiNudges.status, status as any));
    }

    if (type) {
      query = query.where(eq(aiNudges.nudgeType, type as any));
    }

    const nudges = await query
      .orderBy(desc(aiNudges.scheduledFor))
      .limit(limit);

    res.json({ success: true, nudges });
  } catch (error) {
    console.error("Error fetching nudges:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to fetch nudges" 
    });
  }
});

// Mark nudge as seen
router.post("/nudges/:nudgeId/seen", requireAuth, async (req: Request, res: Response) => {
  try {
    const nudgeId = parseInt(req.params.nudgeId);
    const userId = req.user!.id;

    if (isNaN(nudgeId)) {
      return res.status(400).json({ success: false, message: "Invalid nudge ID" });
    }

    const [updatedNudge] = await db
      .update(aiNudges)
      .set({
        status: "seen",
        metadata: sql`jsonb_set(COALESCE(metadata, '{}'), '{seenAt}', to_jsonb(now()))`,
        updatedAt: new Date()
      })
      .where(
        and(
          eq(aiNudges.id, nudgeId),
          eq(aiNudges.userId, userId)
        )
      )
      .returning();

    if (!updatedNudge) {
      return res.status(404).json({ 
        success: false, 
        message: "Nudge not found" 
      });
    }

    res.json({ success: true, nudge: updatedNudge });
  } catch (error) {
    console.error("Error marking nudge as seen:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to update nudge" 
    });
  }
});

// Dismiss nudge
router.post("/nudges/:nudgeId/dismiss", requireAuth, async (req: Request, res: Response) => {
  try {
    const nudgeId = parseInt(req.params.nudgeId);
    const userId = req.user!.id;

    if (isNaN(nudgeId)) {
      return res.status(400).json({ success: false, message: "Invalid nudge ID" });
    }

    const [updatedNudge] = await db
      .update(aiNudges)
      .set({
        status: "dismissed",
        metadata: sql`jsonb_set(COALESCE(metadata, '{}'), '{dismissedAt}', to_jsonb(now()))`,
        updatedAt: new Date()
      })
      .where(
        and(
          eq(aiNudges.id, nudgeId),
          eq(aiNudges.userId, userId)
        )
      )
      .returning();

    if (!updatedNudge) {
      return res.status(404).json({ 
        success: false, 
        message: "Nudge not found" 
      });
    }

    res.json({ success: true, nudge: updatedNudge });
  } catch (error) {
    console.error("Error dismissing nudge:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to dismiss nudge" 
    });
  }
});

// Create goal reminder nudge
router.post("/nudges/goal-reminder", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const { goalId } = req.body;

    if (!goalId) {
      return res.status(400).json({ 
        success: false, 
        message: "Goal ID is required" 
      });
    }

    await createGoalReminderNudge(userId, goalId);
    
    res.json({ success: true, message: "Goal reminder nudge created" });
  } catch (error) {
    console.error("Error creating goal reminder:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to create goal reminder" 
    });
  }
});

// Create motivational nudge
router.post("/nudges/motivation", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;

    await createMotivationalNudge(userId);
    
    res.json({ success: true, message: "Motivational nudge created" });
  } catch (error) {
    console.error("Error creating motivational nudge:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to create motivational nudge" 
    });
  }
});

// =====================
// Weekly Snapshots API
// =====================

// Generate weekly snapshot
router.post("/snapshots/generate", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const { weekStart, weekEnd } = req.body;

    if (!weekStart || !weekEnd) {
      return res.status(400).json({ 
        success: false, 
        message: "Week start and end dates are required" 
      });
    }

    const snapshot = await generateWeeklySnapshot(
      userId, 
      new Date(weekStart), 
      new Date(weekEnd)
    );

    if (!snapshot) {
      return res.status(500).json({ 
        success: false, 
        message: "Failed to generate weekly snapshot" 
      });
    }

    res.json({ success: true, snapshot });
  } catch (error) {
    console.error("Error generating weekly snapshot:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to generate weekly snapshot" 
    });
  }
});

// Get weekly snapshots for a user
router.get("/snapshots", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = parseInt(req.query.offset as string) || 0;

    const snapshots = await db
      .select()
      .from(aiWeeklySnapshots)
      .where(eq(aiWeeklySnapshots.userId, userId))
      .orderBy(desc(aiWeeklySnapshots.weekStartDate))
      .limit(limit)
      .offset(offset);

    res.json({ success: true, snapshots });
  } catch (error) {
    console.error("Error fetching weekly snapshots:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to fetch weekly snapshots" 
    });
  }
});

// Get current week snapshot
router.get("/snapshots/current-week", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    
    // Calculate current week boundaries (Monday to Sunday)
    const now = new Date();
    const dayOfWeek = now.getDay();
    const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Sunday is 0, Monday is 1
    
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - daysFromMonday);
    weekStart.setHours(0, 0, 0, 0);
    
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    // Check if snapshot already exists for this week
    let snapshot = await db
      .select()
      .from(aiWeeklySnapshots)
      .where(
        and(
          eq(aiWeeklySnapshots.userId, userId),
          eq(aiWeeklySnapshots.weekStartDate, weekStart)
        )
      )
      .limit(1);

    if (!snapshot[0]) {
      // Generate new snapshot
      const newSnapshot = await generateWeeklySnapshot(userId, weekStart, weekEnd);
      if (newSnapshot) {
        snapshot = [newSnapshot];
      }
    }

    res.json({ 
      success: true, 
      snapshot: snapshot[0] || null,
      weekStart,
      weekEnd 
    });
  } catch (error) {
    console.error("Error fetching current week snapshot:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to fetch current week snapshot" 
    });
  }
});

// =====================
// AI Assistant Settings API
// =====================

// Get AI assistant settings
router.get("/settings", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const settings = await getUserAISettings(userId);
    
    res.json({ success: true, settings });
  } catch (error) {
    console.error("Error fetching AI settings:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to fetch AI settings" 
    });
  }
});

// Update AI assistant settings
router.post("/settings", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const updates = req.body;

    // Validate updates using Zod schema
    const validatedUpdates = updateAiAssistantSettingsSchema.parse(updates);
    
    const settings = await updateUserAISettings(userId, validatedUpdates);
    
    if (!settings) {
      return res.status(500).json({ 
        success: false, 
        message: "Failed to update AI settings" 
      });
    }

    res.json({ success: true, settings });
  } catch (error) {
    console.error("Error updating AI settings:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to update AI settings" 
    });
  }
});

// =====================
// Dashboard Data API
// =====================

// Get AI assistant dashboard data
router.get("/dashboard", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;

    // Get latest data
    const [recentSummaries, pendingQuestions, activeNudges, currentWeekSnapshot] = await Promise.all([
      // Recent session summaries (last 5)
      db.select({
        id: aiSessionSummaries.id,
        sessionId: aiSessionSummaries.sessionId,
        summaryContent: aiSessionSummaries.summaryContent,
        sentiment: aiSessionSummaries.sentiment,
        createdAt: aiSessionSummaries.createdAt,
        sessionTopic: sql<string>`coaching_sessions.topic`
      })
        .from(aiSessionSummaries)
        .leftJoin(sql`coaching_sessions`, eq(aiSessionSummaries.sessionId, sql`coaching_sessions.id`))
        .where(eq(aiSessionSummaries.authorId, userId))
        .orderBy(desc(aiSessionSummaries.createdAt))
        .limit(5),

      // Pending reflective questions
      db.select()
        .from(aiReflectiveQuestions)
        .where(
          and(
            eq(aiReflectiveQuestions.userId, userId),
            eq(aiReflectiveQuestions.status, "approved")
          )
        )
        .orderBy(desc(aiReflectiveQuestions.createdAt))
        .limit(3),

      // Active nudges (not seen or dismissed)
      db.select()
        .from(aiNudges)
        .where(
          and(
            eq(aiNudges.userId, userId),
            eq(aiNudges.status, "scheduled")
          )
        )
        .orderBy(desc(aiNudges.scheduledFor))
        .limit(5),

      // Current week snapshot
      (() => {
        const now = new Date();
        const dayOfWeek = now.getDay();
        const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - daysFromMonday);
        weekStart.setHours(0, 0, 0, 0);

        return db.select()
          .from(aiWeeklySnapshots)
          .where(
            and(
              eq(aiWeeklySnapshots.userId, userId),
              eq(aiWeeklySnapshots.weekStartDate, weekStart)
            )
          )
          .limit(1);
      })()
    ]);

    res.json({
      success: true,
      dashboard: {
        recentSummaries,
        pendingQuestions,
        activeNudges,
        currentWeekSnapshot: currentWeekSnapshot[0] || null,
        stats: {
          totalSummaries: recentSummaries.length,
          pendingQuestions: pendingQuestions.length,
          activeNudges: activeNudges.length,
          hasWeeklySnapshot: !!currentWeekSnapshot[0]
        }
      }
    });
  } catch (error) {
    console.error("Error fetching AI assistant dashboard:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to fetch dashboard data" 
    });
  }
});

export default router;