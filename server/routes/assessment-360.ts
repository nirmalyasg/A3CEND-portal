import { Router, Request, Response } from "express";
import { z } from "zod";
import { storage } from "../storage";
import { requireAuth, requireCoach, requireAdmin } from "../middleware/auth";
import {
  insertAssessmentAssignmentSchema,
  assessments,
} from "../../shared/schema";
import {
  create360AssessmentTemplate,
  getLomingerCompetencies,
} from "../utils/lominger-assessment-import";
import { db } from "../db";
import { eq, sql } from "drizzle-orm";
import { getBaseUrl } from "../utils/url-helper";
import {
  sendAssessmentAssignedEmailToCoachee,
  sendReportSharedEmailToCoach,
  sendAssessmentCompletedEmailToCoach,
} from "../utils/email";
import { refreshDocumentUrl } from "../utils/document-url-refresher";

export const assessment360Router = Router();

// 1. GET ROUTES - Non-parameterized, fully-qualified paths first

// Get assessments with optional variant filter (360, micro, or all)
assessment360Router.get(
  "/",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      // Support variant query param: ?variant=360, ?variant=micro, or ?variant=all
      const variant = req.query.variant as "360" | "micro" | "all" | undefined;
      const assessments = await storage.get360Assessments(variant);
      res.json({ success: true, data: assessments });
    } catch (error) {
      console.error("Error getting assessments:", error);
      res
        .status(500)
        .json({ success: false, error: "Failed to retrieve assessments" });
    }
  },
);

// Get only micro assessments (SkillPulse)
assessment360Router.get(
  "/micro",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const assessments = await storage.get360Assessments("micro");
      res.json({ success: true, data: assessments });
    } catch (error) {
      console.error("Error getting micro assessments:", error);
      res
        .status(500)
        .json({ success: false, error: "Failed to retrieve micro assessments" });
    }
  },
);

// Add a dedicated path for fetching assignments by assessment ID
// This avoids route ambiguity issues
assessment360Router.get(
  "/assignments-by-assessment/:assessmentId",
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      const assessmentId = parseInt(req.params.assessmentId);

      console.log(
        `[360 Assessment Router] Requested assignments for assessment ID: ${assessmentId}`,
      );

      if (isNaN(assessmentId)) {
        return res.status(400).json({
          success: false,
          error: "Invalid assessment ID - must be a number",
        });
      }

      // Get all assignments for this assessment
      const assignments =
        await storage.getAssessmentAssignmentsByAssessmentId(assessmentId);

      console.log(
        `[360 Assessment Router] Found ${assignments.length} assignments for assessment ID: ${assessmentId}`,
      );

      res.json({ success: true, data: assignments });
    } catch (error) {
      console.error("Error getting assessment assignments:", error);
      res.status(500).json({
        success: false,
        error: "Failed to retrieve assessment assignments",
      });
    }
  },
);

// Endpoint to get all 360 assessment assignments with detailed respondent information
assessment360Router.get(
  "/admin/all-assignments",
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      console.log(
        "[360 Assessment Router] Retrieving all assessment assignments with details",
      );

      // Get all assignments with respondent details
      const assignments =
        await storage.getAllAssessmentAssignmentsWithDetails();

      console.log(
        `[360 Assessment Router] Found ${assignments.length} total assessment assignments with respondent details`,
      );

      // Filter to only include 360 assessments (where is360Assessment is true)
      const filtered360Assignments = assignments.filter(
        (assignment) => assignment.assessment?.is360Assessment === true,
      );

      console.log(
        `[360 Assessment Router] Filtered to ${filtered360Assignments.length} 360 assessments`,
      );

      res.json({ success: true, data: filtered360Assignments });
    } catch (error) {
      console.error(
        "Error getting all assessment assignments with details:",
        error,
      );
      res.status(500).json({
        success: false,
        error: "Failed to retrieve assessment assignments",
      });
    }
  },
);

// Get all assignments created by the admin
assessment360Router.get(
  "/admin-assignments",
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      const adminId = req.user?.id;

      if (!adminId) {
        return res.status(401).json({
          success: false,
          error: "User not authenticated or not an admin",
        });
      }

      console.log(
        `[360 Assessment Router] Requested assignments created by admin ID: ${adminId}`,
      );

      // Get all assignments created by this admin
      const assignments =
        await storage.getAssessmentAssignmentsByAdminId(adminId);

      console.log(
        `[360 Assessment Router] Found ${assignments.length} assignments created by admin ID: ${adminId}`,
      );

      res.json({ success: true, data: assignments });
    } catch (error) {
      console.error("Error getting admin assessment assignments:", error);
      res.status(500).json({
        success: false,
        error: "Failed to retrieve admin assessment assignments",
      });
    }
  },
);
// Get all assignments assigned by the admin or coach
assessment360Router.get(
  "/assigned-by-assessments",
  requireCoach,
  async (req: Request, res: Response) => {
    try {
      const assignedByUserId = req.user?.id;
      const learnerId = req.query?.learnerId as string;
      console.log(
        `[360 Assessment Router] Requested assignments created by admin ID: ${assignedByUserId}`,
      );

      // Get all assignments created by this admin
      const assignments = learnerId
        ? await storage.getUserAssessmentsAssignedByUserId(
            assignedByUserId,
            learnerId,
          )
        : await storage.getAssessmentsAssignedByUserId(assignedByUserId);

      console.log(
        `[360 Assessment Router] Found ${assignments.length} assignments asssigend by: ${assignedByUserId}`,
      );

      res.json({ success: true, data: assignments });
    } catch (error) {
      console.error("Error getting admin assessment assignments:", error);
      res.status(500).json({
        success: false,
        error: "Failed to retrieve admin assessment assignments",
      });
    }
  },
);

// Get all 360 assessment assignments for admin dashboard with respondent details
assessment360Router.get(
  "/all-assignments",
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      console.log(
        "[360 Assessment Router] Requested all assignments for admin dashboard",
      );

      // Get all assignments with detailed information
      const assignments =
        await storage.getAllAssessmentAssignmentsWithDetails();

      console.log(
        `[360 Assessment Router] Found ${assignments.length} total assessment assignments`,
      );

      res.json({ success: true, data: assignments });
    } catch (error) {
      console.error("Error getting all assessment assignments:", error);
      res.status(500).json({
        success: false,
        error: "Failed to retrieve assessment assignments",
      });
    }
  },
);

// Get all assignments for a specific assessment
assessment360Router.get(
  "/:id/all-assignments",
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      const assessmentId = parseInt(req.params.id);

      console.log(
        `[360 Assessment Router] Requested assignments for assessment ID: ${assessmentId}`,
      );

      if (isNaN(assessmentId)) {
        return res.status(400).json({
          success: false,
          error: "Invalid assessment ID - must be a number",
        });
      }

      // Get all assignments for this assessment
      const assignments =
        await storage.getAssessmentAssignmentsByAssessmentId(assessmentId);

      console.log(
        `[360 Assessment Router] Found ${assignments.length} assignments for assessment ID: ${assessmentId}`,
      );

      res.json({ success: true, data: assignments });
    } catch (error) {
      console.error("Error getting assessment assignments:", error);
      res.status(500).json({
        success: false,
        error: "Failed to retrieve assessment assignments",
      });
    }
  },
);

assessment360Router.get(
  "/user/assignments",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res
          .status(401)
          .json({ success: false, error: "User not authenticated" });
      }

      const assignments = await storage.getUserAssessmentAssignments(userId);
      res.json({ success: true, data: assignments });
    } catch (error) {
      console.error("Error getting user assessment assignments:", error);
      res.status(500).json({
        success: false,
        error: "Failed to retrieve user assessment assignments",
      });
    }
  },
);

assessment360Router.get(
  "/competencies",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const competencies = await getLomingerCompetencies();
      res.json({ success: true, data: competencies });
    } catch (error) {
      console.error("Error getting competencies:", error);
      res
        .status(500)
        .json({ success: false, error: "Failed to retrieve competencies" });
    }
  },
);

// Paths with 'assignments' tokens - make sure these come before /:id paths
assessment360Router.get(
  "/assignments/:id",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      console.log(
        `[360 Assessment Router] Path: /assignments/${req.params.id}, Method: GET, User: ${req.user?.id}`,
      );
      const assignmentId = parseInt(req.params.id);
      const assignment = await storage.getAssessmentAssignment(assignmentId);

      if (!assignment) {
        return res
          .status(404)
          .json({ success: false, error: "Assessment assignment not found" });
      }

      // Check if the user is authorized to view this assignment
      const userId = req.user?.id;
      const isAdmin = req.user?.isAdmin;
      const isAssignedUser = assignment.assignedToUserId === userId;
      const isAssignedBy = assignment.assignedByUserId === userId;

      if (!isAdmin && !isAssignedUser && !isAssignedBy) {
        return res.status(403).json({
          success: false,
          error: "Not authorized to view this assessment assignment",
        });
      }

      res.json({ success: true, data: assignment });
    } catch (error) {
      console.error("Error getting assessment assignment:", error);
      res.status(500).json({
        success: false,
        error: "Failed to retrieve assessment assignment",
      });
    }
  },
);

