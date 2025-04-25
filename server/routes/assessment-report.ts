import { Router, Request, Response } from "express";
import { storage } from "../storage";
import { requireAuth } from "../middleware/auth";

export const assessmentReportRouter = Router();

// GET a specific assessment report by ID
assessmentReportRouter.get("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const reportId = parseInt(req.params.id);
    if (isNaN(reportId)) {
      return res.status(400).json({ success: false, error: "Invalid report ID" });
    }
    
    // Check if the user has permission to access this report
    const canAccess = await storage.canAccessAssessmentReport(req.user?.id, reportId);
    if (!canAccess && !req.user?.isAdmin) {
      return res.status(403).json({ success: false, error: "You don't have permission to access this report" });
    }
    
    const report = await storage.getAssessmentReportById(reportId);
    if (!report) {
      return res.status(404).json({ success: false, error: "Report not found" });
    }
    
    res.json({ success: true, data: report });
  } catch (error) {
    console.error("Error fetching assessment report:", error);
    res.status(500).json({ success: false, error: "Failed to fetch assessment report" });
  }
});

// Download a specific assessment report by ID
assessmentReportRouter.get("/:id/download", requireAuth, async (req: Request, res: Response) => {
  try {
    console.log(`[Report Router] Downloading report ID: ${req.params.id}, User: ${req.user?.id}`);
    const reportId = parseInt(req.params.id);
    if (isNaN(reportId)) {
      return res.status(400).json({ success: false, error: "Invalid report ID" });
    }
    
    // Check if the user has permission to access this report
    const canAccess = await storage.canAccessAssessmentReport(req.user?.id, reportId);
    if (!canAccess && !req.user?.isAdmin) {
      return res.status(403).json({ success: false, error: "You don't have permission to download this report" });
    }
    
    // Get the associated assessment assignment
    const assignment = await storage.getAssessmentAssignmentForReport(reportId);
    if (!assignment) {
      return res.status(404).json({ success: false, error: "Associated assessment assignment not found" });
    }
    
    try {
      // Generate the PDF and get download URL using the storage method
      console.log(`[Report Router] Calling storage.downloadAssessmentReport with assignment ID: ${assignment.id}`);
      const downloadResult = await storage.downloadAssessmentReport(assignment.id);
      
      if (!downloadResult.success) {
        console.error(`[Report Router] Failed to download report: ${downloadResult.error}`);
        return res.status(500).json({ 
          success: false, 
          error: downloadResult.error || "Failed to generate PDF report" 
        });
      }
      
      console.log(`[Report Router] Successfully generated download URL: ${downloadResult.url}`);
      return res.status(200).json({
        success: true,
        data: { url: downloadResult.url }
      });
    } catch (pdfError) {
      console.error("Error generating PDF report:", pdfError);
      return res.status(500).json({
        success: false,
        message: "Failed to generate PDF report",
        error: pdfError instanceof Error ? pdfError.message : "Unknown error"
      });
    }
  } catch (error) {
    console.error("Error downloading assessment report:", error);
    res.status(500).json({ success: false, error: "Failed to download assessment report" });
  }
});

// Serve a PDF report directly as a static file - fallback method
assessmentReportRouter.get("/:id/static-pdf", requireAuth, async (req: Request, res: Response) => {
  try {
    console.log(`[Report Router] Static PDF download for report ID: ${req.params.id}, User: ${req.user?.id}`);
    const reportId = parseInt(req.params.id);
    
    // Check if the user has permission to access this report
    const canAccess = await storage.canAccessAssessmentReport(req.user?.id, reportId);
    if (!canAccess && !req.user?.isAdmin) {
      return res.status(403).json({ success: false, error: "You don't have permission to download this report" });
    }
    
    // Get the associated assessment assignment
    const assignment = await storage.getAssessmentAssignmentForReport(reportId);
    if (!assignment) {
      return res.status(404).json({ success: false, error: "Associated assessment assignment not found" });
    }
    
    try {
      // Generate real-time report
      const reportData = await storage.generateRealTimeAssessmentReport(assignment.id);
      if (!reportData) {
        return res.status(404).json({ success: false, error: "Could not generate report data" });
      }
      
      // Get the user's info for the report
      const user = await storage.getUser(assignment.assignedToUserId);
      if (!user) {
        return res.status(404).json({ success: false, error: "User not found" });
      }
      
      // Get the assessment title
      const assessment = await storage.getAssessment(assignment.assessmentId);
      if (!assessment) {
        return res.status(404).json({ success: false, error: "Assessment not found" });
      }
      
      // Import the PDF generation utility
      const { generateAssessmentReportPDF } = await import("../utils/pdf-generator");
      
      // Generate the PDF
      const pdfBuffer = Buffer.from(
        generateAssessmentReportPDF(
          reportData.reportData,
          {
            title: "A3CEND Learning Management System",
            userName: user.displayName || user.username,
            generatedAt: new Date(),
            assessmentTitle: assessment.title
          }
        )
      );
      
      console.log(`[Report Router] Generated static PDF buffer of size: ${pdfBuffer.length} bytes`);
      
      // Set response headers for PDF
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="assessment-report-${reportId}.pdf"`);
      res.setHeader('Content-Length', pdfBuffer.length);
      
      // Send the PDF directly
      return res.send(pdfBuffer);
    } catch (pdfError) {
      console.error("[Report Router] Error generating static PDF:", pdfError);
      return res.status(500).json({
        success: false,
        message: "Failed to generate PDF report",
        error: pdfError instanceof Error ? pdfError.message : "Unknown error"
      });
    }
  } catch (error) {
    console.error("[Report Router] Error in static PDF endpoint:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to download assessment report",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});