import { Router } from "express";
import { z } from "zod";
import { storage } from "../storage";
import { requireAuth } from "../middleware/auth";
import { db } from "../db";
import { 
  insertClientCompanySchema, 
  insertEngagementSchema, 
  insertEngagementCoachSchema,
  insertEngagementCoacheeSchema,
  insertEngagementInvoiceSchema,
  insertEngagementInvitationSchema,
  insertCoachingSessionSchema,
  insertSessionNoteSchema,
  coachLearnerInvites,
  users
} from "@shared/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { randomUUID } from "crypto";
import bcrypt from "bcrypt";
import { generateInvoicePDFAsync } from "../utils/invoice-pdf";
import { MailService } from '@sendgrid/mail';

const router = Router();

// User Management for Engagement Flow
router.post("/users/by-email", requireAuth, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, error: "Email is required" });
    }
    
    const user = await storage.getUserByEmail(email);
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }
    
    res.json({ success: true, data: user });
  } catch (error) {
    console.error("Error finding user by email:", error);
    res.status(500).json({ success: false, error: "Failed to find user" });
  }
});

router.post("/users", requireAuth, async (req, res) => {
  try {
    const { email, displayName, username, userType } = req.body;
    
    if (!email || !displayName || !username) {
      return res.status(400).json({ success: false, error: "Email, displayName, and username are required" });
    }
    
    // Check if user already exists
    const existingUser = await storage.getUserByEmail(email);
    if (existingUser) {
      return res.json({ success: true, data: existingUser });
    }
    
    // Create new user
    const newUser = await storage.createUser({
      email,
      displayName,
      username,
      userType: userType || 'learner',
      password: await bcrypt.hash('defaultPassword123', 10), // Default password
      isActive: true
    });
    
    res.json({ success: true, data: newUser });
  } catch (error) {
    console.error("Error creating user:", error);
    res.status(500).json({ success: false, error: "Failed to create user" });
  }
});

// Client Company Management
router.post("/client-companies", requireAuth, async (req, res) => {
  try {
    const companyData = insertClientCompanySchema.parse(req.body);
    const company = await storage.createClientCompany(companyData);
    res.json({ success: true, data: company });
  } catch (error) {
    console.error("Error creating client company:", error);
    res.status(500).json({ success: false, error: "Failed to create client company" });
  }
});

router.get("/client-companies", requireAuth, async (req, res) => {
  try {
    const companies = await storage.getAllClientCompanies();
    res.json({ success: true, data: companies });
  } catch (error) {
    console.error("Error getting client companies:", error);
    res.status(500).json({ success: false, error: "Failed to get client companies" });
  }
});

router.get("/client-companies/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const company = await storage.getClientCompany(id);
    if (!company) {
      return res.status(404).json({ success: false, error: "Client company not found" });
    }
    res.json({ success: true, data: company });
  } catch (error) {
    console.error("Error getting client company:", error);
    res.status(500).json({ success: false, error: "Failed to get client company" });
  }
});

router.put("/client-companies/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const updateData = insertClientCompanySchema.partial().parse(req.body);
    const company = await storage.updateClientCompany(id, updateData);
    res.json({ success: true, data: company });
  } catch (error) {
    console.error("Error updating client company:", error);
    res.status(500).json({ success: false, error: "Failed to update client company" });
  }
});

router.delete("/client-companies/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const deleted = await storage.deleteClientCompany(id);
    res.json({ success: true, data: { deleted } });
  } catch (error) {
    console.error("Error deleting client company:", error);
    res.status(500).json({ success: false, error: "Failed to delete client company" });
  }
});

router.get("/client-engagements/:clientCompanyId", requireAuth, async (req, res) => {
  try {
    const clientCompanyId = parseInt(req.params.clientCompanyId);
    const engagements = await storage.getEngagementsByClientCompany(clientCompanyId);
    res.json({ success: true, data: engagements });
  } catch (error) {
    console.error("Error getting client engagements:", error);
    res.status(500).json({ success: false, error: "Failed to get client engagements" });
  }
});