// Add PATCH endpoint to update assessment assignment status
assessment360Router.patch(
  "/assignments/:id",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      console.log(
        `[360 Router] PATCH request for assignment ID: ${req.params.id}, data:`,
        req.body,
      );
      const assignmentId = parseInt(req.params.id);
      const assignment = await storage.getAssessmentAssignment(assignmentId);

      if (!assignment) {
        console.log(`[360 Router] Assignment not found: ${assignmentId}`);
        return res
          .status(404)
          .json({ success: false, error: "Assessment assignment not found" });
      }

      // Check if the user is authorized to update this assignment
      const userId = req.user?.id;
      const isAdmin = req.user?.isAdmin;
      const isAssignedUser = assignment.assignedToUserId === userId;

      console.log(
        `[360 Router] Auth check for PATCH: UserID=${userId}, isAdmin=${isAdmin}, isAssignedUser=${isAssignedUser}`,
      );

      if (!isAdmin && !isAssignedUser) {
        console.log(
          `[360 Router] Authorization failed for User ${userId} to update assignment ${assignmentId}`,
        );
        return res.status(403).json({
          success: false,
          error: "Not authorized to update this assessment assignment",
        });
      }

      // Validate the status
      const { status } = req.body;
      const validStatuses = ["pending", "in_progress", "completed", "expired"];

      if (!status || !validStatuses.includes(status)) {
        console.log(`[360 Router] Invalid status: ${status}`);
        return res
          .status(400)
          .json({ success: false, error: "Invalid status value" });
      }

      // Update the assignment status
      console.log(
        `[360 Router] Updating assignment ${assignmentId} status to "${status}"`,
      );
      const updatedAssignment = await storage.updateAssessmentAssignmentStatus(
        assignmentId,
        status,
      );

      console.log(
        `[360 Router] Assignment status updated successfully: ${updatedAssignment.status}`,
      );

      // If completed, update learning path component progress
      if (status === 'completed') {
        try {
          // Get employee ID from user
          const employee = await storage.getEmployeeByUserId(userId);
          if (employee && employee.employeeId) {
            const { updateLearningPathComponentCompletion } = await import('./content-progress');
            await updateLearningPathComponentCompletion(
              'assessment',
              updatedAssignment.assessmentId,
              userId,
              employee.employeeId
            );
          }
        } catch (lpError) {
          console.error('Error updating learning path progress for assessment:', lpError);
          // Don't fail the request if learning path update fails
        }
      }

      res.json({ success: true, data: updatedAssignment });
    } catch (error) {
      console.error("Error updating assessment assignment status:", error);
      res.status(500).json({
        success: false,
        error: "Failed to update assessment assignment status",
      });
    }
  },
);

// Endpoint to get metadata for an assessment assignment
assessment360Router.get(
  "/assignments/:id/metadata",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      console.log(
        `[360 Router] Fetching metadata for assignment ID: ${req.params.id}, User: ${req.user?.id}`,
      );
      const assignmentId = parseInt(req.params.id);
      const assignment = await storage.getAssessmentAssignment(assignmentId);

      if (!assignment) {
        console.log(`[360 Router] Assignment not found: ${assignmentId}`);
        return res
          .status(404)
          .json({ success: false, error: "Assessment assignment not found" });
      }

      // Check if the user is authorized to view this assignment
      const userId = req.user?.id;
      const isAdmin = req.user?.isAdmin;
      const isAssignedUser = assignment.assignedToUserId === userId;
      const isAssignedBy = assignment.assignedByUserId === userId;

      if (!isAdmin && !isAssignedUser && !isAssignedBy) {
        console.log(
          `[360 Router] Authorization failed for User ${userId} to view metadata for assignment ${assignmentId}`,
        );
        return res.status(403).json({
          success: false,
          error: "Not authorized to view this assessment assignment metadata",
        });
      }

      // Get metadata
      const metadata =
        await storage.getAssessmentAssignmentMetadata(assignmentId);

      // Ensure we have a consistent format for metadata - ensure default fields exist
      const normalizedMetadata = {
        externalPartCompleted: metadata.externalPartCompleted || false,
        documentPartCompleted: metadata.documentPartCompleted || false,
        ...metadata, // Keep any other fields that may exist
      };

      console.log(
        `[360 Router] Returning normalized metadata for assignment ${assignmentId}:`,
        normalizedMetadata,
      );
      res.json({ success: true, data: normalizedMetadata });
    } catch (error) {
      console.error("Error getting assessment assignment metadata:", error);
      res.status(500).json({
        success: false,
        error: "Failed to retrieve assessment assignment metadata",
      });
    }
  },
);

// Endpoint to update metadata for an assessment assignment
assessment360Router.patch(
  "/assignments/:id/metadata",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      console.log(
        `[360 Router] PATCH request for assignment metadata ID: ${req.params.id}, data:`,
        req.body,
      );
      const assignmentId = parseInt(req.params.id);
      const assignment = await storage.getAssessmentAssignment(assignmentId);

      if (!assignment) {
        console.log(`[360 Router] Assignment not found: ${assignmentId}`);
        return res
          .status(404)
          .json({ success: false, error: "Assessment assignment not found" });
      }

      // Check if the user is authorized to update this assignment
      const userId = req.user?.id;
      const isAdmin = req.user?.isAdmin;
      const isAssignedUser = assignment.assignedToUserId === userId;

      console.log(
        `[360 Router] Auth check for metadata PATCH: UserID=${userId}, isAdmin=${isAdmin}, isAssignedUser=${isAssignedUser}`,
      );

      if (!isAdmin && !isAssignedUser) {
        console.log(
          `[360 Router] Authorization failed for User ${userId} to update metadata for assignment ${assignmentId}`,
        );
        return res.status(403).json({
          success: false,
          error: "Not authorized to update this assessment assignment metadata",
        });
      }

      // Update the metadata
      console.log(
        `[360 Router] Updating metadata for assignment ${assignmentId}:`,
        req.body,
      );
      const updatedMetadata = await storage.updateAssessmentAssignmentMetadata(
        assignmentId,
        req.body,
      );

      // Ensure we return in a consistent format
      const normalizedMetadata = {
        externalPartCompleted: updatedMetadata.externalPartCompleted || false,
        documentPartCompleted: updatedMetadata.documentPartCompleted || false,
        ...updatedMetadata, // Keep any other fields that may exist
      };

      console.log(
        `[360 Router] Metadata updated successfully for assignment ${assignmentId}:`,
        normalizedMetadata,
      );
      res.json({ success: true, data: normalizedMetadata });
    } catch (error) {
      console.error("Error updating assessment assignment metadata:", error);
      res.status(500).json({
        success: false,
        error: "Failed to update assessment assignment metadata",
      });
    }
  },
);

// New endpoint to get assessment details for a specific assignment
assessment360Router.get(
  "/assignments/:id/assessment",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      console.log(
        `[360 Router] Fetching assessment for assignment ID: ${req.params.id}, User: ${req.user?.id}`,
      );
      const assignmentId = parseInt(req.params.id);
      const assignment = await storage.getAssessmentAssignment(assignmentId);

      if (!assignment) {
        console.log(`[360 Router] Assignment not found: ${assignmentId}`);
        return res
          .status(404)
          .json({ success: false, error: "Assessment assignment not found" });
      }

      console.log(
        `[360 Router] Assignment found: ${assignmentId}, Assessment ID: ${assignment.assessmentId}`,
      );

      // Check if the user is authorized to view this assessment
      const userId = req.user?.id;
      const isAdmin = req.user?.isAdmin;
      const isAssignedUser = assignment.assignedToUserId === userId;
      const isAssignedBy = assignment.assignedByUserId === userId;

      console.log(
        `[360 Router] Auth check: UserID=${userId}, isAdmin=${isAdmin}, isAssignedUser=${isAssignedUser}, isAssignedBy=${isAssignedBy}`,
      );

      if (!isAdmin && !isAssignedUser && !isAssignedBy) {
        console.log(
          `[360 Router] Authorization failed for User ${userId} to view assignment ${assignmentId}`,
        );
        return res.status(403).json({
          success: false,
          error: "Not authorized to view this assessment",
        });
      }

      // Get assessment details
      if (!assignment.assessment) {
        console.log(
          `[360 Router] Assignment ${assignmentId} has no associated assessment`,
        );
        return res
          .status(404)
          .json({ success: false, error: "Assessment details not found" });
      }

      // Helper to count questions for both regular and micro-assessment formats
      const getQuestionCount = (questions: any): number => {
        if (!questions) return 0;
        // Regular array format
        if (Array.isArray(questions)) return questions.length;
        // Micro-assessment nested format: { questions: [...] }
        if (typeof questions === 'object' && Array.isArray(questions.questions)) {
          return questions.questions.length;
        }
        return 0;
      };

      const questionCount = getQuestionCount(assignment.assessment.questions);
      
      console.log(
        `[360 Router] Returning assessment details: ${JSON.stringify({
          id: assignment.assessment.id,
          title: assignment.assessment.title,
          type: assignment.assessment.type,
          questionCount: questionCount,
        })}`,
      );

      // For micro-assessments, include question mappings with custom response options
      let questionMappings: any[] = [];
      let config: any = null;
      let dimensions: any[] = [];
      
      if (assignment.assessment.type === 'micro-assessment') {
        try {
          // Get micro assessment config for this assessment
          const { getConfigDimensions, getQuestionMappings } = await import("../services/micro-assessment-scoring");
          const { microAssessmentConfigs } = await import("@shared/schema");
          const { eq } = await import("drizzle-orm");
          
          const [microConfig] = await db
            .select()
            .from(microAssessmentConfigs)
            .where(eq(microAssessmentConfigs.assessmentId, assignment.assessment.id));
          
          if (microConfig) {
            config = microConfig;
            questionMappings = await getQuestionMappings(microConfig.id);
            dimensions = await getConfigDimensions(microConfig.id);
            console.log(`[360 Router] Found ${questionMappings.length} question mappings for micro-assessment`);
          }
        } catch (err) {
          console.error("[360 Router] Error fetching micro-assessment data:", err);
        }
      }

      res.json({
        success: true,
        data: {
          ...assignment.assessment,
          config,
          questionMappings,
          dimensions,
        },
      });
    } catch (error) {
      console.error("Error getting assessment details for assignment:", error);
      res.status(500).json({
        success: false,
        error: "Failed to retrieve assessment details",
      });
    }
  },
);

