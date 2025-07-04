import express from "express";

import { db } from "../db"; // your Drizzle instance

import { eq, and, or } from "drizzle-orm";
import {
  insertSessionFeedbackSchema,
  sessionFeedback,
  coachingSessions,
  users,
} from "@shared/schema";
import { requireAuth } from "server/middleware/auth";
import { sendEmail } from "server/utils/sendgrid";
import { ADMIN_EMAILS } from "server/utils/constant";
import { sendSessionFeedbackEmail } from "server/utils/email";

export const feedbackRouter = express.Router();

feedbackRouter.post("/", requireAuth, async (req, res) => {
  try {
    const parseResult = insertSessionFeedbackSchema.safeParse(req.body);

    if (!parseResult.success) {
      return res
        .status(400)
        .json({ success: false, error: parseResult.error.flatten() });
    }
    const userId = req.user?.id;
    const feedback = parseResult.data;
    if (!userId) {
      return res
        .status(401)
        .json({ success: false, message: "Authentication required" });
    }
    if (!feedback.sessionId) {
      return res
        .status(400)
        .json({ success: false, message: "Session ID is required" });
    }

    const session = await db.query.coachingSessions.findFirst({
      where: and(
        eq(coachingSessions.id, feedback.sessionId),
        or(
          eq(coachingSessions.userId, feedback.userId),
          eq(coachingSessions.coachId, feedback.userId),
        ),
      ),
    });

    console.log("Session:", JSON.stringify(session, null, 2));
    if (!session) {
      throw new Error(
        "Unauthorized: You are not part of this coaching session",
      );
    }
    const safeFeedback = {
      sessionId: feedback.sessionId,
      userId: feedback.userId,
      overallRating: feedback.overallRating,
      clarityRating: feedback.clarityRating ?? null,
      helpfulnessRating: feedback.helpfulnessRating ?? null,
      punctualityRating: feedback.punctualityRating ?? null,
      comment: feedback.comment ?? null,
      isAnonymous: feedback.isAnonymous ?? false,
    };
    console.log("Safe feedback:", JSON.stringify(safeFeedback, null, 2));
    const [result] = await db
      .insert(sessionFeedback)
      .values(safeFeedback)
      .onConflictDoUpdate({
        target: [sessionFeedback.userId, sessionFeedback.sessionId],
        set: safeFeedback,
      })
      .returning();

    console.log("Inserted feedback:", JSON.stringify(result, null, 2));

    return res
      .status(201)
      .json({ success: true, message: "Feedback saved successfully" });
  } catch (error) {
    console.error("Error inserting feedback:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to save feedback",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});
feedbackRouter.get("/session/:id", requireAuth, async (req, res) => {
  try {
    const sessionId = parseInt(req.params.id, 10);
    if (isNaN(sessionId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid session ID" });
    }
    const userId = req.user?.id;
    if (!userId) {
      return res
        .status(401)
        .json({ success: false, message: "Authentication required" });
    }

    const session = await db.query.coachingSessions.findFirst({
      where: eq(coachingSessions.id, sessionId),
    });

    console.log("Session:", JSON.stringify(session, null, 2));
    if (!session) {
      throw new Error(
        "Unauthorized: You are not part of this coaching session",
      );
    }

    return res.status(200).json({ success: true, data: session });
  } catch (error) {
    console.error("Error fetching session:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch session",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

feedbackRouter.post("/send", requireAuth, async (req, res) => {
  const data = req.body;
  const sessionId = data.sessionId;
  const feedbackUrl = data.feedbackUrl;
  const userId = req.user?.id;
  if (!userId) {
    return res
      .status(401)
      .json({ success: false, message: "Authentication required" });
  }
  if (!sessionId) {
    return res
      .status(400)
      .json({ success: false, message: "Session ID is required" });
  }
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });
  if (!user) {
    return res.status(404).json({ success: false, message: "User not found" });
  }
  if (ADMIN_EMAILS.length && ADMIN_EMAILS.includes(user?.email)) {
    return res
      .status(200)
      .json({ success: true, message: "Skipped feedback for admin" });
  }
  const session = await db.query.coachingSessions.findFirst({
    where: eq(coachingSessions.id, sessionId),
  });
  if (!session) {
    return res
      .status(404)
      .json({ success: false, message: "Session not found" });
  }
  const name = user.displayName || user.email.split("@")[0];
  const result = await sendSessionFeedbackEmail(
    name,
    user.email,
    session.topic || "",
    session.notes || "",
    feedbackUrl,
  );
  if (result.success) {
    try {

    await db
    .update(coachingSessions)
    .set({ feedbackEmailSent: true })
    .where(eq(coachingSessions.id, sessionId));
    } catch (error) {
      console.log("Error updating session feedback email sent:",error)
    }

    return res.status(200).json(result);
  } else {
    return res.status(500).json(result);
  }
});
feedbackRouter.get("/rating", async (req, res) => {
  const userId = req.user?.id;
  if (!userId) {
    return res
      .status(401)
      .json({ success: false, message: "Authentication required" });
  }
  const feedbacks = await db.query.sessionFeedback.findMany({
    where: eq(sessionFeedback.userId, userId),
  });
  if (!feedbacks.length) {
    return res.status(200).json({ success: true, data: { rating: null } });
  }
  const averageRating =
    feedbacks.reduce((acc, feedback) => {
      return acc + feedback.overallRating;
    }, 0) / feedbacks.length;
  return res
    .status(200)
    .json({ success: true, data: { rating: averageRating } });
});
