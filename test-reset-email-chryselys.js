/**
 * Test script to send a password reset email to academy@chryselys.com
 */

import dotenv from 'dotenv';
import nodemailer from 'nodemailer';

// Load environment variables
dotenv.config();

// Get the base URL from environment or use the Replit URL
const baseUrl = process.env.BASE_URL || 'https://3265b15b-df70-4dd6-a0ce-cce6fb815856-00-22s2f8wa687oz.kirk.replit.dev';

// Define test user
const testUser = {
  username: 'chryselys',
  email: 'academy@chryselys.com',
};

// Function to test email functionality
async function testEmailFunctionality() {
  console.log('=== Testing Email Functionality ===');
  console.log('SMTP Configuration:');
  console.log(`- Host: ${process.env.SMTP_HOST || 'Not set'}`);
  console.log(`- Port: ${process.env.SMTP_PORT || 'Not set'}`);
  console.log(`- User: ${process.env.SMTP_USER || 'Not set'}`);
  console.log(`- Auth Available: ${Boolean(process.env.SMTP_PASS) ? 'Yes' : 'No'}`);
  console.log(`- BASE_URL: ${process.env.BASE_URL || 'Not set'}`);
  
  try {
    // Create transporter
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      tls: {
        rejectUnauthorized: false
      }
    });
    
    // Verify connection
    console.log('\nVerifying SMTP connection...');
    await transporter.verify();
    console.log('✅ SMTP connection verified successfully');
    
    // Send test email
    console.log(`\nSending test email to ${testUser.email}...`);
    
    // Test password reset link
    const resetLink = `${baseUrl}/reset-password?username=${testUser.username}&token=test-token-54321`;
    
    const info = await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: testUser.email,
      subject: 'A3CEND Learning - Password Reset Test (for Chryselys)',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
          <h2 style="color: #333; text-align: center;">Password Reset Test</h2>
          <p>This is a test email to verify the password reset functionality.</p>
          <p>If you requested a password reset for A3CEND Learning, click the link below:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetLink}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Reset Your Password</a>
          </div>
          <p>Or copy and paste this URL into your browser: <a href="${resetLink}">${resetLink}</a></p>
          <p>This email was sent at: ${new Date().toISOString()}</p>
        </div>
      `,
    });
    
    console.log('✅ Test email sent successfully');
    console.log('Message ID:', info.messageId);
    
  } catch (error) {
    console.error('❌ Error testing email functionality:', error);
  }
}

// Run the test
testEmailFunctionality()
  .then(() => console.log('\n===== Email test completed ====='))
  .catch(error => console.error('Error running test:', error));