assessment360Router.get(
  "/assignments/:id/self-assessment",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const assignmentId = parseInt(req.params.id);
      const assignment = await storage.getAssessmentAssignment(assignmentId);

      if (!assignment) {
        return res
          .status(404)
          .json({ success: false, error: "Assessment assignment not found" });
      }

      // Check if the user is authorized to view self-assessment
      const userId = req.user?.id;
      const isAdmin = req.user?.isAdmin;
      const isAssignedUser = assignment.assignedToUserId === userId;

      if (!isAdmin && !isAssignedUser) {
        return res.status(403).json({
          success: false,
          error: "Not authorized to view self-assessment for this assignment",
        });
      }

      // Get self-assessment response
      const selfAssessment =
        await storage.getSelfAssessmentResponse(assignmentId);

      if (!selfAssessment) {
        return res.json({ success: true, data: null });
      }

      res.json({ success: true, data: selfAssessment });
    } catch (error) {
      console.error("Error getting self-assessment response:", error);
      res.status(500).json({
        success: false,
        error: "Failed to retrieve self-assessment response",
      });
    }
  },
);

assessment360Router.get(
  "/assignments/:id/report",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const assignmentId = parseInt(req.params.id);
      const assignment = await storage.getAssessmentAssignment(assignmentId);

      if (!assignment) {
        return res
          .status(404)
          .json({ success: false, error: "Assessment assignment not found" });
      }

      // Check if the user is authorized to view report
      const userId = req.user?.id;
      const isAdmin = req.user?.isAdmin;
      const isAssignedUser = assignment.assignedToUserId === userId;
      const isAssignedBy = assignment.assignedByUserId === userId;

      if (!isAdmin && !isAssignedUser && !isAssignedBy) {
        return res.status(403).json({
          success: false,
          error: "Not authorized to view report for this assessment",
        });
      }

      const report = await storage.getAssessmentReport(assignmentId);

      if (!report) {
        return res
          .status(404)
          .json({ success: false, error: "Report not found" });
      }

      res.json({ success: true, data: report });
    } catch (error) {
      console.error("Error getting assessment report:", error);
      res.status(500).json({
        success: false,
        error: "Failed to retrieve assessment report",
      });
    }
  },
);

assessment360Router.get(
  "/assignments/:id/report/download",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const assignmentId = parseInt(req.params.id);
      console.log(
        `[Download Report] Request received for assignment ID: ${assignmentId}`,
      );

      const assignment = await storage.getAssessmentAssignment(assignmentId);

      if (!assignment) {
        console.log(`[Download Report] Assignment not found: ${assignmentId}`);
        return res
          .status(404)
          .json({ success: false, error: "Assessment assignment not found" });
      }

      console.log(
        `[Download Report] Found assignment: ${assignmentId}, assessment ID: ${assignment.assessmentId}`,
      );

      // Check if the user is authorized to download report
      const userId = req.user?.id;
      const isAdmin = req.user?.isAdmin;
      const isAssignedUser = assignment.assignedToUserId === userId;
      const isAssignedBy = assignment.assignedByUserId === userId;
      
      console.log(
        `[Download Report] Auth check: userId=${userId}, isAdmin=${isAdmin}, isAssignedUser=${isAssignedUser}, isAssignedBy=${isAssignedBy}`,
      );

      if (!isAdmin && !isAssignedUser && !isAssignedBy) {
        console.log(
          `[Download Report] Not authorized: ${userId} cannot download report for assignment ${assignmentId}`,
        );
        return res.status(403).json({
          success: false,
          error: "Not authorized to download report for this assessment",
        });
      }
      const report = await storage.getAssessmentReport(assignmentId);
      // if (report?.reportUrl) {
      //   console.log("existing report url", report.reportUrl);

      //   const freshUrl = await refreshDocumentUrl({
      //     id: assignment.id,
      //     url: report?.reportUrl,
      //     fileKey: null,
      //   });
      //   return res.json({ success: true, data: { url: freshUrl.url } });
      // }

      console.log(`[Download Report] User authorized, generating report...`);
      const downloadResult =
        await storage.downloadAssessmentReport(assignmentId);

      console.log(`[Download Report] Generation result:`, downloadResult);

      if (!downloadResult.success) {
        return res.status(500).json({
          success: false,
          error: downloadResult.error || "Failed to download report",
        });
      }

      // Verify URL is properly formed
      if (!downloadResult.url || typeof downloadResult.url !== "string") {
        console.error(
          `[Download Report] Invalid URL returned:`,
          downloadResult.url,
        );
        return res
          .status(500)
          .json({ success: false, error: "Invalid download URL generated" });
      }

      console.log(
        `[Download Report] Success! URL (first 30 chars): ${downloadResult.url.substring(0, 30)}...`,
      );

      // Refresh URL before returning
      const freshUrl = await refreshDocumentUrl({
        id: assignment.id,
        url: downloadResult.url,
        fileKey: null,
      });

      // Return consistent format with fresh url in data object
      res.json({ success: true, data: { url: freshUrl.url } });
    } catch (error) {
      console.error("Error downloading assessment report:", error);
      res.status(500).json({
        success: false,
        error: "Failed to download assessment report",
      });
    }
  },
);

