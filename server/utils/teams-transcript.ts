/**
 * Microsoft Teams transcript integration utility
 * Provides functions to fetch and process meeting transcripts using Microsoft Graph API
 */
import { Client } from '@microsoft/microsoft-graph-client';
import { TokenCredentialAuthenticationProvider } from '@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials';
import { ClientSecretCredential } from '@azure/identity';

// Map to store alternate ID formats that might be needed for different endpoints
const alternateIdMap = new Map<string, string>();

/**
 * Normalizes a Microsoft Teams meeting ID to handle different formats
 * Teams can provide IDs in various formats, and some need special handling for the API
 * @param meetingId Original meeting ID
 * @returns Normalized meeting ID suitable for API calls
 */
function normalizeMeetingId(meetingId: string): string[] {
  const result: string[] = [meetingId]; // Always include the original ID
  
  // If the ID contains "@thread.v2" or similar suffix, strip it for some endpoints
  if (meetingId.includes('@thread')) {
    const baseId = meetingId.split('@')[0];
    result.push(baseId);
  }
  
  // If the ID is very long and contains colons or slashes (like some Teams meeting IDs)
  if (meetingId.includes(':')) {
    // For some endpoints, we need just the part after the colon
    const alternateId = meetingId.split(':').pop() || meetingId;
    result.push(alternateId);
    
    // Some endpoints might need the ID without any special characters
    const cleanId = meetingId.replace(/[^a-zA-Z0-9]/g, '');
    if (cleanId !== meetingId) {
      result.push(cleanId);
    }
  }
  
  // Try URL encoding the ID for some endpoints
  const encodedId = encodeURIComponent(meetingId);
  if (encodedId !== meetingId) {
    result.push(encodedId);
  }
  
  return result;
}

