/**
 * Dashboard API routes for the learner onboarding dashboard
 * These endpoints provide data for the learner welcome dashboard and onboarding guide
 */

import express, { Request, Response, Router } from "express";
import { sql } from "drizzle-orm";
import { db } from "../db";
import { storage } from "../storage";

// Create a router instance
const router = express.Router();

// Middleware to require authentication
import { requireAuth } from "../middleware/auth";

// GET /api/assessments/user - Get assessments for the current user
router.get("/assessments/user", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: "User ID not found in request" 
      });
    }
    
    console.log(`Fetching assessments for user: ${userId}`);
    
    // Get employee ID from HRMS profile
    const employee = await storage.getEmployeeByUserId(userId);
    
    if (!employee || !employee.employeeId) {
      return res.status(200).json({ 
        success: true, 
        data: [],
        message: "No employee profile found for this user"
      });
    }
    
    // Get assessments from database where assignedTo contains employee ID
    const result = await db.execute(
      sql`SELECT a.*, 
            CASE 
              WHEN EXISTS (
                SELECT 1 FROM assessment_responses ar 
                WHERE ar.assessment_id = a.id AND ar.respondent_id = ${employee.employeeId}
              ) THEN 'completed' 
              ELSE 'not_started' 
            END as status
          FROM assessments a
          WHERE a.is_active = true
          AND (${employee.employeeId} = ANY(a.assigned_to) OR a.assigned_to IS NULL)
          ORDER BY a.id ASC`
    );
    
    return res.status(200).json({
      success: true,
      data: result.rows || []
    });
  } catch (error) {
    console.error("Error fetching assessments:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch assessments",
      error: error instanceof Error ? error.message : String(error)
    });
  }
});

// GET /api/courses/enrolled - Get courses the current user is enrolled in
router.get("/courses/enrolled", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: "User ID not found in request" 
      });
    }
    
    console.log(`Fetching enrolled courses for user: ${userId}`);
    
    // Get employee ID from HRMS profile
    const employee = await storage.getEmployeeByUserId(userId);
    
    if (!employee || !employee.employeeId) {
      return res.status(200).json({ 
        success: true, 
        data: [],
        message: "No employee profile found for this user"
      });
    }
    
    // Get all course enrollments for this employee
    const courseEnrollments = await storage.getEmployeeCourseEnrollments(employee.employeeId);
    console.log(`Found ${courseEnrollments.length} course enrollments for employee ${employee.employeeId}`);
    
    // Fetch course details for each enrollment
    const courses = await Promise.all(
      courseEnrollments.map(async (enrollment) => {
        try {
          const course = await storage.getCourse(enrollment.courseId);
          return {
            ...course,
            enrollmentStatus: enrollment.status || 'enrolled',
            enrollmentDate: enrollment.createdAt || new Date().toISOString()
          };
        } catch (error) {
          console.error(`Error fetching course ${enrollment.courseId}:`, error);
          return null;
        }
      })
    );
    
    // Filter out null results (courses that couldn't be found)
    const validCourses = courses.filter(course => course !== null);
    
    return res.status(200).json({
      success: true,
      data: validCourses
    });
  } catch (error) {
    console.error("Error fetching enrolled courses:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch course",
      error: error instanceof Error ? error.message : String(error)
    });
  }
});

// GET /api/webinars/enrolled - Get webinars the current user is enrolled in
router.get("/webinars/enrolled", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: "User ID not found in request" 
      });
    }
    
    console.log(`Fetching enrolled webinars for user: ${userId}`);
    
    // Get employee ID from HRMS profile
    const employee = await storage.getEmployeeByUserId(userId);
    
    if (!employee || !employee.employeeId) {
      return res.status(200).json({ 
        success: true, 
        data: [],
        message: "No employee profile found for this user"
      });
    }
    
    // Get webinar enrollments with webinar details using a single query
    const result = await db.execute(
      sql`SELECT 
            w.*, 
            we.status,
            w.scheduled_at as date
          FROM webinars w
          JOIN webinar_enrollments we ON w.id = we.webinar_id
          WHERE we.employee_id = ${employee.employeeId}
          AND w.scheduled_at >= NOW()
          ORDER BY w.scheduled_at ASC`
    );
    
    return res.status(200).json({
      success: true,
      data: result.rows || []
    });
  } catch (error) {
    console.error("Error fetching enrolled webinars:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch webinar",
      error: error instanceof Error ? error.message : String(error)
    });
  }
});

// GET /api/learning-paths/assigned - Get learning paths assigned to the current user
router.get("/learning-paths/assigned", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: "User ID not found in request" 
      });
    }
    
    console.log(`Fetching assigned learning paths for user: ${userId}`);
    
    // Get employee ID from HRMS profile
    const employee = await storage.getEmployeeByUserId(userId);
    
    if (!employee || !employee.employeeId) {
      return res.status(200).json({ 
        success: true, 
        data: [],
        message: "No employee profile found for this user"
      });
    }
    
    try {
      // First check if the learning_paths table exists
      const tableCheck = await db.execute(
        sql`SELECT EXISTS (
              SELECT FROM information_schema.tables 
              WHERE table_name = 'learning_paths'
            ) as exists`
      );
      
      if (!tableCheck.rows[0]?.exists) {
        console.log("Learning paths table does not exist");
        return res.status(200).json({
          success: true,
          data: []
        });
      }
      
      // Get available learning paths
      const result = await db.execute(
        sql`SELECT * FROM learning_paths WHERE is_active = true LIMIT 10`
      );
      
      return res.status(200).json({
        success: true,
        data: result.rows || []
      });
    } catch (innerError) {
      console.error("Inner error fetching learning paths:", innerError);
      return res.status(200).json({
        success: true,
        data: []
      });
    }
  } catch (error) {
    console.error("Error fetching assigned learning paths:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch learning paths",
      error: error instanceof Error ? error.message : String(error)
    });
  }
});

// GET /api/coaching-sessions/user - Get coaching sessions for the current user
router.get("/coaching-sessions/user", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: "User ID not found in request" 
      });
    }
    
    console.log(`Fetching coaching sessions for user: ${userId}`);
    
    // Get upcoming coaching sessions for this user
    const result = await db.execute(
      sql`SELECT 
            cs.*,
            c.name as "coachName",
            c.profile_image as "coachProfileImage"
          FROM coaching_sessions cs
          LEFT JOIN coaches c ON cs.coach_id = c.id
          WHERE cs.user_id = ${userId}
          AND cs.scheduled_at >= NOW()
          ORDER BY cs.scheduled_at ASC`
    );
    
    return res.status(200).json({
      success: true,
      data: result.rows || []
    });
  } catch (error) {
    console.error("Error fetching coaching sessions:", error);
    return res.status(500).json({
      success: false,
      message: "Invalid request",
      error: error instanceof Error ? error.message : String(error)
    });
  }
});

// Export the router
export default router;