// Add direct PDF download endpoint
assessment360Router.get(
  "/reports/download/:id",
  requireAuth,
  async (req: Request, res: Response) => {
    console.log(
      "[Direct Download] Request received for assessment report, ID:",
      req.params.id,
    );
    try {
      const assessmentAssignmentId = parseInt(req.params.id);

      // Get the assignment to check permissions
      const assignment = await storage.getAssessmentAssignment(
        assessmentAssignmentId,
      );

      if (!assignment) {
        return res
          .status(404)
          .json({ success: false, error: "Assessment assignment not found" });
      }

      // Check if the user is authorized to download report
      const userId = req.user?.id;
      const isAdmin = req.user?.isAdmin;
      const isAssignedUser = assignment.assignedToUserId === userId;
      const isAssignedBy = assignment.assignedByUserId === userId;
      let userName = 'User';
      if (assignment.assignedToUser) {
        userName = assignment.assignedToUser.displayName || assignment.assignedToUser.username || 'User';
        console.log(`[Inline View] Found user name: ${userName} from assignedToUser`);
      }
      if (!isAdmin && !isAssignedUser && !isAssignedBy) {
        return res.status(403).json({
          success: false,
          error: "Not authorized to download report for this assessment",
        });
      }

      // Get a fresh real-time report to ensure we have the most up-to-date data
      console.log(
        "[Direct Download] Generating real-time report data for the most accurate information",
      );
      const freshReportData = await storage.generateRealTimeAssessmentReport(
        assessmentAssignmentId,
      );

      // Get the existing report data as a fallback
      const existingReport = await storage.getAssessmentReport(
        assessmentAssignmentId,
      );

      let report = existingReport;

      // If we got fresh data, update the report with it
      if (freshReportData && freshReportData.reportData) {
        console.log(
          "[Direct Download] Using real-time report data with",
          freshReportData.reportData.questionDetails?.length || 0,
          "questions",
        );

        // If we already have a report, update it with the fresh data
        if (report) {
          report.reportData = freshReportData.reportData;
        } else {
          // Create a new report record with the fresh data
          report = {
            id: 0, // This will be ignored since we're not saving to database
            assessmentId: assignment.assessmentId,
            assessmentAssignmentId: assessmentAssignmentId,
            assignedToUserId: assignment.assignedToUserId,
            status: "generated",
            reportData: freshReportData.reportData,
            generatedAt: new Date(),
            updatedAt: new Date(),
            reportUrl: null,
          };
        }
      }

      if (!report) {
        return res.status(404).json({
          success: false,
          error: "Report not found and could not generate real-time report",
        });
      }

      console.log(
        "[Direct Download] Report data prepared with",
        report.reportData?.questionDetails?.length || 0,
        "questions",
      );

      // Clean and filter the report data to only include essential assessment information
      if (report.reportData) {
        // Create a fresh clean object instead of using spread which might carry over unwanted properties
        const cleanedReportData = {
          userInfo: report.reportData.userInfo
            ? {
                name: report.reportData.userInfo.name || "User",
                id: report.reportData.userInfo.id,
              }
            : { name: "User", id: 0 },

          // Clean summary data
          summary: report.reportData.summary
            ? {
                responseRate: report.reportData.summary.responseRate,
                totalRespondents: report.reportData.summary.totalRespondents,
                overallSelfScore: report.reportData.summary.overallSelfScore,
                overallOthersScore:
                  report.reportData.summary.overallOthersScore,
              }
            : undefined,

          // Empty starter arrays for details
          questionDetails: [],
          categoryScores: [],
          recommendations: report.reportData.recommendations || [],
        };

        // Clean question details to include only necessary data
        if (
          report.reportData.questionDetails &&
          Array.isArray(report.reportData.questionDetails)
        ) {
          console.log(
            "[Direct Download] Cleaning question details for PDF generation",
          );

          cleanedReportData.questionDetails =
            report.reportData.questionDetails.map((question) => {
              // Create a clean question object with only the fields we need
              const cleanQuestion = {
                questionId: question.questionId,
                question: question.question,
                category: question.category,
                selfRating: question.selfRating,
                averageRating: question.averageRating,
                responseCounts: question.responseCounts || {},
                comments: Array.isArray(question.comments)
                  ? question.comments
                  : [],
                // Clean and filter relationship ratings
                relationshipRatings: [],
              };

              // Process relationship ratings if available
              if (Array.isArray(question.relationshipRatings)) {
                cleanQuestion.relationshipRatings = question.relationshipRatings
                  .filter((r) => r && typeof r.rating === "number") // Only keep valid ratings
                  .map((rating) => ({
                    relationship: rating.relationship,
                    rating: rating.rating,
                    comments: rating.comments,
                  }));
              }

              return cleanQuestion;
            });

          console.log(
            `[Direct Download] Cleaned ${cleanedReportData.questionDetails.length} questions for the report`,
          );
        }

        // Clean category scores to include only necessary data
        if (
          report.reportData.categoryScores &&
          Array.isArray(report.reportData.categoryScores)
        ) {
          cleanedReportData.categoryScores =
            report.reportData.categoryScores.map((category) => ({
              category: category.category,
              selfScore: category.selfScore,
              othersScore: category.othersScore,
              gap: category.gap,
            }));

          console.log(
            `[Direct Download] Cleaned ${cleanedReportData.categoryScores.length} category scores for the report`,
          );
        }

        // Update the report with cleaned data
        report.reportData = cleanedReportData;
        console.log(
          "[Direct Download] Report data cleaned and optimized for PDF generation",
        );
      }

      console.log(
        "[Direct Download] Report data cleaned. Ready for PDF generation",
      );

      // Import the PDF generator and fs module
      const { generate360AssessmentReportPDF } = await import(
        "../utils/pdfGenerator"
      );
      const fs = await import("fs");

      try {
        // Generate the PDF with all questions
        console.log("[Direct Download] Generating PDF with all questions...");
        const { pdfBuffer, filePath } =
          await generate360AssessmentReportPDF(report,assignment,userName);
        console.log(
          "[Direct Download] PDF generated successfully, buffer size:",
          pdfBuffer.length,
        );

        // Set the appropriate headers for PDF download
        res.setHeader("Content-Type", "application/pdf");
        // Use inline instead of attachment to display in the browser
        res.setHeader(
          "Content-Disposition",
          `inline; filename="assessment-report-${assessmentAssignmentId}.pdf"`,
        );
        res.setHeader("Content-Length", pdfBuffer.length);

        // Add cache control headers to prevent caching issues
        res.setHeader(
          "Cache-Control",
          "no-store, no-cache, must-revalidate, private",
        );
        res.setHeader("Pragma", "no-cache");
        res.setHeader("Expires", "0");

        // Send the PDF buffer directly to the client
        res.send(pdfBuffer);

        // Clean up the temporary file
        try {
          if (filePath) {
            fs.unlink(filePath, (err: NodeJS.ErrnoException | null) => {
              if (err) {
                console.error(
                  `Error deleting temporary file ${filePath}:`,
                  err,
                );
              } else {
                console.log(`Temporary file ${filePath} deleted`);
              }
            });
          }
        } catch (error) {
          console.error("Error cleaning up temporary PDF file:", error);
        }
      } catch (pdfError: unknown) {
        console.error("[Direct Download] PDF generation error:", pdfError);
        const errorMessage =
          pdfError instanceof Error
            ? pdfError.message
            : "Unknown PDF generation error";
        return res.status(500).json({
          success: false,
          error: "Error generating PDF: " + errorMessage,
        });
      }
    } catch (error) {
      console.error("Error generating assessment report PDF:", error);
      res
        .status(500)
        .json({ success: false, error: "Failed to generate report PDF" });
    }
  },
);

// Get question text for a specific question ID in an assessment
assessment360Router.get(
  "/question-text/:assessmentId/:questionId",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const assessmentId = parseInt(req.params.assessmentId);
      const questionId = parseInt(req.params.questionId);

      console.log(
        `[360 Router] Fetching question text for assessment ID ${assessmentId}, question ID ${questionId}`,
      );

      if (isNaN(assessmentId) || isNaN(questionId)) {
        return res.status(400).json({
          success: false,
          error: "Invalid assessment ID or question ID",
        });
      }

      // First approach: Try direct SQL query for better performance
      try {
        console.log(`[360 Router] Trying direct SQL query for question text`);

        const result = await db.execute(
          sql`SELECT jsonb_path_query(questions, '$[*] ? (@.id == ${questionId})')::text as question_obj 
            FROM assessments 
            WHERE id = ${assessmentId} 
            LIMIT 1`,
        );

        console.log(`[360 Router] SQL result:`, result.rows);

        if (
          result.rows &&
          result.rows.length > 0 &&
          result.rows[0].question_obj
        ) {
          try {
            const questionObj = JSON.parse(result.rows[0].question_obj);
            console.log(`[360 Router] Parsed question object:`, questionObj);

            if (questionObj && questionObj.question) {
              console.log(
                `[360 Router] Found question text via SQL: "${questionObj.question}"`,
              );
              return res.json({
                success: true,
                data: {
                  questionId,
                  assessmentId,
                  questionText: questionObj.question,
                  competency:
                    questionObj.competency || questionObj.category || "",
                },
              });
            }
          } catch (parseErr) {
            console.error(
              `[360 Router] Error parsing question JSON:`,
              parseErr,
            );
          }
        }
      } catch (sqlErr) {
        console.error("[360 Router] Error executing direct SQL query:", sqlErr);
      }

      // Second approach: Use the storage interface (fallback)
      console.log(
        `[360 Router] Falling back to storage interface for question text`,
      );
      const assessment = await storage.getAssessment(assessmentId);

      if (!assessment) {
        console.log(`[360 Router] Assessment ${assessmentId} not found`);
        return res
          .status(404)
          .json({ success: false, error: "Assessment not found" });
      }

      // Get the question text from the assessment's questions array
      let questionText = "";
      let competency = "";

      console.log(`[360 Router] Assessment questions:`, assessment.questions);

      if (assessment.questions && Array.isArray(assessment.questions)) {
        const questionObj = assessment.questions.find(
          (q: any) => q.id === questionId,
        );

        console.log(`[360 Router] Found question object:`, questionObj);

        if (questionObj) {
          questionText = questionObj.question || "";
          competency = questionObj.competency || questionObj.category || "";
          console.log(
            `[360 Router] Found question text via storage: "${questionText}"`,
          );
        }
      }

      // If we still have no question text, look for it in any field that might contain it
      if (
        !questionText &&
        assessment.questions &&
        Array.isArray(assessment.questions)
      ) {
        console.log(`[360 Router] Searching for question text in any field`);
        const questionObj = assessment.questions.find(
          (q: any) => q.id === questionId,
        );

        if (questionObj) {
          // Try to find the question text in any field
          for (const key in questionObj) {
            if (
              typeof questionObj[key] === "string" &&
              key !== "id" &&
              key !== "competency" &&
              key !== "category" &&
              questionObj[key].length > 10
            ) {
              questionText = questionObj[key];
              console.log(
                `[360 Router] Found possible question text in field "${key}": "${questionText}"`,
              );
              break;
            }
          }
        }
      }

      // Fallback to direct database query as a last resort
      if (!questionText) {
        console.log(
          `[360 Router] Still no question text found, trying direct SQL query`,
        );
        try {
          // Get assignmentId by checking if the user has an assignment for this assessment
          let assignmentId: number | null = null;
          if (req.user?.id) {
            const assignments = await storage.getUserAssessmentAssignments(
              req.user.id,
            );
            const assignment = assignments.find(
              (a) => a.assessmentId === assessmentId,
            );
            if (assignment) {
              assignmentId = assignment.id;
              console.log(
                `[360 Router] Found assignment ID ${assignmentId} for assessment ${assessmentId}`,
              );
            }
          }

          if (assignmentId) {
            const result = await db.execute(
              sql`SELECT ar.question_text 
                FROM assessment_responses ar
                JOIN assessment_respondents resp ON ar.respondent_id = resp.id
                WHERE resp.assessment_assignment_id = ${assignmentId}
                AND ar.question_id = ${questionId}
                LIMIT 1`,
            );

            if (result[0] && result[0].question_text) {
              questionText = result[0].question_text;
              console.log(
                `[360 Router] Found question text via SQL: "${questionText}"`,
              );
            }
          } else {
            console.log(
              `[360 Router] No assignment found for assessment ${assessmentId} and user ${req.user?.id}`,
            );
          }
        } catch (error) {
          console.error(`[360 Router] Error executing SQL query:`, error);
        }
      }

      if (!questionText) {
        console.log(
          `[360 Router] No question text found for question ${questionId}`,
        );
        return res.status(404).json({
          success: false,
          error: "Question text not found",
          fallbackText: competency
            ? `Question ${questionId} (${competency})`
            : `Question ${questionId} for assessment ${assessmentId}`,
        });
      }

      console.log(`[360 Router] Returning question text: "${questionText}"`);
      res.json({
        success: true,
        data: {
          questionId,
          assessmentId,
          questionText,
          competency,
        },
      });
    } catch (error) {
      console.error("Error retrieving question text:", error);
      res.status(500).json({
        success: false,
        error: "Failed to retrieve question text",
        fallbackText: `Question ${req.params.questionId}`,
      });
    }
  },
);

