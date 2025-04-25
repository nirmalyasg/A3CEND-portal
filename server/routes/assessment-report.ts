import { Router } from "express";
import { storage } from "../storage";
import { requireAuth } from "../middleware/auth";

export const assessmentReportRouter = Router();

// Apply authentication middleware to all routes
assessmentReportRouter.use(requireAuth);

// Get a real-time assessment report by assignment ID (generate on-the-fly, no database storage)
assessmentReportRouter.get("/realtime/:assignmentId", async (req, res) => {
  try {
    const assignmentId = parseInt(req.params.assignmentId);
    if (isNaN(assignmentId)) {
      console.log(`[Assessment Report] Invalid assignment ID: ${req.params.assignmentId}`);
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID"
      });
    }

    console.log(`[Assessment Report] Generating real-time report for assignment ID: ${assignmentId} for user ID: ${req.user?.id}`);
    
    // For real-time reports, check if the user has permission to view this assignment
    // This is different from stored reports - use the assignment permission check instead
    const assignment = await storage.getAssessmentAssignment(assignmentId);
    
    if (!assignment) {
      console.log(`[Assessment Report] Assignment not found: ${assignmentId}`);
      return res.status(404).json({
        success: false,
        message: "Assessment assignment not found"
      });
    }
    
    // If user is the assignee, the assigner, or an admin, they can access it
    const isAssignedUser = assignment.assignedToUserId === req.user?.id;
    const isAssignedBy = assignment.assignedByUserId === req.user?.id;
    
    if (!isAssignedUser && !isAssignedBy && !req.user?.isAdmin) {
      console.log(`[Assessment Report] Permission denied for user ${req.user?.id} to access assignment ${assignmentId}`);
      return res.status(403).json({
        success: false,
        message: "You don't have permission to access this report"
      });
    }
    
    console.log(`[Assessment Report] Permission granted for user ${req.user?.id} to access assignment ${assignmentId}`);
    
    try {
      // Generate the report in real-time from response data
      const report = await storage.generateRealTimeAssessmentReport(assignmentId);
      
      if (!report) {
        console.log(`[Assessment Report] No report data generated for assignment: ${assignmentId}`);
        return res.status(404).json({
          success: false,
          message: "Could not generate report - no assessment data found"
        });
      }
      
      console.log(`[Assessment Report] Successfully generated real-time report for assignment: ${assignmentId}`);
      
      return res.status(200).json({
        success: true,
        data: report
      });
    } catch (reportError) {
      console.error("[Assessment Report] Error in report generation:", reportError);
      return res.status(500).json({
        success: false,
        message: "Error generating assessment report",
        error: reportError instanceof Error ? reportError.message : "Unknown error"
      });
    }
  } catch (error) {
    console.error("[Assessment Report] Error handling realtime report request:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to generate assessment report",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get a specific assessment report by ID
assessmentReportRouter.get("/:id", async (req, res) => {
  try {
    const reportId = parseInt(req.params.id);
    if (isNaN(reportId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report ID"
      });
    }

    console.log(`[Assessment Report] Fetching report ID: ${reportId} for user ID: ${req.user?.id}`);
    
    const report = await storage.getAssessmentReportById(reportId);
    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Assessment report not found"
      });
    }

    // Check if the user has permission to view this report
    const canAccessReport = await storage.canAccessAssessmentReport(req.user?.id, reportId);
    if (!canAccessReport && !req.user?.isAdmin) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to access this report"
      });
    }

    return res.status(200).json({
      success: true,
      data: report
    });
  } catch (error) {
    console.error("[Assessment Report] Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve assessment report",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get all assessment reports for a user
assessmentReportRouter.get("/user/:userId", async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }

    // Only allow admins or the user themselves to access their reports
    if (userId !== req.user?.id && !req.user?.isAdmin) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to access these reports"
      });
    }

    console.log(`[Assessment Report] Fetching all reports for user ID: ${userId}`);
    
    const reports = await storage.getUserAssessmentReports(userId);
    
    return res.status(200).json({
      success: true,
      data: reports
    });
  } catch (error) {
    console.error("[Assessment Report] Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve assessment reports",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Download assessment report as PDF
assessmentReportRouter.get("/:id/download", async (req, res) => {
  try {
    const reportId = parseInt(req.params.id);
    if (isNaN(reportId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report ID"
      });
    }

    // Check if the user has permission to download this report
    const canAccessReport = await storage.canAccessAssessmentReport(req.user?.id, reportId);
    if (!canAccessReport && !req.user?.isAdmin) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to download this report"
      });
    }

    try {
      // Get the report data
      const report = await storage.getAssessmentReportById(reportId);
      
      if (!report) {
        return res.status(404).json({
          success: false,
          message: "Assessment report not found"
        });
      }
      
      // Get the associated assessment assignment
      const assignment = await storage.getAssessmentAssignmentForReport(reportId);
      
      if (!assignment) {
        return res.status(404).json({
          success: false,
          message: "Associated assessment assignment not found"
        });
      }
      
      // Use the assessment assignment download endpoint
      const downloadResult = await storage.downloadAssessmentReport(assignment.id);
      
      if (!downloadResult.success) {
        return res.status(500).json({
          success: false,
          message: downloadResult.error || "Failed to generate PDF report"
        });
      }
      
      return res.status(200).json({
        success: true,
        data: { url: downloadResult.url }
      });
    } catch (pdfError) {
      console.error("[Assessment Report] Error generating PDF:", pdfError);
      return res.status(500).json({
        success: false,
        message: "Failed to generate PDF report",
        error: pdfError instanceof Error ? pdfError.message : "Unknown error"
      });
    }
  } catch (error) {
    console.error("[Assessment Report] Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to download assessment report",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});