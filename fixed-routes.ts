import { Express, Request, Response, Server } from "express";
import { storage } from "./storage";
import { IStorage } from "./types";
import { isAdmin, isAuthenticated, requireAdmin, requireAuth } from "./utils/session";
import { checkAllRequiredPermissions } from "./routes";

// Register fixed coaching session routes to fix /assessment-details/ and /assessment-assignments-list/
export function registerRoutes(app: Express): Server {
  // Get all coaching sessions
  app.get('/api/coaching-sessions', async (req: Request, res: Response) => {
    try {
      if (!isAuthenticated(req.session)) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }
      
      const userId = req.session.userId;
      const isUserAdmin = isAdmin(req.session);
      
      let coachingSessions = [];
      
      if (isUserAdmin) {
        coachingSessions = await storage.getAllCoachingSessions();
      } else {
        coachingSessions = await storage.getUserCoachingSessions(userId!);
      }
      
      return res.json({ success: true, data: coachingSessions });
    } catch (error: any) {
      console.error("Error fetching coaching sessions:", error);
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // Get coaching session by ID
  app.get('/api/coaching-sessions/:id', async (req: Request, res: Response) => {
    try {
      console.log("[fixed routes]: Fetching coaching session by ID",req.params)
      if (!isAuthenticated(req.session)) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }
      
      const sessionId = parseInt(req.params.id);
      if (isNaN(sessionId)) {
        return res.status(400).json({ success: false, error: "Invalid session ID" });
      }
      
      const coachingSession = await storage.getCoachingSessions(sessionId);
      if (!coachingSession || coachingSession.length === 0) {
        return res.status(404).json({ success: false, error: "Coaching session not found" });
      }
      
      // Check if user is admin or the session belongs to the user
      const userId = req.session.userId;
      if (!isAdmin(req.session) && coachingSession[0].userId !== userId && coachingSession[0].coachId !== userId) {
        return res.status(403).json({ success: false, error: "Access denied" });
      }
      
      return res.json({ success: true, data: coachingSession[0] });
    } catch (error: any) {
      console.error("Error fetching coaching session:", error);
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // Create a new coaching session
  app.post('/api/coaching-sessions', async (req: Request, res: Response) => {
    try {
      if (!isAuthenticated(req.session)) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }
      
      const userId = req.session.userId;
      const { coachId, topic, scheduledDate, durationMinutes, notes, status } = req.body;
      
      if (!coachId || !topic || !scheduledDate) {
        return res.status(400).json({ success: false, error: "Missing required fields" });
      }
      
      const newSession = await storage.scheduleCoachingSession({
        coachId,
        userId: userId!,
        topic,
        scheduledDate: new Date(scheduledDate),
        durationMinutes: durationMinutes || 60,
        notes: notes || "",
        status: status || "scheduled",
        meetingUrl: null,
        feedbackRating: null,
        feedbackNotes: null
      });
      
      return res.status(201).json({ success: true, data: newSession });
    } catch (error: any) {
      console.error("Error creating coaching session:", error);
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // Update a coaching session
  app.patch('/api/coaching-sessions/:id', async (req: Request, res: Response) => {
    try {
      if (!isAuthenticated(req.session)) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }
      
      const sessionId = parseInt(req.params.id);
      if (isNaN(sessionId)) {
        return res.status(400).json({ success: false, error: "Invalid session ID" });
      }
      
      const coachingSessions = await storage.getCoachingSessions(sessionId);
      if (!coachingSessions || coachingSessions.length === 0) {
        return res.status(404).json({ success: false, error: "Coaching session not found" });
      }
      
      const session = coachingSessions[0];
      
      // Check if user is admin, coach, or the session belongs to the user
      const userId = req.session.userId;
      if (!isAdmin(req.session) && session.userId !== userId && session.coachId !== userId) {
        return res.status(403).json({ success: false, error: "Access denied" });
      }
      
      // Update session
      const updatedFields = req.body;
      const updatedSession = { ...session, ...updatedFields };
      
      // Ensure scheduledDate is a Date object
      if (updatedFields.scheduledDate) {
        updatedSession.scheduledDate = new Date(updatedFields.scheduledDate);
      }
      console.log("[fixed routes]: Updating coaching session:",updatedSession)
      const result = await storage.updateCoachingSession(sessionId, updatedSession);
      
      return res.json({ success: true, data: result });
    } catch (error: any) {
      console.error("Error updating coaching session:", error);
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  return app.listen(0); // This is just a stub for the function signature
}