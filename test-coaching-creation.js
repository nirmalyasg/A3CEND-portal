/**
 * Test script to debug coaching session creation and calendar invite issues
 * This directly exercises the coaching session creation endpoint to check if calendar invites are being sent
 */
import 'dotenv/config';
import fetch from 'node-fetch';
import { promisify } from 'util';
import { writeFile } from 'fs/promises';

async function testCoachingCreation() {
  try {
    console.log("=== TESTING COACHING SESSION CREATION ===");
    
    // 1. First, authenticate as admin using direct cookie submission
    console.log("Creating a coaching session as admin (using direct browser interaction)");
    
    // Let's try using the browser UI to create a coaching session instead of API calls
    // We'll create a helper HTML file that can be used in the browser
    
    // Schedule the session for tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0); // 10:00 AM
    
    const sessionData = {
      coachId: "1", // Assuming coach ID 1 exists
      userId: "1",  // Admin is user ID 1
      scheduledAt: tomorrow.toISOString(),
      duration: "60",
      topic: "Test Coaching Session " + new Date().toISOString(),
      meetingType: "virtual"
    };
    
    console.log("Session data:", sessionData);
    
    // Create a helper HTML file to assist in creating coaching sessions
    const helperHtml = `
<!DOCTYPE html>
<html>
<head>
  <title>Coaching Session Creation Helper</title>
  <style>
    body { font-family: Arial; max-width: 800px; margin: 0 auto; padding: 20px; }
    .card { border: 1px solid #ccc; padding: 20px; margin: 20px 0; border-radius: 8px; }
    button { padding: 10px 15px; background: #0066cc; color: white; border: none; border-radius: 4px; cursor: pointer; }
    pre { background: #f5f5f5; padding: 10px; border-radius: 4px; white-space: pre-wrap; }
  </style>
</head>
<body>
  <h1>Coaching Session Creation Helper</h1>
  
  <div class="card">
    <h2>Session Data</h2>
    <pre id="sessionData">${JSON.stringify(sessionData, null, 2)}</pre>
    <button id="createButton">Create Session via API</button>
    <div id="result" style="margin-top: 20px;"></div>
  </div>

  <script>
    document.getElementById('createButton').addEventListener('click', async () => {
      const resultDiv = document.getElementById('result');
      resultDiv.innerHTML = '<p>Creating session...</p>';
      
      try {
        const sessionData = JSON.parse(document.getElementById('sessionData').textContent);
        
        const response = await fetch('/api/coaching-sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(sessionData),
          credentials: 'include' // Important: Include credentials for authenticated requests
        });
        
        const data = await response.json();
        
        if (response.ok) {
          resultDiv.innerHTML = \`
            <div style="color: green; font-weight: bold;">Success!</div>
            <pre>\${JSON.stringify(data, null, 2)}</pre>
            <div>
              <p>Check if calendar invite was sent:</p>
              <ul>
                <li>Session ID: \${data.data.id}</li>
                <li>Calendar invite sent: \${data.calendar && data.calendar.success ? 'Yes' : 'No'}</li>
                <li>Calendar invite details: \${data.calendar ? data.calendar.message : 'N/A'}</li>
              </ul>
            </div>
          \`;
        } else {
          resultDiv.innerHTML = \`
            <div style="color: red; font-weight: bold;">Error!</div>
            <pre>\${JSON.stringify(data, null, 2)}</pre>
          \`;
        }
      } catch (error) {
        resultDiv.innerHTML = \`
          <div style="color: red; font-weight: bold;">Error!</div>
          <p>\${error.message}</p>
        \`;
      }
    });
  </script>
</body>
</html>
    `;
    
    // Save the helper HTML file
    await writeFile('coaching-session-helper.html', helperHtml);
    
    console.log("\nHelper HTML file created: coaching-session-helper.html");
    console.log("Please follow these steps to test coaching session creation:");
    console.log("1. Log in to the LMS as admin in your browser");
    console.log("2. Access the helper at: http://localhost:5000/coaching-session-helper.html");
    console.log("3. Click 'Create Session via API' to create the session");
    console.log("4. Check the result to see if the calendar invite was sent");
    
    // Now let's try a direct API approach as well
    console.log("\nAlso trying direct API approach for completeness...");
    
    // Using fetch directly for testing
    const createRes = await fetch('http://localhost:5000/api/coaching-sessions', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Cookie': 'connect.sid=s%3AamFL_rvSuezHe-HPyA8vZv2afCy1Vf-5.QhH23Jf1w%2F0LDfSPEdVJsw2nKkKxJpglFAW%2B9U0%2F1kM' // Using a fixed cookie from the browser
      },
      body: JSON.stringify(sessionData)
    });
    
    const createData = await createRes.json();
    
    if (!createRes.ok) {
      throw new Error(`Session creation failed: ${JSON.stringify(createData)}`);
    }
    
    console.log("\nSession creation response:");
    console.log(JSON.stringify(createData, null, 2));
    
    // 3. Check if calendar invite was sent
    if (createData.success) {
      console.log("\nSession created successfully!");
      
      if (createData.calendar && createData.calendar.success) {
        console.log("✅ Calendar invite sent successfully!");
      } else {
        console.log("❌ Calendar invite not sent:", 
          createData.calendar ? createData.calendar.message : "No calendar data returned");
      }
      
      // 4. Get the session to verify details
      console.log(`\nFetching created session (ID: ${createData.data.id})...`);
      
      const getRes = await fetch(`http://localhost:5000/api/coaching-sessions/${createData.data.id}`, {
        headers: { 'Cookie': 'connect.sid=s%3AamFL_rvSuezHe-HPyA8vZv2afCy1Vf-5.QhH23Jf1w%2F0LDfSPEdVJsw2nKkKxJpglFAW%2B9U0%2F1kM' }
      });
      
      const getJson = await getRes.json();
      
      if (getRes.ok && getJson.success) {
        console.log("Session details retrieved:");
        console.log(JSON.stringify({
          id: getJson.data.id,
          scheduledAt: getJson.data.scheduledAt,
          calendarInviteSent: getJson.data.calendarInviteSent,
          calendarEventId: getJson.data.calendarEventId
        }, null, 2));
      } else {
        console.log("Could not retrieve session details:", getJson.message);
      }
    } else {
      console.log("❌ Session creation failed:", createData.message);
    }
    
    console.log("\n=== COACHING SESSION CREATION TEST COMPLETE ===");
  } catch (error) {
    console.error("Error in test:", error);
  }
}

// Run the test
testCoachingCreation();