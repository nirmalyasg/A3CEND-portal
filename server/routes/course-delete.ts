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

// Delete a course by ID
router.delete("/:id", checkAdminAccess, async (req: Request, res: Response) => {
  try {
    const courseId = parseInt(req.params.id, 10);
    
    if (isNaN(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID"
      });
    }
    
    // Get the course first to confirm it exists and to include its name in the response
    const existingCourse = await storage.getCourse(courseId);
    
    if (!existingCourse) {
      return res.status(404).json({
        success: false,
        message: "Course not found"
      });
    }
    
    console.log(`[Course Delete] Deleting course ID: ${courseId} - "${existingCourse.title}"`);
    
    // Delete the course (deleteCourse now returns a boolean success value)
    const deleted = await storage.deleteCourse(courseId);
    
    if (!deleted) {
      console.error(`[Course Delete] Course deletion returned false for ID: ${courseId}`);
      return res.status(500).json({
        success: false,
        message: "Course deletion failed - database operation did not complete successfully",
      });
    }
    
    // Even if the operation reported success, double check to be completely certain
    const checkDeleted = await storage.getCourse(courseId);
    
    if (checkDeleted) {
      console.error(`[Course Delete] Course still exists after deletion reported as successful: ${courseId}`);
      return res.status(500).json({
        success: false,
        message: "Course deletion failed - course still exists in database after successful deletion operation",
      });
    }
    
    console.log(`[Course Delete] Successfully deleted course ID: ${courseId}`);
    
    return res.json({
      success: true,
      message: `Course "${existingCourse.title}" has been successfully deleted`,
      deletedCourseId: courseId, // Return the ID for client-side cache updates
    });
  } catch (error) {
    console.error("Error deleting course:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete course",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

export const courseDeleteRouter = router;