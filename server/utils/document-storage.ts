/**
 * Document Storage Service Abstraction
 * 
 * This module provides a unified interface for document storage operations,
 * supporting both AWS S3 and Microsoft OneDrive as backend storage providers.
 * 
 * The storage provider can be configured via the DOCUMENT_STORAGE_PROVIDER environment variable:
 * - 's3' (default): Use AWS S3 for document storage
 * - 'onedrive': Use Microsoft OneDrive for document storage
 */

import * as s3Utils from './s3';
import * as onedriveUtils from './onedrive';

// Determine which storage provider to use based on environment variables
const STORAGE_PROVIDER = process.env.DOCUMENT_STORAGE_PROVIDER?.toLowerCase() || 's3';

console.log(`Document storage provider: ${STORAGE_PROVIDER}`);

/**
 * Upload a file to the configured document storage
 * This is the main function that should be used by application code
 */
export async function uploadFile(
  fileBuffer: Buffer,
  fileName: string,
  contentType: string,
  username: string, 
  userId: number,
  title: string,
  documentType: string
): Promise<{ fileKey: string; url: string }> {
  try {
    if (STORAGE_PROVIDER === 'onedrive') {
      console.log('Using OneDrive for document storage');
      const result = await onedriveUtils.uploadFileToOneDriveWithMeta(
        fileBuffer,
        fileName,
        contentType,
        username,
        userId,
        title,
        documentType
      );
      
      // Convert OneDrive result format to the common interface
      return {
        fileKey: result.fileId, // Store OneDrive file ID as fileKey
        url: result.webUrl
      };
    } else {
      console.log('Using S3 for document storage');
      return await s3Utils.uploadFileToS3WithMeta(
        fileBuffer,
        fileName,
        contentType,
        username,
        userId,
        title,
        documentType
      );
    }
  } catch (error) {
    console.error('Error uploading file to document storage:', error);
    throw error;
  }
}

/**
 * Get a file from the configured document storage
 */
export async function getFileContent(fileKey: string): Promise<string | Buffer> {
  try {
    if (STORAGE_PROVIDER === 'onedrive') {
      // If fileKey starts with "onedrive:" it's already in the correct format
      // Otherwise, assume it's a legacy S3 key and log a warning
      const fileId = fileKey.startsWith('onedrive:') 
        ? fileKey.substring(9) 
        : fileKey;
        
      if (!fileKey.startsWith('onedrive:')) {
        console.warn('Attempting to load file with legacy key format from OneDrive:', fileKey);
      }
      
      return await onedriveUtils.getFileContentFromOneDrive(fileId);
    } else {
      // S3 implementation
      return await s3Utils.getFileContentFromS3(fileKey);
    }
  } catch (error) {
    console.error('Error getting file content from document storage:', error);
    throw error;
  }
}

/**
 * Generate a shareable URL for a file
 */
export async function generateShareableUrl(fileKey: string, contentType?: string): Promise<string> {
  try {
    if (STORAGE_PROVIDER === 'onedrive') {
      // If fileKey starts with "onedrive:" it's already in the correct format
      // Otherwise, assume it's a legacy S3 key and log a warning
      const fileId = fileKey.startsWith('onedrive:') 
        ? fileKey.substring(9) 
        : fileKey;
        
      if (!fileKey.startsWith('onedrive:')) {
        console.warn('Attempting to generate URL with legacy key format from OneDrive:', fileKey);
      }
      
      return await onedriveUtils.generateShareableLink(fileId);
    } else {
      return await s3Utils.generateSignedUrl(fileKey, contentType || 'application/octet-stream');
    }
  } catch (error) {
    console.error('Error generating shareable URL:', error);
    throw error;
  }
}

/**
 * Test the connection to the configured document storage
 */
export async function testStorageConnection(): Promise<{ 
  success: boolean; 
  message: string;
  provider: string;
}> {
  try {
    if (STORAGE_PROVIDER === 'onedrive') {
      const result = await onedriveUtils.testOneDriveConnection();
      return {
        ...result,
        provider: 'onedrive'
      };
    } else {
      const result = await s3Utils.testS3Connection();
      return {
        ...result,
        provider: 's3'
      };
    }
  } catch (error) {
    console.error('Error testing storage connection:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error testing storage connection',
      provider: STORAGE_PROVIDER
    };
  }
}

/**
 * Format a storage key for database storage
 * This prefixes the key with the provider type for future compatibility
 */
export function formatStorageKey(fileKey: string): string {
  if (STORAGE_PROVIDER === 'onedrive') {
    // Add prefix if it doesn't already have one
    return fileKey.startsWith('onedrive:') ? fileKey : `onedrive:${fileKey}`;
  } else {
    // For S3, we keep the key as is for backward compatibility
    return fileKey;
  }
}

/**
 * Convert legacy keys to the current storage provider format
 * This is used during migration to update database records
 */
export function migrateStorageKey(originalKey: string): string | null {
  // If the key is already in the current format, return it as is
  if (
    (STORAGE_PROVIDER === 'onedrive' && originalKey.startsWith('onedrive:')) ||
    (STORAGE_PROVIDER === 's3' && !originalKey.startsWith('onedrive:'))
  ) {
    return originalKey;
  }
  
  // We can't automatically migrate keys between providers without data migration
  console.warn(`Storage key "${originalKey}" is not compatible with the current provider "${STORAGE_PROVIDER}"`);
  return null;
}

// Export the storage provider information
export const storageProviderInfo = {
  provider: STORAGE_PROVIDER,
  isS3: STORAGE_PROVIDER === 's3',
  isOneDrive: STORAGE_PROVIDER === 'onedrive'
};