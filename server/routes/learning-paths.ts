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

    const learningPaths = await storage.getAllLearningPaths();
    return res.json(learningPaths);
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

export const learningPathsRouter = router;