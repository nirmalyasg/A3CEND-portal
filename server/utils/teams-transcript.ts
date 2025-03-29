/**
 * Microsoft Teams transcript integration utility
 * Provides functions to fetch and process meeting transcripts using Microsoft Graph API
 */
import { Client } from '@microsoft/microsoft-graph-client';
import { TokenCredentialAuthenticationProvider } from '@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials';
import { ClientSecretCredential } from '@azure/identity';

/**
 * Creates an authenticated Microsoft Graph client using Azure credentials
 */
/**
 * The configured user ID for Microsoft Graph API.
 * This should be the UUID of a user in your organization who has created the meeting
 * or you can use the value "me" if the API allows it and properly configured.
 */
const GRAPH_USER_ID = 'me';

/**
 * Creates an authenticated Microsoft Graph client using Azure credentials
 */
function createGraphClient() {
  try {
    // Get authentication credentials from environment variables
    const tenantId = process.env.AZURE_TENANT_ID;
    const clientId = process.env.AZURE_CLIENT_ID;
    const clientSecret = process.env.AZURE_CLIENT_SECRET;
    
    if (!tenantId || !clientId || !clientSecret) {
      throw new Error('Missing Azure AD credentials in environment variables');
    }
    
    console.log(`Authenticating with Azure AD - Tenant: ${tenantId.substring(0, 5)}... Client: ${clientId.substring(0, 5)}...`);
    
    // Make sure the client secret is properly formatted - remove any whitespace and quotes
    let cleanedClientSecret = clientSecret.trim();
    // Remove quotes if they were accidentally included
    if ((cleanedClientSecret.startsWith('"') && cleanedClientSecret.endsWith('"')) || 
        (cleanedClientSecret.startsWith("'") && cleanedClientSecret.endsWith("'"))) {
      cleanedClientSecret = cleanedClientSecret.substring(1, cleanedClientSecret.length - 1);
    }
    
    console.log('Creating Azure credential with tenant ID and client ID');
    
    const credential = new ClientSecretCredential(
      tenantId,
      clientId,
      cleanedClientSecret
    );
    
    // Create an authentication provider for Microsoft Graph using the credential
    const authProvider = new TokenCredentialAuthenticationProvider(credential, {
      scopes: ['https://graph.microsoft.com/.default']
    });
    
    // Create and return the authenticated Graph client
    return Client.initWithMiddleware({
      authProvider: authProvider
    });
  } catch (error) {
    console.error('Error creating Microsoft Graph client:', error);
    throw error;
  }
}

/**
 * Fetches all available transcripts for a specific meeting
 * @param meetingId The Microsoft Teams meeting ID
 * @returns List of available transcripts
 */
export async function getMeetingTranscripts(meetingId: string) {
  try {
    const client = createGraphClient();
    
    // Use Graph API to get all transcripts for the specified meeting
    // For application permissions, we use /onlineMeetings endpoint directly
    const transcripts = await client
      .api(`/onlineMeetings/${meetingId}/transcripts`)
      .get();
    
    return transcripts;
  } catch (error) {
    console.error(`Error fetching transcripts for meeting ${meetingId}:`, error);
    throw error;
  }
}

/**
 * Fetches the content of a specific transcript
 * @param transcriptId The ID of the transcript to fetch
 * @param meetingId The Microsoft Teams meeting ID
 * @returns The transcript content
 */
export async function getTranscriptContent(transcriptId: string, meetingId: string) {
  try {
    const client = createGraphClient();
    
    // Use Graph API to get the content of a specific transcript
    // For application permissions, we use /onlineMeetings endpoint directly
    const transcriptContent = await client
      .api(`/onlineMeetings/${meetingId}/transcripts/${transcriptId}/content`)
      .get();
    
    return transcriptContent;
  } catch (error) {
    console.error(`Error fetching transcript content for transcript ${transcriptId}:`, error);
    throw error;
  }
}

/**
 * Formats raw transcript content into readable notes
 * @param transcriptContent The raw transcript content from Microsoft Graph API
 * @returns Formatted transcript text
 */
export function formatTranscriptAsNotes(transcriptContent: any): string {
  try {
    // Check if we have the expected structure
    if (!transcriptContent || !transcriptContent.value || !Array.isArray(transcriptContent.value)) {
      throw new Error('Invalid transcript content format');
    }
    
    // Sort transcript items by creation time
    const sortedTranscript = [...transcriptContent.value].sort((a, b) => {
      const timeA = new Date(a.createdDateTime).getTime();
      const timeB = new Date(b.createdDateTime).getTime();
      return timeA - timeB;
    });
    
    // Format each transcript item into a readable text
    const formattedText = sortedTranscript.map(item => {
      const speaker = item.speaker?.displayName || 'Unknown Speaker';
      const timestamp = new Date(item.createdDateTime).toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
      const text = item.text || '';
      
      return `[${timestamp}] ${speaker}: ${text}`;
    }).join('\n\n');
    
    return formattedText;
  } catch (error) {
    console.error('Error formatting transcript content:', error);
    return 'Error formatting transcript content. Raw content may be invalid.';
  }
}

/**
 * Checks if meeting transcripts are available (polling function)
 * @param meetingId The Microsoft Teams meeting ID
 * @returns Boolean indicating if transcripts are available
 */
export async function checkTranscriptAvailability(meetingId: string): Promise<boolean> {
  try {
    const transcripts = await getMeetingTranscripts(meetingId);
    
    // Check if we have any transcripts for this meeting
    return !!(transcripts && transcripts.value && transcripts.value.length > 0);
  } catch (error) {
    console.error(`Error checking transcript availability for meeting ${meetingId}:`, error);
    return false;
  }
}