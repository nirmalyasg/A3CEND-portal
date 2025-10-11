import { Router } from "express";
import { storage } from "../storage";
import { z } from "zod";
import { insertCourseEnrollmentSchema, insertWebinarEnrollmentSchema, CourseEnrollment, WebinarEnrollment } from "@shared/schema";

const router = Router();

// Get all enrollments (both courses and webinars) for current user
router.get("/", async (req, res) => {
  try {
    if (!req.isAuthenticated() || !req.user?.id) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const userId = req.user.id;
    
    // Get the employee ID from hrms_profiles for this user
    const employee = await storage.getEmployeeByUserId(userId);
    
    console.log(`GET /api/enrollments - User ID: ${userId}, Found employee:`, employee);
    
    if (!employee || !employee.employeeId) {
      console.log(`No employee record found for user ID ${userId}`);
      return res.json([]);
    }
    
    // Get course enrollments using the actual employee ID
    const courseEnrollments = await storage.getEmployeeCourseEnrollments(employee.employeeId);
    console.log(`Course enrollments for employee ${employee.employeeId}:`, JSON.stringify(courseEnrollments));
    
    // Check directly in the database to confirm enrollments exist
    try {
      const { db } = await import('../db');
      const { courseEnrollments: courseEnrollmentsTable } = await import('@shared/schema');
      const { eq } = await import('drizzle-orm');
      
      const dbEnrollments = await db
        .select()
        .from(courseEnrollmentsTable)
        .where(eq(courseEnrollmentsTable.employeeId, employee.employeeId));
      
      console.log(`DIRECT DB QUERY - Found ${dbEnrollments.length} course enrollments in database for employee ${employee.employeeId}:`, 
        JSON.stringify(dbEnrollments));
    } catch (error) {
      console.error("Error in direct DB query:", error);
    }
    
    // Get webinar enrollments using the actual employee ID
    const webinarEnrollments = await storage.getEmployeeWebinarEnrollments(employee.employeeId);
    console.log(`Webinar enrollments for employee ${employee.employeeId}:`, JSON.stringify(webinarEnrollments));
    
    // Add related data for UI display and ensure proper type differentiation
    const enrichedCourseEnrollments = courseEnrollments.map((enrollment: CourseEnrollment) => ({
      ...enrollment,
      type: 'course', // Add a type marker to differentiate in the frontend
      employee,
      user: req.user
    }));
    
    const enrichedWebinarEnrollments = webinarEnrollments.map((enrollment: WebinarEnrollment) => ({
      ...enrollment,
      type: 'webinar', // Add a type marker to differentiate in the frontend
      employee,
      user: req.user
    }));
    
    console.log(`Retrieved ${courseEnrollments.length} course enrollments and ${webinarEnrollments.length} webinar enrollments for user ID ${userId}`);
    console.log("Combined enrollments response:", JSON.stringify([...enrichedCourseEnrollments, ...enrichedWebinarEnrollments]));
    
    // Combine and return both types of enrollments
    return res.json([...enrichedCourseEnrollments, ...enrichedWebinarEnrollments]);
  } catch (error) {
    console.error("Error getting user enrollments:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Course enrollment routes
router.post("/courses", async (req, res) => {
  try {
    if (!req.isAuthenticated() || !req.user?.id) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const userId = req.user.id;
    
    // Validate input
    const enrollmentData = insertCourseEnrollmentSchema.parse(req.body);
    
    // Create enrollment
    const enrollment = await storage.createCourseEnrollment(enrollmentData);
    
    return res.status(201).json(enrollment);
  } catch (error) {
    console.error("Error creating course enrollment:", error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid data", details: error.errors });
    }
    
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/courses/:courseId", async (req, res) => {
  try {
    if (!req.isAuthenticated() || !req.user?.id) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const userId = req.user.id;
    const courseId = parseInt(req.params.courseId);
    
    if (isNaN(courseId)) {
      return res.status(400).json({ error: "Invalid course ID" });
    }
    
    // Get enrollments
    const enrollments = await storage.getCourseEnrollments(courseId);
    
    return res.json(enrollments);
  } catch (error) {
    console.error("Error getting course enrollments:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/courses/employee/:employeeId", async (req, res) => {
  try {
    if (!req.isAuthenticated() || !req.user?.id) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const userId = req.user.id;
    const { employeeId } = req.params;
    
    // Get enrollments
    const enrollments = await storage.getEmployeeCourseEnrollments(employeeId);
    
    return res.json(enrollments);
  } catch (error) {
    console.error("Error getting employee course enrollments:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/courses/:id", async (req, res) => {
  try {
    if (!req.isAuthenticated() || !req.user?.id) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const userId = req.user.id;
    const enrollmentId = parseInt(req.params.id);
    
    if (isNaN(enrollmentId)) {
      return res.status(400).json({ error: "Invalid enrollment ID" });
    }
    
    // Get current enrollment state for comparison
    const currentEnrollment = await storage.getCourseEnrollmentById(enrollmentId);
    if (!currentEnrollment) {
      return res.status(404).json({ error: "Enrollment not found" });
    }
    
    // SECURITY: Verify user has permission to update this enrollment
    const employee = await storage.getEmployeeByUserId(userId);
    if (!employee || employee.employeeId !== currentEnrollment.employeeId) {
      // Check if user has admin/coach role that allows updating others' enrollments
      const userRole = req.user?.userType || 'learner';
      if (userRole !== 'admin' && userRole !== 'coach') {
        return res.status(403).json({ error: "Access denied. You can only update your own enrollments." });
      }
    }
    
    // Validate input with robust coercion
    const enrollmentData = z.object({
      status: z.string().optional(),
      progressPercentage: z.coerce.number().min(0).max(100).optional(),
      completedAt: z.coerce.date().nullable().optional(),
    }).parse(req.body);
    
    // Map progressPercentage to progress for database compatibility
    const dbEnrollmentData: any = {
      ...enrollmentData,
      progress: enrollmentData.progressPercentage, // Map to DB column name
    };
    delete dbEnrollmentData.progressPercentage; // Remove the mapped field
    
    // Update enrollment
    const updatedEnrollment = await storage.updateCourseEnrollment(enrollmentId, dbEnrollmentData);
    
    // ACTIVITY TRACKING: Check if course was just completed using final persisted state
    const wasCompleted = currentEnrollment.status === 'completed' || 
                        currentEnrollment.progress === 100 ||
                        currentEnrollment.completedAt !== null;
    
    const isNowCompleted = updatedEnrollment.status === 'completed' || 
                          updatedEnrollment.progress === 100 ||
                          updatedEnrollment.completedAt !== null;
    
    // Track course completion activity
    if (!wasCompleted && isNowCompleted) {
      try {
        // Get course details for activity metadata
        const course = await storage.getCourseById(currentEnrollment.courseId);
        
        // CRITICAL: Always resolve learner user ID from enrollment's employee ID
        const enrolledEmployee = await storage.getEmployeeById(currentEnrollment.employeeId);
        if (!enrolledEmployee || !enrolledEmployee.userId) {
          console.error(`[Activity Tracking] Cannot find user ID for employee ${currentEnrollment.employeeId}`);
          throw new Error("Cannot determine learner user ID for activity tracking");
        }
        
        const learnerUserId = enrolledEmployee.userId;
        
        const activityData = {
          userId: learnerUserId, // Attribute to actual learner, not requester
          activityType: 'course_completion',
          description: `Completed course: ${course?.title || 'Unknown Course'}`,
          metadata: {
            courseId: currentEnrollment.courseId,
            courseTitle: course?.title,
            enrollmentId: enrollmentId,
            finalProgress: updatedEnrollment.progress,
            completionStatus: updatedEnrollment.status,
            completedAt: updatedEnrollment.completedAt,
            duration: course?.duration,
            difficulty: course?.difficulty,
            category: course?.category,
            updatedBy: userId !== learnerUserId ? userId : undefined // Track who made the update if different from learner
          },
          duration: 0, // Course completion is an instant event
          sourceSystem: 'course_enrollment'
        };
        
        // Create activity record attributed to the actual learner
        const createdActivity = await storage.createUserActivity(activityData);
        
        // Queue for AI processing to map to development goals (for the learner)
        await storage.addToAIProcessingQueue(learnerUserId, createdActivity.id);
        
        console.log(`[Activity Tracking] Course completion activity created for learner ${learnerUserId}, course ${currentEnrollment.courseId}, updated by user ${userId}`);
        
      } catch (activityError) {
        // Don't fail the enrollment update if activity tracking fails
        console.error("[Activity Tracking] Error creating course completion activity:", activityError);
      }
    }
    
    return res.json(updatedEnrollment);
  } catch (error) {
    console.error("Error updating course enrollment:", error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid data", details: error.errors });
    }
    
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/courses/:id", async (req, res) => {
  try {
    if (!req.isAuthenticated() || !req.user?.id) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const userId = req.user.id;
    const enrollmentId = parseInt(req.params.id);
    
    if (isNaN(enrollmentId)) {
      return res.status(400).json({ error: "Invalid enrollment ID" });
    }
    
    // Delete enrollment
    await storage.deleteCourseEnrollment(enrollmentId);
    
    return res.status(204).end();
  } catch (error) {
    console.error("Error deleting course enrollment:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Webinar enrollment routes
router.post("/webinars", async (req, res) => {
  try {
    if (!req.isAuthenticated() || !req.user?.id) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const userId = req.user.id;
    
    // Validate input
    const enrollmentData = insertWebinarEnrollmentSchema.parse(req.body);
    
    // Create enrollment
    const enrollment = await storage.createWebinarEnrollment(enrollmentData);
    
    return res.status(201).json(enrollment);
  } catch (error) {
    console.error("Error creating webinar enrollment:", error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid data", details: error.errors });
    }
    
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/webinars/:webinarId", async (req, res) => {
  try {
    if (!req.isAuthenticated() || !req.user?.id) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const userId = req.user.id;
    const webinarId = parseInt(req.params.webinarId);
    
    if (isNaN(webinarId)) {
      return res.status(400).json({ error: "Invalid webinar ID" });
    }
    
    // Get enrollments
    const enrollments = await storage.getWebinarEnrollments(webinarId);
    
    return res.json(enrollments);
  } catch (error) {
    console.error("Error getting webinar enrollments:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/webinars/employee/:employeeId", async (req, res) => {
  try {
    if (!req.isAuthenticated() || !req.user?.id) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const userId = req.user.id;
    const { employeeId } = req.params;
    
    // Get enrollments
    const enrollments = await storage.getEmployeeWebinarEnrollments(employeeId);
    
    return res.json(enrollments);
  } catch (error) {
    console.error("Error getting employee webinar enrollments:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/webinars/:id", async (req, res) => {
  try {
    if (!req.isAuthenticated() || !req.user?.id) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const userId = req.user.id;
    const enrollmentId = parseInt(req.params.id);
    
    if (isNaN(enrollmentId)) {
      return res.status(400).json({ error: "Invalid enrollment ID" });
    }
    
    // Get current enrollment for comparison and authorization
    const currentEnrollment = await storage.getWebinarEnrollmentById(enrollmentId);
    if (!currentEnrollment) {
      return res.status(404).json({ error: "Webinar enrollment not found" });
    }
    
    // AUTHORIZATION: Check if user can update this enrollment
    const employee = await storage.getEmployeeByUserId(userId);
    const isOwnEnrollment = employee && employee.employeeId === currentEnrollment.employeeId;
    const isAdminOrCoach = req.user.userType === 'admin' || req.user.userType === 'coach';
    
    if (!isOwnEnrollment && !isAdminOrCoach) {
      return res.status(403).json({ error: "Access denied. You can only update your own enrollments." });
    }
    
    // Validate input
    const enrollmentData = z.object({
      status: z.string().optional(),
      attendanceStatus: z.string().optional(),
      feedbackProvided: z.boolean().optional(),
    }).parse(req.body);
    
    // Update enrollment
    const updatedEnrollment = await storage.updateWebinarEnrollment(enrollmentId, enrollmentData);
    
    // ACTIVITY TRACKING: Track webinar attendance status changes
    try {
      // Get the learner's user ID for proper attribution
      const employee = await storage.getEmployeeById(currentEnrollment.employeeId);
      if (!employee) {
        throw new Error(`Employee not found for employeeId: ${currentEnrollment.employeeId}`);
      }
      const learnerUserId = employee.userId;
      
      // Check if attendance status changed to 'attended' using persisted state
      const wasAttended = currentEnrollment.attendanceStatus === 'attended';
      const isNowAttended = updatedEnrollment.attendanceStatus === 'attended';
      
      if (!wasAttended && isNowAttended) {
        // Get webinar details for activity metadata
        const webinar = await storage.getWebinarById(currentEnrollment.webinarId);
        
        const activityData = {
          userId: learnerUserId,
          activityType: 'webinar_attend',
          description: `Attended webinar: ${webinar?.title || 'Unknown Webinar'}`,
          metadata: {
            webinarId: currentEnrollment.webinarId,
            webinarTitle: webinar?.title,
            enrollmentId: enrollmentId,
            attendanceStatus: updatedEnrollment.attendanceStatus,
            duration: webinar?.duration,
            scheduledDate: webinar?.scheduledAt,
            attendanceDate: new Date().toISOString(),
            feedbackProvided: updatedEnrollment.feedbackProvided || false,
            updatedBy: userId !== learnerUserId ? userId : undefined // Track if admin/coach updated
          },
          duration: webinar?.duration || 0,
          sourceSystem: 'webinar_enrollment'
        };
        
        // Create activity record
        const createdActivity = await storage.createUserActivity(activityData);
        
        // Queue for AI processing to map to development goals
        await storage.addToAIProcessingQueue(learnerUserId, createdActivity.id);
        
        console.log(`[Activity Tracking] Webinar attendance activity created for learner ${learnerUserId}, webinar ${currentEnrollment.webinarId}`);
      }
      
      // Check if status changed to 'completed' using persisted state
      const wasCompleted = currentEnrollment.status === 'completed';
      const isNowCompleted = updatedEnrollment.status === 'completed' || 
                            (updatedEnrollment.attendanceStatus === 'attended' && updatedEnrollment.feedbackProvided === true);
      
      if (!wasCompleted && isNowCompleted) {
        // Get webinar details for activity metadata
        const webinar = await storage.getWebinarById(currentEnrollment.webinarId);
        
        const activityData = {
          userId: learnerUserId,
          activityType: 'webinar_complete',
          description: `Completed webinar: ${webinar?.title || 'Unknown Webinar'}`,
          metadata: {
            webinarId: currentEnrollment.webinarId,
            webinarTitle: webinar?.title,
            enrollmentId: enrollmentId,
            completionStatus: 'completed',
            duration: webinar?.duration,
            scheduledDate: webinar?.scheduledAt,
            completionDate: new Date().toISOString(),
            attendanceStatus: updatedEnrollment.attendanceStatus,
            feedbackProvided: updatedEnrollment.feedbackProvided || false,
            completionMethod: updatedEnrollment.status === 'completed' ? 'status_updated' : 'attended_with_feedback',
            updatedBy: userId !== learnerUserId ? userId : undefined // Track if admin/coach updated
          },
          duration: webinar?.duration || 0,
          sourceSystem: 'webinar_enrollment'
        };
        
        // Create activity record
        const createdActivity = await storage.createUserActivity(activityData);
        
        // Queue for AI processing to map to development goals
        await storage.addToAIProcessingQueue(learnerUserId, createdActivity.id);
        
        console.log(`[Activity Tracking] Webinar completion activity created for learner ${learnerUserId}, webinar ${currentEnrollment.webinarId}`);

        // Update learning path component progress for webinar completion
        try {
          const { updateLearningPathComponentCompletion } = await import('./content-progress');
          await updateLearningPathComponentCompletion(
            'webinar',
            currentEnrollment.webinarId,
            learnerUserId,
            currentEnrollment.employeeId
          );
        } catch (lpError) {
          console.error('Error updating learning path progress for webinar:', lpError);
          // Don't fail the request if learning path update fails
        }
      }
      
    } catch (activityError) {
      // Don't fail the enrollment update if activity tracking fails
      console.error("[Activity Tracking] Error creating webinar activity:", activityError);
    }
    
    return res.json(updatedEnrollment);
  } catch (error) {
    console.error("Error updating webinar enrollment:", error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid data", details: error.errors });
    }
    
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/webinars/:id", async (req, res) => {
  try {
    if (!req.isAuthenticated() || !req.user?.id) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const userId = req.user.id;
    const enrollmentId = parseInt(req.params.id);
    
    if (isNaN(enrollmentId)) {
      return res.status(400).json({ error: "Invalid enrollment ID" });
    }
    
    // Delete enrollment
    await storage.deleteWebinarEnrollment(enrollmentId);
    
    return res.status(204).end();
  } catch (error) {
    console.error("Error deleting webinar enrollment:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;