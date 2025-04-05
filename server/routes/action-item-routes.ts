import { Router } from "express";
import { db } from "../db";
import { sql } from "drizzle-orm";

const router = Router();

// Endpoint to update an action item's completion status
router.patch("/:id/complete", async (req, res) => {
  try {
    const { id } = req.params;
    const { completed } = req.body;
    
    console.log("Update action item request:", { id, completed });
    
    if (completed === undefined) {
      return res.status(400).json({
        success: false,
        message: "Missing required field: completed"
      });
    }
    
    // Update the action_completed status in the database
    const result = await db.execute(
      sql`
        UPDATE session_notes
        SET action_completed = ${completed}
        WHERE id = ${id}
        RETURNING id, action_completed, note_type, content
      `);
    
    const updatedNote = result.rows[0];
    console.log("Updated action item:", updatedNote);
    
    // Set proper Content-Type header
    res.setHeader('Content-Type', 'application/json');
    
    return res.json({
      success: true,
      message: `Action item ${completed ? 'marked as completed' : 'marked as incomplete'}`,
      data: updatedNote
    });
  } catch (error) {
    console.error("Error updating action item completion status:", error);
    
    // Set proper Content-Type header
    res.setHeader('Content-Type', 'application/json');
    
    return res.status(500).json({
      success: false,
      message: "Failed to update action item",
      error: error instanceof Error ? error.message : String(error)
    });
  }
});

// Endpoint to append additional content to an action item
router.patch("/:id/append", async (req, res) => {
  try {
    const { id } = req.params;
    const { additionalContent } = req.body;
    
    console.log("Append content to action item request:", { id, additionalContentLength: additionalContent?.length });
    
    if (!additionalContent || additionalContent.trim() === '') {
      return res.status(400).json({
        success: false,
        message: "Missing required field: additionalContent"
      });
    }
    
    // First get the current content
    const noteResult = await db.execute(
      sql`
        SELECT id, content 
        FROM session_notes
        WHERE id = ${id}
      `);
    
    if (noteResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Action item not found"
      });
    }
    
    const currentContent = noteResult.rows[0].content;
    
    // Append the new content to the existing content
    const updatedContent = currentContent + additionalContent;
    
    // Update the content in the database
    const result = await db.execute(
      sql`
        UPDATE session_notes
        SET content = ${updatedContent},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING id, content, note_type, action_completed, updated_at as "updatedAt"
      `);
    
    // Get the raw note data and manually construct a properly typed object
    const rawNote = result.rows[0];
    
    const updatedNote = {
      id: Number(rawNote.id),
      content: String(rawNote.content),
      note_type: String(rawNote.note_type),
      action_completed: Boolean(rawNote.action_completed),
      updatedAt: String(rawNote.updatedAt)
    };
    console.log("Updated action item with appended content:", { 
      id: updatedNote.id, 
      contentLength: updatedNote.content.length
    });
    
    // Set proper Content-Type header
    res.setHeader('Content-Type', 'application/json');
    
    return res.json({
      success: true,
      message: "Additional content appended to action item",
      data: updatedNote
    });
  } catch (error) {
    console.error("Error appending content to action item:", error);
    
    // Set proper Content-Type header
    res.setHeader('Content-Type', 'application/json');
    
    return res.status(500).json({
      success: false,
      message: "Failed to append content to action item",
      error: error instanceof Error ? error.message : String(error)
    });
  }
});

export default router;