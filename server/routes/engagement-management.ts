import express from "express";
import { storage } from "../storage";
import { requireAuth, requireCoach } from "../middleware/auth";
import { 
  insertClientCompanySchema, 
  insertClientCompanyBasicSchema,
  insertEngagementSchema, 
  insertEngagementCoacheeSchema, 
  insertEngagementInvoiceSchema 
} from "@shared/schema";
import { z } from "zod";

const router = express.Router();

// ===================================
// Client Company Management Routes
// ===================================

// Get all client companies
router.get("/client-companies", requireCoach, async (req, res) => {
  try {
    const companies = await storage.getAllClientCompanies();
    res.json(companies);
  } catch (error) {
    console.error("Error fetching client companies:", error);
    res.status(500).json({ error: "Failed to fetch client companies" });
  }
});

// Get specific client company
router.get("/client-companies/:id", requireCoach, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const company = await storage.getClientCompany(id);
    if (!company) {
      return res.status(404).json({ error: "Client company not found" });
    }
    res.json(company);
  } catch (error) {
    console.error("Error fetching client company:", error);
    res.status(500).json({ error: "Failed to fetch client company" });
  }
});

// Create new client company
router.post("/client-companies", requireCoach, async (req, res) => {
  try {
    const validatedData = insertClientCompanyBasicSchema.parse(req.body);
    const company = await storage.createClientCompany(validatedData);
    res.status(201).json(company);
  } catch (error) {
    console.error("Error creating client company:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid data", details: error.errors });
    }
    res.status(500).json({ error: "Failed to create client company" });
  }
});

// Update client company
router.put("/client-companies/:id", requireCoach, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = insertClientCompanySchema.partial().parse(req.body);
    const company = await storage.updateClientCompany(id, validatedData);
    res.json(company);
  } catch (error) {
    console.error("Error updating client company:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid data", details: error.errors });
    }
    res.status(500).json({ error: "Failed to update client company" });
  }
});

// Delete client company
router.delete("/client-companies/:id", requireCoach, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await storage.deleteClientCompany(id);
    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting client company:", error);
    res.status(500).json({ error: "Failed to delete client company" });
  }
});

// ===================================
// Engagement Management Routes
// ===================================

// Get all engagements
router.get("/engagements", requireCoach, async (req, res) => {
  try {
    const engagements = await storage.getAllEngagements();
    res.json(engagements);
  } catch (error) {
    console.error("Error fetching engagements:", error);
    res.status(500).json({ error: "Failed to fetch engagements" });
  }
});

// Get coach-specific engagements
router.get("/engagements/coach/:coachId", requireCoach, async (req, res) => {
  try {
    const coachId = parseInt(req.params.coachId);
    const engagements = await storage.getCoachEngagements(coachId);
    res.json(engagements);
  } catch (error) {
    console.error("Error fetching coach engagements:", error);
    res.status(500).json({ error: "Failed to fetch coach engagements" });
  }
});

// Get specific engagement
router.get("/engagements/:id", requireCoach, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const engagement = await storage.getEngagement(id);
    if (!engagement) {
      return res.status(404).json({ error: "Engagement not found" });
    }
    res.json(engagement);
  } catch (error) {
    console.error("Error fetching engagement:", error);
    res.status(500).json({ error: "Failed to fetch engagement" });
  }
});

// Create new engagement
router.post("/engagements", requireCoach, async (req, res) => {
  try {
    const validatedData = insertEngagementSchema.parse(req.body);
    const engagement = await storage.createEngagement(validatedData);
    res.status(201).json(engagement);
  } catch (error) {
    console.error("Error creating engagement:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid data", details: error.errors });
    }
    res.status(500).json({ error: "Failed to create engagement" });
  }
});

