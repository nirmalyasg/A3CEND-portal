import { Request, Response, Router } from 'express';
import { storage } from '../storage';
import { generate360AssessmentReportPDF } from '../utils/pdfGenerator';
import fs from 'fs';
import path from 'path';

const requireAuth = (req: Request, res: Response, next: Function) => {
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    return res.status(401).json({ success: false, error: "Authentication required" });
  }
  next();
};

export const reportsRouter = Router();

// PDF Download endpoint for assessment reports
reportsRouter.get('/download/:assignmentId', requireAuth, async (req: Request, res: Response) => {
  try {
    const assignmentId = parseInt(req.params.assignmentId);
    if (isNaN(assignmentId)) {
      return res.status(400).json({ 
        success: false, 
        error: "Invalid assignment ID" 
      });
    }

    // Get the assignment and verify access
    const assignment = await storage.getAssessmentAssignment(assignmentId);
    if (!assignment) {
      return res.status(404).json({ 
        success: false, 
        error: "Assessment assignment not found" 
      });
    }

    // Check if the user is authorized to download this report
    const userId = req.user?.id;
    const isAdmin = req.user?.isAdmin;
    const isAssignedUser = assignment.assignedToUserId === userId;
    const isAssignedBy = assignment.assignedByUserId === userId;

    if (!isAdmin && !isAssignedUser && !isAssignedBy) {
      return res.status(403).json({ 
        success: false, 
        error: "Not authorized to download this report" 
      });
    }

    // Get the report
    const report = await storage.getAssessmentReport(assignmentId);
    if (!report) {
      return res.status(404).json({ 
        success: false, 
        error: "Report not found" 
      });
    }

    console.log(`Generating PDF for assessment report: ${report.id}`);

    try {
      console.log(`[Download PDF] Processing report data with ${report.reportData?.questionDetails?.length || 0} questions`);
      
      // Log report structure for debugging
      if (report.reportData) {
        // Check if the report has the expected structure
        const questionCount = report.reportData.questionDetails?.length || 0;
        console.log(`[Download PDF] Report contains ${questionCount} questions`);
        
        if (questionCount < 50) {
          console.warn(`[Download PDF] Warning: Report has fewer than 50 questions (${questionCount})`);
        }
      }
      
      // Generate PDF file with complete data
      const { filePath, pdfBuffer } = await generate360AssessmentReportPDF(report);
      
      // Get the filename from the path
      const filename = path.basename(filePath);
      
      // Set headers to force download and prevent caching
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      
      console.log(`[Download PDF] Sending PDF buffer of size: ${pdfBuffer.length} bytes`);
      
      // Send the file as the response
      res.send(pdfBuffer);
      
      // Clean up the temp file after sending
      setTimeout(() => {
        try {
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log(`Temporary file ${filePath} deleted`);
          }
        } catch (cleanupError) {
          console.error('Error cleaning up temp file:', cleanupError);
        }
      }, 1000);
    } catch (pdfError) {
      console.error('Error generating PDF:', pdfError);
      return res.status(500).json({
        success: false,
        error: 'Error generating PDF report'
      });
    }
  } catch (error) {
    console.error('Error in reports download endpoint:', error);
    return res.status(500).json({ 
      success: false, 
      error: "Server error" 
    });
  }
});