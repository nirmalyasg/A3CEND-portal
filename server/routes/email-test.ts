/**
 * Email testing routes
 * Provides endpoints for testing email functionality
 */

import express, { Request, Response, Router } from 'express';
import { MultiProviderEmail } from '../utils/multi-provider-email';

const router: Router = express.Router();

// Route to send a test email
router.post('/send-email', async (req: Request, res: Response) => {
  // Check if user is authenticated
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized - You must be logged in to use this endpoint'
    });
  }
  try {
    const { email, subject, message } = req.body;
    
    if (!email || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: 'Email, subject, and message are required'
      });
    }
    
    // Create HTML content
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
        <h2>${subject}</h2>
        <p>${message}</p>
        <p style="margin-top: 20px; font-size: 12px; color: #666;">
          This is a test email sent from the A3CEND Learning Platform at ${new Date().toISOString()}
        </p>
      </div>
    `;
    
    // Send the email
    console.log(`[Email Test] Sending test email to ${email}`);
    
    // Using raw email sending to test the provider order
    const emailResult = await MultiProviderEmail.sendEmail({
      to: email,
      subject: subject,
      html: htmlContent,
      text: message
    });
    
    if (emailResult) {
      console.log(`[Email Test] Email sent successfully to ${email}`);
      return res.status(200).json({
        success: true,
        message: 'Test email sent successfully',
        details: {
          provider: 'Using configured provider order: Gmail primary, Office 365 fallback',
          email: email,
          time: new Date().toISOString()
        }
      });
    } else {
      console.error(`[Email Test] Failed to send email to ${email}`);
      return res.status(500).json({
        success: false,
        message: 'Failed to send test email'
      });
    }
  } catch (error) {
    console.error('[Email Test] Error:', error instanceof Error ? error.message : 'Unknown error');
    return res.status(500).json({
      success: false,
      message: 'Error sending test email',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;