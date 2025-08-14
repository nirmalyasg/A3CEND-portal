import { Router } from "express";
import { storage } from "../storage";
import { z } from "zod";
import { 
  insertLearnerProfileSchema,
  insertPersonalizedLearningPathSchema,
  insertLearningRecommendationSchema,
  insertOnboardingProgressSchema
} from "@shared/schema";

const router = Router();

// ===============================
// Learner Profile Routes
// ===============================

// Get learner profile
router.get("/learner-profile/:userId", async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({ error: "Invalid user ID" });
    }

    const profile = await storage.getLearnerProfile(userId);
    res.json({ success: true, data: profile });
  } catch (error) {
    console.error("Error fetching learner profile:", error);
    res.status(500).json({ error: "Failed to fetch learner profile" });
  }
});

// Create or update learner profile
router.post("/learner-profile", async (req, res) => {
  try {
    const validatedData = insertLearnerProfileSchema.parse(req.body);
    
    // Check if profile exists
    const existingProfile = await storage.getLearnerProfile(validatedData.userId);
    
    let profile;
    if (existingProfile) {
      profile = await storage.updateLearnerProfile(validatedData.userId, validatedData);
    } else {
      profile = await storage.createLearnerProfile(validatedData);
    }

    res.json({ success: true, data: profile });
  } catch (error) {
    console.error("Error creating/updating learner profile:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid data", details: error.errors });
    }
    res.status(500).json({ error: "Failed to create/update learner profile" });
  }
});

// Update specific profile sections
router.put("/learner-profile/:userId", async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({ error: "Invalid user ID" });
    }

    const updateData = req.body;
    const profile = await storage.updateLearnerProfile(userId, updateData);
    
    res.json({ success: true, data: profile });
  } catch (error) {
    console.error("Error updating learner profile:", error);
    res.status(500).json({ error: "Failed to update learner profile" });
  }
});

// ===============================
// Onboarding Progress Routes
// ===============================

// Get onboarding progress
router.get("/onboarding/:userId", async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({ error: "Invalid user ID" });
    }

    const progress = await storage.getOnboardingProgress(userId);
    res.json({ success: true, data: progress });
  } catch (error) {
    console.error("Error fetching onboarding progress:", error);
    res.status(500).json({ error: "Failed to fetch onboarding progress" });
  }
});

// Initialize onboarding for new user
router.post("/onboarding/initialize", async (req, res) => {
  try {
    const { userId, flowType = 'learner' } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    const progress = await storage.initializeOnboardingProgress(userId, flowType);
    res.json({ success: true, data: progress });
  } catch (error) {
    console.error("Error initializing onboarding:", error);
    res.status(500).json({ error: "Failed to initialize onboarding" });
  }
});

// Complete onboarding step
router.put("/onboarding/:userId/step", async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const { stepNumber, stepData } = req.body;
    
    if (isNaN(userId) || !stepNumber) {
      return res.status(400).json({ error: "Invalid user ID or step number" });
    }

    const progress = await storage.completeOnboardingStep(userId, stepNumber, stepData);
    res.json({ success: true, data: progress });
  } catch (error) {
    console.error("Error completing onboarding step:", error);
    res.status(500).json({ error: "Failed to complete onboarding step" });
  }
});

// Skip onboarding step
router.post("/onboarding/:userId/skip-step", async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const { stepNumber, reason } = req.body;
    
    if (isNaN(userId) || !stepNumber) {
      return res.status(400).json({ error: "Invalid user ID or step number" });
    }

    const existing = await storage.getOnboardingProgress(userId);
    if (!existing) {
      return res.status(404).json({ error: "Onboarding progress not found" });
    }

    const skippedSteps = existing.skippedSteps as number[] || [];
    skippedSteps.push(stepNumber);

    const progress = await storage.updateOnboardingProgress(userId, {
      skippedSteps,
      currentStep: stepNumber + 1
    });

    res.json({ success: true, data: progress });
  } catch (error) {
    console.error("Error skipping onboarding step:", error);
    res.status(500).json({ error: "Failed to skip onboarding step" });
  }
});

// ===============================
// Personalized Learning Paths Routes
// ===============================

// Generate AI-powered personalized learning path
router.post("/learning-paths/generate", async (req, res) => {
  try {
    const { userId, assessmentResults, careerGoals, learningPreferences } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    // Get learner profile for context
    const learnerProfile = await storage.getLearnerProfile(userId);
    
    // TODO: Integrate with OpenAI for intelligent path generation
    // For now, create a basic personalized path
    const learningPathData = {
      userId,
      title: `Personalized Learning Journey for ${learnerProfile?.firstName || 'Learner'}`,
      description: "AI-generated learning path based on your profile, goals, and assessment results",
      aiInsights: {
        skillGaps: assessmentResults?.skillGaps || [],
        recommendedFocus: careerGoals?.primaryGoals || [],
        learningStyle: learningPreferences?.preferredStyle || 'mixed',
        estimatedDuration: "3-6 months",
        confidenceScore: 0.85
      },
      pathStructure: {
        phases: [
          {
            name: "Foundation Building",
            duration: "4-6 weeks",
            components: ["courses", "assessments"]
          },
          {
            name: "Skill Development", 
            duration: "8-10 weeks",
            components: ["courses", "practice", "coaching"]
          },
          {
            name: "Application & Mastery",
            duration: "4-6 weeks", 
            components: ["projects", "assessments", "webinars"]
          }
        ]
      },
      adaptiveRules: {
        progressThresholds: { slow: 60, normal: 80, fast: 95 },
        adaptationTriggers: ["assessment_score", "engagement_level", "feedback"],
        recommendationRefreshDays: 14
      },
      status: 'draft',
      progress: 0,
      currentStep: 0
    };

    const path = await storage.createPersonalizedLearningPath(learningPathData);
    res.json({ success: true, data: path });
  } catch (error) {
    console.error("Error generating learning path:", error);
    res.status(500).json({ error: "Failed to generate learning path" });
  }
});

