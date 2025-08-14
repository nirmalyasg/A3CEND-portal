import express from "express";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { users } from "@shared/schema";

const router = express.Router();

// Auth middleware
const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.user?.id) {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }
  next();
};

// Update user preferences (including learning preferences)
router.patch("/preferences", requireAuth, async (req: express.Request, res: express.Response) => {
  try {
    const userId = req.user?.id;
    const { preferences } = req.body;

    if (!preferences || typeof preferences !== 'object') {
      return res.status(400).json({ 
        success: false, 
        message: "Valid preferences object is required" 
      });
    }

    // Update user preferences in the database
    await db.update(users)
      .set({ 
        preferences,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId));

    res.json({
      success: true,
      message: "Preferences updated successfully"
    });

  } catch (error) {
    console.error("[User Preferences] Error updating preferences:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to update preferences" 
    });
  }
});

export default router;