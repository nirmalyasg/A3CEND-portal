import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { storage } from "./storage";
import { skillFrameworkRouter } from "./routes/skill-framework";
import { skillFrameworkCoreRouter } from "./routes/skill-framework-core";
import { apiV1Router } from "./routes/api-v1";
import skillAnalyticsRouter from "./routes/skill-analytics";
import { documentsRouter } from "./routes/documents";
import roleRouter from "./routes/role-routes";
import sessionRouter from "./routes/session";
import session from "express-session";
import { setupAuth } from "./auth";
import * as elearningRoutes from "./routes/elearning";
import { calendarRouter } from "./routes/calendar";
import emailTestRouter from "./routes/email-test";

import { registerCourseContentRoutes } from "./routes/course-content";
import { Router } from "express";
import fileUpload from "express-fileupload";
import { debugAssessmentImprovedRouter } from "./routes/debug-assessment-improved";
import standaloneUploadRouter from "./routes/standalone-upload";
import { coachProfileImageRouter } from "./routes/coach-profile-image";
import { calendarTestRouter } from "./routes/calendar-test-endpoints";
import assessment360DebugRouter from "./routes/assessment-360-debug";
import { scheduledCronJobs } from "./services/cron-scheduler";
import { avatarSimulator } from "./routes/avatar-simulator";
import { requireAdmin } from "./middleware/auth"
import googleMSCalendarRouter from './routes/calendar-auth'
import migrateCoachAvailabilityRouter from "./routes/migrate-coach-availability";
import { registerNoteTemplateRoutes } from "./routes/note-templates";
import coachingCompanyManagementRouter from "./routes/coaching-company-management";
import currencyPreferencesRouter from "./routes/currency-preferences";
import contentProgressRouter from "./routes/content-progress";
const app = express();

// Basic middleware
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Global middleware to always set JSON content type for API routes
app.use("/api", (req, res, next) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  next();
});

// IMPORTANT: We're not using global fileUpload middleware anymore
// Instead each route that needs file upload will handle it directly
// This is to avoid the "Unexpected end of form" errors with the middleware

// Keep a reference to fileUpload for routes that might need it directly
export const fileUploadMiddleware = fileUpload({
  useTempFiles: true,
  tempFileDir: "/tmp/",
  debug: true,
  safeFileNames: true,
  preserveExtension: true,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB max for general uploads
    files: 1,
  },
});

// Larger file upload middleware for video/content uploads (up to 500 MB)
export const largeFileUploadMiddleware = fileUpload({
  useTempFiles: true,
  tempFileDir: "/tmp/",
  debug: true,
  safeFileNames: true,
  preserveExtension: true,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500 MB max for video/content uploads
    files: 1,
  },
});

// Set up session first
const isReplit = !!process.env.REPL_ID;
app.set("trust proxy", 1);

const sessionSettings: session.SessionOptions = {
  secret: process.env.REPL_ID || "fallback-secret-key",
  resave: false,
  saveUninitialized: false,
  store: storage.sessionStore,
  cookie: {
    secure: isReplit,
    sameSite: isReplit ? "none" : "lax",
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
  },
};

app.use(session(sessionSettings));

// Set up authentication after session
setupAuth(app);

// Register routes after auth setup
app.use("/api/skill-framework", skillFrameworkRouter);
app.use("/api/skills-core", skillFrameworkCoreRouter);
app.use("/api/v1", apiV1Router);
app.use("/api/analytics", skillAnalyticsRouter);
app.use("/api/documents", documentsRouter);
app.use("/api/roles", roleRouter);
app.use("/api/session", sessionRouter);

// Add elearning routes - Phase 1: Only file upload
app.get("/api/elearning/upload-url", elearningRoutes.getUploadUrl);

// Add calendar routes
app.use("/api/calendar", calendarRouter);

// Add email testing routes
app.use("/api/email", emailTestRouter);

//migrate coach availability
app.use("/api/migrate", migrateCoachAvailabilityRouter);

// Register course content routes for document upload and summarization
registerCourseContentRoutes(app);

// Register note templates routes
registerNoteTemplateRoutes(app);

// Add debug assessment routes for testing S3 integration and PDF processing
app.use("/api/debug-assessment-improved", debugAssessmentImprovedRouter);

// Add standalone upload routes for testing file upload
app.use("/api", standaloneUploadRouter);
app.use("/api/calendar-auth", googleMSCalendarRouter);

// Add coach profile image upload routes
app.use("/api/coaches", coachProfileImageRouter);

// Add calendar testing routes
app.use("/api/test", calendarTestRouter);

// Add assessment-360 debug routes
app.use("/api/debug-360", assessment360DebugRouter);
app.use("/api/avatar", avatarSimulator);

// Add coaching company management routes
app.use("/api/coaching-company", coachingCompanyManagementRouter);

// Add currency preferences routes
app.use("/api/currency-preferences", currencyPreferencesRouter);

// Add content progress tracking routes
app.use("/api/content-progress", contentProgressRouter);

// Debug middleware to log session and auth state
app.use((req, res, next) => {
  // console.log("Request debug:", {
  //   path: req.path,
  //   hasSession: !!req.session,
  //   isAuthenticated: req.isAuthenticated?.(),
  //   sessionID: req.sessionID,
  //   user: req.user ? { id: req.user.id } : null
  // });
  next();
});

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  try {
    // Commented out to preserve user passwords
    // log("Starting to recreate user accounts...");
    // await storage.recreateAllUserAccounts();
    // log("Successfully recreated user accounts");
    log("User password preservation enabled - skipping password reset");
  } catch (error) {
    log("Error in server initialization:", String(error));
  }

  const server = registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    console.error("Error:", err);
    res.status(status).json({ message });
  });
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = 5000;
  log(`Starting server on port ${port}...`);
  server.listen(port, "0.0.0.0", () => {
    log(`Server is running on port ${port}`);
  });

  scheduledCronJobs();
})();
