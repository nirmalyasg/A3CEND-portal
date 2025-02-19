import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { storage } from "./storage";
import { skillFrameworkRouter } from "./routes/skill-framework";
import skillAnalyticsRouter from "./routes/skill-analytics";
import { documentsRouter } from "./routes/documents";
import roleRouter from "./routes/role-routes";  // Import router
import session from "express-session";
import { setupAuth } from "./auth";
import fileUpload from 'express-fileupload';

const app = express();

// Add file upload middleware with proper configuration
app.use(fileUpload({
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max file size
  useTempFiles: true,
  tempFileDir: '/tmp/',
  abortOnLimit: true,
  debug: true,
  safeFileNames: true,
  preserveExtension: true
}));

// Configure middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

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

// Setup authentication after session middleware
setupAuth(app);

// Debug middleware to log request details before routing
app.use((req, res, next) => {
  console.log("Request debug:", {
    path: req.path,
    method: req.method,
    fullUrl: req.originalUrl,
    headers: req.headers,
    hasSession: !!req.session,
    isAuthenticated: req.isAuthenticated?.(),
    sessionID: req.sessionID,
    user: req.user ? { id: req.user.id } : null
  });
  next();
});

// Mount API routes
app.use("/api/roles", roleRouter);
app.use("/api/documents", documentsRouter);
app.use("/api/skill-analytics", skillAnalyticsRouter);
app.use("/api", skillFrameworkRouter);

console.log("Initializing server with routes...");
const server = registerRoutes(app);

// Error handling middleware
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Error in request:", err);
  const status = err.status || err.statusCode || 500;
  const message = err.message || "Internal Server Error";
  res.status(status).json({ message });
});

// Ensure routes are mounted before static file handling
if (app.get("env") === "development") {
  setupVite(app, server);
} else {
  serveStatic(app);
}

export { app, server };