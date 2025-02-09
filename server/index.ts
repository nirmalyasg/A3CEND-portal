import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { storage } from "./storage";
import { skillFrameworkRouter } from "./routes/skill-framework";
import { documentsRouter } from "./routes/documents";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Register skill framework routes
app.use('/api/skill-framework', skillFrameworkRouter);

app.use('/api/documents', documentsRouter); // Added route registration

app.post('/api/admin/reset-passwords', async (req, res) => {
  try {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ message: "Only admins can reset passwords" });
    }
    await storage.recreateAllUserAccounts();
    res.json({ message: "All user passwords have been reset to 'user123'" });
  } catch (error) {
    res.status(500).json({ message: "Failed to reset passwords" });
  }
});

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

      server.listen(port, "0.0.0.0", () => {});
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