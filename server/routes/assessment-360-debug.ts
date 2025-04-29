import { Router, Request, Response } from "express";
import { storage } from "../storage";

// Auth middleware function that ensures the user is authenticated
const requireAuth = (req: Request, res: Response, next: Function) => {
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    return res.status(401).json({ success: false, error: "Authentication required" });
  }
  next();
};

export const assessment360DebugRouter = Router();

// Debug endpoint for the PDF download functionality
assessment360DebugRouter.get("/debug-download/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const assignmentId = parseInt(req.params.id);
    console.log(`[360 Debug] Attempting to download report for assignment ID: ${assignmentId}`);
    
    const assignment = await storage.getAssessmentAssignment(assignmentId);
    
    if (!assignment) {
      return res.status(404).json({ success: false, error: "Assessment assignment not found" });
    }
    
    // Check if the user is authorized to download report
    const userId = req.user?.id;
    const isAdmin = req.user?.isAdmin;
    const isAssignedUser = assignment.assignedToUserId === userId;
    const isAssignedBy = assignment.assignedByUserId === userId;
    
    console.log(`[360 Debug] Authorization Check - User: ${userId}, Admin: ${isAdmin}, AssignedTo: ${isAssignedUser}, AssignedBy: ${isAssignedBy}`);
    
    if (!isAdmin && !isAssignedUser && !isAssignedBy) {
      return res.status(403).json({ success: false, error: "Not authorized to download report for this assessment" });
    }
    
    // Log whether the assignment already has a report attached
    if (assignment.report) {
      console.log(`[360 Debug] Assignment has an existing report - Report ID: ${assignment.report.id}, URL: ${assignment.report.reportUrl || 'none'}`);
    } else {
      console.log(`[360 Debug] Assignment does not have an attached report`);
    }
    
    console.log(`[360 Debug] Calling storage.downloadAssessmentReport`);
    const downloadResult = await storage.downloadAssessmentReport(assignmentId);
    
    console.log(`[360 Debug] Download Result:`, JSON.stringify(downloadResult, null, 2));
    
    if (!downloadResult.success) {
      console.log(`[360 Debug] Download failed: ${downloadResult.error}`);
      return res.status(500).json({ success: false, error: downloadResult.error || "Failed to download report" });
    }
    
    // Log the URL format
    console.log(`[360 Debug] URL format check:`, {
      isString: typeof downloadResult.url === 'string',
      startsWithHttp: typeof downloadResult.url === 'string' && downloadResult.url.startsWith('http'),
      length: typeof downloadResult.url === 'string' ? downloadResult.url.length : 0,
      url: downloadResult.url
    });
    
    console.log(`[360 Debug] Sending successful response with URL`);
    
    // DIFFERENT RESPONSE FORMATS FOR TESTING
    
    // Format 1: URL directly at top level (most common API pattern)
    // return res.json({ success: true, url: downloadResult.url });
    
    // Format 2: URL in data object (nested, common in REST APIs)
    // return res.json({ success: true, data: { url: downloadResult.url } });
    
    // Format 3: Just return the raw URL as text/plain
    // return res.setHeader('Content-Type', 'text/plain').send(downloadResult.url);
    
    // Format 4: Simplified object with just the URL
    // return res.json({ url: downloadResult.url });
    
    // Format 5: Return both formats to ensure compatibility
    return res.json({ 
      success: true, 
      url: downloadResult.url,
      data: { url: downloadResult.url } 
    });
    
  } catch (error) {
    console.error("[360 Debug] Error downloading assessment report:", error);
    res.status(500).json({ success: false, error: "Failed to download assessment report" });
  }
});