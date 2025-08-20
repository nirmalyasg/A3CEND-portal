import express from "express";
import { eq, and, desc, inArray } from "drizzle-orm";
import { db } from "../db";
import { 
  users, 
  developmentPlans, 
  assessments, 
  skills, 
  courses, 
  webinars, 
  learningPaths,
  userDocuments,
  coachingTopics,
  coachingSessions,
  coaches
} from "@shared/schema";
import OpenAI from "openai";

const router = express.Router();

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface UserLearningProfile {
  learningStyle?: string;
  careerGoals?: string[];
  currentSkillLevel?: string;
  preferredPace?: string;
  contentFormat?: string[];
  difficultyPreference?: string;
}

interface AssessmentInsights {
  summary?: string;
  strengths?: string[];
  developmentAreas?: string[];
  recommendations?: string[];
}

interface PersonalizedRecommendation {
  id: number;
  type: "course" | "webinar" | "learning_path" | "coaching" | "coaching_topic" | "practice" | "assessment";
  title: string;
  description: string;
  relevanceScore: number;
  estimatedDuration: string;
  difficultyLevel: "beginner" | "intermediate" | "advanced";
  skills: string[];
  aiReason: string;
  url?: string;
}

// Auth middleware
const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.user?.id) {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }
  next();
};

// Get personalized learning recommendations for a user
router.get("/", requireAuth, async (req: express.Request, res: express.Response) => {
  try {
    const userId = req.user?.id;
    const targetUserId = req.query.userId ? parseInt(req.query.userId as string) : userId;

    // Get user profile with learning preferences
    const userProfile = await db.select().from(users).where(eq(users.id, targetUserId)).limit(1);
    if (!userProfile.length) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const user = userProfile[0];
    const preferences = user.preferences as any || {};

    // Get user's latest assessment insights
    const latestAssessmentData = await getUserAssessmentInsights(targetUserId);

    // Get user's development plans for context
    const developmentPlansData = await db.select()
      .from(developmentPlans)
      .where(eq(developmentPlans.userId, targetUserId))
      .orderBy(desc(developmentPlans.createdAt))
      .limit(3);

    // Generate personalized recommendations
    const personalizedData = await generatePersonalizedRecommendations(
      user,
      preferences,
      latestAssessmentData,
      developmentPlansData
    );

    res.json({
      success: true,
      data: personalizedData
    });

  } catch (error) {
    console.error("[Personalized Learning] Error fetching recommendations:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to fetch personalized recommendations" 
    });
  }
});

// Generate new personalized recommendations
router.post("/generate", requireAuth, async (req: express.Request, res: express.Response) => {
  try {
    const userId = req.user?.id;
    const { assessmentInsights, includeUserPreferences = true } = req.body;

    // Get user profile
    const userProfile = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!userProfile.length) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const user = userProfile[0];
    const preferences = includeUserPreferences ? (user.preferences as any || {}) : {};

    // Get latest assessment data if not provided
    const latestAssessmentData = assessmentInsights || await getUserAssessmentInsights(userId);

    // Get user's development plans
    const developmentPlansData = await db.select()
      .from(developmentPlans)
      .where(eq(developmentPlans.userId, userId))
      .orderBy(desc(developmentPlans.createdAt))
      .limit(3);

    // Generate AI-powered recommendations
    const personalizedData = await generatePersonalizedRecommendations(
      user,
      preferences,
      latestAssessmentData,
      developmentPlansData
    );

    // Update user's development plan with AI recommendations (if they have one)
    if (developmentPlansData.length > 0) {
      const latestPlan = developmentPlansData[0];
      await db.update(developmentPlans)
        .set({
          aiRecommendations: {
            recommendedLearningPaths: personalizedData.suggestedLearningPaths?.map(p => p.id) || [],
            suggestedSkills: personalizedData.skillGapAnalysis?.priorityOrder || [],
            personalizationReason: `Based on assessment insights and learning preferences`,
            confidenceScore: personalizedData.confidenceScore,
            generatedAt: new Date().toISOString()
          },
          personalizedContent: {
            courses: personalizedData.assessmentBasedRecommendations
              ?.filter(r => r.type === "course")
              .map(r => r.id) || [],
            webinars: personalizedData.assessmentBasedRecommendations
              ?.filter(r => r.type === "webinar")
              .map(r => r.id) || [],
            assessments: personalizedData.assessmentBasedRecommendations
              ?.filter(r => r.type === "assessment")
              .map(r => r.id) || []
          },
          updatedAt: new Date()
        })
        .where(eq(developmentPlans.id, latestPlan.id));
    }

    res.json({
      success: true,
      data: personalizedData,
      message: "Personalized recommendations generated successfully"
    });

  } catch (error) {
    console.error("[Personalized Learning] Error generating recommendations:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to generate personalized recommendations" 
    });
  }
});

