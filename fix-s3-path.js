/**
 * Script to fix the S3 path handling issue
 */
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import fs from 'fs';

// Get original bucket name from env
const originalBucketName = process.env.S3_BUCKET_NAME;
console.log("Original S3_BUCKET_NAME:", originalBucketName);

// Extract the actual bucket name without paths
const cleanBucketName = originalBucketName.split('/')[0];
console.log("Clean bucket name:", cleanBucketName);

// Get path/prefix if any
const prefix = originalBucketName.includes('/') 
  ? originalBucketName.substring(cleanBucketName.length + 1) 
  : '';
console.log("Path/Prefix:", prefix);

// Test file upload with correct bucket + path structure
async function testUpload() {
  const s3Config = {
    region: process.env.AWS_REGION || 'eu-north-1',
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    }
  };
  
  const s3Client = new S3Client(s3Config);
  
  // Create a simple test file
  const testContent = "This is a test file to verify S3 upload functionality with the correct path structure.";
  
  // Determine the correct key with prefix
  const fileKey = prefix 
    ? `${prefix}test-upload.txt` 
    : 'test-upload.txt';
  
  console.log(`Attempting to upload to bucket: '${cleanBucketName}' with key: '${fileKey}'`);
  
  try {
    const command = new PutObjectCommand({
      Bucket: cleanBucketName,
      Key: fileKey,
      Body: testContent,
      ContentType: 'text/plain',
    });
    
    const response = await s3Client.send(command);
    console.log("Upload successful:", response);
    return { success: true, message: "Test upload successful", key: fileKey };
  }
  catch (error) {
    console.error("Upload failed:", error);
    return { success: false, message: error.message, error };
  }
}

// Run the test
testUpload()
  .then(result => {
    console.log("Test result:", JSON.stringify(result, null, 2));
    
    if (result.success) {
      console.log("\nRESOLUTION:\n");
      console.log("1. The S3_BUCKET_NAME variable should be set to just 'a3cendkb'");
      console.log("2. The path/prefix 'Courses/' should be handled in the code, not in the bucket name");
      console.log("3. Fix the file by updating the S3 bucket handling code to properly separate bucket from path");
    }
  });