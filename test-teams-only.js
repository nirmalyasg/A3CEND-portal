/**
 * Simple test script for Microsoft Teams meeting creation
 * Tests only the Teams meeting creation functionality
 */

import 'dotenv/config';
import { createRequire } from 'module';
import { Client } from "@microsoft/microsoft-graph-client";
const require = createRequire(import.meta.url);

// Function to check environment variables
function checkEnvironmentVariables() {
  console.log("Checking Microsoft Teams environment variables...");
  const requiredVars = [
    'MICROSOFT_TENANT_ID',
    'MICROSOFT_CLIENT_ID',
    'MICROSOFT_CLIENT_SECRET'
  ];
  
  const missingVars = requiredVars.filter(varName => !process.env[varName]);
  
  if (missingVars.length > 0) {
    console.error("Missing required environment variables:", missingVars.join(", "));
    return false;
  }
  
  console.log("All required environment variables are set:");
  console.log(`MICROSOFT_TENANT_ID: ${process.env.MICROSOFT_TENANT_ID}`);
  console.log(`MICROSOFT_CLIENT_ID: ${process.env.MICROSOFT_CLIENT_ID}`);
  console.log(`MICROSOFT_CLIENT_SECRET: ${'*'.repeat(8)}`);
  
  return true;
}

// Function to request token directly
async function requestAccessToken() {
  try {
    console.log("Requesting access token directly from Microsoft identity platform...");
    
    // Request token using client credentials flow
    const credentials = {
      client_id: process.env.MICROSOFT_CLIENT_ID,
      client_secret: process.env.MICROSOFT_CLIENT_SECRET,
      scope: 'https://graph.microsoft.com/.default',
      grant_type: 'client_credentials'
    };
    
    // Convert to form data
    const formBody = Object.keys(credentials)
      .map(key => encodeURIComponent(key) + '=' + encodeURIComponent(credentials[key]))
      .join('&');
      
    // Get token
    const response = await fetch(`https://login.microsoftonline.com/${process.env.MICROSOFT_TENANT_ID}/oauth2/v2.0/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: formBody
    });
    
    if (!response.ok) {
      console.error(`Token request failed: ${response.status} ${response.statusText}`);
      const errorData = await response.text();
      console.error("Error details:", errorData);
      return null;
    }
    
    const data = await response.json();
    console.log("Successfully acquired access token");
    return data.access_token;
  } catch (error) {
    console.error("Error obtaining Microsoft Graph token:", error);
    return null;
  }
}

// Function to initialize Graph client
function initializeGraphClient(accessToken) {
  return Client.init({
    authProvider: (done) => {
      done(null, accessToken);
    }
  });
}

// Function to create Teams meeting
async function createMeeting() {
  try {
    console.log("\n=== TESTING MICROSOFT TEAMS MEETING CREATION ===");
    
    // Check environment variables
    if (!checkEnvironmentVariables()) {
      return false;
    }
    
    // Get access token
    const accessToken = await requestAccessToken();
    if (!accessToken) {
      console.error("Failed to obtain access token. Cannot proceed with meeting creation.");
      return false;
    }
    
    // Initialize Graph client
    const graphClient = initializeGraphClient(accessToken);
    
    // Setup meeting details
    const startTime = new Date();
    startTime.setMinutes(startTime.getMinutes() + 30); // 30 minutes from now
    
    const endTime = new Date(startTime);
    endTime.setMinutes(endTime.getMinutes() + 60); // 1 hour meeting
    
    // The meeting request body
    const meetingRequest = {
      subject: "Test Meeting - " + new Date().toISOString(),
      startDateTime: startTime.toISOString(),
      endDateTime: endTime.toISOString(),
      allowedPresenters: "everyone",
      isEntryExitAnnounced: true
    };
    
    console.log("Creating Teams meeting with the following details:");
    console.log(`Subject: ${meetingRequest.subject}`);
    console.log(`Start time: ${meetingRequest.startDateTime}`);
    console.log(`End time: ${meetingRequest.endDateTime}`);
    
    // Create the online meeting
    // The endpoint requires a user ID, as we're using application permissions
    // Need to target an actual user ID from your tenant or use 'me' for delegated permissions
    // This is a common issue with app-only permissions
    const userEmail = 'nirmalya@smartgenlearn.com'; // Replace with a user from your tenant
    
    // Try to find a user by email first
    try {
      console.log(`Searching for user with email: ${userEmail}`);
      
      const usersResponse = await graphClient
        .api('/users')
        .filter(`mail eq '${userEmail}'`)
        .get();
      
      if (usersResponse && usersResponse.value && usersResponse.value.length > 0) {
        const userId = usersResponse.value[0].id;
        console.log(`Found user ID: ${userId}`);
        
        try {
          console.log(`Creating meeting for user ID: ${userId}`);
          const meetingResponse = await graphClient
            .api(`/users/${userId}/onlineMeetings`)
            .post(meetingRequest);
          
          console.log("✅ Successfully created Teams meeting!");
          console.log("Meeting details:", {
            subject: meetingResponse.subject,
            joinUrl: meetingResponse.joinWebUrl,
            meetingId: meetingResponse.id
          });
          
          return true;
        } catch (userMeetingError) {
          console.error(`Error creating meeting for user ${userId}:`, userMeetingError);
        }
      } else {
        console.log(`No user found with email ${userEmail}`);
      }
    } catch (userLookupError) {
      console.error("Error looking up user:", userLookupError);
    }
    
    // Fallback: Try to create meeting using a service principal if available
    try {
      console.log("Falling back to creating a meeting with the application's service principal...");
      
      const meetingResponse = await graphClient
        .api('/me/onlineMeetings')
        .post(meetingRequest);
      
      console.log("✅ Successfully created Teams meeting with service principal!");
      console.log("Meeting details:", {
        subject: meetingResponse.subject,
        joinUrl: meetingResponse.joinWebUrl,
        meetingId: meetingResponse.id
      });
      
      return true;
    } catch (servicePrincipalError) {
      console.error("Error creating meeting with service principal:", servicePrincipalError);
    }
    
    // Final fallback: Generate a mock meeting URL
    console.log("⚠️ All attempts to create a real Teams meeting failed.");
    console.log("Using mock meeting URL as a fallback.");
    
    const mockMeetingId = `mock-meeting-${Date.now()}`;
    const mockJoinUrl = `https://teams.microsoft.com/l/meetup-join/mock/${mockMeetingId}`;
    
    console.log("Mock meeting details:", {
      subject: meetingRequest.subject,
      joinUrl: mockJoinUrl,
      meetingId: mockMeetingId
    });
    
    return false; // Return false since we couldn't create a real meeting
  } catch (error) {
    console.error("Error creating Teams meeting:", error);
    return false;
  }
}

// Run the test
createMeeting()
  .then(success => {
    console.log(`\nTest ${success ? 'PASSED ✅' : 'FAILED ❌'}`);
    if (!success) {
      process.exit(1);
    }
  })
  .catch(error => {
    console.error("Test execution error:", error);
    process.exit(1);
  });