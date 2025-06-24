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
const coachLearnerInvitesRouter = express.Router();
export function isUUID(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}
const sendInviteEmail = async ({
  inviteId,
  email,
  coachName,
  coachId,
  name,
  message,
}) => {
  const baseUrl = getBaseUrl();
  const inviteLink = `${baseUrl}/learner/invite/${inviteId}`;
  // convertDevUrltoProdUrl(`${baseUrl}/learner/invite/${inviteId}`);
  const linkHtml =
    process.env.NODE_ENV !== "development"
      ? ` <p style="font-size: 12px; color: #666; margin-top: 5px;">Or copy this link: <a href="${inviteLink}" style="color: #0f766e; word-break: break-all;">${inviteLink}</a></p>`
      : "";

  const emailSubject = `Coach ${coachName} invited you to join the A3cend portal`;
  const textContent = `Coach ${coachName} invited you to join the A3cend portal.\nAccept your invitation: ${inviteLink}`;
  const htmlContent = emailTemplates.layoutTemplate(`
                                                     <p>Hello${name ? ` ${name}` : ""},</p>
                                                     <p><strong>Coach ${coachName}</strong> invited you to join the A3cend portal.</p>
                                                     ${message ? `<p>Message from coach: <em>${message}</em></p>` : ""}
                                                   

                                                     <div style="margin-top: 15px; display: flex; flex; flex-direction:column; justify-items:center; align-items: center;">
                                                       <a href="${inviteLink}" style="display: inline-block; background-color: #0f766e; color: white; padding: 10px 15px; text-decoration: none; border-radius: 4px; font-weight: bold;">
                                                         Accept Invite
                                                       </a>
                                                      
                                                         ${linkHtml}
                                                       
                                                     </div>
                                                   `);

  const emailTo = email;
  const EMAIL_FROM = process.env.NO_REPLY_EMAIL || "noreply@a3cend.com";

  const emailPayload = {
    to: emailTo,
    from: EMAIL_FROM,
    subject: emailSubject,
    text: textContent,
    html: htmlContent,
  };

  return await sendEmail(emailPayload);
};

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
      // const isSent = await sendInviteEmail({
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

    const isSent = await sendInviteEmail({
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
      const data = await storage.upsertCoachLearnerAssignment({
        coachId: invitedData.coachId,
        learnerId,
        assignedById: invitedData.coachId,
      });
      console.log("upsertCoachLearnerAssignment", data);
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
