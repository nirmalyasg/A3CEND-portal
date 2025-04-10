/**
 * Test script to verify email functionality
 * This tests the email service using the exact SMTP settings from the application
 */

import dotenv from 'dotenv';
import nodemailer from 'nodemailer';

// Load environment variables
dotenv.config();

async function testEmailService() {
  console.log('=== Testing Email Service ===');
  console.log('SMTP Configuration:');
  console.log(`- Host: ${process.env.SMTP_HOST || 'Not set'}`);
  console.log(`- Port: ${process.env.SMTP_PORT || 'Not set'}`);
  console.log(`- User: ${process.env.SMTP_USER || 'Not set'}`);
  console.log(`- Auth Available: ${Boolean(process.env.SMTP_PASS) ? 'Yes' : 'No'}`);
  console.log(`- BASE_URL: ${process.env.BASE_URL || 'Not set'}`);
  
  try {
    // Create transporter with same settings as in email.ts
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || process.env.EMAIL_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true' || process.env.EMAIL_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER || process.env.EMAIL_USER,
        pass: process.env.SMTP_PASS || process.env.EMAIL_PASSWORD,
      },
      tls: {
        // Do not fail on invalid certificates (helpful for some Office 365 configs)
        rejectUnauthorized: false
      },
      debug: true // Enable debug output
    });
    
    // Test connection
    console.log('\nVerifying SMTP connection...');
    await transporter.verify();
    console.log('✅ SMTP connection verified successfully');
    
    // Test sending an email (to the same address for testing)
    console.log('\nSending test password reset email...');
    
    // Use same format as the actual password reset email
    const resetLink = `${process.env.BASE_URL || 'http://localhost:3000'}/reset-password?username=testuser&token=test-token-12345`;
    
    const info = await transporter.sendMail({
      from: process.env.SMTP_USER || process.env.EMAIL_FROM || 'noreply@a3cend.com',
      to: process.env.SMTP_USER, // Send to the same email for testing
      subject: 'A3CEND Learning - Test Password Reset',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
          <h2 style="color: #333; text-align: center;">Password Reset Test</h2>
          <p>This is a test email to verify the password reset functionality.</p>
          <p>Reset link: <a href="${resetLink}">${resetLink}</a></p>
          <p>This email was sent at: ${new Date().toISOString()}</p>
        </div>
      `,
    });
    
    console.log('✅ Test email sent successfully');
    console.log('Message ID:', info.messageId);
    console.log('Preview URL:', nodemailer.getTestMessageUrl(info));
    
  } catch (error) {
    console.error('❌ Error testing email service:', error);
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      code: error.code,
      command: error.command
    });
  }
}

testEmailService();