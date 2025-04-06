/**
 * Test script to verify email configuration
 * This helps debug email sending issues by checking environment variables
 * and testing nodemailer configuration
 */

import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

async function testEmailConfig() {
  console.log('Testing email configuration...');
  
  // 1. Check environment variables
  console.log('\n---- Email Environment Variables ----');
  const envVars = {
    'SMTP_HOST': process.env.SMTP_HOST,
    'SMTP_PORT': process.env.SMTP_PORT,
    'SMTP_USER': process.env.SMTP_USER,
    'SMTP_PASS': process.env.SMTP_PASS ? '[HIDDEN]' : undefined,
    'EMAIL_HOST': process.env.EMAIL_HOST,
    'EMAIL_PORT': process.env.EMAIL_PORT,
    'EMAIL_USER': process.env.EMAIL_USER,
    'EMAIL_PASSWORD': process.env.EMAIL_PASSWORD ? '[HIDDEN]' : undefined,
    'EMAIL_FROM': process.env.EMAIL_FROM,
    'BASE_URL': process.env.BASE_URL
  };

  // Print environment variables status
  for (const [key, value] of Object.entries(envVars)) {
    const status = value ? '✓' : '✗';
    console.log(`${key}: ${status} ${value || 'not set'}`);
  }

  // 2. Test email configuration
  console.log('\n---- Testing SMTP Connection ----');
  try {
    // Create transporter with configured settings
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || process.env.EMAIL_PORT || '587'),
      secure: false,  // Use TLS
      auth: {
        user: process.env.SMTP_USER || process.env.EMAIL_USER,
        pass: process.env.SMTP_PASS || process.env.EMAIL_PASSWORD,
      },
      tls: {
        // Do not fail on invalid certificates (helpful for some Office 365 configs)
        rejectUnauthorized: false
      }
    });

    // Verify connection
    console.log('Verifying connection to SMTP server...');
    const verifyResult = await transporter.verify();
    console.log('SMTP Connection: ✓ Successful');
    
    // Don't send actual test emails unless specifically requested
    console.log('\nEmail configuration appears to be valid.');
    console.log('If you want to test sending actual emails, uncomment the lines at the bottom of this script.');
    
    /* Uncomment to test sending an actual email
    // Send a test email
    console.log('\n---- Sending Test Email ----');
    const testResult = await transporter.sendMail({
      from: process.env.SMTP_USER || process.env.EMAIL_FROM || 'noreply@a3cend.com',
      to: 'test@example.com',  // Replace with your email
      subject: 'Test Email from A3CEND Learning Platform',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
          <h2>Email Configuration Test</h2>
          <p>This is a test email sent from A3CEND Learning Platform.</p>
          <p>If you received this email, it means the email configuration is working correctly.</p>
          <p>Timestamp: ${new Date().toISOString()}</p>
        </div>
      `,
    });
    console.log('Test email sent successfully:', testResult);
    */
    
  } catch (error) {
    console.error('Error testing email configuration:', error);
  }
}

testEmailConfig().catch(console.error);