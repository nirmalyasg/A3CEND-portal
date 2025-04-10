/**
 * Test script for multi-provider email functionality
 * This script tests both Office 365 and Gmail configurations
 */

import 'dotenv/config';
import nodemailer from 'nodemailer';

// Test both Office 365 and Gmail configurations
async function testEmailConfigurations() {
  console.log("🔍 Testing Email Configurations");
  console.log("------------------------------");
  
  // Test Office 365 configuration
  console.log("\n🔹 Testing Office 365 Configuration");
  const office365Config = {
    host: process.env.SMTP_HOST || 'smtp.office365.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASSWORD || '',
    },
    tls: {
      ciphers: 'SSLv3',
      rejectUnauthorized: false,
    }
  };
  
  console.log(`Host: ${office365Config.host}`);
  console.log(`Port: ${office365Config.port}`);
  console.log(`User: ${office365Config.auth.user}`);
  console.log(`Password set: ${Boolean(office365Config.auth.pass)}`);
  
  try {
    const office365Transport = nodemailer.createTransport(office365Config);
    await office365Transport.verify();
    console.log("✅ Office 365 connection successful!");
  } catch (error) {
    console.log("❌ Office 365 connection failed:");
    console.log(error.message);
  }
  
  // Test Gmail configuration
  console.log("\n🔹 Testing Gmail Configuration");
  const gmailConfig = {
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: process.env.GMAIL_USER || '',
      pass: process.env.GMAIL_APP_PASSWORD || '',
    },
    tls: {
      rejectUnauthorized: false,
    }
  };
  
  console.log(`Host: ${gmailConfig.host}`);
  console.log(`Port: ${gmailConfig.port}`);
  console.log(`User: ${gmailConfig.auth.user}`);
  console.log(`Password set: ${Boolean(gmailConfig.auth.pass)}`);
  
  try {
    const gmailTransport = nodemailer.createTransport(gmailConfig);
    await gmailTransport.verify();
    console.log("✅ Gmail connection successful!");
  } catch (error) {
    console.log("❌ Gmail connection failed:");
    console.log(error.message);
  }
  
  console.log("\n🔄 Fallback System Status");
  console.log("------------------------");
  if (process.env.SMTP_USER && process.env.SMTP_PASSWORD && process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    console.log("✅ Multi-provider email system is fully configured with both primary and backup providers");
  } else if ((process.env.SMTP_USER && process.env.SMTP_PASSWORD) || (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD)) {
    console.log("⚠️ Multi-provider email system is partially configured (only one provider available)");
  } else {
    console.log("❌ No email providers are configured");
  }
}

// Run the test
testEmailConfigurations()
  .then(() => {
    console.log("\nEmail configuration testing complete");
  })
  .catch(error => {
    console.error("Error running email tests:", error);
  });