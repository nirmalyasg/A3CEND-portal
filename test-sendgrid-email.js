/**
 * Simple test script for SendGrid email sending
 * This uses the tsx compiler to run TypeScript code directly
 */

// Run this file with: npx tsx test-sendgrid-email.js

import { sendEmail } from './server/utils/sendgrid.ts';

const TEST_EMAIL = "nirmalya@smartgenlearn.com";

async function testSendGridEmail() {
  console.log("=== Testing SendGrid Email ===");
  
  try {
    const result = await sendEmail({
      to: TEST_EMAIL,
      from: {
        name: "A3CEND Learning Portal",
        email: "noreply@a3cend.com"
      },
      subject: "Test Email from A3CEND Learning Portal",
      text: "This is a test email sent from the A3CEND Learning Portal using SendGrid. If you're seeing this, the email delivery is working correctly!",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #0f766e;">Test Email from A3CEND Learning Portal</h2>
          <p>This is a test email sent from the A3CEND Learning Portal using SendGrid.</p>
          <p>If you're seeing this, the email delivery is working correctly!</p>
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; color: #666; font-size: 12px;">
            This is an automated test message. Please ignore.
          </div>
        </div>
      `
    });
    
    console.log("Email sent:", result ? "SUCCESS ✅" : "FAILED ❌");
    return result;
  } catch (error) {
    console.error("Error sending email:", error);
    return false;
  }
}

async function main() {
  const emailResult = await testSendGridEmail();
  console.log(`Test completed with ${emailResult ? 'SUCCESS' : 'FAILURE'}`);
}

main();