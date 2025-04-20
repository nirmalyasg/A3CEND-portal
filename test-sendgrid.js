/**
 * Direct test for SendGrid email functionality
 * This test sends a simple email using SendGrid to verify functionality
 */

// Import dotenv for environment variables
import 'dotenv/config';

// Function to test SendGrid email sending
async function testSendgrid() {
  try {
    console.log("=== Testing SendGrid Email Functionality ===");
    
    // Check for SendGrid API key
    if (!process.env.SENDGRID_API_KEY) {
      console.error("Missing SENDGRID_API_KEY in environment variables");
      return;
    }
    
    // Dynamic import of sendgrid module
    const sendgridModule = await import('./server/utils/sendgrid.js');
    const { sendEmail } = sendgridModule;
    
    console.log("Sending test email via SendGrid...");
    
    // Send a test email
    const result = await sendEmail({
      to: "nirmalya@smartgenlearn.com",
      from: {
        email: "noreply@a3cend.com",
        name: "A3CEND Test"
      },
      subject: "SendGrid Test Email",
      text: "This is a test email to verify SendGrid functionality",
      html: "<p>This is a test email to verify SendGrid functionality</p>"
    });
    
    console.log("Email result:", result);
    console.log("=== SendGrid Test Complete ===");
  } catch (error) {
    console.error("Error testing SendGrid:", error);
  }
}

// Run the test
testSendgrid()
  .then(() => console.log("Test completed"))
  .catch(error => console.error("Test failed:", error));