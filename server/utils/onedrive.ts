import { Client } from "@microsoft/microsoft-graph-client";
import { ClientSecretCredential } from "@azure/identity";
import { TokenCredentialAuthenticationProvider } from "@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials";

// Default folder path in OneDrive
const DEFAULT_DRIVE_PATH = 'a3cend-documents';

// Initialize Microsoft Graph client for accessing OneDrive
function createGraphClient() {
  try {
    // Get authentication credentials from environment variables
    const tenantId = process.env.MICROSOFT_TENANT_ID;
    const clientId = process.env.MICROSOFT_CLIENT_ID;
    const clientSecret = process.env.MICROSOFT_CLIENT_SECRET;
    
    if (!tenantId || !clientId || !clientSecret) {
      throw new Error('Missing Microsoft Graph API credentials in environment variables');
    }
    
    console.log(`Authenticating with Microsoft Graph API - Tenant: ${tenantId.substring(0, 5)}... Client: ${clientId.substring(0, 5)}...`);
    
    // Make sure the client secret is properly formatted - remove any whitespace and quotes
    let cleanedClientSecret = clientSecret.trim();
    if ((cleanedClientSecret.startsWith('"') && cleanedClientSecret.endsWith('"')) || 
        (cleanedClientSecret.startsWith("'") && cleanedClientSecret.endsWith("'"))) {
      cleanedClientSecret = cleanedClientSecret.substring(1, cleanedClientSecret.length - 1);
    }
    
    // Create credential using client secret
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

// Check if folder exists in OneDrive, create if it doesn't
async function ensureFolderExists(graphClient: Client, folderPath: string): Promise<string> {
  try {
    const folderSegments = folderPath.split('/').filter(segment => segment.length > 0);
    let currentPath = '';
    let currentItemId = 'root';

    for (const segment of folderSegments) {
      try {
        // Check if folder exists at current path
        const response = await graphClient
          .api(`/me/drive/items/${currentItemId}/children`)
          .filter(`name eq '${segment}' and folder ne null`)
          .get();

        if (response.value.length > 0) {
          // Folder exists, update current item ID
          currentItemId = response.value[0].id;
        } else {
          // Folder doesn't exist, create it
          const newFolder = await graphClient
            .api(`/me/drive/items/${currentItemId}/children`)
            .post({
              name: segment,
              folder: {},
              "@microsoft.graph.conflictBehavior": "rename"
            });
          
          currentItemId = newFolder.id;
        }

        currentPath += `/${segment}`;
      } catch (error) {
        console.error(`Error ensuring folder exists at ${currentPath}/${segment}:`, error);
        throw error;
      }
    }

    return currentItemId;
  } catch (error) {
    console.error('Error ensuring folder hierarchy exists:', error);
    throw error;
  }
}

/**
 * Upload a file to OneDrive
 * @param fileBuffer - The file buffer to upload
 * @param fileName - The name of the file
 * @param contentType - The MIME type of the file
 * @param username - Username for folder organization
 * @param userId - User ID for folder organization
 * @param title - Title of the document (metadata)
 * @param documentType - Type of document (assessment, resume, etc.)
 * @returns A promise resolving to the file ID and web URL
 */
export async function uploadFileToOneDriveWithMeta(
  fileBuffer: Buffer,
  fileName: string,
  contentType: string,
  username: string,
  userId: number,
  title: string,
  documentType: string
): Promise<{ fileId: string; webUrl: string }> {
  try {
    console.log('Starting OneDrive upload:', {
      fileName,
      contentType,
      fileSize: fileBuffer.length
    });

    // Create unique folder structure: a3cend-documents/username/documentType
    const userFolder = username.toLowerCase().replace(/[^a-z0-9]/g, '-');
    const timestamp = Date.now();
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '-');
    const folderPath = `${DEFAULT_DRIVE_PATH}/${userFolder}/${documentType}`;
    
    // Initialize Graph client
    const graphClient = createGraphClient();
    
    // Ensure the folder structure exists
    const folderId = await ensureFolderExists(graphClient, folderPath);
    
    // Upload the file to the folder
    const uploadSession = await graphClient
      .api(`/me/drive/items/${folderId}:/${timestamp}-${sanitizedFileName}:/createUploadSession`)
      .post({
        item: {
          "@microsoft.graph.conflictBehavior": "rename",
          name: `${timestamp}-${sanitizedFileName}`
        }
      });
    
    // Upload the file in chunks if it's large
    const fileSize = fileBuffer.length;
    const maxChunkSize = 4 * 1024 * 1024; // 4 MB chunks
    
    if (fileSize <= maxChunkSize) {
      // Small file, upload in one request
      const uploadResponse = await graphClient
        .api(uploadSession.uploadUrl)
        .put(fileBuffer);
      
      console.log('File uploaded successfully to OneDrive:', {
        id: uploadResponse.id,
        name: uploadResponse.name,
        size: fileSize
      });
      
      // Generate shareable link
      const permission = await graphClient
        .api(`/me/drive/items/${uploadResponse.id}/createLink`)
        .post({
          type: "view",
          scope: "organization"
        });
      
      return {
        fileId: uploadResponse.id,
        webUrl: permission.link.webUrl
      };
    } else {
      // Large file, upload in chunks
      let startByte = 0;
      
      while (startByte < fileSize) {
        const endByte = Math.min(startByte + maxChunkSize, fileSize) - 1;
        const chunkSize = endByte - startByte + 1;
        
        const chunk = fileBuffer.subarray(startByte, endByte + 1);
        
        // Upload chunk
        const response = await fetch(uploadSession.uploadUrl, {
          method: 'PUT',
          headers: {
            'Content-Length': `${chunkSize}`,
            'Content-Range': `bytes ${startByte}-${endByte}/${fileSize}`
          },
          body: chunk
        });
        
        if (!response.ok && response.status !== 202) {
          const errorText = await response.text();
          throw new Error(`Error uploading chunk: ${response.status} ${response.statusText} - ${errorText}`);
        }
        
        startByte = endByte + 1;
        
        // If this is the last chunk, the response will contain the file metadata
        if (startByte >= fileSize) {
          const uploadResponse = await response.json();
          
          console.log('File uploaded successfully to OneDrive in chunks:', {
            id: uploadResponse.id,
            name: uploadResponse.name,
            size: fileSize
          });
          
          // Generate shareable link
          const permission = await graphClient
            .api(`/me/drive/items/${uploadResponse.id}/createLink`)
            .post({
              type: "view",
              scope: "organization"
            });
          
          return {
            fileId: uploadResponse.id,
            webUrl: permission.link.webUrl
          };
        }
      }
      
      throw new Error('Failed to complete chunked upload');
    }
  } catch (error) {
    console.error('Error uploading file to OneDrive:', error);
    throw error;
  }
}

/**
 * Simplified file upload function for direct use
 * @param fileBuffer - The file buffer to upload
 * @param fileName - The name of the file
 * @param contentType - The MIME type of the file
 * @param username - Username for folder organization
 * @param documentType - Type of document
 * @returns A promise resolving to the file ID and web URL
 */
export async function uploadFileToOneDrive(
  fileBuffer: Buffer,
  fileName: string,
  contentType: string,
  username: string,
  documentType: string
): Promise<{ fileId: string; webUrl: string }> {
  try {
    // Create unique folder structure: a3cend-documents/username/documentType
    const userFolder = username.toLowerCase().replace(/[^a-z0-9]/g, '-');
    const timestamp = Date.now();
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '-');
    const folderPath = `${DEFAULT_DRIVE_PATH}/${userFolder}/${documentType}`;
    
    // Initialize Graph client
    const graphClient = createGraphClient();
    
    // Ensure the folder structure exists
    const folderId = await ensureFolderExists(graphClient, folderPath);
    
    // Upload the file to the folder
    const uploadSession = await graphClient
      .api(`/me/drive/items/${folderId}:/${timestamp}-${sanitizedFileName}:/createUploadSession`)
      .post({
        item: {
          "@microsoft.graph.conflictBehavior": "rename",
          name: `${timestamp}-${sanitizedFileName}`
        }
      });
    
    // Upload the file in chunks if it's large
    const fileSize = fileBuffer.length;
    const maxChunkSize = 4 * 1024 * 1024; // 4 MB chunks
    
    if (fileSize <= maxChunkSize) {
      // Small file, upload in one request
      const uploadResponse = await graphClient
        .api(uploadSession.uploadUrl)
        .put(fileBuffer);
      
      // Generate shareable link
      const permission = await graphClient
        .api(`/me/drive/items/${uploadResponse.id}/createLink`)
        .post({
          type: "view",
          scope: "organization"
        });
      
      return {
        fileId: uploadResponse.id,
        webUrl: permission.link.webUrl
      };
    } else {
      // Large file, upload in chunks
      let startByte = 0;
      
      while (startByte < fileSize) {
        const endByte = Math.min(startByte + maxChunkSize, fileSize) - 1;
        const chunkSize = endByte - startByte + 1;
        
        const chunk = fileBuffer.subarray(startByte, endByte + 1);
        
        // Upload chunk
        const response = await fetch(uploadSession.uploadUrl, {
          method: 'PUT',
          headers: {
            'Content-Length': `${chunkSize}`,
            'Content-Range': `bytes ${startByte}-${endByte}/${fileSize}`
          },
          body: chunk
        });
        
        if (!response.ok && response.status !== 202) {
          const errorText = await response.text();
          throw new Error(`Error uploading chunk: ${response.status} ${response.statusText} - ${errorText}`);
        }
        
        startByte = endByte + 1;
        
        // If this is the last chunk, the response will contain the file metadata
        if (startByte >= fileSize) {
          const uploadResponse = await response.json();
          
          // Generate shareable link
          const permission = await graphClient
            .api(`/me/drive/items/${uploadResponse.id}/createLink`)
            .post({
              type: "view",
              scope: "organization"
            });
          
          return {
            fileId: uploadResponse.id,
            webUrl: permission.link.webUrl
          };
        }
      }
      
      throw new Error('Failed to complete chunked upload');
    }
  } catch (error) {
    console.error('Error uploading file to OneDrive:', error);
    throw error;
  }
}

