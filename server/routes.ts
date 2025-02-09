import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { documentsRouter } from "./routes/documents";
import express from "express";
import { testS3Connection } from "./utils/s3";

export function registerRoutes(app: Express): Server {
  // Initialize basic middleware
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Setup authentication - this needs to happen before mounting other routes
  setupAuth(app);

  // Mount the documents router after auth setup
  app.use("/api/documents", documentsRouter);

  // Add profile endpoint
  app.get("/api/users/:userId/profile", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (!req.user || req.user.id !== userId) {
        return res.status(403).json({ message: "Unauthorized access to profile" });
      }

      const [hrmsProfile, tmsProfile] = await Promise.all([
        storage.getHrmsProfile(userId),
        storage.getTmsProfile(userId)
      ]);

      if (!hrmsProfile && !tmsProfile) {
        return res.status(404).json({ message: "Profile not found" });
      }

      res.json({
        hrms: hrmsProfile || { employeeId: null },
        tms: tmsProfile || { skills: [], certifications: [] }
      });
    } catch (error) {
      console.error("Error fetching user profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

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

  const httpServer = createServer(app);
  return httpServer;
}