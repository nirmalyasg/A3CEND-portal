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
    // Ensure userId is a valid number
    const userId = typeof req.user?.id === 'number' ? req.user.id : parseInt(req.user?.id as any);
    
    // Validate userId is a proper number before proceeding
    if (!userId || isNaN(userId)) {
      console.error(`Invalid user ID: ${req.user?.id}, converted to ${userId}`);
      return res.status(200).json({ 
        success: true, 
        data: [],
        message: "Invalid user ID" 
      });
    }
    
    console.log(`Fetching assessments for user: ${userId}`);
    
    // Get assessments from assessment_assignments table with type information
    const result = await db.execute(
      sql`SELECT 
            a.id,
            a.title,
            a.description,
            a.type,
            a.is_360_assessment,
            a.external_link,
            aa.id as assignment_id, 
            aa.status, 
            aa.created_at as assigned_at, 
            aa.completed_at
          FROM assessments a
          JOIN assessment_assignments aa ON a.id = aa.assessment_id
          WHERE aa.assigned_to_user_id = ${userId}
          ORDER BY aa.created_at DESC`
    );
    
    console.log(`Found ${result.rows?.length || 0} assessment assignments for user ${userId}`);
    
    // Get report URLs for completed assessments using existing components
    const assessments = result.rows || [];
    const assessmentsWithReports = await Promise.all(
      assessments.map(async (assessment: any) => {
        let reportUrl = null;
        let reportType = 'none';
        
        try {
          console.log(`Processing assessment: ${assessment.title}, type: ${assessment.type}, is_360: ${assessment.is_360_assessment}, status: ${assessment.status}`);
          
          // For 360 assessments and platform assessments, use existing inline report endpoint
          if (assessment.is_360_assessment || assessment.type === '360-assessment' || assessment.type === '360-feedback') {
            console.log(`Found 360 assessment: ${assessment.title}, assignment ID: ${assessment.assignment_id}`);
            if (assessment.status === 'completed') {
              reportUrl = `/reports/inline-view/${assessment.assignment_id}`;
              reportType = 'inline';
              console.log(`Generated inline report URL for 360 assessment: ${reportUrl}`);
            } else {
              console.log(`360 assessment not completed, status: ${assessment.status}`);
            }
          }
          // For external assessments, look in document library for uploaded reports
          else if (assessment.type === 'external') {
            console.log(`Looking for external assessment report for: ${assessment.title}`);
            
            // Query user_documents table for matching assessment documents
            const documentResult = await db.execute(
              sql`SELECT d.file_key, d.s3_url, d.title, d.metadata
                  FROM user_documents d
                  JOIN assessment_assignments aa ON aa.assigned_to_user_id = d.user_id
                  WHERE aa.id = ${assessment.assignment_id}
                    AND d.document_type = 'assessment'
                    AND (d.title ILIKE ${'%' + assessment.title.substring(0, 20) + '%'} 
                         OR d.metadata->>'assessmentId' = ${assessment.id.toString()})
                  ORDER BY d.created_at DESC
                  LIMIT 1`
            );
            
            const document = documentResult.rows?.[0];
            if (document && document.s3_url) {
              reportUrl = document.s3_url;
              reportType = 's3';
              console.log(`Found external report for ${assessment.title}: ${reportUrl}`);
            }
          }
          // For other assessment types, use inline report if completed
          else if (assessment.status === 'completed') {
            reportUrl = `/reports/inline-view/${assessment.assignment_id}`;
            reportType = 'inline';
          }
          
          return {
            ...assessment,
            report_url: reportUrl,
            report_type: reportType,
            report_generated_at: null
          };
        } catch (error) {
          console.log(`Error processing report for assignment ${assessment.assignment_id}:`, error);
          return {
            ...assessment,
            report_url: null,
            report_type: 'none',
            report_generated_at: null
          };
        }
      })
    );
    
    return res.status(200).json({
      success: true,
      data: assessmentsWithReports
    });
  } catch (error) {
    console.error("Error fetching assessments:", error);
    return res.status(200).json({
      success: true,
      data: [],
      message: "Failed to fetch assessments"
    });
  }
});

