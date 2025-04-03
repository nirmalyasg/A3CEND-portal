/**
 * Migration Script: AWS S3 to Microsoft OneDrive
 * 
 * This script helps migrate document storage from AWS S3 to Microsoft OneDrive.
 * It performs the following steps:
 * 1. Tests connection to both S3 and OneDrive to ensure credentials are valid
 * 2. Scans the database for documents stored in S3
 * 3. For each document:
 *    - Downloads the file from S3
 *    - Uploads the file to OneDrive
 *    - Updates the database record with the new OneDrive file ID
 * 
 * Usage:
 * Set the environment variables for both AWS S3 and Microsoft Graph API:
 * - AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION
 * - MICROSOFT_TENANT_ID, MICROSOFT_CLIENT_ID, MICROSOFT_CLIENT_SECRET
 * 
 * Run: node migrate-s3-to-onedrive.js
 */

import postgres from 'postgres';
import { createClient as createS3Client, getObject } from '@aws-sdk/client-s3';
import { Client } from '@microsoft/microsoft-graph-client';
import { ClientSecretCredential, TokenCredentialAuthenticationProvider } from '@azure/identity';
import fs from 'fs/promises';
import path from 'path';

// Load environment variables
const {
  // Postgres connection
  DATABASE_URL,
  
  // AWS S3 credentials
  AWS_ACCESS_KEY_ID,
  AWS_SECRET_ACCESS_KEY,
  AWS_REGION = 'ap-south-1',
  S3_BUCKET_NAME = 'a3cend-kb',
  
  // Microsoft Graph API credentials
  MICROSOFT_TENANT_ID,
  MICROSOFT_CLIENT_ID,
  MICROSOFT_CLIENT_SECRET,
  
  // Migration options
  MIGRATION_BATCH_SIZE = '50',
  MIGRATION_LOG_DIR = './migration-logs',
  DRY_RUN = 'false'
} = process.env;

// Parse options
const batchSize = parseInt(MIGRATION_BATCH_SIZE, 10);
const isDryRun = DRY_RUN.toLowerCase() === 'true';

// Create temporary directory for storing files during migration
const TEMP_DIR = path.join(process.cwd(), 'temp-migration');

// Initialize database connection
const sql = postgres(DATABASE_URL, {
  idle_timeout: 20,
  max_lifetime: 60 * 5
});

// Initialize S3 client
const s3Client = createS3Client({
  region: AWS_REGION,
  credentials: {
    accessKeyId: AWS_ACCESS_KEY_ID,
    secretAccessKey: AWS_SECRET_ACCESS_KEY,
  }
});

// Initialize Microsoft Graph client
function createGraphClient() {
  const credential = new ClientSecretCredential(
    MICROSOFT_TENANT_ID,
    MICROSOFT_CLIENT_ID,
    MICROSOFT_CLIENT_SECRET
  );
  
  const authProvider = new TokenCredentialAuthenticationProvider(credential, {
    scopes: ['https://graph.microsoft.com/.default']
  });
  
  return Client.initWithMiddleware({
    authProvider: authProvider
  });
}