// Routes with 'respond' token
assessment360Router.get(
  "/respond/:token",
  async (req: Request, res: Response) => {
    console.log(
      `[360 Assessment Router] Path: /respond/${req.params.token}, Method: ${req.method}, User: ${req.user?.id}`,
    );

    try {
      const token = req.params.token;
      const respondent = await storage.getAssessmentRespondentByToken(token);

      if (
        !respondent ||
        !respondent.assessmentAssignment ||
        !respondent.assessmentAssignment.assessment
      ) {
        console.log(
          `[360 Assessment Router] Assessment not found or invalid token: ${token}`,
        );
        return res.status(404).json({
          success: false,
          error: "Assessment not found or invalid token",
        });
      }

      // Check if the respondent has already completed the assessment
      // But don't block the request, just inform the client that it's already completed
      // This allows the client to retrieve already submitted data or draft data
      if (respondent.status === "completed") {
        console.log(
          `[360 Assessment Router] Respondent ${respondent.id} has already completed the assessment`,
        );
        // We're going to continue processing instead of blocking
        // The client will decide how to handle already completed assessments
      }

      // Check if the assessment has expired
      if (
        respondent.status === "expired" ||
        (respondent.assessmentAssignment.expiresAt &&
          new Date(respondent.assessmentAssignment.expiresAt) < new Date())
      ) {
        console.log(
          `[360 Assessment Router] Assessment has expired for respondent ${respondent.id}`,
        );
        return res
          .status(400)
          .json({ success: false, error: "This assessment has expired" });
      }

      // Get the learner information (the person being assessed)
      const learner = respondent.assessmentAssignment.assignedToUser
        ? {
            id: respondent.assessmentAssignment.assignedToUserId,
            name:
              respondent.assessmentAssignment.assignedToUser.displayName ||
              respondent.assessmentAssignment.assignedToUser.username ||
              "Team Member",
          }
        : null;

      // Get a better name for the person being assessed (fallback chain)
      const learnerName =
        learner?.name ||
        respondent.assessmentAssignment.assignedToUser?.displayName ||
        respondent.assessmentAssignment.assignedToUser?.username ||
        "Team Member";

      // Get a better name for the person who assigned the assessment (fallback chain)
      const assignerName =
        respondent.assessmentAssignment.assignedByUser?.displayName ||
        respondent.assessmentAssignment.assignedByUser?.username ||
        "Administrator";

      // Check if there's a draft response already from this respondent
      let existingDraft = null;
      try {
        existingDraft = await storage.getRespondentDraft(respondent.id);
        console.log(
          `[360 Assessment Router] Found draft for respondent ${respondent.id}:`,
          existingDraft ? "Draft exists" : "No draft found",
        );
      } catch (draftError) {
        console.error(
          `[360 Assessment Router] Error checking for draft:`,
          draftError,
        );
      }

      res.json({
        success: true,
        data: {
          respondent: {
            id: respondent.id,
            name: respondent.respondentName,
            email: respondent.respondentEmail,
            relationship: respondent.relationship,
            status: respondent.status,
          },
          learner: {
            ...learner,
            name: learnerName, // Ensure we have the best name possible
          },
          assessment: respondent.assessmentAssignment.assessment,
          draft: existingDraft,
          assessmentAssignment: {
            id: respondent.assessmentAssignment.id,
            assignedByUser: {
              id: respondent.assessmentAssignment.assignedByUserId,
              name: assignerName,
            },
            assignedToUser: {
              id: respondent.assessmentAssignment.assignedToUserId,
              name: learnerName,
            },
          },
        },
      });
    } catch (error) {
      console.error(
        "[360 Assessment Router] Error getting assessment by token:",
        error,
      );
      res
        .status(500)
        .json({ success: false, error: "Failed to retrieve assessment" });
    }
  },
);

// Finally, parameterized routes with :id - these should come LAST
assessment360Router.get(
  "/:id",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const assessmentId = parseInt(req.params.id);

      // Make sure the ID is a valid number
      if (isNaN(assessmentId)) {
        return res.status(400).json({
          success: false,
          error: "Invalid assessment ID - must be a number",
        });
      }

      const assessment = await storage.getAssessment(assessmentId);

      if (!assessment) {
        return res
          .status(404)
          .json({ success: false, error: "Assessment not found" });
      }

      res.json({ success: true, data: assessment });
    } catch (error) {
      console.error("Error getting 360 assessment:", error);
      res
        .status(500)
        .json({ success: false, error: "Failed to retrieve 360 assessment" });
    }
  },
);

// This is a parameterized route, so it must come after specific static routes
assessment360Router.get(
  "/:id/assignment",
  requireAuth,
  async (req: Request, res: Response) => {
    // If the ID starts with 'user', this is actually a malformed path that should be handled by /user/assignments
    if (req.params.id === "user") {
      return res.status(404).json({
        success: false,
        error: "Invalid route - did you mean to use /user/assignments?",
      });
    }

    // Make sure the ID is a valid number before proceeding
    const assessmentId = parseInt(req.params.id);
    if (isNaN(assessmentId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid assessment ID - must be a number",
      });
    }

    try {
      // Check if user is authenticated
      if (!req.user) {
        console.log("User not authenticated");
        return res
          .status(401)
          .json({ success: false, error: "Not authenticated" });
      }

      console.log(
        `Looking for assignment for assessment ${assessmentId} and user ${req.user.id}`,
      );

      // Get all assignments for this assessment
      const assignments = await storage.getUserAssessmentAssignments(
        req.user.id,
      );
      console.log(
        `Found ${assignments.length} assignments for user`,
        assignments,
      );

      const assignment = assignments.find(
        (a) => a.assessmentId === assessmentId,
      );

      if (!assignment) {
        return res
          .status(404)
          .json({ success: false, error: "Assessment assignment not found" });
      }

      console.log(`Found assignment: ${assignment.id}`);

      // Fetch the full assignment details with the assignment ID
      const assignmentDetails = await storage.getAssessmentAssignment(
        assignment.id,
      );

      if (!assignmentDetails) {
        return res.status(404).json({
          success: false,
          error: "Assessment assignment details not found",
        });
      }

      res.json({ success: true, data: assignmentDetails });
    } catch (error) {
      console.error(
        "Error getting assessment assignment by assessment ID:",
        error,
      );
      res.status(500).json({
        success: false,
        error: "Failed to retrieve assessment assignment",
      });
    }
  },
);

assessment360Router.get(
  "/:id/report/download",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const assessmentId = parseInt(req.params.id);
      // For GET requests, we need to extract the assignmentId from query params
      const assignmentId = parseInt(req.query.assignmentId as string);

      if (!assignmentId) {
        return res
          .status(400)
          .json({ success: false, error: "Assignment ID is required" });
      }

      const assignment = await storage.getAssessmentAssignment(assignmentId);

      if (!assignment) {
        return res
          .status(404)
          .json({ success: false, error: "Assessment assignment not found" });
      }

      // Check if the user is authorized to download report
      const userId = req.user?.id;
      const isAdmin = req.user?.isAdmin;
      const isAssignedUser = assignment.assignedToUserId === userId;
      const isAssignedBy = assignment.assignedByUserId === userId;

      if (!isAdmin && !isAssignedUser && !isAssignedBy) {
        return res.status(403).json({
          success: false,
          error: "Not authorized to download report for this assessment",
        });
      }

      const downloadResult =
        await storage.downloadAssessmentReport(assignmentId);

      if (!downloadResult.success) {
        return res.status(500).json({
          success: false,
          error: downloadResult.error || "Failed to download report",
        });
      }

      // Refresh URL before returning
      const { refreshDocumentUrl } = await import(
        "../utils/document-url-refresher"
      );
      const freshUrl = await refreshDocumentUrl({
        id: assignment.id,
        url: downloadResult.url,
        fileKey: null,
      });

      res.json({ success: true, data: { url: freshUrl.url } });
    } catch (error) {
      console.error("Error downloading assessment report:", error);
      res.status(500).json({
        success: false,
        error: "Failed to download assessment report",
      });
    }
  },
);