// Helper function to get user's assessment insights
async function getUserAssessmentInsights(userId: number): Promise<AssessmentInsights | null> {
  try {
    // Get user's latest assessment documents with insights
    const assessmentDocs = await db.select()
      .from(userDocuments)
      .where(and(
        eq(userDocuments.userId, userId),
        eq(userDocuments.documentType, "assessment")
      ))
      .orderBy(desc(userDocuments.createdAt))
      .limit(3);

    if (!assessmentDocs.length) return null;

    // Extract insights from the latest assessment
    const latestDoc = assessmentDocs[0];
    const metadata = latestDoc.metadata as any;
    
    return metadata?.assessmentInsights || null;
  } catch (error) {
    console.error("[Personalized Learning] Error fetching assessment insights:", error);
    return null;
  }
}

// Helper function to generate AI-powered personalized recommendations
async function generatePersonalizedRecommendations(
  user: any,
  preferences: UserLearningProfile,
  assessmentInsights: AssessmentInsights | null,
  developmentPlans: any[]
): Promise<any> {
  try {
    // Get available learning content including coaching and practice components
    const [availableCourses, availableWebinars, availableLearningPaths, availableSkills, availableCoachingTopics, availableCoaches] = await Promise.all([
      db.select().from(courses).where(eq(courses.isActive, true)).limit(20),
      db.select().from(webinars).where(eq(webinars.isActive, true)).limit(10),
      db.select().from(learningPaths).where(eq(learningPaths.isActive, true)).limit(15),
      db.select().from(skills).where(eq(skills.isActive, true)).limit(50),
      db.select().from(coachingTopics).where(eq(coachingTopics.isActive, true)).limit(15),
      db.select().from(coaches).where(eq(coaches.isActive, true)).limit(10)
    ]);

    // Get available practice components (avatar scenarios)
    const practiceComponents = [
      { id: 1, title: "Leadership Role-Play Scenarios", type: "avatar_practice", difficulty: "intermediate", skills: ["Leadership", "Communication"] },
      { id: 2, title: "Conflict Resolution Practice", type: "avatar_practice", difficulty: "intermediate", skills: ["Conflict Resolution", "Emotional Intelligence"] },
      { id: 3, title: "Presentation Skills Simulator", type: "avatar_practice", difficulty: "beginner", skills: ["Presentation", "Public Speaking"] },
      { id: 4, title: "Negotiation Practice Sessions", type: "avatar_practice", difficulty: "advanced", skills: ["Negotiation", "Strategic Thinking"] },
      { id: 5, title: "Team Management Scenarios", type: "avatar_practice", difficulty: "intermediate", skills: ["Team Management", "Decision Making"] }
    ];

    // Prepare context for AI recommendations
    const userContext = {
      learningPreferences: preferences,
      assessmentResults: assessmentInsights,
      currentDevelopmentPlans: developmentPlans.map(plan => ({
        title: plan.title,
        focusAreas: plan.focusAreas,
        status: plan.status
      })),
      careerGoals: preferences.careerGoals || [],
      strengths: assessmentInsights?.strengths || [],
      developmentAreas: assessmentInsights?.developmentAreas || []
    };

    // Generate AI recommendations using OpenAI
    const prompt = `
You are an AI learning advisor. Based on the following user profile and assessment data, provide personalized learning recommendations.

User Context:
${JSON.stringify(userContext, null, 2)}

Available Learning Content:
Courses: ${availableCourses.map(c => `${c.id}: ${c.title} (${c.difficulty})`).join(", ")}
Webinars: ${availableWebinars.map(w => `${w.id}: ${w.title}`).join(", ")}
Learning Paths: ${availableLearningPaths.map(lp => `${lp.id}: ${lp.title}`).join(", ")}
Coaching Topics: ${availableCoachingTopics.map(ct => `${ct.id}: ${ct.title}`).join(", ")}
Available Coaches: ${availableCoaches.map(c => `${c.id}: ${c.name} (${c.expertise?.join(", ") || "General"})`).join(", ")}
Practice Components (AI Avatar): ${practiceComponents.map(pc => `${pc.id}: ${pc.title} (${pc.difficulty})`).join(", ")}

Please provide a JSON response with:
1. Top 8 personalized recommendations with relevance scores (0-100) including coaching sessions and practice components
2. Suggested learning paths with personalization reasons
3. Skill gap analysis with priority order
4. Overall confidence score (0-1)

IMPORTANT: Include coaching sessions and AI avatar practice components in your recommendations. These are essential for skill development and should be recommended when appropriate for the user's learning goals.

Format your response as valid JSON matching this structure:
{
  "assessmentBasedRecommendations": [
    {
      "id": number,
      "type": "course" | "webinar" | "learning_path" | "coaching_topic" | "practice",
      "title": string,
      "description": string,
      "relevanceScore": number,
      "estimatedDuration": string,
      "difficultyLevel": "beginner" | "intermediate" | "advanced",
      "skills": string[],
      "aiReason": string,
      "coachId": number (only for coaching_topic type)
    }
  ],
  "suggestedLearningPaths": [
    {
      "id": number,
      "title": string,
      "description": string,
      "skillsIncluded": string[],
      "estimatedWeeks": number,
      "completionRate": number,
      "aiPersonalizationReason": string
    }
  ],
  "skillGapAnalysis": {
    "currentSkills": string[],
    "targetSkills": string[],
    "gapSkills": string[],
    "priorityOrder": string[]
  },
  "confidenceScore": number,
  "lastGeneratedAt": string
}
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 2000
    });

    const aiResponse = response.choices[0]?.message?.content;
    if (!aiResponse) {
      throw new Error("No response from AI service");
    }

    // Parse AI response
    let recommendations;
    try {
      recommendations = JSON.parse(aiResponse);
    } catch (parseError) {
      console.error("[Personalized Learning] Error parsing AI response:", parseError);
      // Fallback to basic recommendations
      recommendations = generateFallbackRecommendations(availableCourses, availableWebinars, assessmentInsights);
    }

    // Add URLs and enhance recommendations
    recommendations.assessmentBasedRecommendations = recommendations.assessmentBasedRecommendations?.map((rec: any) => ({
      ...rec,
      url: rec.type === "course" ? `/courses/${rec.id}` : 
           rec.type === "webinar" ? `/webinars/${rec.id}` :
           rec.type === "learning_path" ? `/learning-paths/${rec.id}` :
           rec.type === "coaching_topic" ? `/coaching-sessions/topics/${rec.id}` :
           rec.type === "practice" ? `/avatar-simulator/practice/${rec.id}` : undefined
    }));

    // Add user profile context
    recommendations.userProfile = {
      learningStyle: preferences.learningStyle,
      careerGoals: preferences.careerGoals,
      currentSkillLevel: preferences.difficultyPreference,
      preferredPace: preferences.preferredPace
    };

    // Set generation timestamp
    recommendations.lastGeneratedAt = new Date().toISOString();

    return recommendations;

  } catch (error) {
    console.error("[Personalized Learning] Error generating AI recommendations:", error);
    
    // Return fallback recommendations
    return generateFallbackRecommendations([], [], assessmentInsights);
  }
}

// Fallback recommendations when AI fails
function generateFallbackRecommendations(courses: any[], webinars: any[], assessmentInsights: AssessmentInsights | null) {
  const fallbackRecommendations = [
    ...courses.slice(0, 2).map(course => ({
      id: course.id,
      type: "course" as const,
      title: course.title,
      description: course.description,
      relevanceScore: 75,
      estimatedDuration: "2-4 weeks",
      difficultyLevel: course.difficulty || "intermediate" as const,
      skills: [],
      aiReason: "Recommended based on popular learning content",
      url: `/courses/${course.id}`
    })),
    ...webinars.slice(0, 1).map(webinar => ({
      id: webinar.id,
      type: "webinar" as const,
      title: webinar.title,
      description: webinar.description,
      relevanceScore: 70,
      estimatedDuration: "1-2 hours",
      difficultyLevel: "intermediate" as const,
      skills: [],
      aiReason: "Webinar session for knowledge enhancement",
      url: `/webinars/${webinar.id}`
    })),
    // Add fallback coaching recommendations
    {
      id: 1,
      type: "coaching_topic" as const,
      title: "Leadership Development Coaching",
      description: "One-on-one coaching session focused on leadership skills",
      relevanceScore: 85,
      estimatedDuration: "1 hour",
      difficultyLevel: "intermediate" as const,
      skills: ["Leadership", "Communication"],
      aiReason: "Personalized coaching recommended for skill development",
      url: "/coaching-sessions/topics/1",
      coachId: 1
    },
    // Add fallback practice recommendations
    {
      id: 1,
      type: "practice" as const,
      title: "Leadership Role-Play Scenarios",
      description: "Interactive AI avatar practice for leadership situations",
      relevanceScore: 80,
      estimatedDuration: "30-45 minutes",
      difficultyLevel: "intermediate" as const,
      skills: ["Leadership", "Communication"],
      aiReason: "Hands-on practice recommended for skill application",
      url: "/avatar-simulator/practice/1"
    }
  ];

  return {
    userProfile: {
      learningStyle: "mixed",
      careerGoals: [],
      currentSkillLevel: "intermediate",
      preferredPace: "flexible"
    },
    assessmentBasedRecommendations: fallbackRecommendations,
    suggestedLearningPaths: [],
    skillGapAnalysis: {
      currentSkills: assessmentInsights?.strengths || [],
      targetSkills: [],
      gapSkills: assessmentInsights?.developmentAreas || [],
      priorityOrder: assessmentInsights?.developmentAreas?.slice(0, 3) || []
    },
    confidenceScore: 0.6,
    lastGeneratedAt: new Date().toISOString()
  };
}

export { router as personalizedLearningRouter };