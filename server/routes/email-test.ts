import { Router, Request, Response } from "express";
import { testSmtpConnection, sendTestEmail } from "../utils/email-tester";
import { sendAssessmentInvitation, sendAssessmentReminder } from "../utils/email";
import { requireAuth, requireAdmin } from "../middleware/auth";

export const emailTestRouter = Router();

// Route to test SMTP connection
emailTestRouter.get("/test-connection", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const result = await testSmtpConnection();
    return res.json(result);
  } catch (error) {
    console.error("Error testing SMTP connection:", error);
    return res.status(500).json({
      success: false,
      message: "Error testing SMTP connection",
      error: (error as Error).message
    });
  }
});

// Route to send a test email
emailTestRouter.post("/send-test", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { recipient } = req.body;
    
    if (!recipient) {
      return res.status(400).json({
        success: false,
        message: "Recipient email is required"
      });
    }
    
    const result = await sendTestEmail(recipient);
    return res.json(result);
  } catch (error) {
    console.error("Error sending test email:", error);
    return res.status(500).json({
      success: false,
      message: "Error sending test email",
      error: (error as Error).message
    });
  }
});

// Route to test assessment invitation email
emailTestRouter.post("/test-assessment-invitation", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { 
      name, 
      email, 
      relationship, 
      assessmentTitle, 
      assesseeName,
      invitationToken
    } = req.body;
    
    if (!name || !email || !relationship || !assessmentTitle || !assesseeName) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields"
      });
    }
    
    // Build the invitation URL
    const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
    const invitationLink = `${baseUrl}/respond/${invitationToken || 'test-token-123'}`;
    
    const result = await sendAssessmentInvitation(
      name,
      email,
      relationship,
      assessmentTitle,
      assesseeName,
      invitationLink
    );
    
    return res.json(result);
  } catch (error) {
    console.error("Error sending assessment invitation:", error);
    return res.status(500).json({
      success: false,
      message: "Error sending assessment invitation",
      error: (error as Error).message
    });
  }
});

// Route to test assessment reminder email
emailTestRouter.post("/test-assessment-reminder", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { 
      name, 
      email, 
      assessmentTitle, 
      assesseeName,
      invitationToken
    } = req.body;
    
    if (!name || !email || !assessmentTitle || !assesseeName) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields"
      });
    }
    
    // Build the invitation URL
    const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
    const invitationLink = `${baseUrl}/respond/${invitationToken || 'test-token-123'}`;
    
    const result = await sendAssessmentReminder(
      name,
      email,
      assessmentTitle,
      assesseeName,
      invitationLink
    );
    
    return res.json(result);
  } catch (error) {
    console.error("Error sending assessment reminder:", error);
    return res.status(500).json({
      success: false,
      message: "Error sending assessment reminder",
      error: (error as Error).message
    });
  }
});