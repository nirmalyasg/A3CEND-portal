import { Router, Request, Response } from "express";
import { testSmtpConnection, sendTestEmail } from "../utils/email-tester";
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