import { Client } from "@microsoft/microsoft-graph-client";
import { ClientSecretCredential } from "@azure/identity";

// Microsoft Teams meeting interface
export interface TeamsOnlineMeeting {
  meetingLink: string;
  meetingId: string;
  meetingJoinUrl: string;
  conferenceId?: string;
}

// Initialize Microsoft Graph client when required
const initializeGraphClient = () => {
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
    
    // Initialize Graph client
    const graphClient = initializeGraphClient();
    
    console.log("Getting current user from Microsoft Graph API");
    // Get the current user's details to use for meeting creation
    const userResponse = await graphClient
      .api("/me")
      .get();
    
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

    // Initialize Graph client
    const graphClient = initializeGraphClient();
    
    // Test API access by getting the current user
    const user = await graphClient
      .api("/me")
      .get();
    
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