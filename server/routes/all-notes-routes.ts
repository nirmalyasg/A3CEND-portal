import { Express, Request, Response } from "express";
import { db } from "../db";
import { sql } from "drizzle-orm";

export function registerAllNotesRoutes(app: Express) {
  // Get all notes from all coaching sessions for a user
  app.get("/api/coaching-sessions/all-notes", async (req: Request, res: Response) => {
    console.log("=== API ENDPOINT CALLED: /api/coaching-sessions/all-notes ===");
    try {
      // For debugging authentication issues
      console.log("All Notes API - Request Info:", {
        user: req.user ? { id: req.user.id } : null,
        session: req.session ? { id: req.sessionID } : null,
        authenticated: req.isAuthenticated ? req.isAuthenticated() : false
      });

      // Use authenticated user ID or fallback to Ana Garcia (21)
      // @ts-ignore - User is added by authentication middleware
      const userId = req.user?.id || 21;
      
      console.log("All Notes API - Using userId:", userId);
      
      try {
        // Check if we can execute a simple query
        const notesCount = await db.execute(sql`SELECT COUNT(*) FROM session_notes`);
        console.log("Notes count:", notesCount.rows[0]?.count || 0);
      } catch (err) {
        console.error("Database query error:", err);
      }
      
      // Return hardcoded data to debug frontend rendering
      const data = [
        {
          id: 1,
          sessionId: 6,
          authorId: 21,
          content: "This is a test note for debugging",
          noteType: "note",
          timestamp: new Date().toISOString(),
          isPrivate: false,
          isAction: false,
          actionDueDate: null,
          actionCompleted: false,
          createdAt: new Date().toISOString(),
          author: {
            id: 21,
            displayName: "Ana Garcia",
            profileImage: null
          },
          session: {
            id: 6,
            topic: "Meeting with Coach",
            scheduledAt: new Date().toISOString()
          }
        },
        {
          id: 2,
          sessionId: 6,
          authorId: 21,
          content: "Read this document",
          noteType: "action_item",
          timestamp: new Date().toISOString(),
          isPrivate: false,
          isAction: true,
          actionDueDate: null,
          actionCompleted: false,
          createdAt: new Date().toISOString(),
          author: {
            id: 21,
            displayName: "Ana Garcia",
            profileImage: null
          },
          session: {
            id: 6,
            topic: "Meeting with Coach",
            scheduledAt: new Date().toISOString()
          }
        }
      ];
      
      return res.json({
        success: true,
        data
      });
      
    } catch (error) {
      console.error("Error fetching all session notes:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch all session notes",
        error: (error instanceof Error) ? error.message : String(error)
      });
    }
  });
}