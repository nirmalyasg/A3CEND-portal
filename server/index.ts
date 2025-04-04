import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { storage } from "./storage";
import { skillFrameworkRouter } from "./routes/skill-framework";
import skillAnalyticsRouter from "./routes/skill-analytics";
import { documentsRouter } from "./routes/documents";
import roleRouter from "./routes/role-routes";
import sessionRouter from "./routes/session";
import session from "express-session";
import { setupAuth } from "./auth";
import * as elearningRoutes from "./routes/elearning";
import { calendarRouter } from "./routes/calendar";
import { emailTestRouter } from "./routes/email-test";
import { registerCourseContentRoutes } from "./routes/course-content";
import { Router } from "express";
import fileUpload from "express-fileupload";
import { debugAssessmentImprovedRouter } from "./routes/debug-assessment-improved";

const app = express();

// Basic middleware
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Simplified fileUpload configuration to address "Unexpected end of form" errors
app.use(fileUpload({
  // Use memory for small files, temp files for larger ones
  useTempFiles: true,
  tempFileDir: '/tmp/',
  
  // Better debugging
  debug: true,
  
  // Basic safety features
  safeFileNames: true,
  preserveExtension: true,
  abortOnLimit: true,
  createParentPath: true,
  
  // Disable features that might cause issues
  parseNested: false, // This can sometimes cause issues with complex forms
  
  // Set unlimited timeout to prevent premature ending
  uploadTimeout: 0,
  
  // Simple limits configuration
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB max per file - reduced from 50MB
    files: 5, // Limit number of files
  }
}));

// Set up session first
const sessionSettings: session.SessionOptions = {
  secret: process.env.REPL_ID!,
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

// Set up authentication after session
setupAuth(app);

// Register routes after auth setup
app.use('/api/skill-framework', skillFrameworkRouter);
app.use('/api/analytics', skillAnalyticsRouter);
app.use('/api/documents', documentsRouter);
app.use('/api/roles', roleRouter);
app.use('/api/session', sessionRouter);

// Add elearning routes - Phase 1: Only file upload
app.get('/api/elearning/upload-url', elearningRoutes.getUploadUrl);

// Add calendar routes
app.use('/api/calendar', calendarRouter);

// Add email testing routes
app.use('/api/email', emailTestRouter);

// Register course content routes for document upload and summarization
registerCourseContentRoutes(app);

// Add debug assessment routes for testing S3 integration and PDF processing
app.use('/api/debug-assessment-improved', debugAssessmentImprovedRouter);


// Debug middleware to log session and auth state
app.use((req, res, next) => {
  console.log("Request debug:", {
    path: req.path,
    hasSession: !!req.session,
    isAuthenticated: req.isAuthenticated?.(),
    sessionID: req.sessionID,
    user: req.user ? { id: req.user.id } : null
  });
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
    // Recreate all user accounts with correct format
    log("Starting to recreate user accounts...");
    await storage.recreateAllUserAccounts();
    log("Successfully recreated user accounts");
  } catch (error) {
    log("Error recreating user accounts:", String(error));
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

  const tryPort = async (port: number): Promise<boolean> => {
    return new Promise((resolve) => {
      server.once('error', (err: any) => {
        if (err.code === 'EADDRINUSE') {
          resolve(false);
        }
      });

      server.once('listening', () => {
        resolve(true);
      });

      server.listen(port, "0.0.0.0", () => {
        console.log(`Server listening on 0.0.0.0:${port}`);
      });
    });
  };

  // Try ports 5000, 3000, and 8080 in sequence
  const ports = [5000, 3000, 8080];

  for (const port of ports) {
    log(`Attempting to start server on port ${port}...`);
    const success = await tryPort(port);
    if (success) {
      log(`Server is running on port ${port}`);
      break;
    } else {
      log(`Port ${port} is in use, trying next port...`);
      server.removeAllListeners();
    }
  }
})();