import { Router } from "express";
import { storage } from "../storage";
import { eq } from "drizzle-orm";
import { LearningPath } from "@shared/schema";
import { z } from "zod";

// Schema for updating learning paths
const updateLearningPathSchema = z.object({
  title: z.string().min(3).optional(),
  description: z.string().min(10).optional(),
  targetAudience: z.string().min(3).optional(),
  objectives: z.array(z.string()).optional(),
  status: z.enum(["draft", "published"]).optional(),
  skillIds: z.array(z.number()).optional()
});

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

// Create a new learning path (admin only)
router.post("/", async (req, res) => {
  try {
    // Check if user is admin
    if (!req.user?.isAdmin) {
      return res.status(403).json({ message: "Only admins can create learning paths" });
    }

    const learningPathData = req.body;
    const newLearningPath = await storage.createLearningPath(learningPathData);
    
    return res.status(201).json(newLearningPath);
  } catch (error) {
    console.error("Error creating learning path:", error);
    return res.status(500).json({
      message: "Failed to create learning path",
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Update a learning path (admin only)
router.patch("/:id", async (req, res) => {
  try {
    // Check if user is admin
    if (!req.user?.isAdmin) {
      return res.status(403).json({ message: "Only admins can update learning paths" });
    }

    const pathId = parseInt(req.params.id);
    const learningPathData = req.body;
    
    // First check if the learning path exists
    const existingPath = await storage.getLearningPath(pathId);
    if (!existingPath) {
      return res.status(404).json({ message: "Learning path not found" });
    }

    console.log(`Updating learning path with ID: ${pathId}`, learningPathData);
    const updatedLearningPath = await storage.updateLearningPath(pathId, learningPathData);
    
    return res.json(updatedLearningPath);
  } catch (error) {
    console.error("Error updating learning path:", error);
    return res.status(500).json({
      message: "Failed to update learning path",
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Assign a learning path to a user or cohort (admin only)
router.post("/:id/assign", async (req, res) => {
  try {
    // Check if user is admin
    if (!req.user?.isAdmin) {
      return res.status(403).json({ message: "Only admins can assign learning paths" });
    }

    const pathId = parseInt(req.params.id);
    const { assignType, assigneeId, dueDate } = req.body;
    
    // Validate the assignment data
    if (!assignType || !assigneeId) {
      return res.status(400).json({ message: "Missing required assignment data" });
    }
    
    if (assignType !== 'employee' && assignType !== 'cohort') {
      return res.status(400).json({ message: "Invalid assignment type" });
    }

    // First check if the learning path exists
    const existingPath = await storage.getLearningPath(pathId);
    if (!existingPath) {
      return res.status(404).json({ message: "Learning path not found" });
    }

    // Create the assignment
    const assignment = await storage.assignLearningPath(
      pathId, 
      assignType, 
      assigneeId, 
      dueDate ? new Date(dueDate) : undefined
    );
    
    return res.status(201).json(assignment);
  } catch (error) {
    console.error("Error assigning learning path:", error);
    return res.status(500).json({
      message: "Failed to assign learning path",
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export const learningPathsRouter = router;