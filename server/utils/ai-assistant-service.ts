import { openai } from "./openai-client";
import { db } from "../db";
import { 
  aiSessionSummaries,
  aiReflectiveQuestions,
  aiNudges,
  aiWeeklySnapshots,
  aiAssistantSettings,
  sessionNotes,
  coachingSessions,
  developmentGoals,
  users,
  assessmentAssignments,
  assessmentResponses,
  skills,
  AiSessionSummary,
  AiReflectiveQuestion,
  AiNudge,
  AiWeeklySnapshot,
  InsertAiSessionSummary,
  InsertAiReflectiveQuestion,
  InsertAiNudge,
  InsertAiWeeklySnapshot,
  InsertAiAssistantSettings
} from "@shared/schema";
import { eq, and, desc, gte, lte, sql, isNull } from "drizzle-orm";

// =====================
// AI Session Summary Service
// =====================

export interface SessionSummaryData {
  sessionId: number;
  sessionNotes: Array<{
    content: string;
    noteType: string;
    authorName: string;
    timestamp: Date;
  }>;
  sessionDetails: {
    topic: string;
    duration: number;
    scheduledAt: Date;
    coachName: string;
    learnerName: string;
  };
}

export async function generateSessionSummary(data: SessionSummaryData): Promise<{
  summary: string;
  highlights: string[];
  actionItems: Array<{
    id: string;
    description: string;
    assignee: string;
    priority: "low" | "medium" | "high";
    status: "pending" | "in_progress" | "completed";
  }>;
  sentiment: "positive" | "neutral" | "negative";
  confidence: number;
}> {
  try {
    // Prepare context for OpenAI
    const notesContext = data.sessionNotes
      .map(note => `[${note.noteType}] ${note.authorName}: ${note.content}`)
      .join('\n');

    const prompt = `
    You are an AI assistant analyzing a coaching session. Please provide a comprehensive summary based on the following information:

    **Session Details:**
    - Topic: ${data.sessionDetails.topic}
    - Duration: ${data.sessionDetails.duration} minutes
    - Coach: ${data.sessionDetails.coachName}
    - Learner: ${data.sessionDetails.learnerName}
    - Date: ${data.sessionDetails.scheduledAt.toLocaleDateString()}

    **Session Notes:**
    ${notesContext}

    Please analyze this coaching session and provide:

    1. **Summary**: A concise 2-3 sentence overview of the session's main outcomes and discussions
    2. **Key Highlights**: 3-5 bullet points of the most important insights, breakthroughs, or discussions
    3. **Action Items**: Extract specific action items mentioned, with clear assignee and priority
    4. **Sentiment**: Overall tone of the session (positive/neutral/negative)
    5. **Confidence**: Your confidence level in this analysis (0-100)

    Format your response as JSON with this structure:
    {
      "summary": "string",
      "highlights": ["string1", "string2", ...],
      "actionItems": [
        {
          "id": "unique-id",
          "description": "action description",
          "assignee": "person responsible",
          "priority": "high|medium|low",
          "status": "pending"
        }
      ],
      "sentiment": "positive|neutral|negative",
      "confidence": number
    }
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        { 
          role: "system", 
          content: "You are an expert coaching session analyst. Provide accurate, actionable insights from coaching sessions." 
        },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 1500
    });

    const result = JSON.parse(response.choices[0]?.message?.content || "{}");
    
    return {
      summary: result.summary || "Session summary could not be generated.",
      highlights: result.highlights || [],
      actionItems: result.actionItems || [],
      sentiment: result.sentiment || "neutral",
      confidence: result.confidence || 50
    };
  } catch (error) {
    console.error("Error generating session summary:", error);
    throw new Error("Failed to generate session summary");
  }
}

export async function createSessionSummary(sessionId: number, authorId: number): Promise<AiSessionSummary | null> {
  try {
    // Get session details
    const sessionData = await db
      .select({
        session: coachingSessions,
        coachName: sql<string>`coach_users.display_name`,
        learnerName: sql<string>`learner_users.display_name`
      })
      .from(coachingSessions)
      .leftJoin(users, eq(coachingSessions.userId, users.id))
      .where(eq(coachingSessions.id, sessionId))
      .limit(1);

    if (!sessionData[0]) {
      throw new Error("Session not found");
    }

    // Get session notes
    const notes = await db
      .select({
        content: sessionNotes.content,
        noteType: sessionNotes.noteType,
        authorName: sql<string>`users.display_name`,
        timestamp: sessionNotes.timestamp
      })
      .from(sessionNotes)
      .leftJoin(users, eq(sessionNotes.authorId, users.id))
      .where(eq(sessionNotes.sessionId, sessionId))
      .orderBy(sessionNotes.timestamp);

    // Generate summary using AI
    const summaryData: SessionSummaryData = {
      sessionId,
      sessionNotes: notes.map(note => ({
        content: note.content,
        noteType: note.noteType || "note",
        authorName: note.authorName || "Unknown",
        timestamp: note.timestamp || new Date()
      })),
      sessionDetails: {
        topic: sessionData[0].session.topic,
        duration: sessionData[0].session.durationMinutes || 60,
        scheduledAt: sessionData[0].session.scheduledAt,
        coachName: sessionData[0].coachName || "Unknown Coach",
        learnerName: sessionData[0].learnerName || "Unknown Learner"
      }
    };

    const aiResult = await generateSessionSummary(summaryData);

    // Save to database
    const summaryRecord: InsertAiSessionSummary = {
      sessionId,
      authorId,
      summaryContent: aiResult.summary,
      keyHighlights: aiResult.highlights,
      actionItems: aiResult.actionItems,
      sentiment: aiResult.sentiment,
      confidence: aiResult.confidence,
      processingStatus: "completed"
    };

    const [createdSummary] = await db
      .insert(aiSessionSummaries)
      .values(summaryRecord)
      .returning();

    return createdSummary;
  } catch (error) {
    console.error("Error creating session summary:", error);
    // Create failed record
    await db.insert(aiSessionSummaries).values({
      sessionId,
      authorId,
      summaryContent: "Failed to generate summary",
      keyHighlights: [],
      actionItems: [],
      processingStatus: "failed",
      errorMessage: error instanceof Error ? error.message : "Unknown error"
    });
    return null;
  }
}

// =====================
// AI Reflective Questions Service
// =====================

export async function generateReflectiveQuestions(userId: number, context: {
  assessmentGaps?: string[];
  recentGoals?: Array<{ title: string; progress: number; status: string }>;
  recentSessions?: number;
  skillFocus?: string;
}): Promise<string[]> {
  try {
    const prompt = `
    You are an AI coaching assistant generating reflective questions for a learner. Based on the following context, create 2-3 thoughtful, personalized questions that will help the learner reflect on their development journey.

    **Context:**
    ${context.assessmentGaps ? `- Assessment gaps identified: ${context.assessmentGaps.join(', ')}` : ''}
    ${context.recentGoals ? `- Current goals: ${context.recentGoals.map(g => `${g.title} (${g.progress}% complete, ${g.status})`).join(', ')}` : ''}
    ${context.recentSessions ? `- Recent coaching sessions: ${context.recentSessions}` : ''}
    ${context.skillFocus ? `- Current skill focus: ${context.skillFocus}` : ''}

    Guidelines:
    - Questions should be thought-provoking and encourage self-reflection
    - Focus on growth, learning, and development
    - Be specific to the context provided
    - Avoid yes/no questions
    - Encourage introspection about behaviors, assumptions, and growth opportunities

    Return only a JSON array of questions: ["question1", "question2", "question3"]
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        { 
          role: "system", 
          content: "You are an expert coaching question generator. Create questions that promote deep reflection and learning." 
        },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 500
    });

    const result = JSON.parse(response.choices[0]?.message?.content || "[]");
    return Array.isArray(result) ? result : result.questions || [];
  } catch (error) {
    console.error("Error generating reflective questions:", error);
    return [
      "What insights from your recent coaching sessions have had the biggest impact on your thinking?",
      "Looking at your current development goals, what patterns do you notice in your approach to learning?",
      "What assumptions about your capabilities might be limiting your growth potential?"
    ];
  }
}

