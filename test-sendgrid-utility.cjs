/**
 * Test script to verify the updated sendgrid.ts utility with mail_settings
 * This uses CommonJS require() for importing the compiled JS file
 */

require('dotenv').config();

async function testSendgridUtility() {
  try {
    console.log("Testing sendgrid utility with mail_settings...");
    
    if (!process.env.SENDGRID_API_KEY) {
      console.error("SENDGRID_API_KEY environment variable is required");
      process.exit(1);
    }
    
    // Load the compiled sendgrid.js file (not the TypeScript file)
    const { sendEmail } = require('./server/dist/utils/sendgrid');
    
    console.log("Utility loaded successfully");
    
    // Create test email options
    const emailOptions = {
      to: "test@example.com", // Replace with your email for testing
      from: {
        name: "Test Sendgrid Utility",
        email: process.env.EMAIL_FROM || "noreply@a3cend.com"
      },
      subject: "Test Sendgrid Utility with Mail Settings",
      text: "This is a test email to verify the sendgrid.ts utility with mail_settings.",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #0f766e;">Test Sendgrid Utility</h2>
          <p>This email was sent with the following mail_settings:</p>
          <pre style="background-color: #f5f5f5; padding: 10px; border-radius: 4px;">
{
  "bypass_list_management": {
    "enable": true
  },
  "sandbox_mode": {
    "enable": false
  }
}
          </pre>
          <p>If you received this email, it means our utility updates are working correctly.</p>
        </div>
      `,
      mail_settings: {
        bypass_list_management: {
          enable: true // Bypass unsubscribe lists for important emails
        },
        sandbox_mode: {
          enable: false // Make sure we're sending real emails, not testing
        }
      }
    };
    
    console.log("Sending email using utility...");
    const result = await sendEmail(emailOptions);
    
    if (result) {
      console.log("✅ Email sent successfully through sendgrid utility!");
    } else {
      console.error("❌ Failed to send email through sendgrid utility");
    }
    
  } catch (error) {
    console.error("Error during test:", error);
  }
}

testSendgridUtility();