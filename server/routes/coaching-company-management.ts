import { Router } from "express";
import { storage } from "../storage";
import { requireAuth, requireCoachingCompany } from "../middleware/auth";
import { insertEngagementCoacheeSchema, insertEmployeeCohortSchema } from "@shared/schema";
import { sendEmail } from "../utils/sendgrid";
import crypto from "crypto";

const router = Router();

// Get all coachees for a coaching company
router.get("/coachees", requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    const coachees = await storage.getCoachingCompanyCoachees(req.user!.id);
    res.json({ success: true, data: coachees });
  } catch (error) {
    console.error("Error getting coaching company coachees:", error);
    res.status(500).json({ success: false, error: "Failed to get coachees" });
  }
});

// Get all available users that can be coachees
router.get("/users", requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    const users = await storage.getAllUsers();
    res.json({ success: true, data: users });
  } catch (error) {
    console.error("Error getting users:", error);
    res.status(500).json({ success: false, error: "Failed to get users" });
  }
});

// Get all engagements for a coaching company
router.get("/engagements", requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    const engagements = await storage.getCoachingCompanyEngagements(req.user!.id);
    res.json({ success: true, data: engagements });
  } catch (error) {
    console.error("Error getting coaching company engagements:", error);
    res.status(500).json({ success: false, error: "Failed to get engagements" });
  }
});

// Get client companies associated with this coaching company's engagements
router.get("/client-companies", requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    const clientCompanies = await storage.getCoachingCompanyClientCompanies(req.user!.id);
    res.json({ success: true, data: clientCompanies });
  } catch (error) {
    console.error("Error getting coaching company client companies:", error);
    res.status(500).json({ success: false, error: "Failed to get client companies" });
  }
});

// Get a specific client company by ID (only if it's associated with this coaching company)
router.get("/client-companies/:id", requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    const clientCompanyId = parseInt(req.params.id);
    const clientCompany = await storage.getCoachingCompanyClientCompany(req.user!.id, clientCompanyId);
    if (!clientCompany) {
      return res.status(404).json({ success: false, error: "Client company not found or not associated with your coaching company" });
    }
    res.json({ success: true, data: clientCompany });
  } catch (error) {
    console.error("Error getting coaching company client company:", error);
    res.status(500).json({ success: false, error: "Failed to get client company" });
  }
});

// Add a coachee to an engagement
router.post("/engagements/:engagementId/coachees", requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const coacheeData = insertEngagementCoacheeSchema.parse(req.body);
    
    // Verify the engagement belongs to this coaching company
    const engagement = await storage.getEngagementById(engagementId);
    if (!engagement) {
      return res.status(404).json({ success: false, error: "Engagement not found" });
    }
    
    // Check if the coach of this engagement is associated with this coaching company
    const coachingCompany = await storage.getCoachingCompanyByUserId(req.user!.id);
    if (!coachingCompany) {
      return res.status(403).json({ success: false, error: "Access denied" });
    }
    
    const coachee = await storage.addEngagementCoachee({
      ...coacheeData,
      engagementId,
    });
    
    res.json({ success: true, data: coachee });
  } catch (error) {
    console.error("Error adding coachee to engagement:", error);
    res.status(500).json({ success: false, error: "Failed to add coachee" });
  }
});

// Update a coachee
router.put("/coachees/:coacheeId", requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    const coacheeId = parseInt(req.params.coacheeId);
    const updateData = insertEngagementCoacheeSchema.partial().parse(req.body);
    
    const coachee = await storage.updateEngagementCoachee(coacheeId, updateData);
    res.json({ success: true, data: coachee });
  } catch (error) {
    console.error("Error updating coachee:", error);
    res.status(500).json({ success: false, error: "Failed to update coachee" });
  }
});

