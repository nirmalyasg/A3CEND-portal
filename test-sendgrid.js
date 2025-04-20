/**
 * Test script for SendGrid API functionality
 * This will test the SendGrid API directly
 */

import { MailService } from '@sendgrid/mail';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Get API key
const apiKey = process.env.SENDGRID_API_KEY;

if (!apiKey) {
  console.error('Error: SENDGRID_API_KEY is not set in environment variables');
  process.exit(1);
}

// Configure SendGrid
const mailService = new MailService();
mailService.setApiKey(apiKey);

// Basic test email
const email = {
  to: 'test-recipient@example.com', // Replace with your test email
  from: {
    email: 'noreply@a3cend.com', // Or use your verified sender
    name: 'Calendar Test'
  },
  subject: 'SendGrid Test Email',
  text: 'This is a test email sent through SendGrid API',
  html: '<strong>This is a test email sent through SendGrid API</strong>',
};

// Send the email
console.log('Sending test email...');
mailService.send(email)
  .then(() => {
    console.log('Test email sent successfully!');
  })
  .catch((error) => {
    console.error('Error sending test email:');
    console.error(error.response ? error.response.body : error);
  });