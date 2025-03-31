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
    
    // Validate input
    const enrollmentData = z.object({
      status: z.string().optional(),
      progressPercentage: z.number().min(0).max(100).optional(),
      completedAt: z.date().optional().nullable(),
    }).parse(req.body);
    
    // Update enrollment
    const enrollment = await storage.updateCourseEnrollment(enrollmentId, enrollmentData);
    
    return res.json(enrollment);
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
    
    // Validate input
    const enrollmentData = z.object({
      status: z.string().optional(),
      attendanceStatus: z.string().optional(),
      feedbackProvided: z.boolean().optional(),
    }).parse(req.body);
    
    // Update enrollment
    const enrollment = await storage.updateWebinarEnrollment(enrollmentId, enrollmentData);
    
    return res.json(enrollment);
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