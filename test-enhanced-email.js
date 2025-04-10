/**
 * Test script for the enhanced email functionality with improved deliverability
 * This script tests sending a password reset email using the enhanced email module
 */

import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import nodemailer from 'nodemailer';

// Load environment variables
dotenv.config();

// Helper function to get a more visually attractive output
const formatOutput = (text, color = 'white') => {
  const colors = {
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m',
    white: '\x1b[37m',
    reset: '\x1b[0m'
  };
  return `${colors[color]}${text}${colors.reset}`;
};

// Helper function to simulate our enhanced email config
const createEmailTransporter = () => {
  const transportConfig = {
    host: process.env.SMTP_HOST || 'smtp.office365.com',
    port: Number(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    },
    tls: {
      rejectUnauthorized: false
    }
  };

  console.log('SMTP Configuration:');
  console.log(`- Host: ${transportConfig.host}`);
  console.log(`- Port: ${transportConfig.port}`);
  console.log(`- User: ${transportConfig.auth.user}`);
  console.log(`- Auth Available: ${Boolean(transportConfig.auth.pass) ? 'Yes' : 'No'}`);
  console.log(`- BASE_URL: ${process.env.BASE_URL || 'Not set'}`);
  console.log('');

  return nodemailer.createTransport(transportConfig);
};

// Create a test email with enhanced deliverability features
const createTestEmail = (email, subject) => {
  // Define the base email
  const baseEmail = {
    from: `"A3CEND Learning Platform" <${process.env.SMTP_USER || 'noreply@a3cend.com'}>`,
    to: email,
    subject: subject,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
        <div style="text-align: center; margin-bottom: 20px;">
          <img src="https://a3cend-kb.s3.ap-south-1.amazonaws.com/branding/a3cend-logo.png" alt="A3CEND Learning" style="max-width: 200px;">
        </div>
        <h2 style="color: #333; text-align: center;">Enhanced Email Test</h2>
        <p>This is a test email from the A3CEND Learning Platform with improved deliverability features.</p>
        <p>It includes:</p>
        <ul>
          <li>Proper display name in the From field</li>
          <li>High priority email headers</li>
          <li>Anti-spam headers for better deliverability</li>
          <li>Branded content for better recognition</li>
        </ul>
        <p>If you're seeing this email, our enhanced deliverability features are working!</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${process.env.BASE_URL || 'https://platform.a3cend.com'}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Visit A3CEND Learning</a>
        </div>
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eaeaea;">
          <p style="font-size: 12px; color: #666; text-align: center;">
            This is a test email with enhanced deliverability features. Time sent: ${new Date().toISOString()}
          </p>
        </div>
      </div>
    `,
    // Add anti-spam headers
    priority: 'high',
    headers: {
      'X-Priority': '1',
      'X-MSMail-Priority': 'High',
      'Importance': 'High',
      'X-A3CEND-Application': 'A3CEND Learning Platform',
      'X-A3CEND-Email-Type': 'Test',
      'X-Environment': process.env.NODE_ENV || 'development'
    }
  };

  return baseEmail;
};

// Primary test function
async function testEnhancedEmail() {
  console.log(formatOutput('=== Testing Enhanced Email Functionality ===', 'cyan'));
  
  // Get email addresses to test with
  const testEmails = [
    'srinika.titir@gmail.com',
    'academy@chryselys.com'
  ];
  
  // Create a transporter
  const transporter = createEmailTransporter();
  
  try {
    // Verify SMTP connection first
    console.log('Verifying SMTP connection...');
    await transporter.verify();
    console.log(formatOutput('✅ SMTP connection verified successfully', 'green'));
    console.log('');
    
    // Test sending emails to each address
    for (const email of testEmails) {
      try {
        console.log(`Sending enhanced test email to ${email}...`);
        const mailOptions = createTestEmail(email, '[IMPORTANT] A3CEND Learning - Email Deliverability Test');
        const info = await transporter.sendMail(mailOptions);
        console.log(formatOutput(`✅ Enhanced test email sent successfully`, 'green'));
        console.log(`Message ID: ${info.messageId}`);
        console.log('');
      } catch (error) {
        console.error(formatOutput(`❌ Error sending to ${email}:`, 'red'), error.message);
      }
      
      // Add a small delay between emails
      if (testEmails.indexOf(email) < testEmails.length - 1) {
        console.log('Waiting 5 seconds before sending next email...');
        await new Promise(resolve => setTimeout(resolve, 5000));
      }
    }
  } catch (error) {
    console.error(formatOutput('❌ SMTP connection failed:', 'red'), error.message);
  }
  
  console.log(formatOutput('===== Enhanced email test completed =====', 'cyan'));
}

// Run the test
testEnhancedEmail().catch(console.error);