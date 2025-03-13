import { Client } from "@microsoft/microsoft-graph-client";
import { TokenCredentialAuthenticationProvider } from "@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials";
import { ClientSecretCredential } from "@azure/identity";

// Initialize Microsoft Graph client
const credential = new ClientSecretCredential(
  process.env.MICROSOFT_TENANT_ID!,
  process.env.MICROSOFT_CLIENT_ID!,
  process.env.MICROSOFT_CLIENT_SECRET!
);

const authProvider = new TokenCredentialAuthenticationProvider(credential, {
  scopes: ["https://graph.microsoft.com/.default"]
});

const graphClient = Client.initWithMiddleware({
  authProvider
});

export interface TeamsOnlineMeeting {
  meetingLink: string;
  meetingId: string;
  meetingJoinUrl: string;
  conferenceId?: string;
}

export async function createTeamsMeeting(
  title: string,
  startTime: Date,
  endTime: Date,
  attendees: { email: string }[]
): Promise<TeamsOnlineMeeting> {
  try {
    const meeting = await graphClient.api("/users/default/onlineMeetings")
      .post({
        startDateTime: startTime.toISOString(),
        endDateTime: endTime.toISOString(),
        subject: title,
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
      conferenceId: meeting.audioConferencing?.conferenceId
    };
  } catch (error) {
    console.error("Error creating Teams meeting:", error);
    throw new Error("Failed to create Teams meeting");
  }
}

export async function checkTeamsConfig(): Promise<{ success: boolean; error?: string }> {
  try {
    // Test API access by making a simple call
    await graphClient.api("/users/default").get();
    return { success: true };
  } catch (error) {
    console.error("Teams config check failed:", error);
    return { 
      success: false, 
      error: "Failed to connect to Microsoft Teams API. Please check your credentials."
    };
  }
}