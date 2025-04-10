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

// Define test user
const testUser = {
  username: 'testuser',
  email: process.env.SMTP_USER, // Use the SMTP email for testing
};

// Function to test the password reset request endpoint
async function testPasswordResetRequest() {
  console.log('=== Testing Password Reset Request ===');
  try {
    // Test with username
    console.log(`\nTesting password reset request with username: ${testUser.username}`);
    const usernameResponse = await axios.post('http://localhost:3000/api/request-password-reset', {
      username: testUser.username
    });
    console.log('Response:', usernameResponse.data);
    
    // Test with email
    console.log(`\nTesting password reset request with email: ${testUser.email}`);
    const emailResponse = await axios.post('http://localhost:3000/api/request-password-reset', {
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
    const response = await axios.post('http://localhost:3000/api/reset-password', {
      username: testUser.username,
      token: token,
      password: 'NewPassword123'
    });
    console.log('Response:', response.data);
    
    // Test invalid token (should fail)
    console.log('\nTesting password reset with invalid token (should fail)');
    try {
      const invalidResponse = await axios.post('http://localhost:3000/api/reset-password', {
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
    
    // Test password reset link
    const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
    const resetLink = `${baseUrl}/reset-password?username=${testUser.username}&token=test-token-12345`;
    
    const info = await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: process.env.SMTP_USER, // Send to the same email for testing
      subject: 'A3CEND Learning - Test Password Reset',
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

// Run all tests
async function runAllTests() {
  try {
    await testEmailFunctionality();
    await testPasswordResetRequest();
    await testResetPassword();
    console.log('\n===== All tests completed =====');
  } catch (error) {
    console.error('❌ Error running tests:', error);
  }
}

runAllTests();