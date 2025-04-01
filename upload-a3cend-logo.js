/**
 * Script to upload the A3CEND logo to S3
 * This uploads the logo from attached_assets to S3 in the branding folder
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { fromEnv } from '@aws-sdk/credential-providers';

// Get the directory name properly in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Define bucket and key
const bucketName = 'a3cend-kb';
const keyName = 'branding/a3cend-logo.png';
const sourceFile = path.join(__dirname, 'attached_assets', 'Logo horizontal.png');

async function uploadLogoToS3() {
  console.log(`Uploading ${sourceFile} to s3://${bucketName}/${keyName}`);
  
  try {
    // Create S3 client
    const s3Client = new S3Client({
      region: 'ap-south-1',
      credentials: fromEnv(),
    });

    // Read the file content
    const fileContent = fs.readFileSync(sourceFile);

    // Set up parameters for upload
    const params = {
      Bucket: bucketName,
      Key: keyName,
      Body: fileContent,
      ContentType: 'image/png',
      // ACL removed as the bucket doesn't support ACLs
    };

    // Upload the file
    const command = new PutObjectCommand(params);
    const response = await s3Client.send(command);
    
    console.log('Upload successful:', response);
    console.log(`Logo is now accessible at: https://${bucketName}.s3.ap-south-1.amazonaws.com/${keyName}`);
    
    return `https://${bucketName}.s3.ap-south-1.amazonaws.com/${keyName}`;
  } catch (error) {
    console.error('Error uploading to S3:', error);
    throw error;
  }
}

// Execute the upload function
uploadLogoToS3()
  .then(url => {
    console.log('Success! Logo URL:', url);
  })
  .catch(err => {
    console.error('Upload failed:', err);
    process.exit(1);
  });