import express from "express";
import { storage } from "../storage";
import { insertCoachLearnerAssignmentSchema } from "@shared/schema";
import { authenticateAdmin, authenticateCoach } from "../middleware/coach-auth";
import { requireAuth } from "../middleware/auth";
import { z } from "zod";

// Schema for bulk assignment
const bulkAssignmentSchema = z.object({
  coachId: z.number(),
  learnerIds: z.array(z.number())
});

const router = express.Router();

// Get all coach-learner assignments (admin only)
router.get("/", authenticateAdmin, async (req, res) => {
  try {
    console.log("[Coach-Learner] Fetching all coach-learner assignments");
    const assignments = await storage.getAllCoachLearnerAssignments();
    
    return res.status(200).json({
      success: true,
      data: assignments
    });
  } catch (error) {
    console.error("[Coach-Learner] Error fetching all assignments:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch coach-learner assignments",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get coach-learner assignments for a specific coach (coach only)
router.get("/coach/:coachId", authenticateCoach, async (req, res) => {
  try {
    const coachId = parseInt(req.params.coachId);
    if (isNaN(coachId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid coach ID"
      });
    }

    console.log(`[Coach-Learner] Fetching assignments for coach ${coachId}`);
    const assignments = await storage.getCoachLearnerAssignmentsByCoach(coachId);
    
    return res.status(200).json({
      success: true,
      data: assignments
    });
  } catch (error) {
    console.error("[Coach-Learner] Error fetching assignments by coach:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch coach-learner assignments",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get coach-learner assignments for the authenticated coach
router.get("/my-learners", authenticateCoach, async (req, res) => {
  try {
    const userId = req.user!.id;
    
    // Get the coach record for this user
    const coach = await storage.getCoachByUserId(userId);
    if (!coach) {
      return res.status(404).json({
        success: false,
        message: "Coach profile not found for the authenticated user"
      });
    }

    console.log(`[Coach-Learner] Fetching assignments for authenticated coach ${coach.id}`);
    const assignments = await storage.getCoachLearnerAssignmentsByCoach(coach.id);
    
    return res.status(200).json({
      success: true,
      data: assignments
    });
  } catch (error) {
    console.error("[Coach-Learner] Error fetching assignments for authenticated coach:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch coach-learner assignments",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get coach-learner assignments for a specific learner
router.get("/learner/:learnerId", requireAuth, async (req, res) => {
  try {
    const learnerId = parseInt(req.params.learnerId);
    if (isNaN(learnerId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid learner ID"
      });
    }

    // Check if the user is requesting their own data or is an admin/coach
    const userId = req.user!.id;
    const userType = req.user!.userType;
    const isAdmin = req.user!.isAdmin;

    if (learnerId !== userId && userType !== 'coach' && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to access this data"
      });
    }

    console.log(`[Coach-Learner] Fetching assignments for learner ${learnerId}`);
    const assignments = await storage.getCoachLearnerAssignmentsByLearner(learnerId);
    
    return res.status(200).json({
      success: true,
      data: assignments
    });
  } catch (error) {
    console.error("[Coach-Learner] Error fetching assignments by learner:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch coach-learner assignments",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get coach-learner assignments for the authenticated user
router.get("/my-coaches", requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    
    console.log(`[Coach-Learner] Fetching coaches for authenticated user ${userId}`);
    const assignments = await storage.getCoachLearnerAssignmentsByLearner(userId);
    
    return res.status(200).json({
      success: true,
      data: assignments
    });
  } catch (error) {
    console.error("[Coach-Learner] Error fetching coaches for authenticated user:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch coach-learner assignments",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Create a new coach-learner assignment (admin only)
router.post("/", authenticateAdmin, async (req, res) => {
  try {
    console.log("[Coach-Learner] Creating new coach-learner assignment:", req.body);
    
    // Validate request body
    const parsedData = insertCoachLearnerAssignmentSchema.safeParse(req.body);
    if (!parsedData.success) {
      console.error("[Coach-Learner] Validation error:", parsedData.error);
      return res.status(400).json({
        success: false,
        message: "Invalid request data",
        errors: parsedData.error.errors
      });
    }

    const assignmentData = parsedData.data;
    
    // Add the authenticated user as the assigner
    assignmentData.assignedById = req.user!.id;
    
    // Create the assignment
    const assignment = await storage.createCoachLearnerAssignment(assignmentData);
    
    return res.status(201).json({
      success: true,
      data: assignment
    });
  } catch (error) {
    console.error("[Coach-Learner] Error creating assignment:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create coach-learner assignment",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Update a coach-learner assignment (admin only)
router.patch("/:id", authenticateAdmin, async (req, res) => {
  try {
    const assignmentId = parseInt(req.params.id);
    if (isNaN(assignmentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID"
      });
    }

    console.log(`[Coach-Learner] Updating assignment ${assignmentId}:`, req.body);
    
    // Get the existing assignment
    const existingAssignment = await storage.getCoachLearnerAssignment(assignmentId);
    if (!existingAssignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found"
      });
    }

    // Update the assignment
    const updatedAssignment = await storage.updateCoachLearnerAssignment(
      assignmentId,
      {
        status: req.body.status || existingAssignment.status,
        notes: req.body.notes || existingAssignment.notes
      }
    );
    
    return res.status(200).json({
      success: true,
      data: updatedAssignment
    });
  } catch (error) {
    console.error("[Coach-Learner] Error updating assignment:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update coach-learner assignment",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Delete a coach-learner assignment (admin only)
router.delete("/:id", authenticateAdmin, async (req, res) => {
  try {
    const assignmentId = parseInt(req.params.id);
    if (isNaN(assignmentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID"
      });
    }

    console.log(`[Coach-Learner] Deleting assignment ${assignmentId}`);
    
    // Get the existing assignment
    const existingAssignment = await storage.getCoachLearnerAssignment(assignmentId);
    if (!existingAssignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found"
      });
    }

    // Delete the assignment
    await storage.deleteCoachLearnerAssignment(assignmentId);
    
    return res.status(200).json({
      success: true,
      message: "Assignment deleted successfully"
    });
  } catch (error) {
    console.error("[Coach-Learner] Error deleting assignment:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete coach-learner assignment",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Bulk assign learners to a coach (admin only)
router.post("/bulk-assign", authenticateAdmin, async (req, res) => {
  try {
    console.log("[Coach-Learner] Processing bulk assignment request:", req.body);
    
    // Validate request data
    const parsedData = bulkAssignmentSchema.safeParse(req.body);
    if (!parsedData.success) {
      console.error("[Coach-Learner] Validation error for bulk assignment:", parsedData.error);
      return res.status(400).json({
        success: false,
        message: "Invalid request data",
        errors: parsedData.error.errors
      });
    }

    const { coachId, learnerIds } = parsedData.data;
    const assignedById = req.user!.id; // Use the authenticated user's ID
    
    // Get existing assignments for this coach
    const existingAssignments = await storage.getCoachLearnerAssignmentsByCoach(coachId);
    const existingLearnerIds = existingAssignments.map(a => a.learnerId);
    
    // Identify learners to add and remove
    const learnersToAdd = learnerIds.filter(id => !existingLearnerIds.includes(id));
    const assignmentsToRemove = existingAssignments.filter(a => !learnerIds.includes(a.learnerId));
    
    console.log(`[Coach-Learner] Bulk assignment: Adding ${learnersToAdd.length} learners, removing ${assignmentsToRemove.length} assignments`);
    console.log(`[Coach-Learner] Assignment performed by user ID: ${assignedById}`);
    
    // Create new assignments
    const newAssignments = [];
    for (const learnerId of learnersToAdd) {
      const assignment = await storage.createCoachLearnerAssignment({
        coachId,
        learnerId,
        assignedById,
        status: "active"
      });
      newAssignments.push(assignment);
    }
    
    // Remove existing assignments
    for (const assignment of assignmentsToRemove) {
      await storage.deleteCoachLearnerAssignment(assignment.id);
    }
    
    return res.status(200).json({
      success: true,
      message: `Successfully assigned learners to coach`,
      data: {
        added: newAssignments.length,
        removed: assignmentsToRemove.length,
        total: learnerIds.length
      }
    });
  } catch (error) {
    console.error("[Coach-Learner] Error in bulk assignment:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to process bulk assignment",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

export default router;