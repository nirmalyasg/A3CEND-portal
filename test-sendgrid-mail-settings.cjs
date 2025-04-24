/**
 * Test script to verify direct SendGrid mail settings
 * This script directly uses the SendGrid module to send a test email with mail_settings
 */

require('dotenv').config();
const { MailService } = require('@sendgrid/mail');

// Initialize SendGrid mail service
if (!process.env.SENDGRID_API_KEY) {
  console.error("SENDGRID_API_KEY environment variable is required");
  process.exit(1);
}

const mailService = new MailService();
mailService.setApiKey(process.env.SENDGRID_API_KEY);

async function testSendGridMailSettings() {
  try {
    console.log("Testing SendGrid mail settings...");
    
    // Create a test message with mail_settings
    const message = {
      to: "test@example.com", // Replace with your email for testing
      from: {
        name: "Test Sender",
        email: process.env.EMAIL_FROM || "noreply@a3cend.com"
      },
      subject: "Test Mail Settings - Bypass List Management",
      text: "This is a test email to verify mail_settings bypass_list_management functionality.",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #0f766e;">Test Mail Settings</h2>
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
          <p>If you received this email, it means the settings are working correctly.</p>
        </div>
      `,
      mail_settings: {
        bypass_list_management: {
          enable: true // Bypass unsubscribe/spam lists for important emails
        },
        sandbox_mode: {
          enable: false // Make sure we're sending real emails, not testing
        }
      }
    };
    
    console.log("Sending email with mail_settings...");
    await mailService.send(message);
    
    console.log("✅ Email sent successfully with mail_settings!");
    
  } catch (error) {
    console.error("Error during test:", error);
    if (error.response) {
      console.error("SendGrid API error details:", error.response.body);
    }
  }
}

testSendGridMailSettings();