// Engagement Management
router.post("/engagements", requireAuth, async (req, res) => {
  try {
    console.log("Received engagement data:", JSON.stringify(req.body, null, 2));
    
    // Extract coaches array from request body if present
    const { coaches, ...engagementDataRaw } = req.body;
    
    const engagementData = insertEngagementSchema.parse(engagementDataRaw);
    console.log("Parsed engagement data:", JSON.stringify(engagementData, null, 2));
    console.log("Coaches array:", coaches);
    
    // Handle coach ID assignment based on user type
    let coachId;
    let isCoachingCompany = false;
    
    // Check if this is a coaching company user
    const coachingCompany = await storage.getCoachingCompanyByUserId(req.user.id);
    
    if (coachingCompany) {
      isCoachingCompany = true;
      
      // For coaching companies with multiple coaches, we need at least one coach in the coaches array
      if (coaches && Array.isArray(coaches) && coaches.length > 0) {
        // Use the first coach as the primary engagement coach (for legacy compatibility)
        coachId = coaches[0];
        
        // Verify all coaches belong to this coaching company
        for (const cId of coaches) {
          const coach = await storage.getCoachById(cId);
          if (!coach) {
            return res.status(404).json({ success: false, error: `Coach with ID ${cId} not found` });
          }
          
          const isCoachMapped = await storage.getCoachingCompanyCoachMapping(coachingCompany.id, cId);
          if (!isCoachMapped) {
            return res.status(403).json({ success: false, error: `Coach ${cId} is not mapped to this coaching company` });
          }
        }
      } else if (engagementData.coachId) {
        // Fallback to single coach ID for backwards compatibility
        const coach = await storage.getCoachById(engagementData.coachId);
        if (!coach) {
          return res.status(404).json({ success: false, error: "Specified coach not found" });
        }
        
        const isCoachMapped = await storage.getCoachingCompanyCoachMapping(coachingCompany.id, engagementData.coachId);
        if (!isCoachMapped) {
          return res.status(403).json({ success: false, error: "Coach is not mapped to this coaching company" });
        }
        
        coachId = engagementData.coachId;
      } else {
        return res.status(400).json({ success: false, error: "Coaching companies must specify coach(es) for the engagement" });
      }
    } else {
      // For individual coaches, get the coach ID from the database
      const currentCoach = await storage.getCoachByUserId(req.user.id);
      if (!currentCoach) {
        return res.status(404).json({ success: false, error: "Coach not found" });
      }
      coachId = currentCoach.id;
    }
    
    // Validate client type consistency
    if (engagementData.clientType === "company" && !engagementData.clientCompanyId) {
      return res.status(400).json({ success: false, error: "Company engagements require a client company ID" });
    }
    if (engagementData.clientType === "individual" && !engagementData.clientUserId) {
      return res.status(400).json({ success: false, error: "Individual engagements require a client user ID" });
    }
    
    // Set the coach ID 
    const engagementWithCoachId = {
      ...engagementData,
      coachId: coachId
    };
    
    console.log("Final engagement data to create:", JSON.stringify(engagementWithCoachId, null, 2));
    
    const engagement = await storage.createEngagement(engagementWithCoachId);
    
    // If this is a coaching company with multiple coaches, create engagement coach associations
    if (isCoachingCompany && coaches && Array.isArray(coaches) && coaches.length > 1) {
      try {
        for (let i = 0; i < coaches.length; i++) {
          const coachAssociation = {
            engagementId: engagement.id,
            coachId: coaches[i],
            isLead: i === 0, // First coach is the lead
            role: i === 0 ? 'lead_coach' : 'coach',
            status: 'active',
            assignedAt: new Date(),
          };
          
          await storage.createEngagementCoach(coachAssociation);
        }
      } catch (coachError) {
        console.error("Error creating coach associations:", coachError);
        // Note: We don't fail the entire engagement creation if coach associations fail
        // The engagement is still valid with the primary coach
      }
    }
    
    res.json({ success: true, data: engagement });
  } catch (error) {
    console.error("Error creating engagement:", error);
    if (error instanceof z.ZodError) {
      console.error("Validation errors:", error.errors);
      return res.status(400).json({ success: false, error: "Validation failed", details: error.errors });
    }
    res.status(500).json({ success: false, error: "Failed to create engagement" });
  }
});

router.get("/engagements", requireAuth, async (req, res) => {
  try {
    const { coachId, clientCompanyId } = req.query;
    
    let engagements;
    if (coachId) {
      engagements = await storage.getEngagementsByCoach(parseInt(coachId as string));
    } else if (clientCompanyId) {
      engagements = await storage.getEngagementsByClientCompany(parseInt(clientCompanyId as string));
    } else {
      // Check if user is a coaching company
      if (req.user.userType === 'coaching_company') {
        // Get all engagements for this coaching company
        const coachingCompany = await storage.getCoachingCompanyByUserId(req.user.id);
        if (coachingCompany) {
          engagements = await storage.getEngagementsByCoachingCompany(coachingCompany.id);
        } else {
          engagements = [];
        }
      } else {
        // Return engagements for the current coach
        const currentCoach = await storage.getCoachByUserId(req.user.id);
        if (currentCoach) {
          // Check if this coach belongs to a coaching company
          const coachingCompany = await storage.getCoachingCompanyByCoachId(currentCoach.id);
          
          if (coachingCompany) {
            console.log(`[Engagement] Coach ${currentCoach.id} belongs to coaching company ${coachingCompany.id}, restricting to company engagements`);
            // Restrict to only engagements from their coaching company
            engagements = await storage.getEngagementsByCoachingCompany(coachingCompany.id);
          } else {
            console.log(`[Engagement] Coach ${currentCoach.id} is an individual coach, showing all their engagements`);
            // Standard behavior for individual coaches
            engagements = await storage.getEngagementsByCoach(currentCoach.id);
          }
        } else {
          engagements = [];
        }
      }
    }
    
    res.json({ success: true, data: engagements });
  } catch (error) {
    console.error("Error getting engagements:", error);
    res.status(500).json({ success: false, error: "Failed to get engagements" });
  }
});

router.get("/engagements/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const engagement = await storage.getEngagement(id);
    if (!engagement) {
      return res.status(404).json({ success: false, error: "Engagement not found" });
    }
    res.json({ success: true, data: engagement });
  } catch (error) {
    console.error("Error getting engagement:", error);
    res.status(500).json({ success: false, error: "Failed to get engagement" });
  }
});

