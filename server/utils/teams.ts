import { Client } from "@microsoft/microsoft-graph-client";
import { ClientSecretCredential } from "@azure/identity";

// Microsoft Teams meeting interface
export interface TeamsOnlineMeeting {
  meetingLink: string;
  meetingId: string;
  meetingJoinUrl: string;
  conferenceId?: string;
}

// Initialize Microsoft Graph client
const credential = new ClientSecretCredential(
  process.env.MICROSOFT_TENANT_ID!,
  process.env.MICROSOFT_CLIENT_ID!,
  process.env.MICROSOFT_CLIENT_SECRET!
);

const graphClient = Client.init({
  authProvider: async (done) => {
    try {
      const token = await credential.getToken(["https://graph.microsoft.com/.default"]);
      done(null, token?.token || "");
    } catch (error) {
      done(error as Error, "");
    }
  },
});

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
    // Create Teams online meeting
    const meeting = await graphClient
      .api("/users/default/onlineMeetings")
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

    return {
      meetingLink: meeting.joinUrl,
      meetingId: meeting.id,
      meetingJoinUrl: meeting.joinWebUrl,
      conferenceId: meeting.conferenceId
    };
  } catch (error) {
    console.error("Error creating Teams meeting:", error);
    throw new Error("Failed to create Teams meeting");
  }
}

/**
 * Check Teams API configuration
 */
export async function checkTeamsConfig(): Promise<{ success: boolean; error?: string }> {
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

    // Test API access by listing online meetings
    await graphClient
      .api("/users/default/onlineMeetings")
      .top(1)
      .get();

    return { success: true };
  } catch (error) {
    console.error("Teams configuration check failed:", error);
    return {
      success: false,
      error: "Failed to validate Teams API access"
    };
  }
}