// =====================
// AI Nudges Service
// =====================

export async function createGoalReminderNudge(userId: number, goalId: number): Promise<void> {
  try {
    // Get goal details
    const goal = await db
      .select()
      .from(developmentGoals)
      .where(eq(developmentGoals.id, goalId))
      .limit(1);

    if (!goal[0]) return;

    const goalData = goal[0];
    let content = "";
    let title = "";

    if (goalData.targetCompletionDate && new Date(goalData.targetCompletionDate) < new Date()) {
      title = "Goal Deadline Approaching";
      content = `Your goal "${goalData.title}" is approaching its target completion date. Current progress: ${goalData.progress}%. Consider reviewing your action plan and adjusting your approach if needed.`;
    } else if (goalData.progress < 50) {
      title = "Goal Progress Check-in";
      content = `You're making progress on "${goalData.title}" (${goalData.progress}% complete). What's one small step you could take today to move closer to achieving this goal?`;
    } else {
      title = "Goal Achievement Momentum";
      content = `Great progress on "${goalData.title}"! You're ${goalData.progress}% complete. What strategies have been working well for you? How can you maintain this momentum?`;
    }

    await db.insert(aiNudges).values({
      userId,
      nudgeType: "goal_reminder",
      title,
      content,
      relatedGoalId: goalId,
      priority: goalData.priority as "low" | "medium" | "high",
      scheduledFor: new Date(),
      status: "scheduled"
    });
  } catch (error) {
    console.error("Error creating goal reminder nudge:", error);
  }
}

