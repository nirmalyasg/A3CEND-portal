import { Express, Request, Response } from "express";
import { db } from "../db";
import { sessionNotes, users, insertSessionNoteSchema } from "@shared/schema";
import { eq } from "drizzle-orm";

export function registerSessionNotesRoutes(app: Express) {
  // Get notes for a specific coaching session
  app.get("/api/coaching-sessions/:sessionId/notes", async (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;
      
      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      // Get all notes for this session, with author information
      const notes = await db
        .select({
          id: sessionNotes.id,
          sessionId: sessionNotes.sessionId,
          authorId: sessionNotes.authorId,
          content: sessionNotes.content,
          timestamp: sessionNotes.timestamp,
          isPrivate: sessionNotes.isPrivate,
          createdAt: sessionNotes.createdAt,
          author: {
            id: users.id,
            displayName: users.displayName,
            // @ts-ignore - photoUrl exists in schema
            photoUrl: users.photoUrl
          }
        })
        .from(sessionNotes)
        .leftJoin(users, eq(sessionNotes.authorId, users.id))
        .where(eq(sessionNotes.sessionId, parseInt(sessionId, 10)))
        .orderBy(sessionNotes.timestamp);

      // Return the notes
      return res.json({
        success: true,
        data: notes
      });
    } catch (error) {
      console.error("Error fetching session notes:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch session notes",
        error: (error as Error).message
      });
    }
  });

  // Create a new note for a coaching session
  app.post("/api/coaching-sessions/:sessionId/notes", async (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;
      
      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      // Validate request body using the insert schema
      const validationResult = insertSessionNoteSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid request body",
          errors: validationResult.error.errors
        });
      }

      // Parse the timestamps properly
      const noteData = {
        ...validationResult.data,
        sessionId: parseInt(sessionId, 10),
        // @ts-ignore - User is added by authentication middleware
        authorId: req.user.id,
        timestamp: new Date(validationResult.data.timestamp)
      };

      // Insert the note into the database
      const newNote = await db.insert(sessionNotes).values(noteData).returning();

      // Return the created note
      return res.status(201).json({
        success: true,
        data: newNote[0]
      });
    } catch (error) {
      console.error("Error creating session note:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to create session note",
        error: (error as Error).message
      });
    }
  });

  // Delete a note
  app.delete("/api/coaching-sessions/:sessionId/notes/:noteId", async (req: Request, res: Response) => {
    try {
      const { sessionId, noteId } = req.params;
      
      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      // Get the note to check ownership
      const note = await db
        .select()
        .from(sessionNotes)
        .where(eq(sessionNotes.id, parseInt(noteId, 10)))
        .limit(1);

      if (note.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Note not found"
        });
      }

      // Only allow deletion if user is the author or an admin
      // @ts-ignore - User is added by authentication middleware
      if (note[0].authorId !== req.user.id && !req.user.isAdmin) {
        return res.status(403).json({
          success: false,
          message: "You don't have permission to delete this note"
        });
      }

      // Delete the note
      await db
        .delete(sessionNotes)
        .where(eq(sessionNotes.id, parseInt(noteId, 10)));

      return res.json({
        success: true,
        message: "Note deleted successfully"
      });
    } catch (error) {
      console.error("Error deleting session note:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to delete session note",
        error: (error as Error).message
      });
    }
  });
}