// Helper to ensure folder exists in OneDrive
async function ensureFolderExists(graphClient, folderPath) {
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

// Helper to download a file from S3
async function downloadFromS3(bucket, key) {
  console.log(`Downloading from S3: ${bucket}/${key}`);
  
  try {
    const response = await s3Client.getObject({
      Bucket: bucket,
      Key: key
    });
    
    // Get the file content
    let chunks = [];
    for await (const chunk of response.Body) {
      chunks.push(chunk);
    }
    
    return Buffer.concat(chunks);
  } catch (error) {
    console.error(`Error downloading file from S3: ${bucket}/${key}`, error);
    throw error;
  }
}

// Helper to upload a file to OneDrive
async function uploadToOneDrive(graphClient, fileBuffer, folderPath, fileName) {
  console.log(`Uploading to OneDrive: ${folderPath}/${fileName}`);
  
  try {
    // Ensure the folder structure exists
    const folderId = await ensureFolderExists(graphClient, folderPath);
    
    // Small files can be uploaded in one request, large files need chunked upload
    const fileSize = fileBuffer.length;
    
    if (fileSize < 4 * 1024 * 1024) { // 4 MB threshold
      // Direct upload for small files
      const uploadResponse = await graphClient
        .api(`/me/drive/items/${folderId}:/${fileName}:/content`)
        .put(fileBuffer);
      
      // Create a sharable link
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
      // Create upload session for large files
      const uploadSession = await graphClient
        .api(`/me/drive/items/${folderId}:/${fileName}:/createUploadSession`)
        .post({
          item: {
            "@microsoft.graph.conflictBehavior": "rename",
            name: fileName
          }
        });
      
      // Upload in chunks
      const maxChunkSize = 4 * 1024 * 1024; // 4 MB chunks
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
          
          // Create a sharable link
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
    console.error(`Error uploading to OneDrive: ${folderPath}/${fileName}`, error);
    throw error;
  }
}

// Main migration function
async function migrateDocuments() {
  console.log('Starting S3 to OneDrive migration...');
  console.log('Mode:', isDryRun ? 'DRY RUN (no changes will be made)' : 'LIVE RUN');
  
  try {
    // Create temp directory if it doesn't exist
    await fs.mkdir(TEMP_DIR, { recursive: true });
    
    // Create log directory if it doesn't exist
    await fs.mkdir(MIGRATION_LOG_DIR, { recursive: true });
    
    // Test connections
    console.log('Testing S3 connection...');
    try {
      const buckets = await s3Client.listBuckets({});
      console.log(`S3 connection successful. Available buckets: ${buckets.Buckets.map(b => b.Name).join(', ')}`);
      
      // Make sure the bucket exists
      if (!buckets.Buckets.some(b => b.Name === S3_BUCKET_NAME)) {
        throw new Error(`Bucket ${S3_BUCKET_NAME} not found in your AWS account`);
      }
    } catch (error) {
      console.error('S3 connection failed:', error);
      throw new Error(`S3 connection failed: ${error.message}`);
    }
    
    console.log('Testing OneDrive connection...');
    const graphClient = createGraphClient();
    try {
      const drive = await graphClient.api('/me/drive').get();
      console.log(`OneDrive connection successful. Drive name: ${drive.name}, ID: ${drive.id}`);
    } catch (error) {
      console.error('OneDrive connection failed:', error);
      throw new Error(`OneDrive connection failed: ${error.message}`);
    }
    
    // Get total document count
    const { count } = await sql`
      SELECT COUNT(*) as count 
      FROM documents 
      WHERE is_active = true AND file_key IS NOT NULL AND file_key NOT LIKE 'onedrive:%'
    `;
    
    console.log(`Found ${count} documents to migrate from S3 to OneDrive`);
    
    // Create migration log file
    const timestamp = new Date().toISOString().replace(/:/g, '-');
    const logFile = path.join(MIGRATION_LOG_DIR, `migration-${timestamp}.json`);
    
    // Process in batches
    let offset = 0;
    let totalProcessed = 0;
    let totalSuccessful = 0;
    let totalFailed = 0;
    const migrationResults = [];
    
    while (offset < count) {
      console.log(`Processing batch ${offset/batchSize + 1} of ${Math.ceil(count/batchSize)} (${offset} - ${Math.min(offset + batchSize, count)})`);
      
      // Get batch of documents
      const documents = await sql`
        SELECT 
          id, title, document_type, file_key, mime_type, user_id,
          (SELECT username FROM users WHERE id = documents.user_id) as username
        FROM documents 
        WHERE is_active = true AND file_key IS NOT NULL AND file_key NOT LIKE 'onedrive:%'
        ORDER BY id
        LIMIT ${batchSize} OFFSET ${offset}
      `;
      
      console.log(`Processing ${documents.length} documents in current batch`);
      
      // Process each document
      for (const doc of documents) {
        const result = {
          id: doc.id,
          title: doc.title,
          documentType: doc.document_type,
          fileKey: doc.file_key,
          status: 'pending',
          error: null,
          newFileId: null,
          newUrl: null
        };
        
        try {
          console.log(`Processing document ${doc.id}: ${doc.title} (${doc.file_key})`);
          
          // Download the file from S3
          const fileBuffer = await downloadFromS3(S3_BUCKET_NAME, doc.file_key);
          console.log(`Downloaded file, size: ${fileBuffer.length} bytes`);
          
          // Derive filename from the S3 key
          const fileName = doc.file_key.split('/').pop();
          
          // Create OneDrive folder structure based on the original S3 path
          // Standardize folder structure based on document type and username
          const userFolder = (doc.username || 'unknown').toLowerCase().replace(/[^a-z0-9]/g, '-');
          const documentType = doc.document_type || 'document';
          const folderPath = `a3cend-documents/${userFolder}/${documentType}`;
          
          // In dry run mode, we stop here
          if (isDryRun) {
            console.log(`[DRY RUN] Would upload to OneDrive: ${folderPath}/${fileName}`);
            result.status = 'simulated';
            result.newFileId = 'dry-run-file-id';
            result.newUrl = 'https://example.com/dry-run-url';
          } else {
            // Upload to OneDrive
            const { fileId, webUrl } = await uploadToOneDrive(
              graphClient,
              fileBuffer,
              folderPath,
              fileName
            );
            
            console.log(`Uploaded to OneDrive, file ID: ${fileId}, URL: ${webUrl}`);
            
            // Update database record
            await sql`
              UPDATE documents
              SET file_key = ${'onedrive:' + fileId}, url = ${webUrl}, updated_at = NOW()
              WHERE id = ${doc.id}
            `;
            
            console.log(`Updated database record for document ${doc.id}`);
            
            result.status = 'success';
            result.newFileId = fileId;
            result.newUrl = webUrl;
            totalSuccessful++;
          }
        } catch (error) {
          console.error(`Error processing document ${doc.id}:`, error);
          result.status = 'error';
          result.error = error.message;
          totalFailed++;
        }
        
        // Add result to log
        migrationResults.push(result);
        totalProcessed++;
        
        // Write log file periodically
        if (totalProcessed % 10 === 0 || totalProcessed === count) {
          await fs.writeFile(logFile, JSON.stringify({
            timestamp: new Date().toISOString(),
            totalDocuments: count,
            processed: totalProcessed,
            successful: totalSuccessful,
            failed: totalFailed,
            isDryRun,
            results: migrationResults
          }, null, 2));
        }
      }
      
      offset += batchSize;
    }
    
    console.log('\nMigration Summary:');
    console.log('------------------');
    console.log(`Total documents: ${count}`);
    console.log(`Processed: ${totalProcessed}`);
    console.log(`Successful: ${totalSuccessful}`);
    console.log(`Failed: ${totalFailed}`);
    console.log(`Migration log: ${logFile}`);
    
    if (isDryRun) {
      console.log('\n*** This was a DRY RUN. No actual changes were made to the database or OneDrive. ***');
      console.log('To perform the actual migration, run this script with DRY_RUN=false');
    }
    
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    // Clean up temp directory
    await fs.rm(TEMP_DIR, { recursive: true, force: true });
    
    // Close database connection
    await sql.end();
  }
}

// Run the migration
migrateDocuments().catch(console.error);