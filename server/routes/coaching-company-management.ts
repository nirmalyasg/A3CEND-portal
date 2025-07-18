import { Router } from "express";
import { storage } from "../storage";
import { requireAuth, requireCoachingCompany } from "../middleware/auth";
import { insertEngagementCoacheeSchema } from "@shared/schema";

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

export default router;