import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { insertCourseSchema, insertLearningPathSchema, insertSkillSchema } from "@shared/schema";
import { z } from "zod";

export function registerRoutes(app: Express): Server {
  setupAuth(app);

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
      if (!req.user?.isAdmin) {
        return res.status(403).json({ message: "Only admins can create courses" });
      }

      const parsed = insertCourseSchema.parse({
        ...req.body,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const course = await storage.createCourse(parsed);
      res.status(201).json(course);
    } catch (error) {
      console.error("Error creating course:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Invalid course data", 
          errors: error.errors 
        });
      }
      res.status(500).json({ message: "Failed to create course" });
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

  app.post("/api/learning-paths", async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({ message: "Only admins can create learning paths" });
      }

      const parsed = insertLearningPathSchema.parse({
        ...req.body,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const path = await storage.createLearningPath(parsed);
      res.status(201).json(path);
    } catch (error) {
      console.error("Error creating learning path:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Invalid learning path data", 
          errors: error.errors 
        });
      }
      res.status(500).json({ message: "Failed to create learning path" });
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

  const httpServer = createServer(app);
  return httpServer;
}