// GET /api/courses/enrolled - Get courses the current user is enrolled in
router.get("/courses/enrolled", requireAuth, async (req: Request, res: Response) => {
  try {
    console.log("🔍 DASHBOARD API: /courses/enrolled endpoint was called");
    
    // Ensure userId is a valid number
    let userId = typeof req.user?.id === 'number' ? req.user.id : parseInt(req.user?.id as any);
    if(req.query?.learnerId){
      userId = parseInt(req.query?.learnerId as string);
    }
    // Validate userId is a proper number before proceeding
    if (!userId || isNaN(userId)) {
      console.error(`Invalid user ID: ${req.user?.id}, converted to ${userId}`);
      return res.status(200).json({ 
        success: true, 
        data: [],
        message: "Invalid user ID" 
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
    
    try {
      console.log(`Getting courses for user ${userId} (employee ID: ${employee.employeeId})`);
      
      // Get courses from two sources:
      // 1. Direct course enrollments
      // 2. Courses in assigned learning paths
      
      // 1. Get direct course enrollments
      const courseEnrollments = await storage.getEmployeeCourseEnrollments(employee.employeeId);
      console.log(`Found ${courseEnrollments.length} direct course enrollments for employee ${employee.employeeId}`);
      
      // 2. Get courses from learning paths
      console.log(`Getting courses from learning paths for user ${userId}`);
      const learningPathComponents = await storage.getUserLearningPathComponents(userId);
      console.log(`Found ${learningPathComponents.courses.length} courses from learning paths for user ${userId}`);
      
      // Create a map of course IDs to avoid duplicates
      const courseMap = new Map();
      
      // Add directly enrolled courses to the map
      await Promise.all(
        courseEnrollments.map(async (enrollment) => {
          try {
            const course = await storage.getCourse(enrollment.courseId);
            if (course) {
              courseMap.set(course.id, {
                ...course,
                enrollmentStatus: enrollment.status || 'enrolled',
                enrollmentDate: enrollment.createdAt || new Date().toISOString(),
                enrollmentSource: 'direct'
              });
            }
          } catch (error) {
            console.error(`Error fetching course ${enrollment.courseId}:`, error);
          }
        })
      );
      
      // Add courses from learning paths to the map
      learningPathComponents.courses.forEach(course => {
        // Only add if not already in the map (direct enrollments take precedence)
        if (!courseMap.has(course.id)) {
          courseMap.set(course.id, {
            ...course,
            enrollmentStatus: 'enrolled',
            enrollmentDate: new Date().toISOString(),
            enrollmentSource: 'learning_path'
          });
        }
      });
      
      // Convert map to array
      const allCourses = Array.from(courseMap.values());
      console.log(`Returning ${allCourses.length} total courses (combined from direct enrollments and learning paths)`);
      
      return res.status(200).json({
        success: true,
        data: allCourses
      });
    } catch (innerError) {
      console.error("Error processing course enrollments:", innerError);
      return res.status(200).json({
        success: true,
        data: []
      });
    }
  } catch (error) {
    console.error("Error fetching enrolled courses:", error);
    return res.status(200).json({
      success: true,
      data: [],
      message: "Failed to fetch courses"
    });
  }
});

// GET /api/webinars/enrolled - Get webinars the current user is enrolled in
router.get("/webinars/enrolled", requireAuth, async (req: Request, res: Response) => {
  try {
    // Ensure userId is a valid number
    const userId = typeof req.user?.id === 'number' ? req.user.id : parseInt(req.user?.id as any);
    
    // Validate userId is a proper number before proceeding
    if (!userId || isNaN(userId)) {
      console.error(`Invalid user ID: ${req.user?.id}, converted to ${userId}`);
      return res.status(200).json({ 
        success: true, 
        data: [],
        message: "Invalid user ID" 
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
    
    try {
      console.log(`Getting webinars for user ${userId} (employee ID: ${employee.employeeId})`);
      
      // Get webinars from two sources:
      // 1. Direct webinar enrollments
      // 2. Webinars in assigned learning paths
      
      // 1. Get directly enrolled webinars using SQL
      const directResult = await db.execute(
        sql`SELECT 
              w.*, 
              we.status,
              w.scheduled_at as date,
              'direct' as enrollment_source
            FROM webinars w
            JOIN webinar_enrollments we ON w.id = we.webinar_id
            WHERE we.employee_id = ${employee.employeeId}
            AND w.scheduled_at >= NOW()
            ORDER BY w.scheduled_at ASC`
      );
      
      console.log(`Found ${directResult.rows?.length || 0} direct webinar enrollments for employee ${employee.employeeId}`);
      
      // 2. Get webinars from learning paths
      console.log(`Getting webinars from learning paths for user ${userId}`);
      const learningPathComponents = await storage.getUserLearningPathComponents(userId);
      console.log(`Found ${learningPathComponents.webinars.length} webinars from learning paths for user ${userId}`);
      
      // Create a map of webinar IDs to avoid duplicates
      const webinarMap = new Map();
      
      // Add directly enrolled webinars to the map
      if (directResult.rows) {
        directResult.rows.forEach(webinar => {
          webinarMap.set(webinar.id, {
            ...webinar,
            enrollmentSource: 'direct'
          });
        });
      }
      
      // Add webinars from learning paths to the map
      learningPathComponents.webinars.forEach(webinar => {
        // Only add if not already in the map (direct enrollments take precedence)
        if (!webinarMap.has(webinar.id)) {
          webinarMap.set(webinar.id, {
            ...webinar,
            status: 'enrolled',
            date: webinar.scheduledAt,
            enrollmentSource: 'learning_path'
          });
        }
      });
      
      // Convert map to array
      const allWebinars = Array.from(webinarMap.values());
      console.log(`Returning ${allWebinars.length} total webinars (combined from direct enrollments and learning paths)`);
      
      return res.status(200).json({
        success: true,
        data: allWebinars
      });
    } catch (innerError) {
      console.error("Inner error fetching webinars:", innerError);
      return res.status(200).json({
        success: true,
        data: []
      });
    }
  } catch (error) {
    console.error("Error fetching enrolled webinars:", error);
    return res.status(200).json({
      success: true,
      data: [],
      message: "Failed to fetch webinars"
    });
  }
});

// GET /api/learning-paths/assigned AND /api/learning-paths-assigned - Get learning paths assigned to the current user
router.get(["/learning-paths/assigned", "/learning-paths-assigned"], requireAuth, async (req: Request, res: Response) => {
  try {
    // Ensure userId is a valid number
    const userId = typeof req.user?.id === 'number' ? req.user.id : parseInt(req.user?.id as any);
    
    // Validate userId is a proper number before proceeding
    if (!userId || isNaN(userId)) {
      console.error(`Invalid user ID: ${req.user?.id}, converted to ${userId}`);
      return res.status(200).json({ 
        success: true, 
        data: [],
        message: "Invalid user ID" 
      });
    }
    
    console.log(`Fetching assigned learning paths for user: ${userId}`);
    
    // Get employee ID from HRMS profile
    const employee = await storage.getEmployeeByUserId(userId);
    
    if (!employee || !employee.employeeId) {
      console.log(`No employee profile found for user: ${userId}`);
      return res.status(200).json({ 
        success: true, 
        data: [],
        message: "No employee profile found for this user"
      });
    }
    
    try {
      // Make sure employee ID is a valid string before using in query
      const employeeId = employee.employeeId?.toString();
      
      if (!employeeId) {
        console.log(`Invalid employee ID for user: ${userId}`);
        return res.status(200).json({
          success: true,
          data: [],
          message: "Invalid employee ID"
        });
      }
      
      // Execute raw SQL query with proper validation
      console.log(`Querying database directly for employee ${employeeId}`);
      const result = await db.execute(
        sql`SELECT 
            lp.id, 
            lp.title, 
            lp.description, 
            lp.estimated_duration as duration, 
            lp.difficulty, 
            lp.components, 
            lpa.status, 
            lpa.progress, 
            lpa.assigned_at, 
            lpa.due_date,
            lp.objectives
            FROM learning_paths lp
            JOIN learning_path_assignments lpa ON lp.id = lpa.learning_path_id
            WHERE lpa.employee_id = ${employeeId}
            ORDER BY lpa.assigned_at DESC`
      );
      
      console.log(`Found ${result.rows?.length || 0} assigned learning paths for employee ${employeeId}`);
      
      // Format the data to ensure it matches the expected structure
      const formattedPaths = result.rows?.map(path => ({
        id: path.id,
        title: path.title,
        description: path.description,
        duration: path.duration || 0,
        difficulty: path.difficulty || 'intermediate',
        components: path.components || { sequence: [] },
        status: path.status || 'in_progress',
        progress: path.progress || 0,
        assignedAt: path.assigned_at,
        dueDate: path.due_date,
        objectives: path.objectives
      })) || [];
      
      if (formattedPaths.length > 0) {
        console.log(`Example path data:`, formattedPaths[0]);
      }
      
      return res.status(200).json({
        success: true,
        data: formattedPaths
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
    return res.status(200).json({
      success: true,
      data: [],
      message: "Failed to fetch learning paths"
    });
  }
});

// GET /api/coaching-sessions/user - Get coaching sessions for the current user
router.get("/coaching-sessions/user", requireAuth, async (req: Request, res: Response) => {
  try {
    // Ensure userId is a valid number
    const userId = typeof req.user?.id === 'number' ? req.user.id : parseInt(req.user?.id as any);
    
    // Validate userId is a proper number before proceeding
    if (!userId || isNaN(userId)) {
      console.error(`Invalid user ID: ${req.user?.id}, converted to ${userId}`);
      return res.status(200).json({ 
        success: true, 
        data: [],
        message: "Invalid user ID" 
      });
    }
    
    console.log(`Fetching coaching sessions for user: ${userId}`);
    
    try {
      // Get upcoming coaching sessions for this user with explicit casting to handle PostgreSQL interval arithmetic
      const result = await db.execute(
        sql`SELECT 
              cs.id,
              cs.coach_id,
              cs.user_id,
              cs.scheduled_at,
              cs.duration,
              cs.status,
              cs.topic,
              cs.created_at,
              cs.meeting_id,
              cs.meeting_url,
              cs.notes,
              c.name as coach_name,
              c.profile_image as coach_profile_image,
              cs.scheduled_at as start_time,
              cs.scheduled_at + ((COALESCE(cs.duration, 60))::integer * interval '1 minute') as end_time
            FROM coaching_sessions cs
            LEFT JOIN coaches c ON cs.coach_id = c.id
            WHERE cs.user_id = ${userId}
            AND cs.scheduled_at >= NOW()
            ORDER BY cs.scheduled_at ASC`
      );
      
      console.log(`Found ${result.rows?.length || 0} upcoming coaching sessions for user ${userId}`);
      
      // Format the data to ensure consistent field names
      const formattedSessions = result.rows?.map(session => ({
        id: session.id,
        coachId: session.coach_id,
        userId: session.user_id,
        startTime: session.start_time,
        endTime: session.end_time,
        duration: session.duration || 60,
        status: session.status || 'scheduled',
        title: session.topic || "Coaching Session",
        coachName: session.coach_name || "Your Coach",
        coachProfileImage: session.coach_profile_image,
        meetingId: session.meeting_id,
        meetingUrl: session.meeting_url,
        notes: session.notes,
        type: 'coaching'
      })) || [];
      
      if (formattedSessions.length > 0) {
        console.log(`Example coaching session data:`, formattedSessions[0]);
      }
      
      return res.status(200).json({
        success: true,
        data: formattedSessions
      });
    } catch (innerError) {
      console.error("Error in SQL query for coaching sessions:", innerError);
      // Return empty array instead of error for better UX
      return res.status(200).json({
        success: true,
        data: []
      });
    }
  } catch (error) {
    console.error("Error fetching coaching sessions:", error);
    return res.status(200).json({
      success: true,
      data: [],
      message: "Failed to fetch coaching sessions"
    });
  }
});

// Export the router
export default router;