router.put("/engagements/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const updateData = insertEngagementSchema.partial().parse(req.body);
    const engagement = await storage.updateEngagement(id, updateData);
    res.json({ success: true, data: engagement });
  } catch (error) {
    console.error("Error updating engagement:", error);
    res.status(500).json({ success: false, error: "Failed to update engagement" });
  }
});

router.delete("/engagements/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const deleted = await storage.deleteEngagement(id);
    res.json({ success: true, data: { deleted } });
  } catch (error) {
    console.error("Error deleting engagement:", error);
    res.status(500).json({ success: false, error: "Failed to delete engagement" });
  }
});

// Engagement Coachee Management
router.post("/engagements/:engagementId/coachees", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const coacheeData = insertEngagementCoacheeSchema.parse({
      ...req.body,
      engagementId
    });
    const coachee = await storage.createEngagementCoachee(coacheeData);
    res.json({ success: true, data: coachee });
  } catch (error) {
    console.error("Error creating engagement coachee:", error);
    res.status(500).json({ success: false, error: "Failed to create engagement coachee" });
  }
});

router.get("/engagements/:engagementId/coachees", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const coachees = await storage.getEngagementCoachees(engagementId);
    res.json({ success: true, data: coachees });
  } catch (error) {
    console.error("Error getting engagement coachees:", error);
    res.status(500).json({ success: false, error: "Failed to get engagement coachees" });
  }
});

router.put("/engagements/:engagementId/coachees/:coacheeId", requireAuth, async (req, res) => {
  try {
    const coacheeId = parseInt(req.params.coacheeId);
    const updateData = insertEngagementCoacheeSchema.partial().parse(req.body);
    const coachee = await storage.updateEngagementCoachee(coacheeId, updateData);
    res.json({ success: true, data: coachee });
  } catch (error) {
    console.error("Error updating engagement coachee:", error);
    res.status(500).json({ success: false, error: "Failed to update engagement coachee" });
  }
});

router.delete("/engagements/:engagementId/coachees/:coacheeId", requireAuth, async (req, res) => {
  try {
    const coacheeId = parseInt(req.params.coacheeId);
    const deleted = await storage.deleteEngagementCoachee(coacheeId);
    res.json({ success: true, data: { deleted } });
  } catch (error) {
    console.error("Error deleting engagement coachee:", error);
    res.status(500).json({ success: false, error: "Failed to delete engagement coachee" });
  }
});

// Enhanced Session Management with Engagement Integration
router.post("/engagements/:engagementId/sessions", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const sessionData = insertCoachingSessionSchema.parse({
      ...req.body,
      engagementId
    });
    const session = await storage.createCoachingSessionWithEngagement(sessionData);
    res.json({ success: true, data: session });
  } catch (error) {
    console.error("Error creating coaching session:", error);
    res.status(500).json({ success: false, error: "Failed to create coaching session" });
  }
});

router.get("/engagements/:engagementId/sessions", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const sessions = await storage.getCoachingSessionsByEngagement(engagementId);
    res.json({ success: true, data: sessions });
  } catch (error) {
    console.error("Error getting engagement sessions:", error);
    res.status(500).json({ success: false, error: "Failed to get engagement sessions" });
  }
});

// Enhanced Session Notes with Engagement Integration
router.post("/engagements/:engagementId/sessions/:sessionId/notes", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const sessionId = parseInt(req.params.sessionId);
    const noteData = insertSessionNoteSchema.parse({
      ...req.body,
      sessionId,
      engagementId
    });
    const note = await storage.createSessionNoteWithEngagement(noteData);
    res.json({ success: true, data: note });
  } catch (error) {
    console.error("Error creating session note:", error);
    res.status(500).json({ success: false, error: "Failed to create session note" });
  }
});

router.get("/engagements/:engagementId/notes", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const notes = await storage.getSessionNotesByEngagement(engagementId);
    res.json({ success: true, data: notes });
  } catch (error) {
    console.error("Error getting engagement notes:", error);
    res.status(500).json({ success: false, error: "Failed to get engagement notes" });
  }
});

// Engagement Analytics and Reporting
router.get("/engagements/:engagementId/analytics", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const analytics = await storage.getEngagementAnalytics(engagementId);
    res.json({ success: true, data: analytics });
  } catch (error) {
    console.error("Error getting engagement analytics:", error);
    res.status(500).json({ success: false, error: "Failed to get engagement analytics" });
  }
});

// Get existing clients for a coach
router.get("/coaches/:coachId/existing-clients", requireAuth, async (req, res) => {
  try {
    const coachId = parseInt(req.params.coachId);
    const clients = await storage.getCoachExistingClients(coachId);
    res.json({ success: true, data: clients });
  } catch (error) {
    console.error("Error getting coach existing clients:", error);
    res.status(500).json({ success: false, error: "Failed to get existing clients" });
  }
});

