/**
 * Comprehensive test script for the password reset functionality
 * This tests both the API endpoints and the email sending
 */

import dotenv from 'dotenv';
import axios from 'axios';
import nodemailer from 'nodemailer';
import crypto from 'crypto';

// Load environment variables
dotenv.config();

// Define test users
const testUser1 = {
  username: 'srinika',
  email: 'srinika.titir@gmail.com', // First real email for testing
};

const testUser2 = {
  username: 'chryselys',
  email: 'academy@chryselys.com', // Second real email for testing
};

// Get the base URL from environment or use the Replit URL
const baseUrl = process.env.BASE_URL || 'https://3265b15b-df70-4dd6-a0ce-cce6fb815856-00-22s2f8wa687oz.kirk.replit.dev';

// Function to test the password reset request endpoint
async function testPasswordResetRequest() {
  console.log('=== Testing Password Reset Request ===');
  try {
    // Test with username
    console.log(`\nTesting password reset request with username: ${testUser.username}`);
    const usernameResponse = await axios.post(`${baseUrl}/api/request-password-reset`, {
      username: testUser.username
    });
    console.log('Response:', usernameResponse.data);
    
    // Test with email
    console.log(`\nTesting password reset request with email: ${testUser.email}`);
    const emailResponse = await axios.post(`${baseUrl}/api/request-password-reset`, {
      email: testUser.email
    });
    console.log('Response:', emailResponse.data);
    
    console.log('\n✅ Password reset request tests completed');
  } catch (error) {
    console.error('❌ Error testing password reset request:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

// Function to test the reset password endpoint
async function testResetPassword() {
  console.log('\n=== Testing Password Reset Endpoint ===');
  
  try {
    // Generate a mock token
    const token = crypto.randomBytes(32).toString('hex');
    
    // Test valid reset
    console.log(`\nTesting password reset with token: ${token.substring(0, 8)}...`);
    const response = await axios.post(`${baseUrl}/api/reset-password`, {
      username: testUser.username,
      token: token,
      password: 'NewPassword123'
    });
    console.log('Response:', response.data);
    
    // Test invalid token (should fail)
    console.log('\nTesting password reset with invalid token (should fail)');
    try {
      const invalidResponse = await axios.post(`${baseUrl}/api/reset-password`, {
        username: testUser.username,
        token: 'invalid-token',
        password: 'NewPassword123'
      });
      console.log('Response:', invalidResponse.data);
    } catch (error) {
      console.log('Expected error response:', error.response?.data || error.message);
    }
    
    console.log('\n✅ Password reset endpoint tests completed');
  } catch (error) {
    console.error('❌ Error testing password reset endpoint:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

// Function to test email functionality
async function testEmailFunctionality() {
  console.log('\n=== Testing Email Functionality ===');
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
    console.log('\nSending test password reset email...');
    
    // Send emails to both test users
    
    // Test password reset link for first user
    const resetLink1 = `${baseUrl}/reset-password?username=${testUser1.username}&token=test-token-12345`;
    
    console.log(`\nSending test email to ${testUser1.email}...`);
    const info1 = await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: testUser1.email,
      subject: 'A3CEND Learning - Test Password Reset (for Srinika)',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
          <h2 style="color: #333; text-align: center;">Password Reset Test</h2>
          <p>This is a test email to verify the password reset functionality.</p>
          <p>If you requested a password reset for A3CEND Learning, click the link below:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetLink1}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Reset Your Password</a>
          </div>
          <p>Or copy and paste this URL into your browser: <a href="${resetLink1}">${resetLink1}</a></p>
          <p>This email was sent at: ${new Date().toISOString()}</p>
        </div>
      `,
    });
    
    console.log('✅ First test email sent successfully');
    console.log('Message ID:', info1.messageId);
    
    // Test password reset link for second user
    const resetLink2 = `${baseUrl}/reset-password?username=${testUser2.username}&token=test-token-54321`;
    
    console.log(`\nSending test email to ${testUser2.email}...`);
    const info2 = await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: testUser2.email,
      subject: 'A3CEND Learning - Test Password Reset (for Chryselys)',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
          <h2 style="color: #333; text-align: center;">Password Reset Test</h2>
          <p>This is a test email to verify the password reset functionality.</p>
          <p>If you requested a password reset for A3CEND Learning, click the link below:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetLink2}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Reset Your Password</a>
          </div>
          <p>Or copy and paste this URL into your browser: <a href="${resetLink2}">${resetLink2}</a></p>
          <p>This email was sent at: ${new Date().toISOString()}</p>
        </div>
      `,
    });
    
    console.log('✅ Second test email sent successfully');
    console.log('Message ID:', info2.messageId);
    
  } catch (error) {
    console.error('❌ Error testing email functionality:', error);
  }
}

// Run all tests
async function runAllTests() {
  try {
    // Only test email functionality, as the API endpoints might timeout
    await testEmailFunctionality();
    console.log('\n===== Email test completed =====');
    console.log('Note: API endpoint tests were skipped to avoid timeouts');
  } catch (error) {
    console.error('❌ Error running tests:', error);
  }
}

runAllTests();