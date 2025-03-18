import { Client } from "@microsoft/microsoft-graph-client";
import { ClientSecretCredential } from "@azure/identity";

// Microsoft Teams meeting interface
export interface TeamsOnlineMeeting {
  meetingLink: string;
  meetingId: string;
  meetingJoinUrl: string;
  conferenceId?: string;
}

// Initialize Microsoft Graph client for app-only context (when we don't need user context)
const initializeAppOnlyGraphClient = () => {
  // Check for required environment variables
  if (!process.env.MICROSOFT_TENANT_ID || 
      !process.env.MICROSOFT_CLIENT_ID || 
      !process.env.MICROSOFT_CLIENT_SECRET) {
    throw new Error("Missing required Microsoft Teams configuration");
  }

  const credential = new ClientSecretCredential(
    process.env.MICROSOFT_TENANT_ID,
    process.env.MICROSOFT_CLIENT_ID,
    process.env.MICROSOFT_CLIENT_SECRET
  );

  return Client.init({
    authProvider: async (done) => {
      try {
        const token = await credential.getToken(["https://graph.microsoft.com/.default"]);
        done(null, token?.token || "");
      } catch (error) {
        console.error("Error obtaining Microsoft Graph token:", error);
        done(error as Error, "");
      }
    },
  });
};

// Initialize Microsoft Graph client for application authenticated as a service account
// This is required for operations like /me
const initializeUserContextGraphClient = () => {
  // Check for required environment variables
  if (!process.env.MICROSOFT_TENANT_ID || 
      !process.env.MICROSOFT_CLIENT_ID || 
      !process.env.MICROSOFT_CLIENT_SECRET) {
    throw new Error("Missing required Microsoft Teams configuration");
  }

  return Client.init({
    authProvider: async (done) => {
      try {
        // Use axios or similar to get a token using client credentials flow
        // This requires an authorized service account in Azure AD
        // For token acquisition, we'll use client credentials grant
        const credentials: Record<string, string> = {
          client_id: process.env.MICROSOFT_CLIENT_ID || '',
          client_secret: process.env.MICROSOFT_CLIENT_SECRET || '',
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
          throw new Error(`Token request failed: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        done(null, data.access_token);
      } catch (error) {
        console.error("Error obtaining Microsoft Graph token:", error);
        done(error as Error, "");
      }
    },
  });
};

/**
 * Create a Microsoft Teams meeting
 */
export async function createTeamsMeeting(
  title: string,
  description: string,
  startTime: Date,
  endTime: Date,
  attendees: { email: string }[]
): Promise<TeamsOnlineMeeting> {
  try {
    console.log("Creating Teams meeting:", {
      title,
      description,
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      attendeesCount: attendees.length
    });
    
    // Verify required environment variables
    if (!process.env.MICROSOFT_TENANT_ID || 
        !process.env.MICROSOFT_CLIENT_ID || 
        !process.env.MICROSOFT_CLIENT_SECRET) {
      console.error("Missing required Microsoft Teams configuration");
      throw new Error("Microsoft Teams integration is not properly configured. Please check MICROSOFT_CLIENT_ID, MICROSOFT_CLIENT_SECRET, and MICROSOFT_TENANT_ID environment variables.");
    }
    
    // Initialize Graph client with application permissions
    // Since we're using application permissions and not delegated permissions,
    // we need to specify a user explicitly instead of using /me
    const graphClient = initializeAppOnlyGraphClient();
    
    console.log("Using application permissions for Teams API");
    
    // For application permissions, we need to get users by ID or UPN
    // since we can't use /me endpoint with app-only authentication
    // Let's get the first user from the organization who has the Teams license
    const usersResponse = await graphClient
      .api("/users")
      .select("id,displayName,mail,userPrincipalName")
      .top(1)
      .get();
      
    if (!usersResponse.value || usersResponse.value.length === 0) {
      throw new Error("No users found in the organization");
    }
    
    const userResponse = usersResponse.value[0];
    
    console.log("Current user retrieved:", {
      id: userResponse.id,
      displayName: userResponse.displayName,
      email: userResponse.mail || userResponse.userPrincipalName
    });
    
    console.log("Creating Teams meeting in Microsoft Graph API");
    // Create Teams online meeting for the current user
    const meeting = await graphClient
      .api(`/users/${userResponse.id}/onlineMeetings`)
      .post({
        startDateTime: startTime.toISOString(),
        endDateTime: endTime.toISOString(),
        subject: title,
        lobbyBypassSettings: {
          scope: "everyone",
          isDialInBypassEnabled: true,
        },
        participants: {
          attendees: attendees.map(attendee => ({
            upn: attendee.email,
            role: "attendee"
          }))
        }
      });

    console.log("Teams meeting created successfully:", {
      id: meeting.id,
      joinUrl: meeting.joinWebUrl
    });
    
    return {
      meetingLink: meeting.joinUrl || meeting.joinWebUrl,
      meetingId: meeting.id,
      meetingJoinUrl: meeting.joinWebUrl,
      conferenceId: meeting.conferenceId
    };
  } catch (error) {
    console.error("Error creating Teams meeting:", error);
    throw new Error(`Failed to create Teams meeting: ${(error as Error).message}`);
  }
}

/**
 * Check Teams API configuration
 */
export async function checkTeamsConfig(): Promise<{ 
  success: boolean; 
  error?: string; 
  user?: { 
    displayName: string; 
    email: string;
  } 
}> {
  try {
    // Validate required environment variables
    if (!process.env.MICROSOFT_TENANT_ID || 
        !process.env.MICROSOFT_CLIENT_ID || 
        !process.env.MICROSOFT_CLIENT_SECRET) {
      return {
        success: false,
        error: "Missing required Microsoft Teams configuration"
      };
    }

    // Initialize Graph client with application permissions
    const graphClient = initializeAppOnlyGraphClient();
    
    // For application permissions, we need to query users directly
    // instead of using /me endpoint
    const usersResponse = await graphClient
      .api("/users")
      .select("id,displayName,mail,userPrincipalName")
      .top(1)
      .get();
    
    if (!usersResponse.value || usersResponse.value.length === 0) {
      throw new Error("No users found in organization");
    }
    
    const user = usersResponse.value[0];
    
    return { 
      success: true,
      user: {
        displayName: user.displayName,
        email: user.mail || user.userPrincipalName
      }
    };
  } catch (error) {
    console.error("Teams configuration check failed:", error);
    return {
      success: false,
      error: `Failed to validate Teams API access: ${(error as Error).message}`
    };
  }
}