import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { insertCourseSchema, insertLearningPathSchema, insertSkillSchema } from "@shared/schema";

export function registerRoutes(app: Express): Server {
  setupAuth(app);

  // Courses
  app.get("/api/courses", async (_req, res) => {
    const courses = await storage.getAllCourses();
    res.json(courses);
  });

  app.post("/api/courses", async (req, res) => {
    if (!req.user?.isAdmin) return res.sendStatus(403);
    const parsed = insertCourseSchema.parse(req.body);
    const course = await storage.createCourse(parsed);
    res.status(201).json(course);
  });

  // Learning Paths
  app.get("/api/learning-paths", async (_req, res) => {
    const paths = await storage.getAllLearningPaths();
    res.json(paths);
  });

  app.post("/api/learning-paths", async (req, res) => {
    if (!req.user?.isAdmin) return res.sendStatus(403);
    const parsed = insertLearningPathSchema.parse(req.body);
    const path = await storage.createLearningPath(parsed);
    res.status(201).json(path);
  });

  // Skills
  app.get("/api/skills", async (_req, res) => {
    const skills = await storage.getAllSkills();
    res.json(skills);
  });

  app.post("/api/skills", async (req, res) => {
    if (!req.user?.isAdmin) return res.sendStatus(403);
    const parsed = insertSkillSchema.parse(req.body);
    const skill = await storage.createSkill(parsed);
    res.status(201).json(skill);
  });

  // Enrollments
  app.post("/api/courses/:courseId/enroll", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    
    const courseId = parseInt(req.params.courseId);
    const course = await storage.getCourse(courseId);
    if (!course) return res.status(404).send("Course not found");

    const existing = await storage.getEnrollment(req.user.id, courseId);
    if (existing) return res.status(400).send("Already enrolled");

    const enrollment = await storage.createEnrollment({
      userId: req.user.id,
      courseId,
      completed: false,
      progress: 0,
      assessment_results: null,
    });

    res.status(201).json(enrollment);
  });

  app.get("/api/enrollments", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    const enrollments = await storage.getUserEnrollments(req.user.id);
    res.json(enrollments);
  });

  app.patch("/api/enrollments/:id", async (req, res) => {
    if (!req.user) return res.sendStatus(401);
    
    const id = parseInt(req.params.id);
    const enrollment = await storage.updateEnrollment(id, req.body);
    res.json(enrollment);
  });

  const httpServer = createServer(app);
  return httpServer;
}
