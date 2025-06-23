import { eq, and } from "drizzle-orm";
import { randomUUID } from "crypto";
import express from "express";
import { getBaseUrl } from "../utils/url-helper";
import { sendEmail } from "../utils/sendgrid";
import { emailTemplates } from "../utils/email-templates";
import { coachLearnerInvites } from "@shared/schema";
import { db } from "../db";

const coachLearnerInvitesRouter = express.Router();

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

  const emailSubject = `Coach ${coachName} invited you to join A3cend portal`;
  const textContent = `Coach ${coachName} invited you to join A3cend portal.\nAccept your invitation: ${inviteLink}`;
  const htmlContent = emailTemplates.layoutTemplate(`
                                                     <p>Hello${name ? ` ${name}` : ""},</p>
                                                     <p><strong>Coach ${coachName}</strong> invited you to join A3cend portal.</p>
                                                     ${message ? `<p>Message from coach: <em>${message}</em></p>` : ""}
                                                     <p><a href="${inviteLink}">Click here to accept the invite</a></p>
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

coachLearnerInvitesRouter.post("/", async (req, res) => {
  const { coachId, email, coachName, name = "", message = "" } = req.body;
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
    const inviteId = randomUUID();

    if (existing.length > 0) {
      const invite = existing[0];
      if (invite.learnerId) {
        return res.status(409).json({
          success: false,
          error: "Learner already accepted the invite.",
        });
      }
      await sendInviteEmail({
        inviteId,
        email,
        coachId,
        name,
        message,
        coachName,
      });
      // return res
      //   .status(409)
      //   .json({ success: false, error: "Invite already sent." });
    }

    await db.insert(coachLearnerInvites).values({
      inviteId,
      email,
      name,
      message,
      coachId,
    });

    await sendInviteEmail({
      inviteId,
      email,
      coachId,
      name,
      message,
    });

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});
export default coachLearnerInvitesRouter;