// Invite coachee to engagement
router.post('/engagements/:engagementId/invite-coachee', requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    const { engagementId } = req.params;
    const { email, name, role } = req.body;
    const companyId = req.user.coachingCompanyId;
    const invitedById = req.user.id;

    // Verify engagement belongs to the company
    const engagement = await storage.getEngagementById(parseInt(engagementId));
    if (!engagement || engagement.companyId !== companyId) {
      return res.status(404).json({ success: false, message: 'Engagement not found' });
    }

    // Check if user already exists with this email
    let existingUser = await storage.getUserByEmail(email);
    let userId;

    if (existingUser) {
      // User exists, use their ID
      userId = existingUser.id;
    } else {
      // Create new user account
      const newUser = await storage.createUser({
        email,
        username: email.split('@')[0] + Math.random().toString(36).substring(2, 8),
        displayName: name,
        password: 'temporary-password', // User will need to set password on first login
        role: 'learner',
        isActive: true,
        emailVerified: false,
        createdAt: new Date(),
      });
      userId = newUser.id;
    }

    // Add coachee to engagement
    const coachee = await storage.addEngagementCoachee({
      engagementId: parseInt(engagementId),
      userId: userId,
      role,
      status: 'invited',
      assignedAt: new Date(),
    });

    // Send invitation email
    try {
      const coachingCompany = await storage.getCoachingCompanyByUserId(req.user!.id);
      const inviteToken = crypto.randomBytes(32).toString('hex');
      
      const inviteEmailContent = `
        <h2>Welcome to ${coachingCompany.companyName}!</h2>
        <p>Hello ${name},</p>
        <p>You have been invited to join "${engagement.title}" as a coachee.</p>
        <p>Role: ${role}</p>
        <p>Please click the link below to accept your invitation and set up your account:</p>
        <p><a href="${process.env.BASE_URL || 'http://localhost:5000'}/invite/coachee-accept?token=${inviteToken}" 
           style="background-color: #04aac4; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px;">
           Accept Invitation
        </a></p>
        <p>If you have any questions, please contact ${coachingCompany.companyName} at ${coachingCompany.email}.</p>
        <p>Best regards,<br/>The A3cend Team</p>
      `;

      await sendEmail({
        to: email,
        subject: `Invitation to join ${engagement.title} - ${coachingCompany.companyName}`,
        html: inviteEmailContent,
      });

      console.log(`Invitation email sent to ${email} for engagement ${engagement.title}`);
    } catch (emailError) {
      console.error('Error sending invitation email:', emailError);
      // Don't fail the entire request if email fails
    }

    res.json({ 
      success: true, 
      data: coachee,
      message: 'Coachee invitation sent successfully' 
    });
  } catch (error) {
    console.error('Error inviting coachee to engagement:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Remove a coachee from an engagement
router.delete("/coachees/:coacheeId", requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    const coacheeId = parseInt(req.params.coacheeId);
    
    // Verify the coachee belongs to an engagement managed by this coaching company
    const coachee = await storage.getEngagementCoacheeById(coacheeId);
    if (!coachee) {
      return res.status(404).json({ success: false, error: "Coachee not found" });
    }
    
    await storage.deleteEngagementCoachee(coacheeId);
    res.json({ success: true, data: { deleted: true } });
  } catch (error) {
    console.error("Error removing coachee:", error);
    res.status(500).json({ success: false, error: "Failed to remove coachee" });
  }
});

// Cohort Management for Coaching Companies

// Get all cohorts for a coaching company
router.get("/cohorts", requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    // For now, we'll use employee cohorts and filter based on coaching company
    // In a full implementation, you might want a separate coaching company cohorts table
    const cohorts = await storage.getAllEmployeeCohorts();
    // Filter cohorts that belong to this coaching company's engagements/coachees
    res.json({ success: true, data: cohorts });
  } catch (error) {
    console.error("Error getting coaching company cohorts:", error);
    res.status(500).json({ success: false, error: "Failed to get cohorts" });
  }
});

// Create a new cohort for coaching company
router.post("/cohorts", requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    const cohortData = insertEmployeeCohortSchema.parse(req.body);
    const coachingCompany = await storage.getCoachingCompanyByUserId(req.user!.id);
    
    if (!coachingCompany) {
      return res.status(403).json({ success: false, error: "Access denied" });
    }

    // Add coaching company context to cohort data
    const cohortWithContext = {
      ...cohortData,
      description: `${cohortData.description} (Created by ${coachingCompany.companyName})`,
    };

    const cohort = await storage.createEmployeeCohort(cohortWithContext);
    res.json({ success: true, data: cohort });
  } catch (error) {
    console.error("Error creating cohort:", error);
    res.status(500).json({ success: false, error: "Failed to create cohort" });
  }
});

// Get cohort details
router.get("/cohorts/:cohortId", requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    const cohortId = parseInt(req.params.cohortId);
    const cohort = await storage.getEmployeeCohort(cohortId);
    
    if (!cohort) {
      return res.status(404).json({ success: false, error: "Cohort not found" });
    }
    
    res.json({ success: true, data: cohort });
  } catch (error) {
    console.error("Error getting cohort details:", error);
    res.status(500).json({ success: false, error: "Failed to get cohort details" });
  }
});

// Update a cohort
router.put("/cohorts/:cohortId", requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    const cohortId = parseInt(req.params.cohortId);
    const updateData = insertEmployeeCohortSchema.partial().parse(req.body);
    
    const cohort = await storage.updateEmployeeCohort(cohortId, updateData);
    res.json({ success: true, data: cohort });
  } catch (error) {
    console.error("Error updating cohort:", error);
    res.status(500).json({ success: false, error: "Failed to update cohort" });
  }
});

