/**
 * Test script to verify content deduplication in S3
 * This will upload a sample file with the same content multiple times
 * and verify that the system doesn't create duplicate files
 */

import path from 'path';
import fs from 'fs';
import { S3Client, ListObjectsV2Command, HeadObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'crypto';

// Use the same configuration as the application
const s3ClientConfig = {
  region: process.env.AWS_REGION || 'eu-north-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  }
};

const s3Client = new S3Client(s3ClientConfig);
const BUCKET_NAME = process.env.S3_BUCKET_NAME || 'a3cendkb';

/**
 * Utility function to create a file hash
 */
function calculateFileHash(buffer) {
  return crypto.createHash('md5').update(buffer).digest('hex');
}

/**
 * Generate signed URL for S3 file
 */
async function generateSignedUrl(fileKey, contentType) {
  try {
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: fileKey,
    });
    
    const signedUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
    return signedUrl;
  } catch (error) {
    console.error('Error generating signed URL:', error);
    throw error;
  }
}

/**
 * Upload a file with deduplication
 */
async function uploadFileWithDeduplication(fileBuffer, fileName, contentType, folderName) {
  if (!BUCKET_NAME) {
    console.warn('S3_BUCKET_NAME environment variable is not properly configured. Test cannot proceed.');
    return null;
  }

  // Generate file hash
  const fileHash = calculateFileHash(fileBuffer);
  console.log(`File hash for ${fileName}: ${fileHash}`);
  
  const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '-');
  let key;
  let existingFile = null;
  
  // For test purposes, use a more predictable path
  key = `a3cendkb/test-deduplication/${sanitizedFileName}`.replace(/\/+/g, '/').toLowerCase();
  
  // Check if file with exact key exists first
  try {
    const headCommand = new HeadObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });
    
    try {
      await s3Client.send(headCommand);
      console.log(`File with key ${key} already exists`);
      existingFile = key;
    } catch (notFoundErr) {
      console.log(`File with key ${key} doesn't exist yet, will check by content hash`);
    }
  } catch (checkError) {
    console.error('Error checking if file exists:', checkError);
  }
  
  // If file doesn't exist with exact key, check by hash in the test directory
  if (!existingFile) {
    try {
      const command = new ListObjectsV2Command({
        Bucket: BUCKET_NAME,
        Prefix: 'a3cendkb/test-deduplication/',
      });
      
      const response = await s3Client.send(command);
      console.log(`Found ${response.Contents?.length || 0} files in test directory`);
      
      // For each file, get its metadata to check hash
      if (response.Contents && response.Contents.length > 0) {
        for (const item of response.Contents) {
          try {
            const headCommand = new HeadObjectCommand({
              Bucket: BUCKET_NAME,
              Key: item.Key,
            });
            
            const headResponse = await s3Client.send(headCommand);
            
            if (headResponse.Metadata && headResponse.Metadata.contenthash === fileHash) {
              console.log(`Found existing file with matching hash: ${item.Key}`);
              existingFile = item.Key;
              break;
            }
          } catch (err) {
            console.log(`Error checking metadata for ${item.Key}:`, err);
          }
        }
      }
    } catch (listError) {
      console.error('Error listing files:', listError);
    }
  }
  
  // If we still haven't found a match, upload the file
  if (!existingFile) {
    // Add a timestamp for uniqueness
    const timestamp = Date.now();
    key = `a3cendkb/test-deduplication/${timestamp}-${sanitizedFileName}`.replace(/\/+/g, '/').toLowerCase();
    
    console.log(`Uploading new file to S3: ${key}`);
    
    try {
      const upload = new Upload({
        client: s3Client,
        params: {
          Bucket: BUCKET_NAME,
          Key: key,
          Body: fileBuffer,
          ContentType: contentType,
          Metadata: {
            contentHash: fileHash,
            uploadTimestamp: Date.now().toString(),
            testFile: 'true'
          }
        },
      });
      
      await upload.done();
      console.log('File uploaded successfully');
      existingFile = key;
    } catch (uploadError) {
      console.error('Error uploading file:', uploadError);
      throw uploadError;
    }
  }
  
  // Generate a signed URL for the file
  const url = await generateSignedUrl(existingFile, contentType);
  
  return { fileKey: existingFile, url };
}

/**
 * Main test function
 */
async function testDeduplication() {
  console.log('Starting S3 deduplication test...');
  
  // Create a simple text file for testing
  const testContent = Buffer.from('This is a test file for deduplication. The content should be recognized as the same even if uploaded multiple times.');
  const contentType = 'text/plain';
  const fileName = 'deduplication-test.txt';
  
  console.log('Test file content:', testContent.toString());
  
  try {
    // First upload - should create a new file
    console.log('\nFirst upload:');
    const firstUpload = await uploadFileWithDeduplication(testContent, fileName, contentType);
    console.log('First upload result:', firstUpload);
    
    // Second upload with same content - should reuse the file
    console.log('\nSecond upload (same content):');
    const secondUpload = await uploadFileWithDeduplication(testContent, fileName, contentType);
    console.log('Second upload result:', secondUpload);
    
    // Third upload with different filename but same content
    console.log('\nThird upload (different filename, same content):');
    const thirdUpload = await uploadFileWithDeduplication(testContent, 'another-name.txt', contentType);
    console.log('Third upload result:', thirdUpload);
    
    // Fourth upload with slightly modified content
    const modifiedContent = Buffer.from('This is a test file for deduplication. The content should be recognized as DIFFERENT if uploaded multiple times.');
    console.log('\nFourth upload (modified content):');
    const fourthUpload = await uploadFileWithDeduplication(modifiedContent, fileName, contentType);
    console.log('Fourth upload result:', fourthUpload);
    
    // Compare results
    console.log('\nResults comparison:');
    console.log('First and second uploads have same key:', firstUpload.fileKey === secondUpload.fileKey);
    console.log('First and third uploads have same key:', firstUpload.fileKey === thirdUpload.fileKey);
    console.log('First and fourth uploads have same key:', firstUpload.fileKey === fourthUpload.fileKey);
    
  } catch (error) {
    console.error('Test failed:', error);
  }
}

// Run the test
testDeduplication().catch(console.error);