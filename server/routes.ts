import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { documentsRouter } from "./routes/documents";
import { learningPathsRouter } from "./routes/learning-paths";
import { skillFrameworkRouter } from "./routes/skill-framework";
import skillAnalyticsRouter from "./routes/skill-analytics";
import express from "express";
import session from "express-session";
import { testS3Connection, testBucketPath } from "./utils/s3";
import fileUpload from "express-fileupload";
import { linkedInRouter } from "./routes/linkedin";

export function registerRoutes(app: Express): Server {
  // Configure file upload middleware first
  app.use(fileUpload({
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max file size
    useTempFiles: true,
    tempFileDir: '/tmp/',
    abortOnLimit: true,
    debug: true,
  }));

  // Then configure other middleware
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Initialize session middleware
  const sessionSettings: session.SessionOptions = {
    secret: process.env.REPL_ID || 'fallback-secret',
    resave: false,
    saveUninitialized: false,
    store: storage.sessionStore,
    cookie: {
      secure: app.get("env") === "production",
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  };

  if (app.get("env") === "production") {
    app.set("trust proxy", 1);
  }

  app.use(session(sessionSettings));

  // Setup authentication after session middleware
  setupAuth(app);

  // Mount routers
  app.use("/api/documents", documentsRouter);
  app.use("/api/learning-paths", learningPathsRouter);
  app.use("/api/skill-framework", skillFrameworkRouter);
  app.use("/api/skill-analytics", skillAnalyticsRouter);
  app.use("/api/linkedin", linkedInRouter);

  // Global error handling middleware - after all routes
  app.use((err: any, req: any, res: any, next: any) => {
    console.error('Global error handler:', err);
    if (!res.headersSent) {
      res.status(500).json({
        message: "Internal server error",
        error: err instanceof Error ? err.message : 'Unknown error'
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}