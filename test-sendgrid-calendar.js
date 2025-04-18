/**
 * Test script for SendGrid calendar functionality
 * This sends a test email with calendar invite via SendGrid
 */

import axios from 'axios';

async function testSendGridCalendar() {
  try {
    console.log("Testing SendGrid calendar invite functionality...");
    
    // Create a test email address
    const testEmail = "nirmalya@smartgenlearn.com";
    
    // Call the SendGrid calendar test endpoint
    const response = await axios.post('http://localhost:5000/api/test/calendar-sendgrid', {
      email: testEmail
    });
    
    console.log("API Response:", JSON.stringify(response.data, null, 2));
    
    if (response.data.success) {
      console.log("\n✅ SUCCESS: SendGrid calendar test completed successfully!");
      console.log(`Email sent to: ${testEmail}`);
      
      if (response.data.details.inviteResult) {
        console.log("Calendar invite sent:", response.data.details.inviteResult.success);
      }
      
      if (response.data.details.cancellationResult) {
        console.log("Calendar cancellation sent:", response.data.details.cancellationResult.success);
      }
    } else {
      console.log("\n❌ ERROR: SendGrid calendar test failed");
      console.log("Error message:", response.data.message);
      
      if (response.data.error) {
        console.log("Error details:", response.data.error);
      }
    }
  } catch (error) {
    console.error("Error running test:", error.message);
    
    if (error.response) {
      console.error("Server responded with status code:", error.response.status);
      console.error("Response data:", error.response.data);
    }
  }
}

// Run the test
testSendGridCalendar();