// Get user's learning paths
router.get("/learning-paths/user/:userId", async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({ error: "Invalid user ID" });
    }

    const paths = await storage.getUserPersonalizedLearningPaths(userId);
    res.json({ success: true, data: paths });
  } catch (error) {
    console.error("Error fetching user learning paths:", error);
    res.status(500).json({ error: "Failed to fetch learning paths" });
  }
});

// Activate selected learning path
router.put("/learning-paths/:pathId/activate", async (req, res) => {
  try {
    const pathId = parseInt(req.params.pathId);
    if (isNaN(pathId)) {
      return res.status(400).json({ error: "Invalid path ID" });
    }

    const path = await storage.activatePersonalizedLearningPath(pathId);
    
    // Initialize learning journey analytics if not exists
    await storage.initializeLearningJourneyAnalytics(path.userId);
    
    res.json({ success: true, data: path });
  } catch (error) {
    console.error("Error activating learning path:", error);
    res.status(500).json({ error: "Failed to activate learning path" });
  }
});

// Update learning path progress
router.put("/learning-paths/:pathId/progress", async (req, res) => {
  try {
    const pathId = parseInt(req.params.pathId);
    const { progress, currentStep } = req.body;
    
    if (isNaN(pathId) || progress === undefined) {
      return res.status(400).json({ error: "Invalid path ID or progress data" });
    }

    const path = await storage.updateLearningPathProgress(pathId, progress, currentStep);
    res.json({ success: true, data: path });
  } catch (error) {
    console.error("Error updating learning path progress:", error);
    res.status(500).json({ error: "Failed to update learning path progress" });
  }
});

// ===============================
// Learning Recommendations Routes
// ===============================

// Get AI recommendations for user
router.get("/recommendations/:userId", async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const status = req.query.status as string;
    
    if (isNaN(userId)) {
      return res.status(400).json({ error: "Invalid user ID" });
    }

    const recommendations = await storage.getUserLearningRecommendations(userId, status);
    res.json({ success: true, data: recommendations });
  } catch (error) {
    console.error("Error fetching recommendations:", error);
    res.status(500).json({ error: "Failed to fetch recommendations" });
  }
});

// Generate new recommendations
router.post("/recommendations/generate", async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    // TODO: Implement AI-powered recommendation generation
    const recommendations = await storage.generatePersonalizedRecommendations(userId);
    res.json({ success: true, data: recommendations });
  } catch (error) {
    console.error("Error generating recommendations:", error);
    res.status(500).json({ error: "Failed to generate recommendations" });
  }
});

// Update recommendation status (viewed, accepted, dismissed)
router.put("/recommendations/:id/action", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { status, feedback } = req.body;
    
    if (isNaN(id) || !status) {
      return res.status(400).json({ error: "Invalid recommendation ID or status" });
    }

    const recommendation = await storage.updateLearningRecommendationStatus(id, status, feedback);
    res.json({ success: true, data: recommendation });
  } catch (error) {
    console.error("Error updating recommendation status:", error);
    res.status(500).json({ error: "Failed to update recommendation status" });
  }
});

// ===============================
// Learning Journey Analytics Routes
// ===============================

// Get learning journey analytics
router.get("/analytics/:userId", async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({ error: "Invalid user ID" });
    }

    const analytics = await storage.getLearningJourneyAnalytics(userId);
    if (!analytics) {
      // Initialize analytics if they don't exist
      const newAnalytics = await storage.initializeLearningJourneyAnalytics(userId);
      return res.json({ success: true, data: newAnalytics });
    }

    res.json({ success: true, data: analytics });
  } catch (error) {
    console.error("Error fetching learning analytics:", error);
    res.status(500).json({ error: "Failed to fetch learning analytics" });
  }
});

// Update learning metrics
router.post("/analytics/:userId/update", async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const updateData = req.body;
    
    if (isNaN(userId)) {
      return res.status(400).json({ error: "Invalid user ID" });
    }

    const analytics = await storage.updateLearningJourneyAnalytics(userId, updateData);
    res.json({ success: true, data: analytics });
  } catch (error) {
    console.error("Error updating learning analytics:", error);
    res.status(500).json({ error: "Failed to update learning analytics" });
  }
});

export { router as enhancedLearnerRouter };