// Update engagement
router.put("/engagements/:id", requireCoach, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = insertEngagementSchema.partial().parse(req.body);
    const engagement = await storage.updateEngagement(id, validatedData);
    res.json(engagement);
  } catch (error) {
    console.error("Error updating engagement:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid data", details: error.errors });
    }
    res.status(500).json({ error: "Failed to update engagement" });
  }
});

// Delete engagement
router.delete("/engagements/:id", requireCoach, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await storage.deleteEngagement(id);
    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting engagement:", error);
    res.status(500).json({ error: "Failed to delete engagement" });
  }
});

// ===================================
// Engagement Coachee Management Routes
// ===================================

// Get coachees for specific engagement
router.get("/engagements/:id/coachees", requireCoach, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.id);
    const coachees = await storage.getEngagementCoachees(engagementId);
    res.json(coachees);
  } catch (error) {
    console.error("Error fetching engagement coachees:", error);
    res.status(500).json({ error: "Failed to fetch engagement coachees" });
  }
});

// Add coachee to engagement
router.post("/engagements/:id/coachees", requireCoach, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.id);
    const validatedData = insertEngagementCoacheeSchema.parse({
      ...req.body,
      engagementId,
    });
    const coachee = await storage.createEngagementCoachee(validatedData);
    res.status(201).json(coachee);
  } catch (error) {
    console.error("Error adding engagement coachee:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid data", details: error.errors });
    }
    res.status(500).json({ error: "Failed to add engagement coachee" });
  }
});

// Update engagement coachee
router.put("/engagement-coachees/:id", requireCoach, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = insertEngagementCoacheeSchema.partial().parse(req.body);
    const coachee = await storage.updateEngagementCoachee(id, validatedData);
    res.json(coachee);
  } catch (error) {
    console.error("Error updating engagement coachee:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid data", details: error.errors });
    }
    res.status(500).json({ error: "Failed to update engagement coachee" });
  }
});

// Remove coachee from engagement
router.delete("/engagement-coachees/:id", requireCoach, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await storage.deleteEngagementCoachee(id);
    res.json({ success: true });
  } catch (error) {
    console.error("Error removing engagement coachee:", error);
    res.status(500).json({ error: "Failed to remove engagement coachee" });
  }
});

// ===================================
// Engagement Invoice Management Routes
// ===================================

// Get invoices for specific engagement
router.get("/engagements/:id/invoices", requireCoach, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.id);
    const invoices = await storage.getEngagementInvoices(engagementId);
    res.json(invoices);
  } catch (error) {
    console.error("Error fetching engagement invoices:", error);
    res.status(500).json({ error: "Failed to fetch engagement invoices" });
  }
});

// Get all invoices
router.get("/invoices", requireCoach, async (req, res) => {
  try {
    const invoices = await storage.getAllEngagementInvoices();
    res.json(invoices);
  } catch (error) {
    console.error("Error fetching all invoices:", error);
    res.status(500).json({ error: "Failed to fetch all invoices" });
  }
});

// Create new invoice
router.post("/engagements/:id/invoices", requireCoach, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.id);
    const validatedData = insertEngagementInvoiceSchema.parse({
      ...req.body,
      engagementId,
    });
    const invoice = await storage.createEngagementInvoice(validatedData);
    res.status(201).json(invoice);
  } catch (error) {
    console.error("Error creating engagement invoice:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid data", details: error.errors });
    }
    res.status(500).json({ error: "Failed to create engagement invoice" });
  }
});

// Update invoice
router.put("/invoices/:id", requireCoach, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = insertEngagementInvoiceSchema.partial().parse(req.body);
    const invoice = await storage.updateEngagementInvoice(id, validatedData);
    res.json(invoice);
  } catch (error) {
    console.error("Error updating engagement invoice:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid data", details: error.errors });
    }
    res.status(500).json({ error: "Failed to update engagement invoice" });
  }
});

// Delete invoice
router.delete("/invoices/:id", requireCoach, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await storage.deleteEngagementInvoice(id);
    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting engagement invoice:", error);
    res.status(500).json({ error: "Failed to delete engagement invoice" });
  }
});

