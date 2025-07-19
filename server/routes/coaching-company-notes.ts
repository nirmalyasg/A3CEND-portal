import express from "express";
import { storage } from "../storage";
import { requireAuth, requireCoachingCompanyAuth } from "../middleware/auth";

const router = express.Router();

// Get session notes with filtering
router.get("/session-notes", requireCoachingCompanyAuth, async (req, res) => {
  try {
    const companyId = req.user?.coachingCompanyId;
    const { engagement, coachee } = req.query;

    if (!companyId) {
      return res.status(400).json({
        success: false,
        message: "Invalid coaching company"
      });
    }

    let notes = await storage.getCoachingCompanySessionNotes(companyId);

    // Filter by engagement if specified
    if (engagement) {
      notes = notes.filter(note => note.engagementId === parseInt(engagement as string));
    }

    // Filter by coachee if specified
    if (coachee) {
      notes = notes.filter(note => note.learnerId === parseInt(coachee as string));
    }

    res.json({
      success: true,
      data: notes
    });
  } catch (error) {
    console.error("Error fetching session notes:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch session notes"
    });
  }
});

// Get coaching company sessions
router.get("/sessions", requireCoachingCompanyAuth, async (req, res) => {
  try {
    const companyId = req.user?.coachingCompanyId;
    const { engagement, coachee } = req.query;

    if (!companyId) {
      return res.status(400).json({
        success: false,
        message: "Invalid coaching company"
      });
    }

    let sessions = await storage.getCoachingCompanySessions(companyId);

    // Filter by engagement if specified
    if (engagement) {
      sessions = sessions.filter(session => session.engagementId === parseInt(engagement as string));
    }

    // Filter by coachee if specified
    if (coachee) {
      sessions = sessions.filter(session => session.learnerId === parseInt(coachee as string));
    }

    res.json({
      success: true,
      data: sessions
    });
  } catch (error) {
    console.error("Error fetching sessions:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch sessions"
    });
  }
});

// Get note templates
router.get("/note-templates", requireCoachingCompanyAuth, async (req, res) => {
  try {
    const companyId = req.user?.coachingCompanyId;

    if (!companyId) {
      return res.status(400).json({
        success: false,
        message: "Invalid coaching company"
      });
    }

    const templates = await storage.getCoachingCompanyNoteTemplates(companyId);

    res.json({
      success: true,
      data: templates
    });
  } catch (error) {
    console.error("Error fetching note templates:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch note templates"
    });
  }
});

// Create note template
router.post("/note-templates", requireCoachingCompanyAuth, async (req, res) => {
  try {
    const companyId = req.user?.coachingCompanyId;
    const { name, description, sections } = req.body;

    if (!companyId) {
      return res.status(400).json({
        success: false,
        message: "Invalid coaching company"
      });
    }

    if (!name || !description || !sections || !Array.isArray(sections)) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: name, description, sections"
      });
    }

    const templateData = {
      title: name,
      description,
      category: "coaching_company",
      templateType: "structured",
      content: {
        sections: sections.map((section, index) => ({
          id: `section_${index + 1}`,
          title: section.title,
          placeholder: section.placeholder,
          required: section.required || false,
          type: "textarea"
        }))
      },
      organizationId: companyId,
      createdBy: req.user.id,
      isActive: true
    };

    const template = await storage.createNoteTemplate(templateData);

    res.json({
      success: true,
      data: template
    });
  } catch (error) {
    console.error("Error creating note template:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create note template"
    });
  }
});

// Get analytics
router.get("/analytics", requireCoachingCompanyAuth, async (req, res) => {
  try {
    const companyId = req.user?.coachingCompanyId;
    const { engagement, coachee, range } = req.query;

    if (!companyId) {
      return res.status(400).json({
        success: false,
        message: "Invalid coaching company"
      });
    }

    const analytics = await storage.getCoachingCompanyAnalytics(companyId, {
      engagementId: engagement ? parseInt(engagement as string) : undefined,
      coacheeId: coachee ? parseInt(coachee as string) : undefined,
      timeRange: range as string || "30d"
    });

    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    console.error("Error fetching analytics:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch analytics"
    });
  }
});

// Get specific note template
router.get('/note-templates/:id', requireCoachingCompanyAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const templateId = parseInt(req.params.id);
    const template = await storage.getNoteTemplate(templateId);
    
    if (!template) {
      return res.status(404).json({ success: false, message: 'Template not found' });
    }
    
    res.json({ success: true, data: template });
  } catch (error) {
    console.error('Error fetching note template:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch note template' });
  }
});

// Update note template
router.put('/note-templates/:id', requireCoachingCompanyAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const templateId = parseInt(req.params.id);
    const { name, description, sections } = req.body;
    
    const templateData = {
      title: name,
      description,
      category: "coaching_company",
      templateType: "structured",
      content: {
        sections: sections.map((section, index) => ({
          id: `section_${index + 1}`,
          title: section.title,
          placeholder: section.placeholder,
          required: section.required || false,
          type: "textarea"
        }))
      }
    };

    const template = await storage.updateNoteTemplate(templateId, templateData);
    res.json({ success: true, data: template });
  } catch (error) {
    console.error('Error updating note template:', error);
    res.status(500).json({ success: false, message: 'Failed to update note template' });
  }
});

// Assign template to engagement
router.post('/templates/:templateId/assign', requireCoachingCompanyAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const templateId = parseInt(req.params.templateId);
    const { engagementId } = req.body;
    
    const assignment = await storage.assignTemplateToEngagement(
      templateId, 
      engagementId, 
      req.user?.id || 0
    );
    
    res.json({ success: true, data: assignment });
  } catch (error) {
    console.error('Error assigning template to engagement:', error);
    res.status(500).json({ success: false, message: 'Failed to assign template to engagement' });
  }
});

// Get templates for specific engagement
router.get('/engagements/:engagementId/templates', requireCoachingCompanyAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const templates = await storage.getEngagementTemplates(engagementId);
    
    res.json({ success: true, data: templates });
  } catch (error) {
    console.error('Error fetching engagement templates:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch engagement templates' });
  }
});

export { router as coachingCompanyNotesRouter };