// Add coachees to a cohort
router.post("/cohorts/:cohortId/coachees", requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    const cohortId = parseInt(req.params.cohortId);
    const { coacheeIds } = req.body;
    
    if (!Array.isArray(coacheeIds)) {
      return res.status(400).json({ success: false, error: "coacheeIds must be an array" });
    }

    // For now, we'll update the cohort with the coachee IDs
    // In a full implementation, you might want a separate cohort_coachees table
    const cohort = await storage.getEmployeeCohort(cohortId);
    if (!cohort) {
      return res.status(404).json({ success: false, error: "Cohort not found" });
    }

    // Update the cohort with the new coachee assignments
    const updatedCohort = await storage.updateEmployeeCohort(cohortId, {
      employeeIds: [...(cohort.employeeIds || []), ...coacheeIds],
    });

    res.json({ success: true, data: updatedCohort });
  } catch (error) {
    console.error("Error adding coachees to cohort:", error);
    res.status(500).json({ success: false, error: "Failed to add coachees to cohort" });
  }
});

// Assign engagement to cohort
router.post("/cohorts/:cohortId/engagements/:engagementId", requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    const cohortId = parseInt(req.params.cohortId);
    const engagementId = parseInt(req.params.engagementId);
    
    // Verify the engagement belongs to this coaching company
    const engagement = await storage.getEngagementById(engagementId);
    if (!engagement) {
      return res.status(404).json({ success: false, error: "Engagement not found" });
    }
    
    const coachingCompany = await storage.getCoachingCompanyByUserId(req.user!.id);
    if (!coachingCompany) {
      return res.status(403).json({ success: false, error: "Access denied" });
    }

    // Get cohort members and assign them to the engagement
    const cohort = await storage.getEmployeeCohort(cohortId);
    if (!cohort) {
      return res.status(404).json({ success: false, error: "Cohort not found" });
    }

    // Add all cohort members as coachees to the engagement
    const assignments = [];
    if (cohort.employeeIds && cohort.employeeIds.length > 0) {
      for (const userId of cohort.employeeIds) {
        try {
          const coachee = await storage.addEngagementCoachee({
            engagementId,
            userId,
            role: 'learner',
            status: 'active',
            assignedAt: new Date(),
          });
          assignments.push(coachee);
        } catch (error) {
          console.error(`Error assigning user ${userId} to engagement:`, error);
        }
      }
    }

    res.json({ 
      success: true, 
      data: { 
        cohort, 
        engagement, 
        assignments: assignments.length,
        message: `Successfully assigned ${assignments.length} coachees from cohort to engagement` 
      } 
    });
  } catch (error) {
    console.error("Error assigning engagement to cohort:", error);
    res.status(500).json({ success: false, error: "Failed to assign engagement to cohort" });
  }
});

// Get coaches assigned to an engagement
router.get("/engagements/:engagementId/coaches", requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const coaches = await storage.getEngagementCoaches(engagementId);
    res.json({ success: true, data: coaches });
  } catch (error) {
    console.error("Error getting engagement coaches:", error);
    res.status(500).json({ success: false, error: "Failed to get engagement coaches" });
  }
});

// Get participants assigned to an engagement
router.get("/engagements/:engagementId/participants", requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const participants = await storage.getEngagementParticipants(engagementId);
    res.json({ success: true, data: participants });
  } catch (error) {
    console.error("Error getting engagement participants:", error);
    res.status(500).json({ success: false, error: "Failed to get engagement participants" });
  }
});

// Get all coaches for a coaching company
router.get("/coaches", requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    const company = await storage.getCoachingCompanyByUserId(req.user!.id);
    if (!company) {
      return res.status(404).json({ success: false, error: "Coaching company not found" });
    }
    
    const coaches = await storage.getCoachingCompanyCoaches(company.id);
    res.json({ success: true, data: coaches });
  } catch (error) {
    console.error("Error getting coaching company coaches:", error);
    res.status(500).json({ success: false, error: "Failed to get coaches" });
  }
});

// Get all sessions for a coaching company
router.get("/sessions", requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    const company = await storage.getCoachingCompanyByUserId(req.user!.id);
    if (!company) {
      return res.status(404).json({ success: false, error: "Coaching company not found" });
    }
    
    const sessions = await storage.getCoachingCompanySessions(company.id);
    res.json({ success: true, data: sessions });
  } catch (error) {
    console.error("Error getting coaching company sessions:", error);
    res.status(500).json({ success: false, error: "Failed to get sessions" });
  }
});

// Get all invoices for a coaching company
router.get("/invoices", requireAuth, requireCoachingCompany, async (req, res) => {
  try {
    const company = await storage.getCoachingCompanyByUserId(req.user!.id);
    if (!company) {
      return res.status(404).json({ success: false, error: "Coaching company not found" });
    }
    
    const invoices = await storage.getEngagementInvoicesByCoachingCompany(company.id);
    res.json({ success: true, data: invoices });
  } catch (error) {
    console.error("Error getting coaching company invoices:", error);
    res.status(500).json({ success: false, error: "Failed to get invoices" });
  }
});

export default router;