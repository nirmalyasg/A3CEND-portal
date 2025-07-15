import { eq, and } from "drizzle-orm";
import { randomUUID } from "crypto";
import express from "express";
import { getBaseUrl, convertDevUrltoProdUrl } from "../utils/url-helper";
import { sendEmail } from "../utils/sendgrid";
import { emailTemplates } from "../utils/email-templates";
import {
  coachLearnerInvites,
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

const coachLearnerInvitesRouter = express.Router();
export function isUUID(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

coachLearnerInvitesRouter.post("/", requireCoach, async (req, res) => {
  const { coachId, email, coachName = "", name = "", message = "" } = req.body;
  console.log("req.body", req.body, "parsed", {
    coachId,
    email,
    name,
    message,
  });
  if (!email || !coachId)
    return res
      .status(400)
      .json({ success: false, error: "Missing email and coachId" });

  if (email === req.user.email) {
    return res
      .status(400)
      .json({ success: false, error: "You cannot invite yourself" });
  }
  try {
    const existing = await db
      .select()
      .from(coachLearnerInvites)
      .where(
        and(
          eq(coachLearnerInvites.coachId, coachId),
          eq(coachLearnerInvites.email, email),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      const invite = existing[0];
      if (invite.learnerId) {
        return res.status(409).json({
          success: false,
          error: "Learner already accepted the invite.",
        });
      }
      // await db
      //   .update(coachLearnerInvites)
      //   .set({ name, message, invitedAt: new Date() })
      //   .where(eq(coachLearnerInvites.inviteId, invite.inviteId));
      // resend invite
      // const isSent = await sendInviteEmailToCoachee({
      //   inviteId: invite.inviteId,
      //   email,
      //   coachId,
      //   name,
      //   message,
      //   coachName,
      // });
      // if (isSent) {
      //   return res
      //     .status(200)
      //     .json({ success: isSent, message: "Invitation sent successfully" });
      // } else {
      //   return res
      //     .status(400)
      //     .json({ success: isSent, error: "Failed to sent invitation" });
      // }
    }
    const inviteId = randomUUID();

    const invited = await db
      .insert(coachLearnerInvites)
      .values({
        inviteId,
        email,
        name,
        message,
        coachId,
      })
      .onConflictDoUpdate({
        target: [coachLearnerInvites.coachId, coachLearnerInvites.email],
        set: {
          name,
          message,
          invitedAt: new Date(),
        },
      })
      .returning();

    const isSent = await sendInviteEmailToCoachee({
      inviteId: invited[0]?.inviteId || inviteId,
      email,
      coachId,
      name,
      message,
      coachName,
    });
    if (isSent) {
      return res
        .status(200)
        .json({ success: isSent, message: "Invitation sent successfully" });
    } else {
      return res
        .status(400)
        .json({ success: isSent, error: "Failed to sent invitation" });
    }
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ success: false, error: err?.message || "Failed to send invite" });
  }
});
// Direct endpoint for invited learner with no auth requirement
coachLearnerInvitesRouter.get("/:id", requireAuth, async (req, res) => {
  try {
    const inviteId = req.params?.id;

    if (!inviteId) {
      return res.status(400).json({ success: false, error: "Invalid invite" });
    }
    if (!isUUID(inviteId)) {
      return res.status(400).json({ success: false, error: "Invalid invite" });
    }

    const existing = await db
      .select({
        id: coachLearnerInvites.id,
        inviteId: coachLearnerInvites.inviteId,
        learnerId: coachLearnerInvites.learnerId,
        coachId: coachLearnerInvites.coachId,
        email: coachLearnerInvites.email,
        name: coachLearnerInvites.name,
        message: coachLearnerInvites.message,
        status: coachLearnerInvites.status,
        invitedAt: coachLearnerInvites.invitedAt,

        coach: {
          id: coaches.id,
          name: coaches.name,
          email: coaches.email,
        },
      })
      .from(coachLearnerInvites)
      .leftJoin(coaches, eq(coachLearnerInvites.coachId, coaches.id))
      .where(eq(coachLearnerInvites.inviteId, inviteId))
      .limit(1);

    if (!existing.length) {
      return res.status(400).json({
        success: false,
        error: "Invalid invite",
      });
    }
    const invitedData = existing[0];
    return res.json({ success: true, data: invitedData, message: "Ok" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      error: err?.message || "Failed to fetch invite",
    });
  }
});
coachLearnerInvitesRouter.put("/:id", requireAuth, async (req, res) => {
  try {
    const inviteId = req.params?.id;
    let { learnerId, email, name } = req.body;
    name = name || req.user?.displayName || req.user?.username;
    if (!inviteId) {
      return res.status(400).json({ success: false, error: "Invalid invite" });
    }
    if (!learnerId) {
      return res
        .status(400)
        .json({ success: false, error: "Invalid learner id" });
    }

    const existing = await db
      .update(coachLearnerInvites)
      .set({
        status: "accepted",
        email,
        name,
        respondedAt: new Date(),
        learnerId,
      })
      .where(
        and(
          eq(coachLearnerInvites.inviteId, inviteId),
          eq(coachLearnerInvites.email, email),
        ),
      )
      .returning();

    if (!existing.length) {
      return res.status(400).json({
        success: false,
        error: "Invalid invite",
      });
    }

    const invitedData = existing[0];
    try {
      const coach = await storage.getCoach(invitedData.coachId);
      const data = await storage.upsertCoachLearnerAssignment({
        coachId: invitedData.coachId,
        learnerId,
        assignedById: coach.userId,
      });
      console.log("upsertCoachLearnerAssignment", data);

      // Check if this invite has engagement context
      const message = invitedData.message || "";
      const engagementMatch = message.match(/\[ENGAGEMENT_CONTEXT:(\d+)\]/);
      if (engagementMatch) {
        const engagementId = parseInt(engagementMatch[1]);
        console.log("Found engagement context in invite:", engagementId);
        
        // Create engagement-coachee mapping
        try {
          const existingCoachee = await storage.getEngagementCoacheeByEmail(engagementId, email);
          if (!existingCoachee) {
            await storage.createEngagementCoachee({
              engagementId,
              userId: learnerId,
              email,
              name: name || invitedData.name,
              role: "participant",
              status: "active"
            });
            console.log("Created engagement-coachee mapping for engagement:", engagementId);
          }
        } catch (engagementError) {
          console.error("Error creating engagement-coachee mapping:", engagementError);
        }
      }

      await sendInviteAcceptedEmailToCoach({
        learnerName: name,
        coachName: coach.name,
        coachEmail: coach.email,
      });
      await sendInviteAcceptedEmailToCoachee({
        learnerName: name,
        learnerEmail: email,
        coachName: coach.name,
      });
    } catch (e) {
      console.error("error upsertCoachLearnerAssignment", e);
    }
    return res.json({
      success: true,
      data: invitedData,
      message: "Accepted invite successfully",
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      error: err?.message || "Failed to update invite",
    });
  }
});
export default coachLearnerInvitesRouter;
