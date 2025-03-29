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
      sql.raw(`
        UPDATE session_notes
        SET action_completed = $1
        WHERE id = $2
        RETURNING id, action_completed, note_type, content
      `), [completed, id]);
    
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

export default router;