// 2. POST ROUTES - Non-parameterized, fully-qualified paths first
// Unified assessment creation - supports both 360 and micro variants
assessment360Router.post(
  "/",
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      // Determine variant: 360 (default) or micro (SkillPulse)
      const variant = req.body.assessmentVariant || "360";
      const isMicro = variant === "micro";
      
      console.log(`Creating ${isMicro ? "micro (SkillPulse)" : "360"} assessment:`, req.body);

      // Normalize questions to standard format (convert 'text' field to 'question')
      // For micro assessments, preserve unique options per question
      let normalizedQuestions = [];
      if (req.body.questions && Array.isArray(req.body.questions)) {
        normalizedQuestions = req.body.questions.map((q: any, index: number) => {
          // Determine question type
          const questionType = q.type || (isMicro ? "multiple-choice" : "likert-scale");
          
          // For micro assessments, require options to be provided or use open-ended
          let options = q.options;
          if (!options || !Array.isArray(options) || options.length === 0) {
            // Only default to Likert for 360 assessments
            options = isMicro ? undefined : ["1", "2", "3", "4", "5"];
          }
          
          return {
            id: q.id !== undefined ? q.id : index,
            question: q.question || q.text || "",
            type: questionType,
            options: options,
            correctAnswer: q.correctAnswer,
            points: q.points || 1,
            category: q.category || q.competency || "General",
            skillArea: q.skillArea || q.category || q.competency,
          };
        });
      }

      // Create unified assessment data - same structure for both variants
      const assessmentData = {
        title: req.body.title || (isMicro ? "SkillPulse Assessment" : "360-Degree Competency Assessment"),
        description: req.body.description || (isMicro 
          ? "A focused micro assessment to evaluate specific skills"
          : "A comprehensive 360-degree assessment based on competencies"),
        skillIds: Array.isArray(req.body.skillIds) ? req.body.skillIds : [],
        type: isMicro ? "micro-assessment" : "360-assessment",
        isActive: true,
        is360Assessment: !isMicro, // true for 360, false for micro
        assessmentVariant: variant as "360" | "micro" | "standard",
        maxRespondents: isMicro ? 1 : (req.body.maxRespondents || 5), // Micro is self-only
        responseDeadline: req.body.responseDeadline
          ? new Date(req.body.responseDeadline)
          : null,
        passingScore: 0, // Not applicable for 360/micro assessments
        duration: null, // Self-paced
        questions: normalizedQuestions,
        competencies: req.body.competencies || [],
        anonymousResponses: isMicro ? false : (req.body.anonymousResponses !== false),
        learningPathIds: Array.isArray(req.body.learningPathIds)
          ? req.body.learningPathIds
          : [],
        externalLink: req.body.externalLink || null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Create the assessment using the same storage method
      const assessment = await storage.create360Assessment(assessmentData);

      // For micro assessments, auto-create a config with AI analysis enabled
      if (isMicro && assessment) {
        try {
          const { microAssessmentConfigs } = await import("@shared/schema");
          await db.insert(microAssessmentConfigs).values({
            assessmentId: assessment.id,
            title: assessment.title,
            selectedFrameworks: [], // Will use skill-based evaluation
            promptVariables: {
              analysis_depth: "comprehensive",
              include_recommendations: true,
            },
            analysisPromptTemplate: `Analyze the following micro assessment responses and provide a comprehensive evaluation.

Assessment Title: {{assessmentTitle}}
Skill Areas: {{skillAreas}}

Response Data:
{{responses}}

Please provide:
1. **Overall Score & Summary** - A brief overview of performance
2. **Skill-by-Skill Analysis** - Evaluate each skill area tested
3. **Strengths Identified** - What the respondent did well
4. **Development Areas** - Where improvement is needed
5. **Actionable Recommendations** - Specific next steps for development

Format the response as structured JSON with these sections.`,
            expectedOutputSchema: {
              summary: "string",
              overallScore: "number",
              skillScores: "object",
              strengths: ["string"],
              developmentAreas: ["string"],
              recommendations: ["string"],
            },
            autoAnalyze: true,
            status: "active",
            createdAt: new Date(),
          });
          console.log(`Auto-created micro assessment config for assessment ${assessment.id}`);
        } catch (configError) {
          console.error("Failed to auto-create micro assessment config:", configError);
          // Continue - assessment is created, config can be added manually
        }
      }

      res.status(201).json({ success: true, data: assessment });
    } catch (error) {
      console.error("Error creating assessment:", error);
      res
        .status(400)
        .json({ success: false, error: "Failed to create assessment" });
    }
  },
);

//allowed for coach or admin
assessment360Router.post(
  "/assign",
  requireCoach,
  async (req: Request, res: Response) => {
    try {
      console.log("Assignment request received:", req.body);

      if (!req.user?.id) {
        return res.status(401).json({
          success: false,
          error: "You must be logged in to assign assessments",
        });
      }

      // Validate required fields
      if (!req.body.assessmentId) {
        return res.status(400).json({
          success: false,
          error: "Assessment ID and assigned user ID are required",
        });
      }

      let coach;

      if (req.user?.userType === "coach") {
        coach = await storage.getCoachByUserId(req.user.id);
        console.log("getCoachByUserId", JSON.stringify(coach, null, 2));
        if (!coach?.id) {
          return res.status(403).json({
            success: false,
            error: "Unauthorized coach",
          });
        }
        const assignedCoach = await storage.getAssignedCoachForLearner(
          req.body.assignedToUserId,
          coach?.id,
        );
        if (!assignedCoach) {
          return res.status(403).json({
            success: false,
            error: "Unauthorized coach",
          });
        }
      }

      const assessmentId = parseInt(req.body.assessmentId);
      const assignedToUserId = parseInt(req.body.assignedToUserId);
      try {
        const isAssigned = await storage.getAssignedAssessmentToUser(
          assessmentId,
          assignedToUserId,
        );
        console.log("isAssigned", isAssigned);
        if (isAssigned) {
          return res.status(400).json({
            success: false,
            error: "Assessment already assigned to this user",
          });
        }
      } catch (error) {
        console.log("Error check if assessment already assigned", error);
      }
      // Create the assignment data with proper date handling
      const assignmentData = {
        assessmentId,
        assignedToUserId,
        assignedByUserId: req.user.id,
        status: "pending" as const,
        completedAt: null,
        expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      console.log("Processed assignment data:", assignmentData);

      const assignment = await storage.assignAssessmentToUser(assignmentData);

      console.log("Assignment created successfully:", assignment);

      try {
        const [assessment, coachee] = await Promise.all([
          storage.getAssessment(assessmentId),
          storage.getUser(assignedToUserId),
        ]);

        await sendAssessmentAssignedEmailToCoachee({
          coacheeEmail: coachee.email,
          coacheeName: coachee.displayName || coachee.username,
          coachName: coach?.name || "Nirmalya Sengupta",
          assessmentTitle: assessment.title,
          dueDate: assignmentData.expiresAt,
          assessmentLink: `${getBaseUrl()}/assessment-assignments/${assignment.id}`,
        });
      } catch (e) {
        console.log("error sending assigned assessment email to coachee ", e);
      }

      res.status(201).json({ success: true, data: assignment });
    } catch (error) {
      console.error("Error assigning 360 assessment:", error);
      res.status(400).json({
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to assign 360 assessment",
      });
    }
  },
);

assessment360Router.post(
  "/init-template",
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      // Create the default 360 assessment template with Lominger competencies
      const result = await create360AssessmentTemplate();
      res.json({ success: true, data: result });
    } catch (error) {
      console.error("Error creating 360 assessment template:", error);
      res.status(500).json({
        success: false,
        error: "Failed to create 360 assessment template",
      });
    }
  },
);

// Paths with 'assignments' tokens - make sure these come before /:id paths
assessment360Router.post(
  "/assignments/:id/respondents",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const assignmentId = parseInt(req.params.id);
      console.log(`Adding respondent to assignment ${assignmentId}:`, req.body);

      const assignment = await storage.getAssessmentAssignment(assignmentId);

      if (!assignment) {
        return res
          .status(404)
          .json({ success: false, error: "Assessment assignment not found" });
      }

      // Check if the user is authorized to add respondents
      const userId = req.user?.id;
      const isAdmin = req.user?.isAdmin;
      const isAssignedUser = assignment.assignedToUserId === userId;

      if (!isAdmin && !isAssignedUser) {
        return res.status(403).json({
          success: false,
          error: "Not authorized to add respondents to this assessment",
        });
      }

      // Handle both single respondent and array of respondents
      let respondentsToAdd = [];

      if (req.body.respondents) {
        // Multiple respondents in an array
        const respondentSchema = z.object({
          respondentEmail: z.string().email("Invalid email address"),
          respondentName: z.string().min(1, "Name is required"),
          relationship: z.enum([
            "manager",
            "peer",
            "direct_report",
            "self",
            "other",
          ]),
        });

        const respondentsSchema = z.array(respondentSchema);
        respondentsToAdd = respondentsSchema.parse(req.body.respondents);
      } else if (
        req.body.respondentEmail &&
        req.body.respondentName &&
        req.body.relationship
      ) {
        // Single respondent
        console.log("Processing single respondent");
        respondentsToAdd = [
          {
            respondentEmail: req.body.respondentEmail,
            respondentName: req.body.respondentName,
            relationship: req.body.relationship,
          },
        ];
      } else {
        return res.status(400).json({
          success: false,
          error:
            "Invalid respondent data. Either provide 'respondents' array or individual respondent fields.",
        });
      }

      // Add respondents
      const addedRespondents = [];
      for (const respondent of respondentsToAdd) {
        console.log("Adding respondent:", respondent);

        const newRespondent = await storage.addAssessmentRespondent({
          assessmentAssignmentId: assignmentId,
          ...respondent,
          status: "invited",
          completedAt: null,
          invitedAt: new Date(),
          lastReminderSentAt: null,
          reminderCount: 0, // Initialize reminder count to 0
          responseData: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        addedRespondents.push(newRespondent);
      }

      res.status(201).json({ success: true, data: addedRespondents });
    } catch (error) {
      console.error("Error adding respondents:", error);
      res.status(400).json({
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to add respondents",
      });
    }
  },
);

