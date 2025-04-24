/**
 * Direct test script for SendGrid email functionality
 * This bypasses the calendar.ts module and tests SendGrid email delivery directly
 */

// Initialize SendGrid with API key
const { MailService } = require('@sendgrid/mail');

// Use environment variable
const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;

if (!SENDGRID_API_KEY) {
  console.error("ERROR: SENDGRID_API_KEY environment variable is not set");
  process.exit(1);
}

console.log("Initializing SendGrid mail service with provided API key");
const mailService = new MailService();
mailService.setApiKey(SENDGRID_API_KEY);

// Test sending a direct email with SendGrid
async function testSendGridDirectly() {
  console.log("===== TESTING SENDGRID EMAIL DIRECTLY =====");
  
  // Email recipients - test with your actual email addresses
  const recipients = [
    { name: "Test Coach", email: "nirmalya@smartgenlearn.com" },
    { name: "Test Learner", email: "harisadhan.sengupta@gmail.com" }
  ];
  
  try {
    // Create a simple test event
    const testEvent = {
      title: "Test Coaching Session",
      description: "This is a test session to verify calendar notifications are working",
      startTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
      endTime: new Date(Date.now() + 25 * 60 * 60 * 1000)    // Tomorrow + 1 hour
    };
    
    // Create a simple HTML email
    const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #0f766e;">Test Calendar Email</h2>
      <p>This is a test email to verify calendar functionality</p>
      <p>Date: ${testEvent.startTime.toLocaleDateString()}</p>
      <p>Time: ${testEvent.startTime.toLocaleTimeString()} - ${testEvent.endTime.toLocaleTimeString()}</p>
      <p>Recipients: ${recipients.map(r => r.name).join(', ')}</p>
    </div>`;

    // Plain text version
    const textContent = `
    TEST CALENDAR EMAIL
    
    This is a test email to verify calendar functionality
    
    Date: ${testEvent.startTime.toLocaleDateString()}
    Time: ${testEvent.startTime.toLocaleTimeString()} - ${testEvent.endTime.toLocaleTimeString()}
    Recipients: ${recipients.map(r => r.name).join(', ')}
    `;
    
    console.log("Sending test email directly to all recipients...");
    
    // Send to all recipients at once using TO field
    const result = await mailService.send({
      to: recipients.map(r => ({ email: r.email, name: r.name })),
      from: {
        name: "Calendar Testing",
        email: "noreply@a3cend.com" 
      },
      subject: "TEST: Calendar Functionality Check",
      text: textContent,
      html: htmlContent,
      headers: {
        "X-Priority": "1",
        "X-MSMail-Priority": "High",
        "Importance": "High",
        "X-Mailer": "Learning Management System"
      },
      mail_settings: {
        bypass_list_management: {
          enable: true // Bypass unsubscribe lists for important calendar emails
        },
        sandbox_mode: {
          enable: false // Make sure we're sending real emails, not testing
        }
      }
    });
    
    console.log("Email to all recipients result:", result);
    
    // Also test sending individual emails to see if there's a difference
    for (const recipient of recipients) {
      console.log(`Sending individual test email to ${recipient.name} <${recipient.email}>`);
      
      const individualResult = await mailService.send({
        to: { email: recipient.email, name: recipient.name },
        from: {
          name: "Calendar Testing",
          email: "noreply@a3cend.com" 
        },
        subject: `TEST (Individual): Calendar Email to ${recipient.name}`,
        text: `This is an individual test email to ${recipient.name}\n\n${textContent}`,
        html: `<p>This is an individual test email to ${recipient.name}</p>${htmlContent}`,
        headers: {
          "X-Priority": "1",
          "X-MSMail-Priority": "High",
          "Importance": "High",
          "X-Mailer": "Learning Management System"
        },
        mail_settings: {
          bypass_list_management: {
            enable: true
          },
          sandbox_mode: {
            enable: false
          }
        }
      });
      
      console.log(`Individual email to ${recipient.email} result:`, individualResult);
    }
    
    console.log("===== TEST COMPLETED =====");
    console.log("Check your emails to verify you received the test emails");
    return true;
  } catch (error) {
    console.error("Error testing email functionality:", error);
    if (error.response) {
      console.error("SendGrid API error details:", error.response.body);
    }
    return false;
  }
}

// Run the test
console.log("Starting SendGrid direct test...");
testSendGridDirectly()
  .then(result => {
    console.log("Test completed with result:", result ? "SUCCESS" : "FAILURE");
  })
  .catch(error => {
    console.error("Fatal error during test:", error);
  });