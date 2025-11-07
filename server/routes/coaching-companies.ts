import { Router } from "express";
import { storage } from "../storage";
import {
  requireAuth,
  requireCoachingCompany,
  requireCoachOrCoachingCompany,
} from "../middleware/auth";
import {
  insertCoachingCompanySchema,
  insertCompanyCoachInviteSchema,
} from "@shared/schema";
import { z } from "zod";
import crypto from "crypto";
import { sendEmail } from "../utils/sendgrid";

const router = Router();

// Get all coaching companies (admin only)
router.get("/", requireAuth, async (req, res) => {
  try {
    // const companies = await storage.getAllCoachingCompanies();
    const companies = await storage.getCoachingCompaniesWithUser();
    res.json({ success: true, data: companies });
  } catch (error) {
    console.error("Error fetching coaching companies:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch coaching companies" });
  }
});

// Get coaching company by ID
router.get("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const company = await storage.getCoachingCompany(id);

    if (!company) {
      return res
        .status(404)
        .json({ success: false, message: "Coaching company not found" });
    }

    res.json({ success: true, data: company });
  } catch (error) {
    console.error("Error fetching coaching company:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch coaching company" });
  }
});

// Get coaching company profile (for authenticated company users)
router.get("/profile/me", requireCoachingCompany, async (req, res) => {
  try {
    console.log(
      `[Company Profile] Fetching profile for user ID: ${req.user!.id}`,
    );
    const company = await storage.getCoachingCompanyByUserId(req.user!.id);

    if (!company) {
      console.log(
        `[Company Profile] No company found for user ID: ${req.user!.id}`,
      );
      return res.status(404).json({
        success: false,
        message: "Coaching company profile not found",
        debug: { userId: req.user!.id, timestamp: new Date().toISOString() },
      });
    }

    console.log(
      `[Company Profile] Found company: ${company.companyName} (ID: ${company.id})`,
    );
    res.json({ success: true, data: company });
  } catch (error) {
    console.error("Error fetching coaching company profile:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch coaching company profile",
      debug: {
        error: error instanceof Error ? error.message : "Unknown error",
      },
    });
  }
});

// Create coaching company
router.post("/", requireAuth, async (req, res) => {
  try {
    const validatedData = insertCoachingCompanySchema.parse(req.body);
    const company = await storage.createCoachingCompany(validatedData);
    res.status(201).json({ success: true, data: company });
  } catch (error) {
    console.error("Error creating coaching company:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid data",
        errors: error.errors,
      });
    }
    res
      .status(500)
      .json({ success: false, message: "Failed to create coaching company" });
  }
});

// Update coaching company
router.put("/:id", requireCoachingCompany, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = insertCoachingCompanySchema.partial().parse(req.body);

    // Check if user owns this company
    const company = await storage.getCoachingCompany(id);
    if (!company || company.userId !== req.user!.id) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const updatedCompany = await storage.updateCoachingCompany(
      id,
      validatedData,
    );
    res.json({ success: true, data: updatedCompany });
  } catch (error) {
    console.error("Error updating coaching company:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid data",
        errors: error.errors,
      });
    }
    res
      .status(500)
      .json({ success: false, message: "Failed to update coaching company" });
  }
});

// Get company coaches
router.get("/:id/coaches", requireCoachOrCoachingCompany, async (req, res) => {
  try {
    const companyId = parseInt(req.params.id);
    const relationships = await storage.getCompanyCoaches(companyId);
    res.json({ success: true, data: relationships });
  } catch (error) {
    console.error("Error fetching company coaches:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch company coaches" });
  }
});

// Invite coach to company
router.post("/:id/invite-coach", requireCoachingCompany, async (req, res) => {
  try {
    const companyId = parseInt(req.params.id);
    const { email, name, message } = req.body;

    // Validate input
    if (!email || !name) {
      return res
        .status(400)
        .json({ success: false, message: "Email and name are required" });
    }

    // Check if user owns this company
    const company = await storage.getCoachingCompany(companyId);
    if (!company || company.userId !== req.user!.id) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    // Generate invite token
    const inviteToken = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const inviteData = {
      companyId,
      email,
      name,
      message: message || null,
      invitedById: req.user!.id,
      inviteToken,
      expiresAt,
    };

    const invite = await storage.createCompanyCoachInvite(inviteData);

    // Send invitation email
    const inviteUrl = `${req.protocol}://${req.get("host")}/invite/coach/${inviteToken}`;
    const emailContent = `
      <h2>Invitation to Join ${company.companyName}</h2>
      <p>Hello ${name},</p>
      <p>You have been invited to join ${company.companyName} as a coach on our platform.</p>
      ${message ? `<p><strong>Message from ${company.companyName}:</strong><br>${message}</p>` : ""}
      <p>To accept this invitation, please click the link below:</p>
      <p><a href="${inviteUrl}" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Accept Invitation</a></p>
      <p>This invitation will expire in 7 days.</p>
      <p>If you have any questions, please contact us at ${company.email}.</p>
    `;

    await sendEmail({
      to: email,
      from: {
        name: "A3cend Learning Platform",
        email: "noreply@a3cend.com",
      },
      subject: `Invitation to Join ${company.companyName}`,
      html: emailContent,
    });

    res.status(201).json({ success: true, data: invite });
  } catch (error) {
    console.error("Error inviting coach:", error);
    res.status(500).json({ success: false, message: "Failed to invite coach" });
  }
});

