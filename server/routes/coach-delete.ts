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

// Delete a coach by ID
router.delete("/:id", checkAdminAccess, async (req: Request, res: Response) => {
  try {
    const coachId = parseInt(req.params.id, 10);
    
    if (isNaN(coachId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid coach ID"
      });
    }
    
    // Get the coach first to confirm it exists and to include their name in the response
    const existingCoach = await storage.getCoach(coachId);
    
    if (!existingCoach) {
      return res.status(404).json({
        success: false,
        message: "Coach not found"
      });
    }
    
    // Delete the coach
    await storage.deleteCoach(coachId);
    
    return res.json({
      success: true,
      message: `Coach "${existingCoach.name}" has been successfully deleted`
    });
  } catch (error) {
    console.error("Error deleting coach:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete coach",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

export const coachDeleteRouter = router;