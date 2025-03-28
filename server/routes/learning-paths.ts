import { Router } from "express";
import { storage } from "../storage";
import { eq } from "drizzle-orm";
import { LearningPath } from "@shared/schema";

const router = Router();

// Middleware to check authentication
const checkAuth = (req: any, res: any, next: any) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Authentication required" });
  }
  next();
};

// Use authentication check for all routes
router.use(checkAuth);

// Get all learning paths (admin only) or assigned learning paths (regular users)
router.get("/", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    // If admin, return all paths
    if (req.user.isAdmin) {
      const learningPaths = await storage.getAllLearningPaths();
      return res.json(learningPaths);
    }

    // For regular users, only return assigned paths
    const assignedPaths = await storage.getAssignedLearningPaths(req.user.id);
    return res.json(assignedPaths);
  } catch (error) {
    console.error("Error fetching learning paths:", error);
    return res.status(500).json({ 
      message: "Failed to fetch learning paths",
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get assigned learning paths for a specific user
router.get("/assigned/:userId", async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);

    // Only allow users to view their own assignments or admins to view any
    if (!req.user || (req.user.id !== userId && !req.user.isAdmin)) {
      return res.status(403).json({ message: "Unauthorized access" });
    }

    console.log(`Fetching assigned learning paths for user ${userId}`);
    const assignedPaths = await storage.getAssignedLearningPaths(userId);
    console.log(`Found ${assignedPaths.length} assigned paths`);

    return res.json(assignedPaths);
  } catch (error) {
    console.error("Error fetching assigned learning paths:", error);
    return res.status(500).json({ 
      message: "Failed to fetch assigned learning paths",
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get user's learning path components
router.get("/components/:userId", async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);

    // Only allow users to view their own components or admins to view any
    if (!req.user || (req.user.id !== userId && !req.user.isAdmin)) {
      return res.status(403).json({ message: "Unauthorized access" });
    }

    const components = await storage.getUserLearningPathComponents(userId);
    return res.json(components);
  } catch (error) {
    console.error("Error fetching user learning path components:", error);
    return res.status(500).json({
      message: "Failed to fetch learning path components",
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get a specific learning path by ID with all related data
router.get("/:id", async (req, res) => {
  try {
    const pathId = parseInt(req.params.id);
    console.log(`Fetching learning path with ID: ${pathId}`);
    
    const path = await storage.getLearningPath(pathId);
    console.log(`Learning path found:`, path ? { 
      id: path.id, 
      title: path.title,
      components: path.components 
    } : 'Not found');

    if (!path) {
      return res.status(404).json({ message: "Learning path not found" });
    }

    // Get all related data in parallel
    console.log(`Fetching components and assignments for path ${pathId}`);
    const [components, assignments] = await Promise.all([
      storage.getLearningPathComponents(pathId),
      req.user?.isAdmin ? storage.getLearningPathAssignments(pathId) : null
    ]);
    
    console.log(`Components found:`, {
      courses: components.courses.length,
      webinars: components.webinars.length,
      assessments: components.assessments.length,
      coachingTopics: components.coachingTopics.length
    });
    
    console.log(`Assignments found:`, assignments ? {
      employeeAssignments: assignments.employeeAssignments.length,
      cohortAssignments: assignments.cohortAssignments.length
    } : 'None (not admin)');

    // Create the response data
    const responseData = {
      ...path,
      componentDetails: components,
      assignments: assignments || { employeeAssignments: [], cohortAssignments: [] }
    };
    
    console.log(`Sending response with components and details`);
    
    // Return complete path data
    return res.json(responseData);
  } catch (error) {
    console.error("Error fetching learning path:", error);
    return res.status(500).json({
      message: "Failed to fetch learning path details",
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export const learningPathsRouter = router;