/**
 * Generate a shareable link for a file in OneDrive
 * @param fileId - The OneDrive file ID
 * @returns A promise resolving to the shareable URL
 */
export async function generateShareableLink(fileId: string): Promise<string> {
  try {
    const graphClient = createGraphClient();
    
    const permission = await graphClient
      .api(`/me/drive/items/${fileId}/createLink`)
      .post({
        type: "view",
        scope: "organization"
      });
    
    return permission.link.webUrl;
  } catch (error) {
    console.error('Error generating shareable link:', error);
    throw error;
  }
}

/**
 * Download file content from OneDrive
 * @param fileId - The OneDrive file ID
 * @returns A promise resolving to the file content as a Buffer
 */
export async function getFileContentFromOneDrive(fileId: string): Promise<Buffer> {
  try {
    const graphClient = createGraphClient();
    
    // Get file content
    const response = await graphClient
      .api(`/me/drive/items/${fileId}/content`)
      .get();
    
    // Convert ArrayBuffer to Buffer
    if (response instanceof ArrayBuffer) {
      return Buffer.from(response);
    }
    
    // Handle if the response is already a Buffer
    if (Buffer.isBuffer(response)) {
      return response;
    }
    
    // If response is a ReadableStream, read it into a buffer
    if (response && typeof response.getReader === 'function') {
      const reader = response.getReader();
      const chunks: Uint8Array[] = [];
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
      }
      
      return Buffer.concat(chunks);
    }
    
    throw new Error('Unknown response format from OneDrive');
  } catch (error) {
    console.error('Error downloading file from OneDrive:', error);
    throw error;
  }
}