// Get company coach invites
router.get("/:id/invites", requireCoachingCompany, async (req, res) => {
  try {
    const companyId = parseInt(req.params.id);

    // Check if user owns this company
    const company = await storage.getCoachingCompany(companyId);
    if (!company || company.userId !== req.user!.id) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const invites = await storage.getCompanyCoachInvites(companyId);
    res.json({ success: true, data: invites });
  } catch (error) {
    console.error("Error fetching company coach invites:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch invites" });
  }
});

// Get invitation details by token
router.get("/invite/:token", async (req, res) => {
  try {
    const email = req?.user?.email;
    const { token } = req.params;

    const invite = await storage.getCompanyCoachInviteByToken(token);

    if (!invite || (email && invite?.email != email)) {
      return res
        .status(404)
        .json({ success: false, message: "Invalid or expired invitation" });
    }

    res.json({ success: true, data: invite });
  } catch (error) {
    console.error("Error fetching invitation:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch invitation" });
  }
});

// Accept coach invitation
router.post("/invite/:token/accept", requireAuth, async (req, res) => {
  try {
    const email = req?.user?.email;
    const { token } = req.params;

    const invite = await storage.getCompanyCoachInviteByToken(token);
    if (!invite || (email && invite?.email != email)) {
      return res
        .status(404)
        .json({ success: false, message: "Invalid or expired invitation" });
    }

    // Check if invitation is still valid
    if (new Date() > invite.expiresAt) {
      return res
        .status(400)
        .json({ success: false, message: "Invitation has expired" });
    }

    if (invite.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Invitation has already been processed",
      });
    }

    // Get or create coach profile for the user
    let coach = await storage.getCoachByUserId(req.user!.id);
    if (!coach) {
      // Create coach profile if it doesn't exist
      const coachData = {
        userId: req.user!.id,
        name: req.user!.displayName || invite.name,
        email: req.user!.email,
        bio: `Coach at ${invite.companyId}`,
        location: "Remote",
        expertiseAreas: [],
        languages: ["English"],
        isActive: true,
      };
      coach = await storage.createCoach(coachData);
    }

    // Create company-coach relationship
    const relationshipData = {
      companyId: invite.companyId,
      coachId: coach.id,
      invitedById: invite.invitedById,
      status: "accepted",
    };

    const relationship = await storage.createCompanyCoach(relationshipData);

    // Update invite status
    await storage.updateCompanyCoachInviteStatus(invite.id, "accepted");

    res.json({ success: true, data: relationship });
  } catch (error) {
    console.error("Error accepting coach invitation:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to accept invitation" });
  }
});

// Reject coach invitation
router.post("/invite/:token/reject", async (req, res) => {
  try {
    const email = req?.user?.email;
    const { token } = req.params;

    const invite = await storage.getCompanyCoachInviteByToken(token);
    if (!invite || (email && invite?.email != email)) {
      return res
        .status(404)
        .json({ success: false, message: "Invalid or expired invitation" });
    }

    if (invite.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Invitation has already been processed",
      });
    }

    // Update invite status to rejected
    await storage.updateCompanyCoachInviteStatus(invite.id, "rejected");

    res.json({ success: true, message: "Invitation rejected successfully" });
  } catch (error) {
    console.error("Error rejecting coach invitation:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to reject invitation" });
  }
});

// Get coaching company clients - only shows clients for engagements with their coaches
router.get("/:id/clients", requireCoachingCompany, async (req, res) => {
  try {
    const companyId = parseInt(req.params.id);

    // Check if user owns this company
    const company = await storage.getCoachingCompany(companyId);
    if (!company || company.userId !== req.user!.id) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const clients =
      await storage.getClientCompaniesByCoachingCompany(companyId);
    res.json({ success: true, data: clients });
  } catch (error) {
    console.error("Error fetching coaching company clients:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch clients" });
  }
});

// Get coaching company invoices - only shows invoices for engagements with their coaches
router.get("/:id/invoices", requireCoachingCompany, async (req, res) => {
  try {
    const companyId = parseInt(req.params.id);

    // Check if user owns this company
    const company = await storage.getCoachingCompany(companyId);
    if (!company || company.userId !== req.user!.id) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const invoices =
      await storage.getEngagementInvoicesByCoachingCompany(companyId);
    res.json({ success: true, data: invoices });
  } catch (error) {
    console.error("Error fetching coaching company invoices:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch invoices" });
  }
});

// Get coaching company engagements - all engagements for their coaches
router.get("/:id/engagements", requireCoachingCompany, async (req, res) => {
  try {
    const companyId = parseInt(req.params.id);

    // Check if user owns this company
    const company = await storage.getCoachingCompany(companyId);
    if (!company || company.userId !== req.user!.id) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const engagements =
      await storage.getEngagementsByCoachingCompany(companyId);
    res.json({ success: true, data: engagements });
  } catch (error) {
    console.error("Error fetching coaching company engagements:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch engagements" });
  }
});

export default router;
