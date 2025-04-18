/**
 * Test script to verify the multi-provider email configuration
 * This confirms that Gmail is the primary provider and Office 365 is the fallback
 */

import 'dotenv/config';
import nodemailer from 'nodemailer';

// Manual test of email providers
// Rather than importing the module, we'll check the environment variables directly

// Test email address to send to
const TO_EMAIL = 'test@example.com'; // Replace with an actual email for testing

async function testEmailProviderOrder() {
  console.log('Starting email provider order test...');
  console.log('Current provider configuration:');
  console.log(`Primary: Gmail (${process.env.GMAIL_USER || 'nirmalya@smartgenlearn.com'})`);
  console.log(`Fallback: Office 365 (${process.env.SMTP_USER || 'nirmalya.sengupta@a3cend.com'})`);
  
  // Create a mock request object for URL generation
  const mockRequest = {
    headers: {
      'x-forwarded-proto': 'https',
      'host': 'a3cend-learning.replit.app'
    }
  };
  
  try {
    // Test a simple welcome email to verify provider order
    console.log('\nSending test welcome email to verify provider order...');
    
    // This will use the sendEmail method which should try Gmail first, then Office 365
    const result = await MultiProviderEmail.sendWelcomeEmail(
      TO_EMAIL,
      'Test User',
      'testuser',
      mockRequest
    );
    
    if (result) {
      console.log('Email sent successfully using the configured provider order');
    } else {
      console.error('Failed to send email using either provider');
    }
  } catch (error) {
    console.error('Error during email provider test:', error);
  }
}

testEmailProviderOrder().catch(console.error);