// Invite new individual client
router.post("/coaches/:coachId/invite-client", requireAuth, async (req, res) => {
  try {
    const coachId = parseInt(req.params.coachId);
    const { email, displayName } = req.body;
    
    // Check if user already exists
    const existingUser = await storage.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        error: "User already exists with this email" 
      });
    }
    
    // Create new user with temporary password
    const temporaryPassword = Math.random().toString(36).slice(-8) + 'A1!';
    const hashedPassword = await bcrypt.hash(temporaryPassword, 10);
    
    const newUser = await storage.createUser({
      email,
      displayName,
      username: email.split('@')[0], // Use email prefix as username
      password: hashedPassword,
      userType: 'learner',
      passwordChangeRequired: true
    });
    
    // Create coach-learner assignment
    await storage.createCoachLearnerAssignment({
      coachId,
      learnerId: newUser.id,
      assignedById: req.user.id, // Current user (coach) is assigning
      status: 'active'
    });
    
    // Send invitation email (placeholder - would need actual email service)
    // await sendInvitationEmail(email, displayName, temporaryPassword);
    
    res.json({ 
      success: true, 
      data: { 
        id: newUser.id, 
        email: newUser.email, 
        displayName: newUser.displayName 
      } 
    });
  } catch (error) {
    console.error("Error inviting client:", error);
    res.status(500).json({ success: false, error: "Failed to invite client" });
  }
});

// Invoice Management Routes
router.post("/engagements/:engagementId/invoices/generate", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const { periodStart, periodEnd } = req.body;
    
    const invoice = await storage.generateInvoiceForEngagement(engagementId, {
      start: periodStart ? new Date(periodStart) : undefined,
      end: periodEnd ? new Date(periodEnd) : undefined,
    });
    
    res.json({ success: true, data: invoice });
  } catch (error) {
    console.error("Error generating invoice:", error);
    res.status(500).json({ success: false, error: "Failed to generate invoice" });
  }
});

router.get("/engagements/:engagementId/invoices", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const invoices = await storage.getEngagementInvoices(engagementId);
    res.json({ success: true, data: invoices });
  } catch (error) {
    console.error("Error getting engagement invoices:", error);
    res.status(500).json({ success: false, error: "Failed to get invoices" });
  }
});

router.patch("/invoices/:invoiceId/status", requireAuth, async (req, res) => {
  try {
    const invoiceId = parseInt(req.params.invoiceId);
    const { status } = req.body;
    
    const invoice = await storage.updateInvoiceStatus(invoiceId, status);
    res.json({ success: true, data: invoice });
  } catch (error) {
    console.error("Error updating invoice status:", error);
    res.status(500).json({ success: false, error: "Failed to update invoice status" });
  }
});

// Get all invoices for the authenticated user (coach or coaching company)
router.get("/all-invoices", requireAuth, async (req, res) => {
  try {
    let invoices = [];
    
    if (req.user.userType === 'coaching_company') {
      // Get all invoices for coaching company's engagements
      const engagements = await storage.getCoachingCompanyEngagements(req.user.id);
      const engagementIds = engagements.map(e => e.id);
      
      for (const engagementId of engagementIds) {
        const engagementInvoices = await storage.getEngagementInvoices(engagementId);
        invoices.push(...engagementInvoices);
      }
    } else if (req.user.userType === 'coach') {
      // Get all invoices for coach's engagements
      const engagements = await storage.getCoachEngagements(req.user.id);
      const engagementIds = engagements.map(e => e.id);
      
      for (const engagementId of engagementIds) {
        const engagementInvoices = await storage.getEngagementInvoices(engagementId);
        invoices.push(...engagementInvoices);
      }
    }
    
    res.json({ success: true, data: invoices });
  } catch (error) {
    console.error("Error getting all invoices:", error);
    res.status(500).json({ success: false, error: "Failed to get invoices" });
  }
});

// Get engagements by client type
router.get("/engagements/by-client-type", requireAuth, async (req, res) => {
  try {
    const { coachId, clientType } = req.query;
    
    if (!coachId || !clientType) {
      return res.status(400).json({ success: false, error: "Coach ID and client type are required" });
    }
    
    const engagements = await storage.getEngagementsByClientType(
      parseInt(coachId as string),
      clientType as "company" | "individual"
    );
    
    res.json({ success: true, data: engagements });
  } catch (error) {
    console.error("Error getting engagements by client type:", error);
    res.status(500).json({ success: false, error: "Failed to get engagements" });
  }
});

// Get engagement with client details
router.get("/engagements/:id/with-client", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const engagement = await storage.getEngagementWithClientDetails(id);
    res.json({ success: true, data: engagement });
  } catch (error) {
    console.error("Error getting engagement with client details:", error);
    res.status(500).json({ success: false, error: "Failed to get engagement details" });
  }
});