assessment360Router.post(
  "/assignments/:id/report",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const assignmentId = parseInt(req.params.id);
      const share = req.query?.share === "true";
      const assignment = await storage.getAssessmentAssignment(assignmentId);

      if (!assignment) {
        return res
          .status(404)
          .json({ success: false, error: "Assessment assignment not found" });
      }

      // Check if the user is authorized to generate report
      const userId = req.user?.id;
      const isAdmin = req.user?.isAdmin;
      const isAssignedUser = assignment.assignedToUserId === userId;
      const isAssignedBy = assignment.assignedByUserId === userId;

      if (!isAdmin && !isAssignedUser && !isAssignedBy) {
        return res.status(403).json({
          success: false,
          error: "Not authorized to generate report for this assessment",
        });
      }

      const report = await storage.generateAssessmentReport(
        assignmentId,
        share,
      );

      const assignedByUser = assignment?.assignedByUser;
      console.log("assignment", JSON.stringify(assignment, null, 2));
      if (share && assignedByUser?.userType === "coach") {
        const reportLink = `${getBaseUrl()}/assessments/report/${report.id}`;
        await sendReportSharedEmailToCoach(
          req.user?.displayName,
          assignedByUser?.displayName,
          assignedByUser?.email,
          reportLink,
        );
      }
      res.json({ success: true, data: report });
    } catch (error) {
      console.error("Error generating assessment report:", error);
      res.status(500).json({
        success: false,
        error: "Failed to generate assessment report",
      });
    }
  },
);

assessment360Router.post(
  "/assignments/:id/self-assessment",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const assignmentId = parseInt(req.params.id);

      console.log(
        `[360 Router] Received self-assessment submission for assignment: ${assignmentId}`,
      );
      console.log(
        `[360 Router] Request body:`,
        JSON.stringify(req.body, null, 2),
      );

      const assignment = await storage.getAssessmentAssignment(assignmentId);

      if (!assignment) {
        console.log(
          `[360 Router] Assessment assignment not found: ${assignmentId}`,
        );
        return res
          .status(404)
          .json({ success: false, error: "Assessment assignment not found" });
      }

      // Check if the user is authorized to submit self-assessment
      const userId = req.user?.id;
      const isAssignedUser = assignment.assignedToUserId === userId;

      console.log(
        `[360 Router] Auth check: UserID=${userId}, AssignedUserId=${assignment.assignedToUserId}, isAssignedUser=${isAssignedUser}`,
      );

      if (!isAssignedUser) {
        console.log(
          `[360 Router] Authorization failed: User ${userId} is not authorized for assignment ${assignmentId}`,
        );
        return res.status(403).json({
          success: false,
          error: "Not authorized to submit self-assessment for this assignment",
        });
      }

      // Check if self-assessment already exists - if it does, we'll update it
      const existingSelfAssessment =
        await storage.getSelfAssessmentResponse(assignmentId);
      console.log(
        `[360 Router] Existing self-assessment: ${existingSelfAssessment ? "Found" : "Not found"}`,
      );

      // Check if this is a draft save or final submission
      // Check if this is a draft submission - look for explicit isDraft=true OR isDraft=false
      // If nothing is specified, default to draft mode
      const isDraft = req.body.isDraft !== false; // Default to draft mode unless explicitly set to false
      console.log(
        `[360 Router] Request type: ${isDraft ? "Draft save" : "Final submission"}, isDraft value:`,
        req.body.isDraft,
      );

      // Validate response data
      // Frontend sends data as "responses" array, format it for storage
      const answers =
        req.body.responses?.map((response: any) => {
          const questionId = Number(response.questionId);
          const rating = String(response.rating || "");
          const parsedRating = parseInt(rating) || 0;
          const comments = String(response.comments || "");

          // Log detailed information about each response
          console.log(
            `[360 Router] Processing response for question ${questionId}:`,
            {
              rating: rating,
              parsedRating: parsedRating,
              hasComments: comments.length > 0,
              commentLength: comments.length,
            },
          );

          return {
            questionId: questionId,
            question: "", // Will be populated with the actual question text from DB
            answer: parsedRating,
            category: "",
            comments: comments,
          };
        }) || [];

      console.log(
        `[360 Router] Processed ${answers.length} responses for self-assessment submission`,
      );
      if (answers.length > 0) {
        console.log(`[360 Router] First few responses:`, answers.slice(0, 3));
      }

      // For draft saves, don't require valid ratings
      // For final submissions, check if there are valid ratings (greater than 0)
      const hasValidRatings = answers.some((a: any) => a.answer > 0);

      if (!isDraft && !hasValidRatings) {
        console.log(
          `[360 Router] Validation failed: No valid ratings provided in final submission`,
        );
        return res.status(400).json({
          success: false,
          error:
            "Please provide at least one rating before submitting the assessment",
        });
      }

      const responseData = {
        assessmentAssignmentId: assignmentId,
        respondentId: null, // Self-assessment may not have a respondent ID
        isSelfAssessment: true,
        submittedAt: isDraft ? null : new Date(), // Only set submission date for final submissions
        createdAt: new Date(),
        updatedAt: new Date(),
        responseData: {
          answers: answers,
          comments: req.body.comments || "",
          timestamp: new Date().toISOString(),
          isDraft: isDraft, // Save draft status in the response data
        },
      };

      console.log(
        `[360 Router] Submitting self-assessment response for assignment ${assignmentId}`,
      );

      // Submit the response
      const response = await storage.submitAssessmentResponse(responseData);

      // ACTIVITY TRACKING: Track assessment completion (only for final submissions, not drafts)
      if (!isDraft) {
        try {
          const activityData = {
            userId: userId,
            activityType: "assessment_completion",
            description: `Completed self-assessment: ${assignment?.assessment?.title || "Unknown Assessment"}`,
            metadata: {
              assessmentId: assignment.assessmentId,
              assessmentTitle: assignment?.assessment?.title,
              assessmentAssignmentId: assignmentId,
              assessmentType: "self_assessment",
              responseCount: answers.length,
              validResponseCount: answers.filter((a: any) => a.answer > 0)
                .length,
              completionDate: new Date().toISOString(),
              comments: req.body.comments || null,
            },
            duration: 0, // Assessment completion is an instant event
            sourceSystem: "assessment_360",
          };

          // Create activity record
          const createdActivity =
            await storage.createUserActivity(activityData);

          // Queue for AI processing to map to development goals
          await storage.addToAIProcessingQueue(userId, createdActivity.id);

          console.log(
            `[Activity Tracking] Self-assessment completion activity created for user ${userId}, assignment ${assignmentId}`,
          );
        } catch (activityError) {
          // Don't fail the assessment submission if activity tracking fails
          console.error(
            "[Activity Tracking] Error creating self-assessment completion activity:",
            activityError,
          );
        }
      }

      const assignedByUser = assignment?.assignedByUser;
      console.log("assignment", JSON.stringify(assignment, null, 2));
      if (assignedByUser?.userType === "coach") {
        const assessmentLink = `${getBaseUrl()}/coach-dashboard?tab=assessments`;
        await sendAssessmentCompletedEmailToCoach(
          req.user?.displayName,
          assignedByUser?.displayName,
          assignedByUser?.email,
          assessmentLink,
          assignment?.assessment?.title || "",
        );
      }
      console.log(
        `[360 Router] Self-assessment submitted successfully for assignment ${assignmentId}`,
      );
      res.status(201).json({ success: true, data: response });
    } catch (error) {
      console.error("[360 Router] Error submitting self-assessment:", error);
      res.status(400).json({
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to submit self-assessment",
      });
    }
  },
);

