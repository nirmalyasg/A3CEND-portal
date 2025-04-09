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

// Delete a webinar by ID
router.delete("/:id", checkAdminAccess, async (req: Request, res: Response) => {
  try {
    const webinarId = parseInt(req.params.id, 10);
    
    if (isNaN(webinarId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid webinar ID"
      });
    }
    
    // Get the webinar first to confirm it exists and to include its name in the response
    const existingWebinar = await storage.getWebinar(webinarId);
    
    if (!existingWebinar) {
      return res.status(404).json({
        success: false,
        message: "Webinar not found"
      });
    }
    
    // Delete the webinar
    await storage.deleteWebinar(webinarId);
    
    return res.json({
      success: true,
      message: `Webinar "${existingWebinar.title}" has been successfully deleted`
    });
  } catch (error) {
    console.error("Error deleting webinar:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete webinar",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

export const webinarDeleteRouter = router;