// Coachee invitation management - integrated with existing coach-learner invite system
router.post("/engagements/:engagementId/coachees/invite", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const { email, name = "", message = "" } = req.body;
    
    // Get engagement details to find the coach
    const engagement = await storage.getEngagement(engagementId);
    if (!engagement) {
      return res.status(404).json({ success: false, error: "Engagement not found" });
    }
    
    // Get coach details
    const coach = await storage.getCoach(engagement.coachId);
    if (!coach) {
      return res.status(404).json({ success: false, error: "Coach not found" });
    }
    
    // Use the existing coach-learner invite system with engagement mapping
    const inviteData = {
      email,
      name,
      message,
      coachId: engagement.coachId,
      engagementId, // This will be stored for later mapping
      invitedBy: req.user.id,
      status: "pending"
    };
    
    // Check if invite already exists
    const existingInvite = await db
      .select()
      .from(coachLearnerInvites)
      .where(
        and(
          eq(coachLearnerInvites.coachId, engagement.coachId),
          eq(coachLearnerInvites.email, email)
        )
      )
      .limit(1);
    
    if (existingInvite.length > 0) {
      const invite = existingInvite[0];
      if (invite.learnerId) {
        // If already accepted, create the engagement coachee mapping
        const existingCoachee = await storage.getEngagementCoacheeByEmail(engagementId, email);
        if (!existingCoachee) {
          await storage.createEngagementCoachee({
            engagementId,
            userId: invite.learnerId,
            email,
            name: name || invite.name,
            role: "participant",
            status: "active"
          });
        }
        return res.json({ 
          success: true, 
          message: "Learner already accepted invite and has been added to engagement",
          data: existingCoachee 
        });
      } else {
        return res.status(409).json({
          success: false,
          error: "Invite already sent to this learner"
        });
      }
    }
    
    // Create new invite using the existing system with engagement context
    const invitation = await db
      .insert(coachLearnerInvites)
      .values({
        inviteId: randomUUID(),
        email,
        name,
        message: `${message}\n\n[ENGAGEMENT_CONTEXT:${engagementId}]`,
        coachId: engagement.coachId,
        status: "pending"
      })
      .returning();
    
    // Send invitation email using existing system
    const { sendInviteEmailToCoachee } = await import("../utils/email");
    await sendInviteEmailToCoachee({
      inviteId: invitation[0].inviteId,
      email,
      coachId: engagement.coachId,
      name,
      message,
      coachName: coach.name
    });
    
    res.json({ success: true, message: "Invitation sent successfully", data: invitation[0] });
  } catch (error) {
    console.error("Error creating coachee invitation:", error);
    res.status(500).json({ success: false, error: "Failed to create coachee invitation" });
  }
});

// Admin user management
router.get("/admin/users", requireAuth, async (req, res) => {
  try {
    const users = await storage.getAllUsers();
    res.json({ success: true, data: users });
  } catch (error) {
    console.error("Error getting users:", error);
    res.status(500).json({ success: false, error: "Failed to get users" });
  }
});

router.get("/admin/coaches", requireAuth, async (req, res) => {
  try {
    const coaches = await storage.getAllCoaches();
    res.json({ success: true, data: coaches });
  } catch (error) {
    console.error("Error getting coaches:", error);
    res.status(500).json({ success: false, error: "Failed to get coaches" });
  }
});

router.get("/engagements/:engagementId/coachees", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const coachees = await storage.getEngagementCoachees(engagementId);
    res.json({ success: true, data: coachees });
  } catch (error) {
    console.error("Error getting engagement coachees:", error);
    res.status(500).json({ success: false, error: "Failed to get engagement coachees" });
  }
});

router.get("/coachees/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const coachee = await storage.getEngagementCoachee(id);
    if (!coachee) {
      return res.status(404).json({ success: false, error: "Coachee not found" });
    }
    res.json({ success: true, data: coachee });
  } catch (error) {
    console.error("Error getting coachee:", error);
    res.status(500).json({ success: false, error: "Failed to get coachee" });
  }
});

router.put("/coachees/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const updateData = insertEngagementCoacheeSchema.partial().parse(req.body);
    const coachee = await storage.updateEngagementCoachee(id, updateData);
    res.json({ success: true, data: coachee });
  } catch (error) {
    console.error("Error updating coachee:", error);
    res.status(500).json({ success: false, error: "Failed to update coachee" });
  }
});

router.delete("/coachees/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const deleted = await storage.deleteEngagementCoachee(id);
    res.json({ success: true, data: { deleted } });
  } catch (error) {
    console.error("Error deleting coachee:", error);
    res.status(500).json({ success: false, error: "Failed to delete coachee" });
  }
});

// Engagement Invoice Management
router.post("/engagements/:engagementId/invoices", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const invoiceData = insertEngagementInvoiceSchema.parse({
      ...req.body,
      engagementId
    });
    const invoice = await storage.createEngagementInvoice(invoiceData);
    res.json({ success: true, data: invoice });
  } catch (error) {
    console.error("Error creating engagement invoice:", error);
    res.status(500).json({ success: false, error: "Failed to create engagement invoice" });
  }
});

router.get("/engagements/:engagementId/invoices", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const invoices = await storage.getEngagementInvoices(engagementId);
    res.json({ success: true, data: invoices });
  } catch (error) {
    console.error("Error getting engagement invoices:", error);
    res.status(500).json({ success: false, error: "Failed to get engagement invoices" });
  }
});

router.get("/invoices/all", requireAuth, async (req, res) => {
  try {
    const invoices = await storage.getAllEngagementInvoices();
    res.json({ success: true, data: invoices });
  } catch (error) {
    console.error("Error getting all invoices:", error);
    res.status(500).json({ success: false, error: "Failed to get all invoices" });
  }
});

router.get("/invoices/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const invoice = await storage.getEngagementInvoice(id);
    if (!invoice) {
      return res.status(404).json({ success: false, error: "Invoice not found" });
    }
    res.json({ success: true, data: invoice });
  } catch (error) {
    console.error("Error getting invoice:", error);
    res.status(500).json({ success: false, error: "Failed to get invoice" });
  }
});

