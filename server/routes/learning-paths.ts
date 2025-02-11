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

// Get a specific learning path by ID with all related data
router.get("/:id", async (req, res) => {
  try {
    const pathId = parseInt(req.params.id);

    // For regular users, verify if they have access to this path
    if (!req.user?.isAdmin) {
      const assignedPaths = await storage.getAssignedLearningPaths(req.user!.id);
      if (!assignedPaths.some(p => p.id === pathId)) {
        return res.status(403).json({ message: "Access denied to this learning path" });
      }
    }

    const path = await storage.getLearningPath(pathId);
    if (!path) {
      return res.status(404).json({ message: "Learning path not found" });
    }

    // Get all related data in parallel
    const [components, assignments] = await Promise.all([
      storage.getLearningPathComponents(pathId),
      req.user?.isAdmin ? storage.getLearningPathAssignments(pathId) : null
    ]);

    // Return complete path data
    return res.json({
      ...path,
      componentDetails: components,
      assignments: assignments || { employeeAssignments: [], cohortAssignments: [] }
    });
  } catch (error) {
    console.error("Error fetching learning path:", error);
    return res.status(500).json({
      message: "Failed to fetch learning path details",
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

    const assignedPaths = await storage.getAssignedLearningPaths(userId);
    return res.json(assignedPaths);
  } catch (error) {
    console.error("Error fetching assigned learning paths:", error);
    return res.status(500).json({ 
      message: "Failed to fetch assigned learning paths",
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get components for a learning path
router.get("/:id/components", async (req, res) => {
  try {
    const pathId = parseInt(req.params.id);

    // For regular users, verify if they have access to this path
    if (!req.user?.isAdmin) {
      const assignedPaths = await storage.getAssignedLearningPaths(req.user!.id);
      if (!assignedPaths.some(p => p.id === pathId)) {
        return res.status(403).json({ message: "Access denied to this learning path" });
      }
    }

    const components = await storage.getLearningPathComponents(pathId);
    return res.json(components);
  } catch (error) {
    console.error("Error fetching learning path components:", error);
    return res.status(500).json({
      message: "Failed to fetch learning path components",
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export const learningPathsRouter = router;