/**
 * Test connection to OneDrive
 * @returns A promise resolving to an object indicating success or failure
 */
export async function testOneDriveConnection(): Promise<{ success: boolean; message: string }> {
  try {
    // Check if required environment variables are set
    const tenantId = process.env.MICROSOFT_TENANT_ID;
    const clientId = process.env.MICROSOFT_CLIENT_ID;
    const clientSecret = process.env.MICROSOFT_CLIENT_SECRET;
    
    if (!tenantId || !clientId || !clientSecret) {
      return {
        success: false,
        message: 'Missing Microsoft Graph API credentials in environment variables'
      };
    }
    
    // Try to create a client and list the root drive
    const graphClient = createGraphClient();
    
    // Test by listing files in the root of OneDrive
    await graphClient
      .api('/me/drive/root/children')
      .top(1)
      .get();
    
    // Try to create the default folder structure
    await ensureFolderExists(graphClient, DEFAULT_DRIVE_PATH);
    
    return {
      success: true,
      message: 'Successfully connected to OneDrive and verified folder access'
    };
  } catch (error) {
    console.error('OneDrive connection test failed:', error);
    
    let errorMessage = 'Failed to connect to OneDrive';
    if (error instanceof Error) {
      errorMessage = `Failed to connect to OneDrive: ${error.message}`;
    }
    
    return {
      success: false,
      message: errorMessage
    };
  }
}

export default {
  uploadFileToOneDrive,
  uploadFileToOneDriveWithMeta,
  generateShareableLink,
  getFileContentFromOneDrive,
  testOneDriveConnection
};