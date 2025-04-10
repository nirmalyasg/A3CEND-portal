/**
 * Direct test script for email functionality
 * This uses nodemailer directly without requiring the compiled TypeScript code
 */

import dotenv from 'dotenv';
import nodemailer from 'nodemailer';

// Load environment variables
dotenv.config();

async function testEmailDirect() {
  console.log('Testing email functionality directly...');
  
  // Show configuration
  console.log('\nEmail Configuration:');
  console.log(`SMTP_HOST: ${process.env.SMTP_HOST || 'Not set'}`);
  console.log(`SMTP_PORT: ${process.env.SMTP_PORT || 'Not set'}`);
  console.log(`SMTP_USER: ${process.env.SMTP_USER || 'Not set'}`);
  console.log(`BASE_URL: ${process.env.BASE_URL || 'Not set'}`);
  
  // Set up transporter
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || process.env.EMAIL_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true' || process.env.EMAIL_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER || process.env.EMAIL_USER,
      pass: process.env.SMTP_PASS || process.env.EMAIL_PASSWORD,
    },
    tls: {
      rejectUnauthorized: false
    }
  });
  
  try {
    // Verify connection
    console.log('\nVerifying SMTP connection...');
    await transporter.verify();
    console.log('✅ SMTP connection successful');
    
    // Send test email
    console.log('\nSending test email...');
    
    // Create welcome email
    const welcomeEmail = {
      from: process.env.SMTP_USER || 'noreply@a3cend.com',
      to: process.env.SMTP_USER,
      subject: 'A3CEND Learning Platform - Test Email',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
          <h2 style="color: #333; text-align: center;">Welcome to A3CEND Learning!</h2>
          <p>This is a test email from the A3CEND Learning Platform.</p>
          <p>If you're receiving this email, it means the email sending functionality is working correctly!</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.BASE_URL || 'https://a3cend.com'}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Visit A3CEND</a>
          </div>
          <p>This is a test email sent at: ${new Date().toISOString()}</p>
        </div>
      `
    };
    
    // Set up timeout with Promise
    const sendEmailPromise = new Promise((resolve, reject) => {
      // Set a timeout to prevent hanging indefinitely
      const timeout = setTimeout(() => {
        reject(new Error('Email sending timed out after 30 seconds'));
      }, 30000);
      
      // Attempt to send the email
      transporter.sendMail(welcomeEmail)
        .then(result => {
          clearTimeout(timeout);
          resolve(result);
        })
        .catch(err => {
          clearTimeout(timeout);
          reject(err);
        });
    });
    
    // Wait for the email to be sent
    const result = await sendEmailPromise;
    
    console.log('✅ Test email sent successfully!');
    console.log('Message ID:', result.messageId);
    
    console.log('\nEmail testing completed successfully.');
  } catch (error) {
    console.error('\n❌ Error during email test:', error);
    if (error.stack) {
      console.error('Stack trace:', error.stack);
    }
  }
}

// Run the test
testEmailDirect().catch(console.error);