export async function createMotivationalNudge(userId: number): Promise<void> {
  try {
    const motivationalMessages = [
      {
        title: "Your Growth Journey",
        content: "Every small step you take in your development journey builds momentum. What's one insight from your recent learning that you're excited to apply?"
      },
      {
        title: "Reflection Moment",
        content: "Growth often happens in the spaces between action and reflection. Take a moment today to consider: What's one thing you've learned about yourself recently?"
      },
      {
        title: "Celebrate Progress",
        content: "Remember to acknowledge your progress, no matter how small. What's one thing you've improved at recently that you can feel proud of?"
      }
    ];

    const randomMessage = motivationalMessages[Math.floor(Math.random() * motivationalMessages.length)];

    await db.insert(aiNudges).values({
      userId,
      nudgeType: "motivation",
      title: randomMessage.title,
      content: randomMessage.content,
      priority: "medium",
      scheduledFor: new Date(),
      status: "scheduled"
    });
  } catch (error) {
    console.error("Error creating motivational nudge:", error);
  }
}

// =====================
// AI Weekly Snapshot Service
// =====================

export async function generateWeeklySnapshot(userId: number, weekStart: Date, weekEnd: Date): Promise<AiWeeklySnapshot | null> {
  try {
    // Get user data for the week
    const [sessionsData, goalsData, actionItemsData] = await Promise.all([
      // Sessions this week
      db.select()
        .from(coachingSessions)
        .where(
          and(
            eq(coachingSessions.userId, userId),
            gte(coachingSessions.scheduledAt, weekStart),
            lte(coachingSessions.scheduledAt, weekEnd)
          )
        ),
      
      // Active goals
      db.select()
        .from(developmentGoals)
        .innerJoin(sql`development_plans`, eq(sql`development_plans.id`, developmentGoals.planId))
        .where(eq(sql`development_plans.user_id`, userId)),
      
      // Action items from session notes
      db.select({
        actionCompleted: sessionNotes.actionCompleted,
        actionDueDate: sessionNotes.actionDueDate
      })
        .from(sessionNotes)
        .where(
          and(
            eq(sessionNotes.learnerId, userId),
            eq(sessionNotes.noteType, "action_item"),
            gte(sessionNotes.timestamp, weekStart),
            lte(sessionNotes.timestamp, weekEnd)
          )
        )
    ]);

    // Calculate metrics
    const sessionMetrics = {
      count: sessionsData.length,
      totalDuration: sessionsData.reduce((sum, s) => sum + (s.durationMinutes || 0), 0),
      topics: [...new Set(sessionsData.map(s => s.topic))],
      completionRate: sessionsData.length > 0 ? 
        (sessionsData.filter(s => s.status === 'completed').length / sessionsData.length) * 100 : 0
    };

    const goalMetrics = {
      totalGoals: goalsData.length,
      activeGoals: goalsData.filter(g => g.status === 'in_progress').length,
      completedGoals: goalsData.filter(g => g.status === 'completed').length,
      averageProgress: goalsData.length > 0 ? 
        goalsData.reduce((sum, g) => sum + (g.progress || 0), 0) / goalsData.length : 0
    };

    const actionItemMetrics = {
      total: actionItemsData.length,
      completed: actionItemsData.filter(a => a.actionCompleted).length,
      overdue: actionItemsData.filter(a => 
        a.actionDueDate && new Date(a.actionDueDate) < new Date() && !a.actionCompleted
      ).length,
      completionRate: actionItemsData.length > 0 ? 
        (actionItemsData.filter(a => a.actionCompleted).length / actionItemsData.length) * 100 : 0
    };

    // Generate AI tip
    const aiTip = await generateWeeklyTip(userId, {
      sessions: sessionMetrics,
      goals: goalMetrics,
      actionItems: actionItemMetrics
    });

    const snapshotData = {
      sessions: sessionMetrics,
      goals: goalMetrics,
      actionItems: actionItemMetrics,
      engagement: {
        score: Math.round((sessionMetrics.completionRate + actionItemMetrics.completionRate) / 2),
        loginDays: 5, // This would need to be tracked separately
        activeDays: sessionsData.length > 0 ? sessionsData.length : 1
      },
      aiTip,
      recommendations: await generateWeeklyRecommendations(userId, sessionMetrics, goalMetrics)
    };

    // Save snapshot
    const [snapshot] = await db
      .insert(aiWeeklySnapshots)
      .values({
        userId,
        weekStartDate: weekStart,
        weekEndDate: weekEnd,
        snapshotData,
        generationStatus: "completed"
      })
      .returning();

    return snapshot;
  } catch (error) {
    console.error("Error generating weekly snapshot:", error);
    // Save failed snapshot
    await db.insert(aiWeeklySnapshots).values({
      userId,
      weekStartDate: weekStart,
      weekEndDate: weekEnd,
      snapshotData: {
        sessions: { count: 0, totalDuration: 0, topics: [], completionRate: 0 },
        goals: { totalGoals: 0, activeGoals: 0, completedGoals: 0, averageProgress: 0 },
        actionItems: { total: 0, completed: 0, overdue: 0, completionRate: 0 },
        engagement: { score: 0, loginDays: 0, activeDays: 0 },
        aiTip: "Weekly snapshot generation failed",
        recommendations: []
      },
      generationStatus: "failed",
      errorMessage: error instanceof Error ? error.message : "Unknown error"
    });
    return null;
  }
}

