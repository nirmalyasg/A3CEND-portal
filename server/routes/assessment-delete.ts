import { Router, Request, Response } from "express";
import { storage } from "../storage";

const router = Router();

// Middleware to check admin access
const checkAdminAccess = (req: Request, res: Response, next: Function) => {
  // @ts-ignore - isAdmin is added by auth middleware
  if (!req.user || !req.user.isAdmin) {
    return res.status(403).json({
      success: false,
      message: "Administrator access required"
    });
  }
  next();
};

// Delete an assessment by ID
router.delete("/:id", checkAdminAccess, async (req: Request, res: Response) => {
  try {
    const assessmentId = parseInt(req.params.id, 10);
    
    if (isNaN(assessmentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assessment ID"
      });
    }
    
    // Get the assessment first to confirm it exists and to include its name in the response
    const existingAssessment = await storage.getAssessment(assessmentId);
    
    if (!existingAssessment) {
      return res.status(404).json({
        success: false,
        message: "Assessment not found"
      });
    }
    
    // Delete the assessment
    await storage.deleteAssessment(assessmentId);
    
    return res.json({
      success: true,
      message: `Assessment "${existingAssessment.title}" has been successfully deleted`
    });
  } catch (error) {
    console.error("Error deleting assessment:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete assessment",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

export const assessmentDeleteRouter = router;