// ===================================
// Detailed View Routes
// ===================================

// Get engagements for a specific client
router.get("/client-engagements/:clientId", requireCoach, async (req, res) => {
  try {
    const clientId = parseInt(req.params.clientId);
    const engagements = await storage.getEngagementsByClient(clientId);
    res.json(engagements);
  } catch (error) {
    console.error("Error fetching client engagements:", error);
    res.status(500).json({ error: "Failed to fetch client engagements" });
  }
});

// Get coachees for a specific engagement
router.get("/coachees/:engagementId", requireCoach, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const coachees = await storage.getEngagementCoachees(engagementId);
    res.json(coachees);
  } catch (error) {
    console.error("Error fetching engagement coachees:", error);
    res.status(500).json({ error: "Failed to fetch engagement coachees" });
  }
});

// Get sessions for a specific engagement
router.get("/sessions/:engagementId", requireCoach, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const sessions = await storage.getEngagementSessions(engagementId);
    res.json(sessions);
  } catch (error) {
    console.error("Error fetching engagement sessions:", error);
    res.status(500).json({ error: "Failed to fetch engagement sessions" });
  }
});

// Get invoices for a specific engagement
router.get("/engagement-invoices/:engagementId", requireCoach, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const invoices = await storage.getEngagementInvoices(engagementId);
    res.json(invoices);
  } catch (error) {
    console.error("Error fetching engagement invoices:", error);
    res.status(500).json({ error: "Failed to fetch engagement invoices" });
  }
});

// Contract Management Routes

// Get contract templates for a coach
router.get("/contract-templates", requireCoach, async (req, res) => {
  try {
    const coachId = req.user.coachId;
    const templates = await storage.getContractTemplates(coachId);
    res.json(templates);
  } catch (error) {
    console.error("Error fetching contract templates:", error);
    res.status(500).json({ error: "Failed to fetch contract templates" });
  }
});

// Create contract template
router.post("/contract-templates", requireCoach, async (req, res) => {
  try {
    const coachId = req.user.coachId;
    const templateData = { ...req.body, coachId };
    const template = await storage.createContractTemplate(templateData);
    res.json(template);
  } catch (error) {
    console.error("Error creating contract template:", error);
    res.status(500).json({ error: "Failed to create contract template" });
  }
});

// Get contracts for a specific engagement
router.get("/contracts/:engagementId", requireCoach, async (req, res) => {
  try {
    const engagementId = parseInt(req.params.engagementId);
    const contracts = await storage.getEngagementContracts(engagementId);
    res.json(contracts);
  } catch (error) {
    console.error("Error fetching engagement contracts:", error);
    res.status(500).json({ error: "Failed to fetch engagement contracts" });
  }
});

// Create engagement contract
router.post("/contracts", requireCoach, async (req, res) => {
  try {
    const contract = await storage.createEngagementContract(req.body);
    res.json(contract);
  } catch (error) {
    console.error("Error creating engagement contract:", error);
    res.status(500).json({ error: "Failed to create engagement contract" });
  }
});

// Update contract status (for signing, etc.)
router.patch("/contracts/:contractId", requireCoach, async (req, res) => {
  try {
    const contractId = parseInt(req.params.contractId);
    const contract = await storage.updateEngagementContract(contractId, req.body);
    res.json(contract);
  } catch (error) {
    console.error("Error updating engagement contract:", error);
    res.status(500).json({ error: "Failed to update engagement contract" });
  }
});

// Export contract as PDF
router.get("/contracts/:contractId/export", requireCoach, async (req, res) => {
  try {
    const contractId = parseInt(req.params.contractId);
    const pdfBuffer = await storage.exportContractAsPDF(contractId);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=contract-${contractId}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error("Error exporting contract:", error);
    res.status(500).json({ error: "Failed to export contract" });
  }
});

export { router as engagementManagementRouter };