async function generateWeeklyTip(userId: number, metrics: any): Promise<string> {
  try {
    const prompt = `
    Based on this user's weekly coaching metrics, provide one actionable tip for the upcoming week:
    
    - Sessions: ${metrics.sessions.count} sessions, ${metrics.sessions.completionRate}% completion rate
    - Goals: ${metrics.goals.activeGoals} active goals, ${metrics.goals.averageProgress}% average progress
    - Action Items: ${metrics.actionItems.total} total, ${metrics.actionItems.completionRate}% completion rate
    
    Provide a brief, actionable tip (max 150 characters) that's encouraging and specific to their situation.
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: "You are a coaching assistant providing weekly tips." },
        { role: "user", content: prompt }
      ],
      temperature: 0.7,
      max_tokens: 100
    });

    return response.choices[0]?.message?.content || "Focus on small, consistent actions this week to build momentum.";
  } catch (error) {
    return "Focus on small, consistent actions this week to build momentum.";
  }
}

async function generateWeeklyRecommendations(userId: number, sessionMetrics: any, goalMetrics: any): Promise<string[]> {
  const recommendations = [];

  if (sessionMetrics.count === 0) {
    recommendations.push("Consider scheduling a coaching session this week to maintain momentum");
  }

  if (goalMetrics.averageProgress < 25) {
    recommendations.push("Break down your goals into smaller, more manageable action items");
  }

  if (sessionMetrics.completionRate < 75) {
    recommendations.push("Review your session preparation routine to maximize coaching time");
  }

  return recommendations.slice(0, 3); // Return max 3 recommendations
}

// =====================
// AI Assistant Settings Service
// =====================

export async function getUserAISettings(userId: number): Promise<any> {
  try {
    const settings = await db
      .select()
      .from(aiAssistantSettings)
      .where(eq(aiAssistantSettings.userId, userId))
      .limit(1);

    if (settings[0]) {
      return settings[0];
    }

    // Create default settings if none exist
    const defaultSettings: InsertAiAssistantSettings = {
      userId,
      isEnabled: true
    };

    const [newSettings] = await db
      .insert(aiAssistantSettings)
      .values(defaultSettings)
      .returning();

    return newSettings;
  } catch (error) {
    console.error("Error getting AI settings:", error);
    return null;
  }
}

export async function updateUserAISettings(userId: number, updates: Partial<InsertAiAssistantSettings>): Promise<any> {
  try {
    const [updatedSettings] = await db
      .update(aiAssistantSettings)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(aiAssistantSettings.userId, userId))
      .returning();

    return updatedSettings;
  } catch (error) {
    console.error("Error updating AI settings:", error);
    return null;
  }
}