/**
 * The configured user ID for Microsoft Graph API.
 * For application permissions, this should be a GUID of a user in your organization.
 * For delegated permissions, this can be 'me' to use the authenticated user.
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
    // Use the GRAPH_USER_ID constant for the path
    console.log(`Attempting to fetch transcripts for meeting: ${meetingId} using user: ${GRAPH_USER_ID}`);
    
    // Get all possible ID formats to try
    const meetingIdVariants = normalizeMeetingId(meetingId);
    console.log(`Generated ${meetingIdVariants.length} meeting ID variants to try:`, meetingIdVariants);
    
    // Prepare an array of possible API endpoint templates
    const endpointTemplates = [
      `/chats/{meetingId}/transcripts`,
      `/users/${GRAPH_USER_ID}/onlineMeetings/{meetingId}/transcripts`,
      `/communications/callRecords/{meetingId}/transcripts`,
      `/communications/onlineMeetings/{meetingId}/transcripts`,
      `/me/onlineMeetings/{meetingId}/transcripts`,
      `/users/${GRAPH_USER_ID}/teamwork/onlineMeetings/{meetingId}/transcripts`,
      `/users/${GRAPH_USER_ID}/teamwork/meetingAttendanceReports`,
      `/me/onlineMeetings/{meetingId}/attendanceReports`,
      `/users/${GRAPH_USER_ID}/events/{meetingId}/transcripts`,
      `/beta/users/${GRAPH_USER_ID}/onlineMeetings/{meetingId}/transcripts`,
      `/beta/chats/{meetingId}/transcripts`,
      `/users/${GRAPH_USER_ID}/chats/{meetingId}/transcripts`
    ];
    
    // Try each endpoint template with each ID variant
    let lastError = null;
    let endpointCount = 0;
    
    for (const template of endpointTemplates) {
      for (const idVariant of meetingIdVariants) {
        endpointCount++;
        const endpoint = template.replace('{meetingId}', idVariant);
        
        try {
          console.log(`Attempting endpoint #${endpointCount}: ${endpoint}`);
          const transcripts = await client.api(endpoint).get();
          console.log(`Successfully retrieved transcripts using endpoint #${endpointCount}`);
          return transcripts;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          console.log(`Endpoint #${endpointCount} failed: ${errorMessage}`);
          lastError = error;
          
          // Continue to the next endpoint/variant
        }
      }
    }
    
    // If we've tried all endpoints and none worked, throw the last error
    console.error(`All ${endpointCount} endpoint combinations failed to retrieve transcripts for meeting ${meetingId}`);
    throw lastError;
  } catch (error) {
    console.error(`Error fetching transcripts for meeting ${meetingId}:`, error);
    
    // Check for specific error types to provide better error handling
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    // Add more specific error details for troubleshooting
    if (errorMessage.includes('Resource not found')) {
      console.error(`Meeting ID ${meetingId} may be invalid or inaccessible with current permissions`);
    } else if (errorMessage.includes('Access denied')) {
      console.error(`Permission denied. Ensure your app has OnlineMeetingTranscript.Read.All or appropriate permissions`);
    }
    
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
    console.log(`Attempting to fetch transcript content for: ${transcriptId} in meeting: ${meetingId} using user: ${GRAPH_USER_ID}`);
    
    // Get all possible ID formats to try
    const meetingIdVariants = normalizeMeetingId(meetingId);
    const transcriptIdVariants = normalizeMeetingId(transcriptId);
    console.log(`Generated ${meetingIdVariants.length} meeting ID variants and ${transcriptIdVariants.length} transcript ID variants to try`);
    
    // Prepare an array of possible API endpoint templates
    const endpointTemplates = [
      `/chats/{meetingId}/transcripts/{transcriptId}/content`,
      `/users/${GRAPH_USER_ID}/onlineMeetings/{meetingId}/transcripts/{transcriptId}/content`,
      `/communications/callRecords/{meetingId}/transcripts/{transcriptId}/content`,
      `/communications/onlineMeetings/{meetingId}/transcripts/{transcriptId}/content`,
      `/me/onlineMeetings/{meetingId}/transcripts/{transcriptId}/content`,
      `/users/${GRAPH_USER_ID}/teamwork/onlineMeetings/{meetingId}/transcripts/{transcriptId}/content`,
      `/users/${GRAPH_USER_ID}/calendarEvents/{meetingId}/transcripts/{transcriptId}/content`,
      `/users/${GRAPH_USER_ID}/events/{meetingId}/transcripts/{transcriptId}/content`,
      `/beta/users/${GRAPH_USER_ID}/onlineMeetings/{meetingId}/transcripts/{transcriptId}/content`,
      `/beta/chats/{meetingId}/transcripts/{transcriptId}/content`,
      `/users/${GRAPH_USER_ID}/chats/{meetingId}/transcripts/{transcriptId}/content`
    ];
    
    // Try each endpoint template with each ID variant
    let lastError = null;
    let endpointCount = 0;
    
    for (const template of endpointTemplates) {
      for (const meetingIdVariant of meetingIdVariants) {
        for (const transcriptIdVariant of transcriptIdVariants) {
          endpointCount++;
          const endpoint = template
            .replace('{meetingId}', meetingIdVariant)
            .replace('{transcriptId}', transcriptIdVariant);
          
          try {
            console.log(`Attempting transcript content endpoint #${endpointCount}: ${endpoint}`);
            const transcriptContent = await client.api(endpoint).get();
            console.log(`Successfully retrieved transcript content using endpoint #${endpointCount}`);
            return transcriptContent;
          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            console.log(`Transcript content endpoint #${endpointCount} failed: ${errorMessage}`);
            lastError = error;
            
            // Continue to the next endpoint/variant
          }
        }
      }
    }
    
    // If we've tried all endpoints and none worked, throw the last error
    console.error(`All ${endpointCount} endpoint combinations failed to retrieve transcript content for meeting ${meetingId}, transcript ${transcriptId}`);
    throw lastError;
  } catch (error) {
    console.error(`Error fetching transcript content for transcript ${transcriptId}:`, error);
    
    // Add more details to the error for debugging
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    if (errorMessage.includes('Resource not found')) {
      console.error(`Transcript ID ${transcriptId} for meeting ${meetingId} may be invalid or inaccessible with current permissions`);
    } else if (errorMessage.includes('Access denied')) {
      console.error(`Permission denied. Ensure your app has OnlineMeetingTranscript.Read.All or appropriate permissions`);
    }
    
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