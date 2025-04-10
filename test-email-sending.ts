/**
 * Test script to verify email sending functionality
 */

import dotenv from 'dotenv';
import nodemailer from 'nodemailer';

dotenv.config();

async function testEmailSending() {
  console.log('Testing email sending functionality...');
  
  // Log email environment variables (without showing passwords)
  console.log('\n--- Email Configuration ---');
  console.log(`SMTP_HOST: ${process.env.SMTP_HOST || 'Not set'}`);
  console.log(`SMTP_PORT: ${process.env.SMTP_PORT || 'Not set'}`);
  console.log(`SMTP_USER: ${process.env.SMTP_USER || 'Not set'}`);
  console.log(`SMTP_PASS: ${process.env.SMTP_PASS ? '******' : 'Not set'}`);
  
  // Create a transporter
  try {
    const port = parseInt(process.env.SMTP_PORT || '587');
    const secure = port === 465;
    
    console.log(`\nCreating transporter with:
    - Host: ${process.env.SMTP_HOST}
    - Port: ${port}
    - Secure: ${secure}
    - User: ${process.env.SMTP_USER}`);
    
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: port,
      secure: secure,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      },
      tls: {
        rejectUnauthorized: false
      }
    });
    
    // Verify connection
    console.log('\nVerifying connection to SMTP server...');
    await transporter.verify();
    console.log('✅ SMTP Connection successful');
    
    // Build welcome email template
    const welcomeTemplate = {
      subject: 'Welcome to A3CEND Learning Platform',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
          <h2 style="color: #333; text-align: center;">Welcome to A3CEND Learning!</h2>
          <p>Hello Test User,</p>
          <p>Thank you for joining A3CEND Learning Platform. Your account has been successfully created as a learner.</p>
          <p>With A3CEND, you can:</p>
          <ul>
            <li>Access personalized learning paths</li>
            <li>Take assessments to identify your skill gaps</li>
            <li>Enroll in courses and webinars</li>
          </ul>
          <p>You can log in using your credentials at our platform.</p>
          <p>If you have any questions, feel free to contact our support team.</p>
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eaeaea;">
            <p style="font-size: 12px; color: #666; text-align: center;">
              This is an automated email, please do not reply to this message.
            </p>
          </div>
        </div>
      `
    };
    
    // Send test email
    console.log('\nSending test welcome email...');
    const info = await transporter.sendMail({
      from: `"A3CEND Learning" <${process.env.SMTP_USER}>`,
      to: process.env.SMTP_USER, // Send to self for testing
      subject: welcomeTemplate.subject,
      html: welcomeTemplate.html
    });
    
    console.log(`✅ Email sent successfully!
    - Message ID: ${info.messageId}
    - Response: ${info.response}`);
    
    console.log('\nTest completed successfully.');
  } catch (error) {
    console.error('\n❌ Error testing email:', error);
    console.error('Please check your SMTP configuration and try again.');
  }
}

// Run the test
testEmailSending().catch(console.error);