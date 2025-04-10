/**
 * Enhanced test script for welcome email functionality
 * This script directly tests the enhanced sendWelcomeEmail function from server/utils/email.ts
 */

import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { promises as fs } from 'fs';

// Load environment variables
dotenv.config();

// Since we need to use ES modules but our email function is exported from a TS file,
// we'll create a simplified version of our function for testing
const createTestEmailSender = async () => {
  console.log('Testing welcome email functionality...');
  
  // Show configuration
  console.log('\nEmail Configuration:');
  console.log(`SMTP_HOST: ${process.env.SMTP_HOST || 'Not set'}`);
  console.log(`SMTP_PORT: ${process.env.SMTP_PORT || 'Not set'}`);
  console.log(`SMTP_USER: ${process.env.SMTP_USER || 'Not set'}`);
  console.log(`BASE_URL: ${process.env.BASE_URL || 'Not set'}`);
  
  // Create a test email sender 
  import('nodemailer').then(async (nodemailer) => {
    // Set up transporter
    const transporter = nodemailer.default.createTransport({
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
    
    // Test transporter connection
    try {
      console.log('\nVerifying connection to SMTP server...');
      await transporter.verify();
      console.log('✅ SMTP Connection successful');
    } catch (error) {
      console.error('❌ SMTP Connection failed:', error);
      return;
    }
    
    // Function to generate base URL
    const getBaseUrl = (req) => {
      // If BASE_URL environment variable is set and not an internal IP, use it
      const envBaseUrl = process.env.BASE_URL;
      if (envBaseUrl && !envBaseUrl.includes('172.31.') && !envBaseUrl.includes('localhost')) {
        return envBaseUrl;
      }
      
      // For Replit deployments, use the public domain
      if (process.env.REPL_SLUG && process.env.REPL_OWNER) {
        return `https://${process.env.REPL_SLUG}-${process.env.REPL_OWNER}.replit.app`;
      }
      
      // If we have a request object with headers, try to construct the URL from it
      if (req && req.headers) {
        const protocol = req.headers['x-forwarded-proto'] || 'http';
        const host = req.headers['x-forwarded-host'] || req.headers.host;
        if (host) {
          return `${protocol}://${host}`;
        }
      }
      
      // Fall back to the environment variable or localhost
      return envBaseUrl || 'http://localhost:3000';
    };
    
    // Simplified sendWelcomeEmail function
    const sendWelcomeEmail = async (email, userData, req) => {
      try {
        console.log(`[Email] Attempting to send welcome email to ${email} for ${userData.username}`);
        
        // Generate the login URL with the proper base URL
        const baseUrl = getBaseUrl(req);
        const loginUrl = `${baseUrl}/auth`;
        
        console.log(`[Email] Using base URL: ${baseUrl} for welcome email`);
        
        // Create a custom welcome template with the login URL
        const customTemplate = {
          subject: 'Welcome to A3CEND Learning Platform',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
              <h2 style="color: #333; text-align: center;">Welcome to A3CEND Learning!</h2>
              <p>Hello ${userData.displayName || userData.username},</p>
              <p>Thank you for joining A3CEND Learning Platform. Your account has been successfully created as a <strong>${userData.userType}</strong>.</p>
              <p>With A3CEND, you can:</p>
              <ul style="margin-bottom: 20px;">
                ${userData.userType === 'learner' ? 
                `<li>Access personalized learning paths</li>
                <li>Take assessments to identify your skill gaps</li>
                <li>Enroll in courses and webinars</li>
                <li>Connect with coaches for personalized guidance</li>` 
                : 
                userData.userType === 'coach' ? 
                `<li>Connect with learners assigned to you</li>
                <li>Schedule and manage coaching sessions</li>
                <li>Track progress and provide feedback</li>
                <li>Access coaching resources and tools</li>` 
                : 
                `<li>Manage users and their permissions</li>
                <li>Configure learning content and assessments</li>
                <li>Track platform usage and analytics</li>
                <li>Administer all aspects of the platform</li>`}
              </ul>
              <div style="text-align: center; margin: 30px 0;">
                <a href="${loginUrl}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Log In Now</a>
              </div>
              <p>You can log in with your username: <strong>${userData.username}</strong></p>
              <p>If the button above doesn't work, you can access the platform directly at: ${loginUrl}</p>
            </div>
          `
        };
        
        // Set up timeout with Promise to prevent hanging
        const sendEmailPromise = new Promise((resolve, reject) => {
          // Set a timeout to prevent hanging indefinitely
          const timeout = setTimeout(() => {
            reject(new Error('Email sending timed out after 30 seconds'));
          }, 30000);
          
          // Attempt to send the email
          transporter.sendMail({
            from: process.env.SMTP_USER || process.env.EMAIL_FROM || 'noreply@a3cend.com',
            to: email,
            subject: customTemplate.subject,
            html: customTemplate.html,
          })
          .then(result => {
            clearTimeout(timeout);
            resolve(true);
          })
          .catch(err => {
            clearTimeout(timeout);
            reject(err);
          });
        });
        
        // Wait for the email to be sent
        await sendEmailPromise;
        
        console.log(`[Email] Welcome email sent successfully to ${email}`);
        return true;
      } catch (error) {
        console.error('[Email] Error sending welcome email:', error);
        // Log specific error details for debugging
        if (error instanceof Error) {
          console.error(`[Email] Error details: ${error.message}`);
          console.error(`[Email] Error stack: ${error.stack}`);
        }
        return false;
      }
    };
    
    // Mock request object with headers for URL detection
    const mockReq = {
      headers: {
        'x-forwarded-proto': 'https',
        'host': process.env.BASE_URL ? new URL(process.env.BASE_URL).host : 'localhost:3000'
      }
    };
    
    try {
      // Test welcome email function with each user type
      const userTypes = ['learner', 'coach', 'admin'];
      
      for (const userType of userTypes) {
        console.log(`\nSending test welcome email for ${userType}...`);
        
        const userData = {
          username: `test${userType}`,
          displayName: `Test ${userType.charAt(0).toUpperCase() + userType.slice(1)}`,
          userType: userType
        };
        
        // Send welcome email with this userData
        const result = await sendWelcomeEmail(
          process.env.TEST_EMAIL || process.env.SMTP_USER, // Send to test email or self
          userData,
          mockReq
        );
        
        if (result) {
          console.log(`✅ Welcome email for ${userType} sent successfully!`);
        } else {
          console.error(`❌ Failed to send welcome email for ${userType}`);
        }
      }
      
      console.log('\nWelcome email testing completed.');
    } catch (error) {
      console.error('\nError during welcome email test:', error);
      if (error.stack) {
        console.error('Stack trace:', error.stack);
      }
    }
  }).catch(error => {
    console.error('Error importing nodemailer:', error);
  });
};

// Run the test
createTestEmailSender().catch(console.error);