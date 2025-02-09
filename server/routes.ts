import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import {
  insertCourseSchema, insertLearningPathSchema, insertSkillSchema,
  insertAssessmentSchema, insertWebinarSchema, insertCoachingTopicSchema,
  insertCoachTopicSchema, insertCoachCohortSchema, insertCohortCoachSchema,
  insertEmployeeCohortSchema, learningPaths, learningPathAssignments,
  hrmsProfiles, courses, assessments, webinars, coachingTopics, skills, skillFramework, competencyAreas
} from "@shared/schema";
import { z } from "zod";
import { db, sql } from './db';
import { eq, inArray } from 'drizzle-orm';
import { testS3Connection } from './utils/s3';

export function registerRoutes(app: Express): Server {
  setupAuth(app);

  // Add this new route before the existing routes
  app.get("/api/test-s3-connection", async (_req, res) => {
    try {
      const result = await testS3Connection();
      if (result.success) {
        res.json({ status: 'success', message: result.message });
      } else {
        res.status(500).json({ status: 'error', message: result.message });
      }
    } catch (error) {
      console.error("Error testing S3 connection:", error);
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to test S3 connection'
      });
    }
  });

  // Update the employees endpoint to properly fetch all employee data
  app.get("/api/employees", async (_req, res) => {
    try {
      console.log("Fetching all employees...");
      const employees = await storage.getAllEmployees();

      if (!employees) {
        console.log("No employees found");
        return res.json([]);
      }

      console.log(`Found ${employees.length} employees`);
      res.json(employees);
    } catch (error) {
      console.error("Error fetching employees:", error);
      res.status(500).json({ message: "Failed to fetch employees" });
    }
  });

  // Update this endpoint to properly fetch employee profiles
  app.get("/api/employees/profiles", async (_req, res) => {
    try {
      console.log("Fetching employee profiles...");
      const profiles = await storage.getAllEmployeeProfiles();
      console.log("Fetched profiles:", profiles);
      res.json(profiles);
    } catch (error) {
      console.error("Error fetching employee profiles:", error);
      res.status(500).json({ message: "Failed to fetch employee profiles" });
    }
  });

  // Employee Management Routes
  app.get("/api/employees/:id", async (req, res) => {
    try {
      const employeeId = parseInt(req.params.id);
      const employee = await storage.getEmployee(employeeId);

      if (!employee) {
        return res.status(404).json({ message: "Employee not found" });
      }

      res.json(employee);
    } catch (error) {
      console.error("Error fetching employee:", error);
      res.status(500).json({ message: "Failed to fetch employee details" });
    }
  });

  // Courses
  app.get("/api/courses", async (_req, res) => {
    try {
      const courses = await storage.getAllCourses();
      res.json(courses);
    } catch (error) {
      console.error("Error fetching courses:", error);
      res.status(500).json({ message: "Failed to fetch courses" });
    }
  });

  app.post("/api/courses", async (req, res) => {
    try {
      console.log("Course creation request received:", req.body);
      console.log("User attempting creation:", req.user);

      if (!req.user?.isAdmin) {
        console.log("Non-admin user attempted course creation");
        return res.status(403).json({ message: "Only admins can create courses" });
      }

      // Add default values and validate
      const courseData = {
        ...req.body,
        skillIds: req.body.skillIds || [],
        prerequisites: {
          requiredSkills: [],
          requiredCourses: [],
          recommendedSkills: []
        },
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      console.log("Attempting to parse course data:", courseData);
      const parsed = insertCourseSchema.parse(courseData);
      console.log("Parsed course data:", parsed);

      const course = await storage.createCourse(parsed);
      console.log("Course created successfully:", course);

      res.status(201).json(course);
    } catch (error) {
      console.error("Detailed error in course creation:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid course data",
          errors: error.errors,
          details: "Validation failed for course creation"
        });
      }
      res.status(500).json({
        message: "Failed to create course",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Add single course route
  app.get("/api/courses/:id", async (req, res) => {
    try {
      const courseId = parseInt(req.params.id);
      if (isNaN(courseId)) {
        return res.status(400).json({ message: "Invalid course ID" });
      }

      console.log("Fetching course with ID:", courseId);
      const course = await storage.getCourse(courseId);
      if (!course) {
        console.log("Course not found for ID:", courseId);
        return res.status(404).json({ message: "Course not found" });
      }

      console.log("Successfully retrieved course:", course);
      res.json(course);
    } catch (error) {
      console.error("Error fetching course:", error);
      res.status(500).json({ message: "Failed to fetch course" });
    }
  });

  // Add course content endpoints
  app.get("/api/courses/:id/content", async (req, res) => {
    try {
      const courseId = parseInt(req.params.id);
      if (isNaN(courseId)) {
        return res.status(400).json({ message: "Invalid course ID" });
      }

      console.log("Fetching content for course:", courseId);
      const content = await storage.getCourseContent(courseId);
      console.log("Retrieved course content:", content);
      res.json(content);
    } catch (error) {
      console.error("Error fetching course content:", error);
      res.status(500).json({ message: "Failed to fetch course content" });
    }
  });

  // Learning Paths
  app.get("/api/learning-paths", async (_req, res) => {
    try {
      const paths = await storage.getAllLearningPaths();
      res.json(paths);
    } catch (error) {
      console.error("Error fetching learning paths:", error);
      res.status(500).json({ message: "Failed to fetch learning paths" });
    }
  });

  // Add single learning path route
  app.get("/api/learning-paths/:id", async (req, res) => {
    try {
      const pathId = parseInt(req.params.id);
      if (isNaN(pathId)) {
        console.error("Invalid learning path ID format:", req.params.id);
        return res.status(400).json({ message: "Invalid learning path ID" });
      }

      console.log("Fetching learning path with ID:", pathId);
      const path = await storage.getLearningPath(pathId);
      if (!path) {
        console.log("Learning path not found for ID:", pathId);
        return res.status(404).json({ message: "Learning path not found" });
      }

      console.log("Successfully retrieved learning path:", path);
      res.json(path);
    } catch (error) {
      console.error("Error fetching learning path:", error);
      res.status(500).json({ message: "Failed to fetch learning path" });
    }
  });

  // Update the create learning path route to handle the new schema
  app.post("/api/learning-paths", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({ message: "Only admins can create learning paths" });
      }

      console.log("Received learning path data:", req.body);

      // Add default values and validate
      const learningPathData = {
        ...req.body,
        status: 'draft',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        components: {
          sequence: (req.body.components?.sequence || []).map((component: any) => ({
            type: component.type,
            componentId: component.componentId,
            componentTitle: component.componentTitle || '',
            requiredForCompletion: component.requiredForCompletion || false,
            estimatedDuration: component.estimatedDuration || 60
          }))
        }
      };

      console.log("Attempting to parse learning path data:", learningPathData);
      const parsed = insertLearningPathSchema.parse(learningPathData);
      console.log("Parsed learning path data:", parsed);

      const path = await storage.createLearningPath(parsed);
      console.log("Learning path created successfully:", path);

      res.status(201).json(path);
    } catch (error) {
      console.error("Error creating learning path:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid learning path data",
          errors: error.errors,
          details: "Validation failed for learning path creation"
        });
      }
      res.status(500).json({
        message: "Failed to create learning path",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });


  // Update the learning paths assigned endpoint
  app.get("/api/learning-paths/assigned/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (!req.user || req.user.id !== userId) {
        return res.status(403).json({ message: "Unauthorized access to user assignments" });
      }

      // Get employee profile for the user
      const [employee] = await db
        .select()
        .from(hrmsProfiles)
        .where(eq(hrmsProfiles.userId, userId));

      if (!employee) {
        console.log(`No employee found for user ID: ${userId}`);
        return res.status(404).json({ message: "Employee not found" });
      }

      console.log(`Found employee: ${JSON.stringify(employee)}`);

      // Get both individual and cohort-based learning paths
      const [individualAssignments, cohortAssignments] = await Promise.all([
        storage.getLearningPathAssignments(employee.employeeId),
        storage.getCohortLearningPathAssignments(employee.employeeId)
      ]);

      // Merge and deduplicate learning paths
      const allPaths = [...individualAssignments, ...cohortAssignments];
      const uniquePaths = Array.from(new Map(allPaths.map(path => [path.id, path])).values());

      console.log(`Found ${uniquePaths.length} total learning paths`);

      // Get components for the learning paths
      const components = await storage.getUserLearningPathComponents(userId);

      res.json({
        learningPaths: uniquePaths,
        components
      });
    } catch (error) {
      console.error("Error fetching assigned learning paths:", error);
      res.status(500).json({ message: "Failed to fetch assigned learning paths" });
    }
  });

  app.post("/api/learning-paths/:pathId/assign/employee/:employeeId", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({ message: "Only admins can assign learning paths" });
      }

      const pathId = parseInt(req.params.pathId);
      const employeeId = req.params.employeeId;
      const { dueDate } = req.body;

      console.log("Assigning learning path", pathId, "to employee", employeeId, "with due date", dueDate);

      // Verify the learning path exists
      const path = await storage.getLearningPath(pathId);
      if (!path) {
        console.log("Learning path not found:", pathId);
        return res.status(404).json({ message: "Learning path not found" });
      }

      // Verify the employee exists
      const employee = await storage.getEmployeeByEmployeeId(employeeId);
      if (!employee) {
        console.log("Employee not found:", employeeId);
        return res.status(404).json({ message: "Employee not found" });
      }

      console.log("Found employee:", employee);

      // Create the assignment
      const assignment = await storage.assignLearningPathToEmployee({
        learningPathId: pathId,
        employeeId,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        status: 'in_progress',
        progress: 0,
        assignedAt: new Date()
      });

      console.log("Created learning path assignment:", assignment);

      // Create enrollments for courses
      if (path.components?.sequence) {
        const courseComponents = path.components.sequence.filter(c => c.type === 'course');
        console.log("Creating enrollments for courses:", courseComponents);

        for (const component of courseComponents) {
          if (employee.userId) {
            await storage.createEnrollment({
              userId: employee.userId,
              courseId: component.componentId,
              progress: 0,
              completed: false,
              createdAt: new Date(),
              lastAccessedAt: new Date(),
              assessmentResults: null
            });
          }
        }
      }

      res.status(201).json(assignment);
    } catch (error) {
      console.error("Error assigning learning path to employee:", error);
      res.status(500).json({
        message: "Failed to assign learning path",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.post("/api/learning-paths/:pathId/assign/cohort/:cohortId", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({ message: "Only admins can assign learning paths" });
      }

      const pathId = parseInt(req.params.pathId);
      const cohortId = parseInt(req.params.cohortId);
      const { dueDate } = req.body;

      console.log("Assigning learning path", pathId, "to cohort", cohortId, "with due date", dueDate);

      // Verify the learning path exists
      const path = await storage.getLearningPath(pathId);
      if (!path) {
        console.log("Learning path not found:", pathId);
        return res.status(404).json({ message: "Learning path not found" });
      }

      // Verify the cohort exists
      const cohort = await storage.getEmployeeCohort(cohortId);
      if (!cohort) {
        console.log("Cohort not found:", cohortId);
        return res.status(404).json({ message: "Cohort not found" });
      }

      console.log("Found cohort:", cohort);

      // Create the cohort assignment
      const assignment = await storage.assignLearningPathToCohort({
        learningPathId: pathId,
        cohortId,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        assignedAt: new Date()
      });

      console.log("Created cohort learning path assignment:", assignment);

      // If the cohort has employeeIds, create individual assignments for each employee
      if (cohort.employeeIds && cohort.employeeIds.length > 0) {
        console.log("Creating individual assignments for cohort members");

        const employees = await storage.getEmployeesByIds(cohort.employeeIds);
        for (const employee of employees) {
          await storage.assignLearningPathToEmployee({
            learningPathId: pathId,
            employeeId: employee.employeeId,
            dueDate: dueDate ? new Date(dueDate) : undefined,
            status: 'in_progress',
            progress: 0,
            assignedAt: new Date()
          });

          // Create course enrollments if the employee has a userId
          if (path.components?.sequence && employee.userId) {
            const courseComponents = path.components.sequence.filter(c => c.type === 'course');
            for (const component of courseComponents) {
              await storage.createEnrollment({
                userId: employee.userId,
                courseId: component.componentId,
                progress: 0,
                completed: false,
                createdAt: new Date(),
                lastAccessedAt: new Date(),
                assessmentResults: null
              });
            }
          }
        }
      }

      res.status(201).json(assignment);
    } catch (error) {
      console.error("Error assigning learning path to cohort:", error);
      res.status(500).json({
        message: "Failed to assign learning path to cohort",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Test storage endpoint
  app.get("/api/test-storage", async (_req, res) => {
    try {
      const testContent = "Test content " + new Date().toISOString();
      const fileName = "test.txt";

      // Test upload
      await storage.createCourseContent({
        courseId: 1,
        title: "Test Content",
        content: testContent,
        type: "text",
        order: 1
      });

      res.json({
        success: true,
        message: "Storage test successful",
        content: testContent
      });
    } catch (error) {
      console.error("Storage test error:", error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  // Add file serving endpoint
  app.get("/api/content/:fileKey", async (req, res) => {
    try {
      const { fileKey } = req.params;
      console.log("Fetching file with key:", fileKey);

      const file = await storage.getContentFile(fileKey);
      if (!file) {
        console.log("File not found:", fileKey);
        return res.status(404).json({ message: "File not found" });
      }

      res.setHeader('Content-Type', file.contentType);
      res.setHeader('Content-Disposition', `inline; filename="${file.filename}"`);
      res.send(file.data);
    } catch (error) {
      console.error("Error serving content file:", error);
      res.status(500).json({ message: "Failed to serve content file" });
    }
  });

  // Skills
  app.get("/api/skills", async (_req, res) => {
    try {
      const skills = await storage.getAllSkills();
      res.json(skills);
    } catch (error) {
      console.error("Error fetching skills:", error);
      res.status(500).json({ message: "Failed to fetch skills" });
    }
  });

  app.post("/api/skills", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({ message: "Only admins can create skills" });
      }

      const parsed = insertSkillSchema.parse({
        ...req.body,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const skill = await storage.createSkill(parsed);
      res.status(201).json(skill);
    } catch (error) {
      console.error("Error creating skill:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid skill data",
          errors: error.errors
        });
      }
      res.status(500).json({ message: "Failed to create skill" });
    }
  });

  // Enrollments
  app.post("/api/courses/:courseId/enroll", async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const courseId = parseInt(req.params.courseId);
      const course = await storage.getCourse(courseId);
      if (!course) {
        return res.status(404).json({ message: "Course not found" });
      }

      const existing = await storage.getEnrollment(req.user.id, courseId);
      if (existing) {
        return res.status(400).json({ message: "Already enrolled in this course" });
      }

      const enrollment = await storage.createEnrollment({
        userId: req.user.id,
        courseId,
        completed: false,
        progress: 0,
        assessmentResults: null,
        createdAt: new Date(),
      });

      res.status(201).json(enrollment);
    } catch (error) {
      console.error("Error enrolling in course:", error);
      res.status(500).json({ message: "Failed to enroll in course" });
    }
  });

  app.get("/api/enrollments", async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }
      const enrollments = await storage.getUserEnrollments(req.user.id);
      res.json(enrollments);
    } catch (error) {
      console.error("Error fetching enrollments:", error);
      res.status(500).json({ message: "Failed to fetch enrollments" });
    }
  });

  app.patch("/api/enrollments/:id", async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const id = parseInt(req.params.id);
      const enrollment = await storage.updateEnrollment(id, {
        ...req.body,
        updatedAt: new Date(),
      });
      res.json(enrollment);
    } catch (error) {
      console.error("Error updating enrollment:", error);
      res.status(500).json({ message: "Failed to update enrollment" });
    }
  });

  // Assessments
  app.get("/api/assessments", async (_req, res) => {
    try {
      const assessments = await storage.getAllAssessments();
      res.json(assessments);
    } catch (error) {
      console.error("Error fetching assessments:", error);
      res.status(500).json({ message: "Failed to fetch assessments" });
    }
  });

  app.post("/api/assessments", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({ message: "Only admins can create assessments" });
      }

      const parsed = insertAssessmentSchema.parse({
        ...req.body,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const assessment = await storage.createAssessment(parsed);
      res.status(201).json(assessment);
    } catch (error) {
      console.error("Error creating assessment:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid assessment data",
          errors: error.errors
        });
      }
      res.status(500).json({ message: "Failed to create assessment" });
    }
  });

  // Webinars
  app.get("/api/webinars", async (_req, res) => {
    try {
      const webinars = await storage.getAllWebinars();
      res.json(webinars);
    } catch (error) {
      console.error("Error fetching webinars:", error);
      res.status(500).json({ message: "Failed to fetch webinars" });
    }
  });

  app.get("/api/webinars/upcoming", async (_req, res) => {
    try {
      const webinars = await storage.getUpcomingWebinars();
      res.json(webinars);
    } catch (error) {
      console.error("Error fetching upcoming webinars:", error);
      res.status(500).json({ message: "Failed to fetch upcoming webinars" });
    }
  });

  app.post("/api/webinars", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({ message: "Only admins can create webinars" });
      }

      // Parse the date string into a Date object
      const webinarData = {
        ...req.body,
        scheduledAt: new Date(req.body.scheduledAt),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const parsed = insertWebinarSchema.parse(webinarData);
      const webinar = await storage.createWebinar(parsed);
      res.status(201).json(webinar);
    } catch (error) {
      console.error("Error creating webinar:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid webinar data",
          errors: error.errors
        });
      }
      res.status(500).json({ message: "Failed to create webinar" });
    }
  });

  // Add single webinar route
  app.get("/api/webinars/:id", async (req, res) => {
    try {
      const webinarId = parseInt(req.params.id);
      if (isNaN(webinarId)) {
        return res.status(400).json({ message: "Invalid webinar ID" });
      }

      console.log("Fetching webinar with ID:", webinarId);
      const webinar = await storage.getWebinar(webinarId);
      if (!webinar) {
        console.log("Webinar not found for ID:", webinarId);
        return res.status(404).json({ message: "Webinar not found" });
      }

      console.log("Successfully retrieved webinar:", webinar);
      res.json(webinar);
    } catch (error) {
      console.error("Error fetching webinar:", error);
      res.status(500).json({ message: "Failed to fetch webinar" });
    }
  });

  // Coaching Topics
  app.get("/api/coaching-topics", async (_req, res) => {
    try {
      const topics = await storage.getAllCoachingTopics();
      res.json(topics);
    } catch (error) {
      console.error("Error fetching coaching topics:", error);
      res.status(500).json({ message: "Failed to fetch coaching topics" });
    }
  });

  app.post("/api/coaching-topics", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({ message: "Only admins can create coaching topics" });
      }

      const parsed = insertCoachingTopicSchema.parse({
        ...req.body,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const topic = await storage.createCoachingTopic(parsed);
      res.status(201).json(topic);
    } catch (error) {
      console.error("Error creating coaching topic:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid coaching topic data",
          errors: error.errors
        });
      }
      res.status(500).json({ message: "Failed to create coaching topic" });
    }
  });

  // Coach-Topic Assignment
  app.post("/api/coaches/:coachId/topics", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({ message: "Only admins can assign topics to coaches" });
      }

      const coachId = parseInt(req.params.coachId);
      const parsed = insertCoachTopicSchema.parse({
        ...req.body,
        coachId,
        createdAt: new Date(),
      });

      const assignment = await storage.assignTopicToCoach(parsed);
      res.status(201).json(assignment);
    } catch (error) {
      console.error("Error assigning topic to coach:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid coach-topic assignment data",
          errors: error.errors
        });
      }
      res.status(500).json({ message: "Failed to assign topic to coach" });
    }
  });

  app.get("/api/coaches/:coachId/topics", async (req, res) => {
    try {
      const coachId = parseInt(req.params.coachId);
      const topics = await storage.getCoachTopics(coachId);
      res.json(topics);
    } catch (error) {
      console.error("Error fetching coach topics:", error);
      res.status(500).json({ message: "Failed to fetch coach topics" });
    }
  });

  // Coach Management
  app.post("/api/coaches", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({ message: "Only admins can create coaches" });
      }

      console.log("Coach creation request received:", req.body);
      console.log("User attempting creation:", req.user);

      const coach = await storage.createCoach({
        ...req.body,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      console.log("Coach created successfully:", coach);
      res.status(201).json(coach);
    } catch (error) {
      console.error("Error creating coach:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid coach data",
          errors: error.errors,
        });
      }
      res.status(500).json({ message: "Failed to create coach" });
    }
  });

  app.get("/api/coaches", async (_req, res) => {
    try {
      const coaches = await storage.getAllCoaches();
      res.json(coaches);
    } catch (error) {
      console.error("Error fetching coaches:", error);
      res.status(500).json({ message: "Failed to fetch coaches" });
    }
  });

  // Add single coach route
  app.get("/api/coaches/:id", async (req, res) => {
    try {
      const coachId = parseInt(req.params.id);
      if (isNaN(coachId)) {
        return res.status(400).json({ message: "Invalid coach ID" });
      }

      console.log("Fetching coach with ID:", coachId);
      const coach = await storage.getCoach(coachId);
      if (!coach) {
        console.log("Coach not found for ID:", coachId);
        return res.status(404).json({ message: "Coach not found" });
      }

      console.log("Successfully retrieved coach:", coach);
      res.json(coach);
    } catch (error) {
      console.error("Error fetching coach:", error);
      res.status(500).json({ message: "Failed to fetch coach" });
    }
  });


  // Coach Cohorts
  app.get("/api/coach-cohorts", async (_req, res) => {
    try {
      const cohorts = await storage.getAllCoachCohorts();
      res.json(cohorts);
    } catch (error) {
      console.error("Error fetching coach cohorts:", error);
      res.status(500).json({ message: "Failed to fetch coach cohorts" });
    }
  });

  app.post("/api/coach-cohorts", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({ message: "Only admins can create coach cohorts" });
      }

      const cohortData = {
        name: req.body.name,
        description: req.body.description,
        competencyAreas: req.body.competencyAreas || [],
        locationPreference: req.body.locationPreference,
        costRange: req.body.costRange || null,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      console.log("Attemptingto parse cohort data:", cohortData);
      const parsed = insertCoachCohortSchema.parse(cohortData);
      console.log("Parsed cohort data:", parsed);

      const cohort = await storage.createCoachCohort(parsed);
      console.log("Cohort created successfully:", cohort);

      res.status(201).json(cohort);
    } catch (error) {
      console.error("Error creating coach cohort:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid coach cohort data",
          errors: error.errors,
          details: "Validation failed for cohort creation"
        });
      }
      res.status(500).json({ message: "Failed to create coach cohort" });
    }
  });

  app.post("/api/coach-cohorts/:cohortId/coaches", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({ message: "Only admins can assign coaches to cohorts" });
      }

      const cohortId = parseInt(req.params.cohortId);
      const { coachId } = req.body;

      if (isNaN(cohortId) || isNaN(coachId)) {
        return res.status(400).json({
          message: "Invalid ID format",
          details: "Both cohort ID and coach ID must be valid numbers"
        });
      }

      // Verify the cohort exists
      const cohort = await storage.getCoachCohort(cohortId);
      if (!cohort) {
        return res.status(404).json({ message: "Cohort not found" });
      }

      // Verify the coach exists
      const coach = await storage.getCoach(coachId);
      if (!coach) {
        return res.status.json({ message: "Coach not found"});
      }

      const assignment = await storage.assignCoachToCohort({
        cohortId,
        coachId,
        createdAt: new Date(),
      });

      res.status(201).json(assignment);
    } catch (error) {
      console.error("Error in coach assignment:", error);
      if (error instanceof Error && error.message === "Coach is already assigned to this cohort") {
        return res.status(400).json({ message: error.message });
      }
      res.status(500).json({ message: "Failed to assign coach to cohort" });
    }
  });

  // Get cohort details with assigned coaches
  app.get("/api/coach-cohorts/:id/coaches", async (req, res) => {
    try {
      const cohortId = parseInt(req.params.id);

      if (isNaN(cohortId)) {
        return res.status(400).json({
          message: "Invalid cohort ID format",
          details: "Cohort ID must be a valid number"
        });
      }

      const assignedCoaches = await storage.getCohortCoaches(cohortId);
      res.json(assignedCoaches);
    } catch (error) {
      console.error("Error fetching cohort coaches:", error);
      res.status(500).json({ message: "Failed to fetch cohort coaches" });
    }
  });

  app.get("/api/coach-cohorts/:id", async (req, res) => {
    try {
      const cohortId = parseInt(req.params.id);

      if (isNaN(cohortId)) {
        return res.status(400).json({
          message: "Invalid cohort ID format",
          details: "Cohort ID must be a valid number"
        });
      }

      const cohortWithCoaches = await storage.getCohortWithCoaches(cohortId);
      res.json(cohortWithCoaches);
    } catch (error) {
      console.error("Error fetching cohort details:", error);
      if (error instanceof Error && error.message === "Cohort not found") {
        return res.status(404).json({ message: "Cohort not found" });
      }
      res.status(500).json({ message: "Failed to fetch cohort details" });
    }
  });

  app.get("/api/coach-cohorts/:id/with-coaches", async (req, res) => {
    try {
      const cohortId = parseInt(req.params.id);
      console.log("Received request for cohort details with ID:", cohortId);

      if (isNaN(cohortId)) {
        console.error("Invalid cohort ID format:", req.params.id);
        return res.status(400).json({
          message: "Invalid cohort ID format",
          details: "Cohort ID must be a valid number"
        });
      }

      console.log("Fetching cohort with coaches for ID:", cohortId);
      const cohortWithCoaches = await storage.getCohortWithCoaches(cohortId);
      console.log("Successfully retrieved cohort with coaches:", cohortWithCoaches);

      res.json(cohortWithCoaches);
    } catch (error) {
      console.error("Error in /api/coach-cohorts/:id/with-coaches:", error);
      if (error instanceof Error && error.message === "Cohort not found") {
        return res.status(404).json({ message: "Cohort not found" });
      }
      res.status(500).json({
        message: "Failed to fetch cohort details",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Employee Cohorts
  app.get("/api/employee-cohorts", async (_req, res) => {
    try {
      const cohorts = await storage.getAllEmployeeCohorts();
      res.json(cohorts);
    } catch (error) {
      console.error("Error fetching employee cohorts:", error);
      res.status(500).json({ message: "Failed to fetch employee cohorts" });
    }
  });

  app.post("/api/employee-cohorts", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({ message: "Only admins can create employee cohorts" });
      }

      const cohortData = {
        name: req.body.name,
        description: req.body.description,
        locationPreference: req.body.locationPreference,
        employeeIds: req.body.employeeIds || [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      console.log("Attempting to parse cohort data:", cohortData);
      const parsed = insertEmployeeCohortSchema.parse(cohortData);
      console.log("Parsed cohort data:", parsed);

      const cohort = await storage.createEmployeeCohort(parsed);
      console.log("Cohort created successfully:", cohort);

      res.status(201).json(cohort);
    } catch (error) {
      console.error("Error creating employee cohort:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid employee cohort data",
          errors: error.errors,
          details: "Validation failed for cohort creation"
        });
      }
      res.status(500).json({ message: "Failed to create employee cohort" });
    }
  });

  app.get("/api/employee-cohorts/:id", async (req, res) => {
    try {
      const cohortId = parseInt(req.params.id);
      if (isNaN(cohortId)) {
        return res.status(400).json({
          message: "Invalid cohort ID format",
          details: "Cohort ID must be a valid number"
        });
      }

      console.log("Fetching employee cohort with ID:", cohortId);
      const cohort = await storage.getEmployeeCohort(cohortId);
      if (!cohort) {
        return res.status(404).json({ message: "Employee cohort not found" });
      }

      // Get all employees in this cohort
      const employees = await storage.getAllEmployees();
      const cohortEmployees = employees.filter(emp =>
        cohort.employeeIds?.includes(emp.id)
      );

      console.log(`Found ${cohortEmployees.length} employees in cohort`);
      res.json({
        ...cohort,
        employees: cohortEmployees
      });
    } catch (error) {
      console.error("Error fetching employee cohort details:", error);
      res.status(500).json({ message: "Failed to fetch employee cohort details" });
    }
  });

  app.patch("/api/coach-cohorts/:id", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({ message: "Only admins can update cohorts" });
      }

      const cohortId = parseInt(req.params.id);
      if (isNaN(cohortId)) {
        return res.status(400).json({
          message: "Invalid cohort ID format",
          details: "Cohort ID must be a valid number"
        });
      }

      // Add default values and validate
      const cohortData = {
        ...req.body,
        competencyAreas: req.body.competencyAreas || [],
        isActive: true,
        updatedAt: new Date()
      };

      const parsed = insertCoachCohortSchema.parse(cohortData);
      const cohort = await storage.updateCoachCohort(cohortId, parsed);

      res.json(cohort);
    } catch (error) {
      console.error("Error updating cohort:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid cohort data",
          errors: error.errors,
          details: "Validation failed for cohort update"
        });
      }
      res.status(500).json({ message: "Failed to update cohort" });
    }
  });

  // Update the coaching sessions endpoint to work with cohorts
  app.get("/api/coaching-sessions", async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }
      let sessions;
      if (req.user.isAdmin) {
        sessions = await storage.getAllCoachingSessions();
      } else {
        sessions = await storage.getUserCoachingSessions(req.user.id);
      }
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching coaching sessions:", error);
      res.status(500).json({ message: "Failed to fetch coaching sessions" });
    }
  });

  app.get("/api/employee-profile/:id", async (req, res) => {
    try {
      const employeeId = parseInt(req.params.id);
      const employee = await storage.getEmployee(employeeId);

      if (!employee) {
        return res.status(404).json({ message: "Employee not found" });
      }

      res.json(employee);
    } catch (error) {
      console.error("Error fetching employee:", error);
      res.status(500).json({ message: "Failed to fetch employee details" });
    }
  });

  app.patch("/api/employee-profile/update", async (req, res) => {
    try {
      if (!req.user?.id) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const employee = await storage.getEmployee(req.user.id);
      if (!employee?.tmsProfile) {
        return res.status(404).json({ message: "Employee profile not found" });
      }

      const updatedProfile = await storage.updateTmsProfile(employee.tmsProfile.id, {
        ...req.body,
        updatedAt: new Date(),
      });

      res.json(updatedProfile);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Add the user profile endpoint before the http server creation
  app.get("/api/users/:id/profile", async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const userId = parseInt(req.params.id);
      const profile = await storage.getUserProfile(userId);

      if (!profile) {
        return res.status(404).json({ message: "Profile not found" });
      }

      res.json(profile);
    } catch (error) {
      console.error("Error fetching user profile:", error);
      res.status(500).json({ message: "Failed to fetch user profile" });
    }
  });

  app.get("/api/users/:userId/learning-path-components", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (!req.user || req.user.id !== userId) {
        return res.status(403).json({ message: "Unauthorized access to user assignments" });
      }

      console.log("Getting learning path components for user:", userId);

      // Get employee profile for the user
      const [employee] = await db
        .select()
        .from(hrmsProfiles)
        .where(eq(hrmsProfiles.userId, userId));

      if (!employee) {
        console.log(`No employee found for user ID: ${userId}`);
        return res.status(404).json({ message: "Employee not found" });
      }

      console.log(`Found employee: ${JSON.stringify(employee)}`);

      // Get learning path assignments for the employee
      const assignments = await db
        .select()
        .from(learningPathAssignments)
        .where(eq(learningPathAssignments.employeeId, employee.employeeId));

      console.log(`Found ${assignments.length} learning path assignments`);

      // Get all learning paths for these assignments
      const pathIds = assignments.map(a => a.learningPathId);
      const paths = await db
        .select()
        .from(learningPaths)
        .where(inArray(learningPaths.id, pathIds));

      console.log("Found learning paths:", paths);

      // Extract unique component IDs from all paths
      const componentIds = {
        courses: new Set<number>(),
        assessments: new Set<number>(),
        webinars: new Set<number>(),
        coachingTopics: new Set<number>()
      };

      // Process each path's components
      for (const path of paths) {
        if (path.components?.sequence) {
          console.log(`Processing components for path ${path.id}:`, path.components.sequence);
          for (const component of path.components.sequence) {
            // Handle both componentId and itemId
            const componentId = component.componentId || component.itemId;
            if (componentId) {
              console.log(`Processing component: type=${component.type}, id=${componentId}`);
              switch (component.type) {
                case 'course':
                  componentIds.courses.add(componentId);
                  break;
                case 'assessment':
                  componentIds.assessments.add(componentId);
                  break;
                case 'webinar':
                  componentIds.webinars.add(componentId);
                  break;
                case 'coaching_topic':
                case 'coaching_cohort':
                  componentIds.coachingTopics.add(componentId);
                  break;
              }
            }
          }
        }
      }

      console.log("Component IDs extracted:", {
        courses: Array.from(componentIds.courses),
        assessments: Array.from(componentIds.assessments),
        webinars: Array.from(componentIds.webinars),
        coachingTopics: Array.from(componentIds.coachingTopics)
      });

      // Fetch the actual components
      const [coursesData, assessmentsData, webinarsData, coachingTopicsData] = await Promise.all([
        componentIds.courses.size > 0
          ? db.select().from(courses).where(inArray(courses.id, Array.from(componentIds.courses)))
          : Promise.resolve([]),
        componentIds.assessments.size > 0
          ? db.select().from(assessments).where(inArray(assessments.id, Array.from(componentIds.assessments)))
          : Promise.resolve([]),
        componentIds.webinars.size > 0
          ? db.select().from(webinars).where(inArray(webinars.id, Array.from(componentIds.webinars)))
          : Promise.resolve([]),
        componentIds.coachingTopics.size > 0
          ? db.select().from(coachingTopics).where(inArray(coachingTopics.id, Array.from(componentIds.coachingTopics)))
          : Promise.resolve([])
      ]);

      console.log("Retrieved components:", {
        courses: coursesData.length,
        assessments: assessmentsData.length,
        webinars: webinarsData.length,
        coachingTopics: coachingTopicsData.length
      });

      res.json({
        courses: coursesData,
        assessments: assessmentsData,
        webinars: webinarsData,
        coachingTopics: coachingTopicsData
      });
    } catch (error) {
      console.error("Error fetching learning path components:", error);
      res.status(500).json({ message: "Failed to fetch learning path components" });
    }
  });

  // Add single assessment route
  app.get("/api/assessments/:id", async (req, res) => {
    try {
      const assessmentId = parseInt(req.params.id);
      if (isNaN(assessmentId)) {
        return res.status(400).json({ message: "Invalid assessment ID" });
      }

      console.log("Fetching assessment with ID:", assessmentId);
      const assessment = await storage.getAssessment(assessmentId);
      if (!assessment) {
        console.log("Assessment not found for ID:", assessmentId);
        return res.status(404).json({ message: "Assessment not found" });
      }

      console.log("Successfully retrieved assessment:", assessment);
      res.json(assessment);
    } catch (error) {
      console.error("Error fetching assessment:", error);
      res.status(500).json({ message: "Failed to fetch assessment" });
    }
  });

  // Add file upload endpoint
  app.post("/api/upload", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({ message: "Only admins can upload content" });
      }

      if (!req.files || !req.files.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const file = req.files.file;
      const fileKey = await storage.saveContentFile({
        filename: file.name,
        contentType: file.mimetype,
        data: file.data
      });

      res.json({ fileKey });
    } catch (error) {
      console.error("Error uploading file:", error);
      res.status(500).json({ message: "Failed to upload file" });
    }
  });

  // Update the analytics endpoint
  app.get("/api/analytics/skill-coverage", async (_req, res) => {
    try {
      // Get all skills and their frameworks
      const allSkills = await db
        .select({
          id: skills.id,
          name: skills.name,
          definition: skills.definition,
          competencyArea: competencyAreas.name,
        })
        .from(skills)
        .leftJoin(skillFramework, eq(skillFramework.skillId, skills.id))
        .leftJoin(competencyAreas, eq(skillFramework.competencyAreaId, competencyAreas.id));

      console.log("Fetched skills:", allSkills.length);

      // Get employee skill assignments from tms_profiles
      const skillAssignments = await db.execute(sql`
        WITH parsed_skills AS (
          SELECT
            h.employee_id,
            jsonb_array_elements(tp.skills::jsonb) as skill_info
          FROM hrms_profiles h
          JOIN tms_profiles tp ON h.employee_id = tp.hrms_employee_id
          WHERE tp.skills IS NOT NULL
        )
        SELECT
          s.id as skill_id,
          COUNT(DISTINCT ps.employee_id) as employee_count
        FROM skills s
        LEFT JOIN parsed_skills ps ON
          (ps.skill_info->>'skillId')::integer = s.id
        GROUP BY s.id
      `);

      // Create a map of skill coverage
      const skillCoverageMap = new Map(
        allSkills.map(skill => [skill.id, {
          skillId: skill.id,
          name: skill.name,
          definition: skill.definition,
          competencyArea: skill.competencyArea || 'General',
          peopleCount: 0
        }])
      );

      // Update the coverage counts
      skillAssignments.rows.forEach(row => {
        const coverage = skillCoverageMap.get(row.skill_id);
        if (coverage) {
          coverage.peopleCount = parseInt(row.employee_count) || 0;
        }
      });

      // Convert to array and calculate status
      const skillCoverage = Array.from(skillCoverageMap.values()).map(coverage => {
        let status: 'critical' | 'limited' | 'covered';

        if (coverage.peopleCount === 0) {
          status = 'critical';
        } else if (coverage.peopleCount < 3) {
          status = 'limited';
        } else {
          status = 'covered';
        }

        return {
          skillId: coverage.skillId,
          name: coverage.name,
          definition: coverage.definition,
          peopleCount: coverage.peopleCount,
          status,
          category: coverage.competencyArea
        };
      });

      // Calculate summary statistics
      const result = {
        criticalGaps: skillCoverage.filter(s => s.status === 'critical').length,
        limitedCoverage: skillCoverage.filter(s => s.status === 'limited').length,
        wellCovered: skillCoverage.filter(s => s.status === 'covered').length,
        totalSkills: skillCoverage.length,
        details: skillCoverage.sort((a, b) => a.category.localeCompare(b.category))
      };

      console.log("Skill coverage summary:", {
        criticalGaps: result.criticalGaps,
        limitedCoverage: result.limitedCoverage,
        wellCovered: result.wellCovered,
        totalSkills: result.totalSkills
      });

      res.json(result);
    } catch (error) {
      console.error("Error analyzing skill coverage:", error);
      res.status(500).json({
        message: "Failed to analyze skill coverage",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}