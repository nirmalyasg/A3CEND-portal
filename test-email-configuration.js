/**
 * Test script to verify the email notification system with Gmail as primary provider
 * This will check the email configuration and send a test email for a coaching session invite
 */

import 'dotenv/config';
import nodemailer from 'nodemailer';

async function testEmailConfiguration() {
  console.log("===== TESTING EMAIL CONFIGURATION =====");
  
  // Check environment variables
  console.log("Checking environment variables...");
  const checks = {
    SMTP_HOST: Boolean(process.env.SMTP_HOST),
    SMTP_USER: Boolean(process.env.SMTP_USER), 
    SMTP_PASSWORD: Boolean(process.env.SMTP_PASSWORD),
    GMAIL_USER: Boolean(process.env.GMAIL_USER),
    GMAIL_APP_PASSWORD: Boolean(process.env.GMAIL_APP_PASSWORD),
  };
  
  console.log("Environment variables status:", checks);
  
  // First, try Gmail configuration
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    console.log("\nTesting Gmail SMTP configuration...");
    
    const gmailTransport = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
      tls: {
        rejectUnauthorized: false,
      },
      connectionTimeout: 30000,
      debug: true
    });
    
    try {
      await gmailTransport.verify();
      console.log("✅ Gmail SMTP connection verified successfully!");
      
      // Send test email using Gmail
      const gmailTestResult = await gmailTransport.sendMail({
        from: `"Test System" <${process.env.GMAIL_USER}>`,
        to: process.env.SMTP_USER, // Send to the primary SMTP user
        subject: "Test Email - Gmail Primary Provider",
        text: "This is a test email sent from the Gmail SMTP provider.",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 5px;">
            <h2 style="color: #4CAF50;">Gmail SMTP Test Successful</h2>
            <p>This email confirms that your Gmail SMTP configuration is working correctly.</p>
            <p>Time: ${new Date().toLocaleString()}</p>
          </div>
        `
      });
      
      console.log("Gmail test email sent:", gmailTestResult.messageId);
    } catch (error) {
      console.error("❌ Gmail SMTP verification failed:", error.message);
    }
  } else {
    console.log("❌ Gmail configuration incomplete. Skipping Gmail test.");
  }
  
  // Next, try Office 365 configuration (fallback)
  if (process.env.SMTP_USER && process.env.SMTP_PASSWORD) {
    console.log("\nTesting Office 365 SMTP configuration (fallback provider)...");
    
    const office365Transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.office365.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
      tls: {
        ciphers: 'SSLv3',
        rejectUnauthorized: false,
      },
      connectionTimeout: 30000,
      debug: true
    });
    
    try {
      await office365Transport.verify();
      console.log("✅ Office 365 SMTP connection verified successfully!");
      
      // Send test email using Office 365
      const office365TestResult = await office365Transport.sendMail({
        from: `"Test System" <${process.env.SMTP_USER}>`,
        to: process.env.GMAIL_USER || process.env.SMTP_USER, // Send to Gmail if available, otherwise to self
        subject: "Test Email - Office 365 Fallback Provider",
        text: "This is a test email sent from the Office 365 SMTP provider (fallback).",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 5px;">
            <h2 style="color: #0078D4;">Office 365 SMTP Test Successful</h2>
            <p>This email confirms that your Office 365 SMTP configuration is working correctly as a fallback provider.</p>
            <p>Time: ${new Date().toLocaleString()}</p>
          </div>
        `
      });
      
      console.log("Office 365 test email sent:", office365TestResult.messageId);
    } catch (error) {
      console.error("❌ Office 365 SMTP verification failed:", error.message);
    }
  } else {
    console.log("❌ Office 365 configuration incomplete. Skipping Office 365 test.");
  }
  
  console.log("\n===== EMAIL CONFIGURATION TEST COMPLETED =====");
}

// Run the test
testEmailConfiguration().catch(error => {
  console.error("Error running email configuration test:", error);
  process.exit(1);
});