router.put("/invoices/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const updateData = insertEngagementInvoiceSchema.partial().parse(req.body);
    const invoice = await storage.updateEngagementInvoice(id, updateData);
    res.json({ success: true, data: invoice });
  } catch (error) {
    console.error("Error updating invoice:", error);
    res.status(500).json({ success: false, error: "Failed to update invoice" });
  }
});

router.delete("/invoices/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const deleted = await storage.deleteEngagementInvoice(id);
    res.json({ success: true, data: { deleted } });
  } catch (error) {
    console.error("Error deleting invoice:", error);
    res.status(500).json({ success: false, error: "Failed to delete invoice" });
  }
});

// PDF Generation and Email Sending Routes
router.get("/invoices/:id/pdf", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const invoice = await storage.getEngagementInvoice(id);
    
    if (!invoice) {
      return res.status(404).json({ success: false, error: "Invoice not found" });
    }

    const pdfBuffer = await generateInvoicePDFAsync(invoice);
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="invoice-${invoice.invoiceNumber}.pdf"`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error("Error generating invoice PDF:", error);
    res.status(500).json({ success: false, error: "Failed to generate invoice PDF" });
  }
});

router.post("/invoices/:id/send", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const invoice = await storage.getEngagementInvoice(id);
    
    if (!invoice) {
      return res.status(404).json({ success: false, error: "Invoice not found" });
    }

    // Generate PDF
    const pdfBuffer = await generateInvoicePDFAsync(invoice);
    
    // Setup SendGrid
    const mailService = new MailService();
    mailService.setApiKey(process.env.SENDGRID_API_KEY!);
    
    const msg = {
      to: invoice.recipientEmail,
      from: invoice.providerEmail,
      subject: `Invoice ${invoice.invoiceNumber} from ${invoice.providerName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Invoice ${invoice.invoiceNumber}</h2>
          <p>Dear ${invoice.recipientName},</p>
          <p>Please find attached your invoice for the ${invoice.engagementTitle} engagement.</p>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #333;">Invoice Details:</h3>
            <p><strong>Invoice Number:</strong> ${invoice.invoiceNumber}</p>
            <p><strong>Issue Date:</strong> ${new Date(invoice.issueDate).toLocaleDateString()}</p>
            <p><strong>Due Date:</strong> ${new Date(invoice.dueDate).toLocaleDateString()}</p>
            <p><strong>Amount:</strong> ${new Intl.NumberFormat('en-US', {
              style: 'currency',
              currency: invoice.currency,
            }).format((invoice.totalAmount || invoice.amount) / 100)}</p>
          </div>
          
          ${invoice.paymentInstructions ? `
            <div style="background-color: #e3f2fd; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <h4 style="margin-top: 0; color: #1976d2;">Payment Instructions:</h4>
              <p>${invoice.paymentInstructions}</p>
            </div>
          ` : ''}
          
          <p>If you have any questions about this invoice, please don't hesitate to contact us.</p>
          <p>Thank you for your business!</p>
          
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0;">
            <p style="margin: 0; color: #666;">Best regards,<br>
            ${invoice.providerName}<br>
            ${invoice.providerEmail}</p>
          </div>
        </div>
      `,
      attachments: [
        {
          content: pdfBuffer.toString('base64'),
          filename: `invoice-${invoice.invoiceNumber}.pdf`,
          type: 'application/pdf',
          disposition: 'attachment'
        }
      ]
    };

    await mailService.send(msg);
    
    // Update invoice status to 'sent'
    await storage.updateEngagementInvoice(id, { 
      status: 'sent',
      updatedAt: new Date()
    });

    res.json({ success: true, message: "Invoice sent successfully" });
  } catch (error) {
    console.error("Error sending invoice:", error);
    res.status(500).json({ success: false, error: "Failed to send invoice" });
  }
});

// Enhanced Session Management with Engagement Linkages
router.post("/engagements/:engagementId/sessions", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const sessionData = insertCoachingSessionSchema.parse({
      ...req.body,
      engagementId,
      createdBy: req.user.id
    });
    const session = await storage.createCoachingSessionWithEngagement(sessionData);
    res.json({ success: true, data: session });
  } catch (error) {
    console.error("Error creating session with engagement:", error);
    res.status(500).json({ success: false, error: "Failed to create session with engagement" });
  }
});

router.get("/engagements/:engagementId/sessions", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const sessions = await storage.getCoachingSessionsByEngagement(engagementId);
    res.json({ success: true, data: sessions });
  } catch (error) {
    console.error("Error getting engagement sessions:", error);
    res.status(500).json({ success: false, error: "Failed to get engagement sessions" });
  }
});

router.get("/coachees/:coacheeId/sessions", requireAuth, async (req, res) => {
  try {
    const coacheeId = parseInt(req.params.coacheeId);
    const sessions = await storage.getCoachingSessionsByCoachee(coacheeId);
    res.json({ success: true, data: sessions });
  } catch (error) {
    console.error("Error getting coachee sessions:", error);
    res.status(500).json({ success: false, error: "Failed to get coachee sessions" });
  }
});

// Enhanced Session Notes with Engagement Linkages
router.post("/engagements/:engagementId/notes", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const noteData = insertSessionNoteSchema.parse({
      ...req.body,
      engagementId,
      authorId: req.user.id
    });
    const note = await storage.createSessionNoteWithEngagement(noteData);
    res.json({ success: true, data: note });
  } catch (error) {
    console.error("Error creating session note with engagement:", error);
    res.status(500).json({ success: false, error: "Failed to create session note with engagement" });
  }
});

router.get("/engagements/:engagementId/notes", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const notes = await storage.getSessionNotesByEngagement(engagementId);
    res.json({ success: true, data: notes });
  } catch (error) {
    console.error("Error getting engagement notes:", error);
    res.status(500).json({ success: false, error: "Failed to get engagement notes" });
  }
});

router.get("/coachees/:coacheeId/notes", requireAuth, async (req, res) => {
  try {
    const coacheeId = parseInt(req.params.coacheeId);
    const notes = await storage.getSessionNotesByCoachee(coacheeId);
    res.json({ success: true, data: notes });
  } catch (error) {
    console.error("Error getting coachee notes:", error);
    res.status(500).json({ success: false, error: "Failed to get coachee notes" });
  }
});

// Analytics and Reporting
router.get("/engagements/:engagementId/analytics", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const analytics = await storage.getEngagementAnalytics(engagementId);
    res.json({ success: true, data: analytics });
  } catch (error) {
    console.error("Error getting engagement analytics:", error);
    res.status(500).json({ success: false, error: "Failed to get engagement analytics" });
  }
});

router.get("/coachees/:coacheeId/analytics", requireAuth, async (req, res) => {
  try {
    const coacheeId = parseInt(req.params.coacheeId);
    const analytics = await storage.getCoacheeAnalytics(coacheeId);
    res.json({ success: true, data: analytics });
  } catch (error) {
    console.error("Error getting coachee analytics:", error);
    res.status(500).json({ success: false, error: "Failed to get coachee analytics" });
  }
});

// Engagement Coach Management Routes
router.post("/engagements/:engagementId/coaches", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const coachData = insertEngagementCoachSchema.parse({
      ...req.body,
      engagementId
    });
    const coach = await storage.createEngagementCoach(coachData);
    res.json({ success: true, data: coach });
  } catch (error) {
    console.error("Error creating engagement coach:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ success: false, error: "Validation failed", details: error.errors });
    }
    res.status(500).json({ success: false, error: "Failed to create engagement coach" });
  }
});

router.get("/engagements/:engagementId/coaches", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const coaches = await storage.getEngagementCoaches(engagementId);
    res.json({ success: true, data: coaches });
  } catch (error) {
    console.error("Error getting engagement coaches:", error);
    res.status(500).json({ success: false, error: "Failed to get engagement coaches" });
  }
});

router.put("/engagements/:engagementId/coaches/:coachId", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const coachId = parseInt(req.params.coachId);
    const updateData = insertEngagementCoachSchema.partial().parse(req.body);
    const coach = await storage.updateEngagementCoach(coachId, updateData);
    res.json({ success: true, data: coach });
  } catch (error) {
    console.error("Error updating engagement coach:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ success: false, error: "Validation failed", details: error.errors });
    }
    res.status(500).json({ success: false, error: "Failed to update engagement coach" });
  }
});

router.delete("/engagements/:engagementId/coaches/:coachId", requireAuth, async (req, res) => {
  try {
    const coachId = parseInt(req.params.coachId);
    const deleted = await storage.deleteEngagementCoach(coachId);
    res.json({ success: true, data: { deleted } });
  } catch (error) {
    console.error("Error deleting engagement coach:", error);
    res.status(500).json({ success: false, error: "Failed to delete engagement coach" });
  }
});

// Engagement Invitation Management Routes
router.post("/engagements/:engagementId/invitations", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const invitationData = insertEngagementInvitationSchema.parse({
      ...req.body,
      engagementId,
      invitedBy: req.user!.id
    });

    // Create the invitation
    const invitation = await storage.createEngagementInvitation(invitationData);

    // Get engagement and inviter details for email
    const engagement = await storage.getEngagement(engagementId);
    const inviter = await storage.getUser(req.user!.id);
    
    if (!engagement || !inviter) {
      return res.status(404).json({ success: false, error: "Engagement or inviter not found" });
    }

    // Get coaching company details
    let companyName = "A3cend Platform";
    if (req.user!.userType === "coaching_company") {
      const coachingCompany = await storage.getCoachingCompanyByUserId(req.user!.id);
      if (coachingCompany) {
        companyName = coachingCompany.companyName;
      }
    }

    // Import and send invitation email
    const { sendEngagementInvitationEmail } = await import("../services/engagement-invitation-service");
    const emailSent = await sendEngagementInvitationEmail({
      invitation,
      engagement,
      inviterName: inviter.displayName || inviter.username,
      companyName
    });

    if (!emailSent) {
      console.warn("Failed to send invitation email, but invitation was created");
    }

    res.json({ 
      success: true, 
      data: invitation,
      emailSent
    });
  } catch (error) {
    console.error("Error creating engagement invitation:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ success: false, error: "Validation failed", details: error.errors });
    }
    res.status(500).json({ success: false, error: "Failed to create engagement invitation" });
  }
});

router.get("/engagements/:engagementId/invitations", requireAuth, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const invitations = await storage.getEngagementInvitations(engagementId);
    res.json({ success: true, data: invitations });
  } catch (error) {
    console.error("Error getting engagement invitations:", error);
    res.status(500).json({ success: false, error: "Failed to get engagement invitations" });
  }
});

router.get("/invitations/:token", async (req, res) => {
  try {
    const token = req.params.token;
    const invitation = await storage.getEngagementInvitationByToken(token);
    
    if (!invitation) {
      return res.status(404).json({ success: false, error: "Invitation not found" });
    }

    if (invitation.status !== "pending") {
      return res.status(400).json({ success: false, error: "Invitation has already been processed" });
    }

    if (new Date() > invitation.expiresAt) {
      return res.status(400).json({ success: false, error: "Invitation has expired" });
    }

    // Get engagement details
    const engagement = await storage.getEngagement(invitation.engagementId);
    
    res.json({ 
      success: true, 
      data: { 
        invitation, 
        engagement 
      } 
    });
  } catch (error) {
    console.error("Error getting invitation by token:", error);
    res.status(500).json({ success: false, error: "Failed to get invitation" });
  }
});

router.post("/invitations/:token/accept", async (req, res) => {
  try {
    const token = req.params.token;
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ success: false, error: "Username and password are required" });
    }

    // Accept the invitation (this creates the user and adds them to the engagement)
    const result = await storage.acceptEngagementInvitation(token, {
      username,
      password: await bcrypt.hash(password, 10),
    });

    res.json({ 
      success: true, 
      data: {
        user: { ...result.user, password: undefined }, // Don't send password back
        invitation: result.invitation
      }
    });
  } catch (error) {
    console.error("Error accepting engagement invitation:", error);
    res.status(400).json({ success: false, error: error.message || "Failed to accept invitation" });
  }
});

router.delete("/invitations/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const deleted = await storage.deleteEngagementInvitation(id);
    res.json({ success: true, data: { deleted } });
  } catch (error) {
    console.error("Error deleting engagement invitation:", error);
    res.status(500).json({ success: false, error: "Failed to delete engagement invitation" });
  }
});

router.post("/invitations/:id/resend", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const invitation = await storage.getEngagementInvitation(id);
    
    if (!invitation) {
      return res.status(404).json({ success: false, error: "Invitation not found" });
    }

    const engagement = await storage.getEngagement(invitation.engagementId);
    const inviter = await storage.getUser(req.user!.id);
    
    if (!engagement || !inviter) {
      return res.status(404).json({ success: false, error: "Engagement or inviter not found" });
    }

    // Get coaching company details
    let companyName = "A3cend Platform";
    if (req.user!.userType === "coaching_company") {
      const coachingCompany = await storage.getCoachingCompanyByUserId(req.user!.id);
      if (coachingCompany) {
        companyName = coachingCompany.companyName;
      }
    }

    // Send reminder email
    const { sendInvitationReminderEmail } = await import("../services/engagement-invitation-service");
    const emailSent = await sendInvitationReminderEmail({
      invitation,
      engagement,
      inviterName: inviter.displayName || inviter.username,
      companyName
    });

    res.json({ 
      success: true, 
      message: "Invitation reminder sent",
      emailSent
    });
  } catch (error) {
    console.error("Error resending engagement invitation:", error);
    res.status(500).json({ success: false, error: "Failed to resend invitation" });
  }
});

// Individual invoice route with access control - prevent HTTP method errors
router.get("/invoices/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const invoiceId = parseInt(id);
    const invoice = await storage.getEngagementInvoiceById(invoiceId);
    
    if (!invoice) {
      return res.status(404).json({ success: false, error: "Invoice not found" });
    }
    
    // Check access control - user can only view invoices for their engagements
    let hasAccess = false;
    
    if (req.user.userType === 'coaching_company') {
      // Get all engagements for coaching company
      const engagements = await storage.getCoachingCompanyEngagements(req.user.id);
      const engagementIds = engagements.map(e => e.id);
      
      // Check if this invoice belongs to any of their engagements
      for (const engagementId of engagementIds) {
        const engagementInvoices = await storage.getEngagementInvoices(engagementId);
        if (engagementInvoices.some(inv => inv.id === invoiceId)) {
          hasAccess = true;
          break;
        }
      }
    } else if (req.user.userType === 'coach') {
      // Get all engagements for coach
      const engagements = await storage.getCoachEngagements(req.user.id);
      const engagementIds = engagements.map(e => e.id);
      
      // Check if this invoice belongs to any of their engagements
      for (const engagementId of engagementIds) {
        const engagementInvoices = await storage.getEngagementInvoices(engagementId);
        if (engagementInvoices.some(inv => inv.id === invoiceId)) {
          hasAccess = true;
          break;
        }
      }
    }
    
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: "Access denied - you don't have permission to view this invoice" });
    }
    
    res.json({ success: true, data: invoice });
  } catch (error) {
    console.error("Error fetching invoice:", error);
    res.status(500).json({ success: false, error: "Failed to fetch invoice" });
  }
});

export default router;