// Routes with 'respond' token
assessment360Router.post(
  "/respond/:token",
  async (req: Request, res: Response) => {
    try {
      const token = req.params.token;
      console.log(
        `[360 Router] Received assessment submission for token: ${token}`,
      );
      console.log(
        `[360 Router] Request body:`,
        JSON.stringify(req.body, null, 2),
      );

      // Check if this is a draft submission
      const isDraft = req.body.isDraft === true;
      console.log(`[360 Router] Is draft submission: ${isDraft}`);

      const respondent = await storage.getAssessmentRespondentByToken(token);

      if (!respondent || !respondent.assessmentAssignment) {
        console.error(
          `[360 Router] Assessment not found or invalid token: ${token}`,
        );
        return res.status(404).json({
          success: false,
          error: "Assessment not found or invalid token",
        });
      }

      console.log(`[360 Router] Found respondent data:`, {
        id: respondent.id,
        name: respondent.respondentName,
        email: respondent.respondentEmail,
        status: respondent.status,
        relationship: respondent.relationship,
        assignmentId: respondent.assessmentAssignmentId,
      });

      // Check if the respondent has already completed the assessment
      // Only block if this is a final submission, not a draft
      if (respondent.status === "completed" && !isDraft) {
        console.log(
          `[360 Router] Respondent ${respondent.id} has already completed the assessment`,
        );
        return res.status(400).json({
          success: false,
          error: "You have already completed this assessment",
        });
      }

      // Check if the assessment has expired
      if (
        respondent.status === "expired" ||
        (respondent.assessmentAssignment.expiresAt &&
          new Date(respondent.assessmentAssignment.expiresAt) < new Date())
      ) {
        console.log(
          `[360 Router] Assessment has expired for respondent ${respondent.id}`,
        );
        return res
          .status(400)
          .json({ success: false, error: "This assessment has expired" });
      }

      // Update respondent status to in_progress
      await storage.updateRespondentStatus(respondent.id, "in_progress");
      console.log(
        `[360 Router] Updated respondent ${respondent.id} status to in_progress`,
      );

      // Validate response data
      if (
        !req.body.responses ||
        !Array.isArray(req.body.responses) ||
        req.body.responses.length === 0
      ) {
        console.error(
          `[360 Router] Invalid or empty responses array:`,
          req.body.responses,
        );
        return res.status(400).json({
          success: false,
          error:
            "Invalid response format. Please provide ratings for the assessment questions.",
        });
      }

      // Get the actual assessment questions for adding proper metadata
      const assessmentWithQuestions = await storage.getAssessment(
        respondent.assessmentAssignment.assessmentId,
      );

      if (!assessmentWithQuestions || !assessmentWithQuestions.questions) {
        console.error(
          `[360 Router] Could not retrieve assessment questions for ${respondent.assessmentAssignment.assessmentId}`,
        );
        return res.status(500).json({
          success: false,
          error:
            "Could not retrieve assessment information. Please try again later.",
        });
      }

      console.log(
        `[360 Router] Retrieved ${assessmentWithQuestions.questions.length} questions for assessment ID: ${assessmentWithQuestions.id}`,
      );

      // Create a mapping of questionId to question details for easy lookup
      const questionMap = new Map();
      assessmentWithQuestions.questions.forEach((question: any) => {
        questionMap.set(question.id, {
          question: question.question,
          category: question.category || "",
          competency: question.competency || "",
        });
      });

      // Format the responses consistently with the self-assessment endpoint
      const answers = req.body.responses.map((response: any) => {
        // Log each response to verify data
        console.log(
          `[360 Router] Processing response for question ${response.questionId}:`,
          {
            rating: response.rating,
            parsedRating: parseInt(response.rating) || 0,
            hasComments: !!response.comments,
          },
        );

        // Get question details from the map
        const questionDetails = questionMap.get(response.questionId) || {
          question: "",
          category: "",
          competency: "",
        };

        return {
          questionId: response.questionId,
          question: questionDetails.question, // Will be populated with the actual question text from DB
          answer: parseInt(response.rating) || 0,
          category: questionDetails.category,
          competency: questionDetails.competency,
          comments: response.comments || "",
        };
      });

      // Check if there are valid ratings (greater than 0)
      // For draft saves, we don't require valid ratings
      const hasValidRatings = answers.some((a: any) => a.answer > 0);

      if (!isDraft && !hasValidRatings) {
        console.log(
          `[360 Router] No valid ratings provided in final submission`,
        );
        return res.status(400).json({
          success: false,
          error:
            "Please provide at least one rating before submitting the assessment",
        });
      }

      console.log(
        `[360 Router] Processing ${isDraft ? "draft" : "final"} submission for assignment ${respondent.assessmentAssignment.id}, respondent ${respondent.id}`,
      );
      console.log(`[360 Router] Number of responses: ${answers.length}`);

      const responseData = {
        assessmentAssignmentId: respondent.assessmentAssignment.id,
        respondentId: respondent.id,
        isSelfAssessment: respondent.relationship === "self",
        submittedAt: isDraft ? null : new Date(), // Only set submission date for final submissions
        createdAt: new Date(),
        updatedAt: new Date(),
        responseData: {
          answers: answers,
          comments: req.body.comments || "",
          timestamp: new Date().toISOString(),
          isDraft: isDraft, // Save draft status in the response data
        },
      };

      // Submit the response
      console.log(
        `[360 Router] Submitting response to storage for respondent ${respondent.id}, isDraft: ${isDraft}`,
      );
      const response = await storage.submitAssessmentResponse(responseData);
      console.log(
        `[360 Router] Successfully submitted response, ID: ${response.id}`,
      );

      // ACTIVITY TRACKING: Track assessment completion (only for final submissions, not drafts)
      if (!isDraft) {
        try {
          // For respondent assessments, we need to check if the respondent has a user ID
          // If not, we should track the activity for the assignment's assigned user (the person being assessed)
          let activityUserId = null;

          // Try to get user ID from the respondent first (if they're a platform user)
          if (respondent.respondentUserId) {
            activityUserId = respondent.respondentUserId;
          } else {
            // For external respondents, track the activity for the person being assessed
            activityUserId = respondent.assessmentAssignment.assignedToUserId;
          }

          if (activityUserId) {
            const activityData = {
              userId: activityUserId,
              activityType: "assessment_completion",
              description: `${respondent.respondentUserId ? "Completed" : "Received feedback for"} assessment: ${assessmentWithQuestions?.title || "Unknown Assessment"}`,
              metadata: {
                assessmentId: respondent.assessmentAssignment.assessmentId,
                assessmentTitle: assessmentWithQuestions?.title,
                assessmentAssignmentId: respondent.assessmentAssignment.id,
                assessmentType:
                  respondent.relationship === "self"
                    ? "self_assessment"
                    : "respondent_feedback",
                respondentId: respondent.id,
                respondentName: respondent.respondentName,
                respondentEmail: respondent.respondentEmail,
                respondentRelationship: respondent.relationship,
                responseCount: answers.length,
                validResponseCount: answers.filter((a: any) => a.answer > 0)
                  .length,
                completionDate: new Date().toISOString(),
                comments: req.body.comments || null,
                isExternalRespondent: !respondent.respondentUserId,
              },
              duration: 0, // Assessment completion is an instant event
              sourceSystem: "assessment_360",
            };

            // Create activity record
            const createdActivity =
              await storage.createUserActivity(activityData);

            // Queue for AI processing to map to development goals
            await storage.addToAIProcessingQueue(
              activityUserId,
              createdActivity.id,
            );

            console.log(
              `[Activity Tracking] Assessment completion activity created for user ${activityUserId}, respondent ${respondent.id}, assignment ${respondent.assessmentAssignment.id}`,
            );
          } else {
            console.log(
              `[Activity Tracking] Could not determine user ID for assessment activity tracking, respondent ${respondent.id}`,
            );
          }
        } catch (activityError) {
          // Don't fail the assessment submission if activity tracking fails
          console.error(
            "[Activity Tracking] Error creating assessment completion activity:",
            activityError,
          );
        }
      }

      // Only update respondent status to completed for final submissions
      // Status is already managed properly in the storage.submitAssessmentResponse method
      // This ensures we don't double-update status which might cause conflicts
      console.log(
        `[360 Router] Response saved. Status updated by the storage layer: isDraft=${isDraft}`,
      );

      res.status(201).json({
        success: true,
        data: response,
        message: isDraft
          ? "Draft saved successfully"
          : "Assessment submitted successfully",
      });
    } catch (error) {
      console.error(
        "[360 Router] Error submitting assessment response:",
        error,
      );
      res.status(400).json({
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to submit assessment response",
      });
    }
  },
);

assessment360Router.post(
  "/respondents/:id/remind",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const respondentId = parseInt(req.params.id);
      const updatedRespondent =
        await storage.sendRespondentReminder(respondentId);
      res.json({ success: true, data: updatedRespondent });
    } catch (error) {
      console.error("Error sending reminder:", error);
      res
        .status(500)
        .json({ success: false, error: "Failed to send reminder" });
    }
  },
);

// Parameterized routes with :id - these should come LAST
assessment360Router.post(
  "/:id/report",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const assessmentId = parseInt(req.params.id);
      const assignmentId = parseInt(req.body.assignmentId);

      if (!assignmentId) {
        return res
          .status(400)
          .json({ success: false, error: "Assignment ID is required" });
      }

      const assignment = await storage.getAssessmentAssignment(assignmentId);

      if (!assignment) {
        return res
          .status(404)
          .json({ success: false, error: "Assessment assignment not found" });
      }

      // Check if the user is authorized to generate report
      const userId = req.user?.id;
      const isAdmin = req.user?.isAdmin;
      const isAssignedUser = assignment.assignedToUserId === userId;
      const isAssignedBy = assignment.assignedByUserId === userId;

      if (!isAdmin && !isAssignedUser && !isAssignedBy) {
        return res.status(403).json({
          success: false,
          error: "Not authorized to generate report for this assessment",
        });
      }

      const report = await storage.generateAssessmentReport(assignmentId);
      res.json({ success: true, data: report });
    } catch (error) {
      console.error("Error generating assessment report:", error);
      res.status(500).json({
        success: false,
        error: "Failed to generate assessment report",
      });
    }
  },
);
