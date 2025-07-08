import { eq, and } from "drizzle-orm";
import { randomUUID } from "crypto";
import express from "express";
import { getBaseUrl, convertDevUrltoProdUrl } from "../utils/url-helper";
import { sendEmail } from "../utils/sendgrid";
import { emailTemplates } from "../utils/email-templates";
import {
  coachRecommendations,
  coaches,
  insertCoachLearnerAssignmentSchema,
} from "@shared/schema";
import { db } from "../db";
import { storage } from "../storage";
import { requireCoach, requireAuth } from "../middleware/auth";
import {
  sendInviteEmailToCoachee,
  sendInviteAcceptedEmailToCoach,
  sendInviteAcceptedEmailToCoachee,
  sendRecommendationInviteEmail,
} from "../utils/email";

const coachRecommendationsRouter = express.Router();

coachRecommendationsRouter.post("/", async (req, res) => {
  const {
    coachId,
    email = null,
    name = "",
    recommendation = null,
    relationship = null,
    company = null,
    title = null,
  } = req.body;

  if (!name || !coachId)
    return res
      .status(400)
      .json({ success: false, error: "Missing name or coachId." });

  const coach = await storage.getCoach(coachId);
  if (!coach) {
    return res.status(400).json({ success: false, error: "Invalid coach." });
  }
  if (coach.userId === req?.user?.id) {
    return res
      .status(400)
      .json({ success: false, error: "You cannot recommend yourself." });
  }
  try {
    const recommendations = await db
      .insert(coachRecommendations)
      .values({
        coachId,
        email,
        name,
        recommendation,
        relationship,
        company,
        title,
        recommendedBy: req?.user?.id || null,
      })
      .returning();

    if (recommendations) {
      return res.status(200).json({
        success: true,
        data: recommendations,
        message: "Saved successfully",
      });
    } else {
      return res
        .status(400)
        .json({ success: false, error: "Failed to add recommendation" });
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      error: err?.message || "Failed to add recommendation",
    });
  }
});
coachRecommendationsRouter.post("/invite", requireCoach, async (req, res) => {
  const { email, coachProfileUrl, name = "", message = "" } = req.body;

  if (!coachProfileUrl || !email)
    return res
      .status(400)
      .json({ success: false, error: "Missing email or coachProfileUrl." });

  if (email === req?.user?.email) {
    return res
      .status(400)
      .json({ success: false, error: "You cannot invite yourself." });
  }
  try {
    const recommended = await sendRecommendationInviteEmail({
      coachName: req.user.displayName,
      email,
      coachProfileUrl,
      name,
      message,
    });

    if (recommended) {
      return res.status(200).json({
        success: true,
        message: "Recommendation invite sent successfully",
      });
    } else {
      return res
        .status(400)
        .json({
          success: false,
          error: "Failed to send recommendation invite",
        });
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      error: err?.message || "Failed to send recommendation invite",
    });
  }
});

coachRecommendationsRouter.get("/:coachId", async (req, res) => {
  try {
    const coachId = parseInt(req.params?.coachId || "", 10);
    console.log({ coachId });
    if (isNaN(coachId)) {
      return res
        .status(400)
        .json({ success: false, error: "Invalid coach ID" });
    }

    const existing = await db
      .select()
      .from(coachRecommendations)
      .where(eq(coachRecommendations.coachId, coachId));

    if (!existing.length) {
      return res.json({
        success: true,
        data: [],
        message: "No recomendations found",
      });
    }
    return res.json({ success: true, data: existing, message: "Ok" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      error: err?.message || "Failed to fetch recomendations",
    });
  }
});

coachRecommendationsRouter.put("/:id", requireAuth, async (req, res) => {
  try {
    let recommendationId = req.params?.id;
    const {
      coachId,
      email = null,
      name = "",
      recommendation = null,
      relationship = null,
      company = null,
      title = null,
    } = req.body;

    if (!recommendationId) {
      return res
        .status(400)
        .json({ success: false, error: "Invalid recommendation" });
    }
    recommendationId = parseInt(recommendationId, 10);
    const existing = await db
      .update(coachRecommendations)
      .set({
        coachId,
        email,
        name,
        recommendation,
        relationship,
        company,
        title,
      })
      .where(
        and(
          eq(coachRecommendations.id, recommendationId),
          eq(coachRecommendations.name, name),
          eq(coachRecommendations.coachId, coachId),
        ),
      )
      .returning();

    if (!existing.length) {
      return res.status(400).json({
        success: false,
        error: "Invalid recommendation",
      });
    }

    const recommendationData = existing[0];

    return res.json({
      success: true,
      data: recommendationData,
      message: "Updated recommendation successfully",
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      error: err?.message || "Failed to update recommendation",
    });
  }
});
export default coachRecommendationsRouter;
