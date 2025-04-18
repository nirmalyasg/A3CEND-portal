/**
 * Direct test script for SendGrid email functionality
 * This bypasses the API and directly tests the SendGrid utility
 */

import { sendEmail } from './server/utils/sendgrid.js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Check if SendGrid API key is available
if (!process.env.SENDGRID_API_KEY) {
  console.error('❌ ERROR: SENDGRID_API_KEY environment variable is not set');
  console.log('Please set the SENDGRID_API_KEY environment variable in your .env file');
  process.exit(1);
}

console.log('SendGrid API Key is available:', process.env.SENDGRID_API_KEY ? '✅ Yes' : '❌ No');

// Email settings
const TEST_EMAIL = "nirmalya@smartgenlearn.com";
const FROM_EMAIL = process.env.EMAIL_FROM || "noreply@a3cend.com";

async function testSimpleSendGrid() {
  try {
    console.log(`\n==== Testing SendGrid with direct email to ${TEST_EMAIL} ====`);
    
    // Send a simple test email
    const result = await sendEmail({
      to: TEST_EMAIL,
      from: {
        name: "A3CEND Learning Portal",
        email: FROM_EMAIL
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
    
    if (result) {
      console.log(`\n✅ SUCCESS: Email sent successfully to ${TEST_EMAIL}`);
    } else {
      console.log(`\n❌ ERROR: Failed to send email to ${TEST_EMAIL}`);
    }
    
    return result;
  } catch (error) {
    console.error('❌ ERROR: Exception occurred during SendGrid test:', error);
    return false;
  }
}

// Run the test
testSimpleSendGrid().then(success => {
  console.log(`\nTest completed with ${success ? 'SUCCESS' : 'FAILURE'}`);
});