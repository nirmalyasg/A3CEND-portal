import { Router } from "express";
import { storage } from "../../storage";
import { requireCoach } from "../../middleware/coach-auth";
import { eq } from "drizzle-orm";
import { coachingSessions, sessionNotes } from "@shared/schema";
import { db } from "../../db";

const router = Router();

// Get all sessions for current coach
router.get("/sessions", requireCoach, async (req, res) => {
  try {
    const userId = req.user!.id;
    const learnerId = req.query?.learnerId as string | undefined;
    const coach = await storage.getCoachByUserId(userId);

    if (!coach) {
      return res.status(404).json({
        success: false,
        message: "Coach profile not found",
      });
    }
    let sessions = [];

    if (learnerId) {
      sessions = await storage.getCoachingSessionsByLearnerId(
        parseInt(learnerId),
        coach.id,
      );
    } else {
      sessions = await storage.getCoachingSessions(coach.id);
    }

    return res.json({
      success: true,
      data: sessions,
    });
  } catch (error) {
    console.error("[Coach Sessions] Error getting coach sessions:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while retrieving coach sessions",
    });
  }
});

// Get specific session and its notes
router.get("/sessions/:sessionId", requireCoach, async (req, res) => {
  try {
    const sessionId = parseInt(req.params.sessionId);
    if (isNaN(sessionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid session ID",
      });
    }

    const userId = req.user!.id;
    const coach = await storage.getCoachByUserId(userId);

    if (!coach) {
      return res.status(404).json({
        success: false,
        message: "Coach profile not found",
      });
    }

    // Check if the session belongs to this coach
    const [session] = await db
      .select()
      .from(coachingSessions)
      .where(
        eq(coachingSessions.id, sessionId) &&
          eq(coachingSessions.coachId, coach.id),
      );

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Session not found or not authorized to view this session",
      });
    }

    // Get session notes
    const notes = await db
      .select()
      .from(sessionNotes)
      .where(eq(sessionNotes.sessionId, sessionId));

    return res.json({
      success: true,
      data: {
        session,
        notes,
      },
    });
  } catch (error) {
    console.error("[Coach Sessions] Error getting session details:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while retrieving session details",
    });
  }
});
router.get("/session/stats", requireCoach, async (req, res) => {
  try {
    const userId = req.user!.id;
    const coach = await storage.getCoachByUserId(userId);
    if (!coach) {
      return res.status(404).json({
        success: false,
        message: "Coach profile not found",
      });
    }

    const stats = await storage.getCoachingSessionsStats(coach.id);

    return res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error("[Coach Sessions] Error getting coach sessions:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while retrieving coach sessions",
    });
  }
});
export default router;
