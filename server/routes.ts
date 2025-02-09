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