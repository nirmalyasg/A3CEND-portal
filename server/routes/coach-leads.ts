import { eq, and } from "drizzle-orm";
import { randomUUID } from "crypto";
import express from "express";
import { getBaseUrl, convertDevUrltoProdUrl } from "../utils/url-helper";
import { sendEmail } from "../utils/sendgrid";
import { emailTemplates } from "../utils/email-templates";
import {
  coachLeads,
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
} from "../utils/email";

const coachLeadsRouter = express.Router();

coachLeadsRouter.post("/", async (req, res) => {
  const { coachId, email, name = "", message = "" } = req.body;

  if (!email || !coachId)
    return res
      .status(400)
      .json({ success: false, error: "Missing email or coachId." });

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
    const leads = await db
      .insert(coachLeads)
      .values({
        email,
        name,
        message,
        coachId,
      })
      .returning();
    // .onConflictDoUpdate({
    //   target: [coachLeads.coachId, coachLeads.email],
    //   set: {
    //     name,
    //     message,
    //   },
    // })

    if (leads) {
      return res
        .status(200)
        .json({ success: true, data: leads, message: "Saved successfully" });
    } else {
      return res
        .status(400)
        .json({ success: false, error: "Failed to add leads" });
    }
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ success: false, error: err?.message || "Failed to add leads" });
  }
});

coachLeadsRouter.get("/:id", requireAuth, async (req, res) => {
  try {
    let leadsId = req.params?.id;

    if (!leadsId) {
      return res.status(400).json({ success: false, error: "Invalid lead" });
    }

    leadId = parseInt(leadId, 10);

    const existing = await db
      .select({
        id: coachLeads.id,
        coachId: coachLeads.coachId,
        email: coachLeads.email,
        name: coachLeads.name,
        message: coachLeads.message,

        coach: {
          id: coaches.id,
          name: coaches.name,
          email: coaches.email,
        },
      })
      .from(coachLeads)
      .leftJoin(coaches, eq(coachLeads.coachId, coaches.id))
      .where(eq(coachLeads.leadsId, leadsId))
      .limit(1);

    if (!existing.length) {
      return res.status(400).json({
        success: false,
        error: "Invalid lead",
      });
    }
    const leadsData = existing[0];
    return res.json({ success: true, data: leadsData, message: "Ok" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      error: err?.message || "Failed to fetch lead",
    });
  }
});
coachLeadsRouter.get("/", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    const coach = await storage.getCoachByUserId(userId);
    if (!coach) {
      return res.status(400).json({ success: false, error: "Invalid coach" });
    }

    const existing = await db
      .select({
        id: coachLeads.id,
        coachId: coachLeads.coachId,
        email: coachLeads.email,
        name: coachLeads.name,
        message: coachLeads.message,
        createdAt: coachLeads.createdAt,
        updatedAt: coachLeads.updatedAt,

        coach: {
          id: coaches.id,
          name: coaches.name,
          email: coaches.email,
        },
      })
      .from(coachLeads)
      .leftJoin(coaches, eq(coachLeads.coachId, coaches.id))
      .where(eq(coachLeads.coachId, coach.id));

    if (!existing.length) {
      return res.json({
        success: true,
        data: [],
        message: "No leads found",
      });
    }
    return res.json({ success: true, data: existing, message: "Ok" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      error: err?.message || "Failed to fetch lead",
    });
  }
});

coachLeadsRouter.put("/:id", requireAuth, async (req, res) => {
  try {
    let leadId = req.params?.id;
    let { message, email, name } = req.body;

    if (!leadId) {
      return res.status(400).json({ success: false, error: "Invalid lead" });
    }
    leadId = parseInt(leadId, 10);

    const existing = await db
      .update(coachLeads)
      .set({
        email,
        name,
        message,
      })
      .where(and(eq(coachLeads.id, leadId)))
      .returning();

    if (!existing.length) {
      return res.status(400).json({
        success: false,
        error: "Invalid lead",
      });
    }

    const leadData = existing[0];

    return res.json({
      success: true,
      data: leadData,
      message: "Updated lead successfully",
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      error: err?.message || "Failed to update lead",
    });
  }
});
export default coachLeadsRouter;
