import { Router, Request, Response } from "express";
import { storage } from "../storage";
import { eq, inArray, and } from "drizzle-orm";
import {
  LearningPath,
  hrmsProfiles,
  employeeCohorts,
  learningPaths,
  personalizedLearningPaths,
  insertLearningPathComponentProgressSchema,
} from "@shared/schema";
import { db } from "../db";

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

    // If admin, coach, or coaching company, return all paths
    if (req.user.isAdmin || req.user?.userType === "coach" || req.user?.userType === "coaching_company") {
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
      error: error instanceof Error ? error.message : "Unknown error",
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
      error: error instanceof Error ? error.message : "Unknown error",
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
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Get a specific learning path by ID with all related data (supports both regular and personalized learning paths)
router.get("/:id", async (req, res) => {
  try {
    const pathId = parseInt(req.params.id);
    console.log(`Fetching learning path with ID: ${pathId}`);

    // First try to get regular learning path
    let path = await storage.getLearningPath(pathId);
    let isPersonalized = false;

    console.log(
      `Regular learning path found:`,
      path
        ? {
            id: path.id,
            title: path.title,
            components: path.components,
          }
        : "Not found",
    );

    // If not found in regular learning paths, check personalized learning paths
    if (!path && req.user?.id) {
      console.log(`Checking personalized learning paths for ID: ${pathId}`);
      const personalizedPath = await db.select()
        .from(personalizedLearningPaths)
        .where(
          and(
            eq(personalizedLearningPaths.id, pathId),
            eq(personalizedLearningPaths.userId, req.user.id)
          )
        )
        .limit(1);

      if (personalizedPath.length > 0) {
        console.log(`Found personalized learning path:`, {
          id: personalizedPath[0].id,
          title: personalizedPath[0].title,
        });
        
        // Convert personalized learning path to regular format
        path = {
          id: personalizedPath[0].id,
          title: personalizedPath[0].title,
          description: personalizedPath[0].description,
          status: personalizedPath[0].status || "active",
          estimatedDuration: personalizedPath[0].pathData?.totalDuration || 0,
          components: personalizedPath[0].pathData || { sequence: [] },
          objectives: [],
          skillIds: [],
          aiInsights: personalizedPath[0].aiInsights,
          progress: personalizedPath[0].progress || 0,
          generatedBy: personalizedPath[0].generatedBy,
          createdAt: personalizedPath[0].createdAt,
          updatedAt: personalizedPath[0].updatedAt,
        };
        isPersonalized = true;
      }
    }

    if (!path) {
      return res.status(404).json({ message: "Learning path not found" });
    }

    // Get all related data in parallel
    console.log(`Fetching components and assignments for path ${pathId} (personalized: ${isPersonalized})`);
    
    let components, assignments;
    
    // Check if this is an AI-generated regular learning path (has components.sequence)
    const hasAIGeneratedComponents = path.components && path.components.sequence && Array.isArray(path.components.sequence);
    console.log(`Path has AI-generated components: ${hasAIGeneratedComponents}`);
    
    if (isPersonalized || hasAIGeneratedComponents) {
      // For personalized learning paths OR regular paths with AI-generated content
      const sequence = isPersonalized ? 
        (path.components?.sequence || []) : 
        (path.components?.sequence || []);
        
      console.log(`Processing sequence with ${sequence.length} components`);
      
      components = {
        courses: [],
        webinars: [],
        assessments: [],
        coachingTopics: []
      };
      
      // Extract component details from the sequence
      sequence.forEach((component, index) => {
        console.log(`Processing component ${index + 1}: ${component.type} - ${component.componentTitle}`);
        const detail = {
          id: component.componentId,
          title: component.componentTitle,
          description: component.description,
          estimatedDuration: component.estimatedDuration,
          difficulty: component.difficulty,
          reasoning: component.reasoning,
          skills: component.skills
        };
        
        if (component.type === 'course') {
          components.courses.push(detail);
        } else if (component.type === 'webinar') {
          components.webinars.push(detail);
        } else if (component.type === 'assessment') {
          components.assessments.push(detail);
        } else if (component.type === 'coaching_topic' || component.type === 'coaching_session') {
          components.coachingTopics.push(detail);
        } else if (component.type === 'practice') {
          // Handle practice scenarios as separate component type or add to existing category
          components.coachingTopics.push({
            ...detail,
            type: 'practice'
          });
        }
      });
      
      assignments = null; // AI-generated paths don't have traditional assignments
    } else {
      // For regular learning paths, use existing logic
      [components, assignments] = await Promise.all([
        storage.getLearningPathComponents(pathId),
        req.user?.isAdmin
          ? storage.getLearningPathAssignments(parseInt(req.params.id))
          : Promise.resolve(null),
      ]);
    }

    console.log(`Components found:`, {
      courses: components.courses.length,
      webinars: components.webinars.length,
      assessments: components.assessments.length,
      coachingTopics: components.coachingTopics.length,
    });

    console.log(
      `Assignments found:`,
      assignments
        ? {
            employeeAssignments: assignments.employeeAssignments.length,
            cohortAssignments: assignments.cohortAssignments.length,
          }
        : "None (not admin)",
    );

    // Create the response data
    const responseData = {
      ...path,
      componentDetails: components,
      assignments: assignments || {
        employeeAssignments: [],
        cohortAssignments: [],
      },
    };

    console.log(`Sending response with components and details`);

    // Return complete path data
    return res.json(responseData);
  } catch (error) {
    console.error("Error fetching learning path:", error);
    return res.status(500).json({
      message: "Failed to fetch learning path details",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Create a new learning path (admin or coaching company)
router.post("/", async (req, res) => {
  try {
    if (!req.user?.isAdmin && req.user?.userType !== "coaching_company") {
      return res.status(403).json({ message: "Admin or coaching company access required" });
    }

    const data = req.body;
    console.log("Creating learning path with data:", data);

    const newPath = await storage.createLearningPath(data);
    console.log("Learning path created:", {
      id: newPath.id,
      title: newPath.title,
    });

    return res.status(201).json(newPath);
  } catch (error) {
    console.error("Error creating learning path:", error);
    return res.status(500).json({
      message: "Failed to create learning path",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Update a learning path (admin only)
router.patch("/:id", async (req, res) => {
  try {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ message: "Admin access required" });
    }

    const pathId = parseInt(req.params.id);
    const data = req.body;

    console.log(`Updating learning path ${pathId} with data:`, data);

    // Ensure the learning path exists
    const existingPath = await storage.getLearningPath(pathId);
    if (!existingPath) {
      return res.status(404).json({ message: "Learning path not found" });
    }

    const updated = await storage.updateLearningPath(pathId, data);
    console.log("Learning path updated:", {
      id: updated.id,
      title: updated.title,
    });

    return res.json(updated);
  } catch (error) {
    console.error("Error updating learning path:", error);
    return res.status(500).json({
      message: "Failed to update learning path",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Assign learning path to employee or cohort (admin only)
router.post("/:id/assign", async (req, res) => {
  try {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ message: "Admin access required" });
    }

    const pathId = parseInt(req.params.id);
    console.log("Full request body:", JSON.stringify(req.body));
    const { assignType, assigneeId, dueDate } = req.body;

    console.log(
      `Assigning learning path ${pathId} to ${assignType} ${assigneeId}, dueDate: ${dueDate}`,
    );

    // Ensure the learning path exists
    const existingPath = await storage.getLearningPath(pathId);
    if (!existingPath) {
      return res.status(404).json({ message: "Learning path not found" });
    }

    let assignment;

    if (assignType === "employee") {
      console.log(`Looking up employee with id: ${assigneeId}`);
      // Get employee record to verify it exists
      const employee = await db
        .select()
        .from(hrmsProfiles)
        .where(eq(hrmsProfiles.id, assigneeId))
        .limit(1);

      console.log(`Employee lookup result:`, employee);

      if (!employee || employee.length === 0) {
        console.log(`Employee with id ${assigneeId} not found`);
        return res.status(404).json({ message: "Employee not found" });
      }

      // Make sure we have the correct employee ID format
      console.log(
        `Preparing to assign learning path to employee with employee ID: ${employee[0].employeeId}`,
      );

      assignment = await storage.assignLearningPathToEmployee({
        learningPathId: pathId,
        employeeId: employee[0].employeeId,
        assignedAt: new Date(),
        dueDate: dueDate ? new Date(dueDate) : null,
        status: "in_progress",
        progress: 0,
        completedAt: null,
      });

      console.log(
        `Learning path assigned to employee ${employee[0].employeeId}:`,
        assignment,
      );
    } else if (assignType === "cohort") {
      console.log(`Looking up cohort with id: ${assigneeId}`);
      // Get cohort record to verify it exists
      const cohort = await db
        .select()
        .from(employeeCohorts)
        .where(eq(employeeCohorts.id, assigneeId))
        .limit(1);

      console.log(`Cohort lookup result:`, cohort);

      if (!cohort || cohort.length === 0) {
        console.log(`Cohort with id ${assigneeId} not found`);
        return res.status(404).json({ message: "Cohort not found" });
      }

      // Make sure we have the correct cohort ID format before assigning
      console.log(
        `Preparing to assign learning path to cohort with ID: ${assigneeId}, type: ${typeof assigneeId}`,
      );

      // Convert the assigneeId to a number if it isn't already
      const cohortIdNum =
        typeof assigneeId === "string" ? parseInt(assigneeId) : assigneeId;

      assignment = await storage.assignLearningPathToCohort({
        learningPathId: pathId,
        cohortId: cohortIdNum,
        assignedAt: new Date(),
        dueDate: dueDate ? new Date(dueDate) : null,
      });

      console.log(
        `Learning path assigned to cohort ${assigneeId}:`,
        assignment,
      );
    } else {
      return res
        .status(400)
        .json({
          message: "Invalid assignment type. Must be 'employee' or 'cohort'",
        });
    }

    return res.status(201).json({ success: true, assignment });
  } catch (error) {
    console.error("Error assigning learning path:", error);

    // Log more detailed information about the request
    console.error("Request details:", {
      pathId: req.body.pathId,
      assignType: req.body.assignType,
      assigneeId: req.body.assigneeId,
      dueDate: req.body.dueDate,
      assigneeIdType: typeof req.body.assigneeId,
    });

    // Provide more detailed error message
    return res.status(500).json({
      message: "Failed to assign learning path",
      error: error instanceof Error ? error.message : "Unknown error",
      details: JSON.stringify(error),
    });
  }
});

// Add a direct assignment endpoint that matches what the client is using
router.post("/assign", async (req: Request, res: Response) => {
  try {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ message: "Admin access required" });
    }

    const { pathId, assignType, assigneeId, dueDate } = req.body;

    // Convert IDs to the right format and ensure they're valid numbers
    const learningPathId =
      typeof pathId === "string" ? parseInt(pathId, 10) : pathId;
    const assigneeIdValue =
      typeof assigneeId === "string" ? parseInt(assigneeId, 10) : assigneeId;

    console.log(
      `Assigning learning path with ID ${learningPathId} (type: ${typeof learningPathId}) to ${assignType} ${assigneeIdValue}, dueDate: ${dueDate}`,
    );

    // Verify we have a valid numeric ID
    if (isNaN(learningPathId) || learningPathId <= 0) {
      console.error(
        `Invalid learning path ID: ${pathId}, converted to ${learningPathId}`,
      );
      return res
        .status(400)
        .json({ message: `Invalid learning path ID: ${pathId}` });
    }

    console.log(`Looking up learning path with ID: ${learningPathId}`);

    // Ensure the learning path exists by querying database directly for more reliable results
    const existingPaths = await db
      .select()
      .from(learningPaths)
      .where(eq(learningPaths.id, learningPathId));

    console.log(
      `Found ${existingPaths.length} learning paths with ID ${learningPathId}`,
    );

    if (!existingPaths || existingPaths.length === 0) {
      console.error(
        `Learning path with ID ${learningPathId} not found in database`,
      );
      return res.status(404).json({ message: "Learning path not found" });
    }

    // Use the found learning path
    const existingPath = existingPaths[0];

    let assignment;

    if (assignType === "employee") {
      console.log(`Looking up employee with id: ${assigneeIdValue}`);
      // Get employee record to verify it exists
      const employee = await db
        .select()
        .from(hrmsProfiles)
        .where(eq(hrmsProfiles.id, assigneeIdValue))
        .limit(1);

      console.log(`Employee lookup result:`, employee);

      if (!employee || employee.length === 0) {
        console.log(`Employee with id ${assigneeIdValue} not found`);
        return res.status(404).json({ message: "Employee not found" });
      }

      // Make sure we have the correct employee ID format
      console.log(
        `Preparing to assign learning path to employee with employee ID: ${employee[0].employeeId}`,
      );

      assignment = await storage.assignLearningPathToEmployee({
        learningPathId: learningPathId,
        employeeId: employee[0].employeeId,
        assignedAt: new Date(),
        dueDate: dueDate ? new Date(dueDate) : null,
        status: "in_progress",
        progress: 0,
        completedAt: null,
      });

      console.log(
        `Learning path assigned to employee ${employee[0].employeeId}:`,
        assignment,
      );
    } else if (assignType === "cohort") {
      console.log(`Looking up cohort with id: ${assigneeIdValue}`);
      // Get cohort record to verify it exists
      const cohort = await db
        .select()
        .from(employeeCohorts)
        .where(eq(employeeCohorts.id, assigneeIdValue))
        .limit(1);

      console.log(`Cohort lookup result:`, cohort);

      if (!cohort || cohort.length === 0) {
        console.log(`Cohort with id ${assigneeIdValue} not found`);
        return res.status(404).json({ message: "Cohort not found" });
      }

      // Make sure we have the correct cohort ID format before assigning
      console.log(
        `Preparing to assign learning path to cohort with ID: ${assigneeIdValue}, type: ${typeof assigneeIdValue}`,
      );

      assignment = await storage.assignLearningPathToCohort({
        learningPathId: learningPathId,
        cohortId: assigneeIdValue,
        assignedAt: new Date(),
        dueDate: dueDate ? new Date(dueDate) : null,
      });

      console.log(
        `Learning path assigned to cohort ${assigneeIdValue}:`,
        assignment,
      );
    } else {
      return res
        .status(400)
        .json({
          message: "Invalid assignment type. Must be 'employee' or 'cohort'",
        });
    }

    return res.status(201).json({ success: true, assignment });
  } catch (error) {
    console.error("Error assigning learning path:", error);

    // Log more detailed information about the request
    console.error("Request details:", {
      pathId: req.body.pathId,
      assignType: req.body.assignType,
      assigneeId: req.body.assigneeId,
      dueDate: req.body.dueDate,
      assigneeIdType: typeof req.body.assigneeId,
    });

    // Provide more detailed error message
    return res.status(500).json({
      message: "Failed to assign learning path",
      error: error instanceof Error ? error.message : "Unknown error",
      details: JSON.stringify(error),
    });
  }
});

// Assign learning path to multiple employees at once
router.post("/assign-multiple", async (req: Request, res: Response) => {
  try {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ message: "Admin access required" });
    }

    const { pathId, employeeIds, dueDate } = req.body;

    // Convert path ID to the right format and ensure it's a valid number
    const learningPathId =
      typeof pathId === "string" ? parseInt(pathId, 10) : pathId;

    console.log(
      `Assigning learning path with ID ${learningPathId} to multiple employees: ${employeeIds.length} employees, dueDate: ${dueDate}`,
    );

    // Verify we have a valid numeric ID
    if (isNaN(learningPathId) || learningPathId <= 0) {
      console.error(
        `Invalid learning path ID: ${pathId}, converted to ${learningPathId}`,
      );
      return res
        .status(400)
        .json({ message: `Invalid learning path ID: ${pathId}` });
    }

    // Verify we have valid employee IDs
    if (!Array.isArray(employeeIds) || employeeIds.length === 0) {
      console.error("No employee IDs provided or invalid format");
      return res
        .status(400)
        .json({ message: "Please provide at least one employee ID" });
    }

    console.log(`Looking up learning path with ID: ${learningPathId}`);

    // Ensure the learning path exists by querying database directly
    const existingPaths = await db
      .select()
      .from(learningPaths)
      .where(eq(learningPaths.id, learningPathId));

    console.log(
      `Found ${existingPaths.length} learning paths with ID ${learningPathId}`,
    );

    if (!existingPaths || existingPaths.length === 0) {
      console.error(
        `Learning path with ID ${learningPathId} not found in database`,
      );
      return res.status(404).json({ message: "Learning path not found" });
    }

    // Use the found learning path
    const existingPath = existingPaths[0];

    // Fetch all employees to validate IDs and get employeeIds
    console.log(`Looking up ${employeeIds.length} employees`);
    const employees = await db
      .select()
      .from(hrmsProfiles)
      .where(inArray(hrmsProfiles.id, employeeIds));

    console.log(
      `Found ${employees.length} valid employees out of ${employeeIds.length} requested`,
    );

    if (employees.length === 0) {
      return res
        .status(404)
        .json({ message: "No valid employees found with the provided IDs" });
    }

    // Track successful assignments
    const assignments = [];
    const failedAssignments = [];

    // Assign the learning path to each employee
    for (const employee of employees) {
      try {
        console.log(
          `Preparing to assign learning path to employee with employee ID: ${employee.employeeId}`,
        );

        const assignment = await storage.assignLearningPathToEmployee({
          learningPathId: learningPathId,
          employeeId: employee.employeeId,
          assignedAt: new Date(),
          dueDate: dueDate ? new Date(dueDate) : null,
          status: "in_progress",
          progress: 0,
          completedAt: null,
        });

        console.log(
          `Learning path assigned to employee ${employee.employeeId}`,
        );
        assignments.push({
          employeeName: `${employee.firstName} ${employee.lastName}`,
          employeeId: employee.employeeId,
          assignment,
        });
      } catch (err) {
        console.error(
          `Failed to assign learning path to employee ${employee.employeeId}:`,
          err,
        );
        failedAssignments.push({
          employeeName: `${employee.firstName} ${employee.lastName}`,
          employeeId: employee.employeeId,
          error: err instanceof Error ? err.message : "Unknown error",
        });
      }
    }

    console.log(
      `Completed assignments: ${assignments.length} successful, ${failedAssignments.length} failed`,
    );

    return res.status(201).json({
      success: true,
      totalProcessed: employeeIds.length,
      successfulAssignments: assignments.length,
      failedCount: failedAssignments.length,
      assignments,
      failedAssignments:
        failedAssignments.length > 0 ? failedAssignments : undefined,
    });
  } catch (error) {
    console.error(
      "Error assigning learning path to multiple employees:",
      error,
    );

    // Log more detailed information about the request
    console.error("Request details:", {
      pathId: req.body.pathId,
      employeeIds: req.body.employeeIds?.length || 0,
      dueDate: req.body.dueDate,
    });

    // Provide more detailed error message
    return res.status(500).json({
      message: "Failed to assign learning path to multiple employees",
      error: error instanceof Error ? error.message : "Unknown error",
      details: JSON.stringify(error),
    });
  }
});

// Get component progress for a specific learning path and user
router.get("/:pathId/progress/:userId", async (req, res) => {
  try {
    const pathId = parseInt(req.params.pathId);
    const userId = parseInt(req.params.userId);

    // Only allow users to view their own progress or admins to view any
    if (!req.user || (req.user.id !== userId && !req.user.isAdmin)) {
      return res.status(403).json({ message: "Unauthorized access" });
    }

    const progress = await storage.getLearningPathComponentProgress(
      pathId,
      userId,
    );
    return res.json(progress);
  } catch (error) {
    console.error("Error fetching learning path component progress:", error);
    return res.status(500).json({
      message: "Failed to fetch learning path component progress",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Update component progress for a learning path
router.post("/:pathId/progress", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const pathId = parseInt(req.params.pathId);
    const userId = req.user.id;

    // Validate request body
    try {
      const data = insertLearningPathComponentProgressSchema.parse({
        ...req.body,
        learningPathId: pathId,
        userId,
      });

      const progress = await storage.updateLearningPathComponentProgress(data);
      return res.status(201).json(progress);
    } catch (validationError) {
      console.error("Validation error:", validationError);
      return res.status(400).json({
        message: "Invalid data provided",
        error: validationError,
      });
    }
  } catch (error) {
    console.error("Error updating learning path component progress:", error);
    return res.status(500).json({
      message: "Failed to update learning path component progress",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Update specific component progress by ID
router.patch("/progress/:progressId", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const progressId = parseInt(req.params.progressId);

    // Get existing progress to verify ownership
    const existingProgress =
      await storage.getLearningPathComponentProgressById(progressId);

    if (!existingProgress) {
      return res.status(404).json({ message: "Progress record not found" });
    }

    // Only allow users to update their own progress or admins to update any
    if (existingProgress.userId !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ message: "Unauthorized access" });
    }

    const updatedProgress =
      await storage.updateLearningPathComponentProgressById(
        progressId,
        req.body,
      );
    return res.json(updatedProgress);
  } catch (error) {
    console.error("Error updating component progress:", error);
    return res.status(500).json({
      message: "Failed to update component progress",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Delete a learning path by ID
router.delete("/:id", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    // Check that the user is an admin
    if (!req.user.isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Administrator access required to delete learning paths",
      });
    }

    const pathId = parseInt(req.params.id, 10);
    console.log(`Deleting learning path with ID: ${pathId}`);

    // First check if the learning path exists
    const existingPath = await storage.getLearningPath(pathId);

    if (!existingPath) {
      return res.status(404).json({
        success: false,
        message: "Learning path not found",
      });
    }

    // Proceed with deletion
    await storage.deleteLearningPath(pathId);

    return res.status(200).json({
      success: true,
      message: `Learning path "${existingPath.title}" has been successfully deleted`,
    });
  } catch (error) {
    console.error("Error deleting learning path:", error);
    return res.status(500).json({
      success: false,
      message: "Error deleting learning path",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

export const learningPathsRouter = router;
