/**
 * Script to upload the A3CEND logo to S3
 * This script will upload the logo from attached_assets to S3 and make it publicly accessible
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { S3Client } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';

// Get current file directory with ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// S3 client configuration
const s3ClientConfig = {
  region: process.env.AWS_REGION || 'ap-south-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  }
};

// S3 bucket details
const BUCKET_NAME = 'a3cend-kb';
const s3Client = new S3Client(s3ClientConfig);

async function uploadLogoToS3() {
  try {
    // Path to logo file
    const logoPath = path.join(__dirname, 'attached_assets', 'Logo horizontal.png');
    const logoBuffer = fs.readFileSync(logoPath);
    
    // Define the key for the logo in S3
    const fileKey = 'branding/logo-horizontal.png';
    
    console.log('Uploading logo to S3:', {
      bucket: BUCKET_NAME,
      key: fileKey,
      contentType: 'image/png',
      size: logoBuffer.length
    });
    
    const upload = new Upload({
      client: s3Client,
      params: {
        Bucket: BUCKET_NAME,
        Key: fileKey,
        Body: logoBuffer,
        ContentType: 'image/png'
        // Removed ACL parameter as the bucket doesn't support it
      },
    });
    
    await upload.done();
    
    // Construct the public URL
    const url = `https://${BUCKET_NAME}.s3.${s3ClientConfig.region}.amazonaws.com/${fileKey}`;
    
    console.log('Logo uploaded successfully!');
    console.log('Logo URL:', url);
    
    return { fileKey, url };
  } catch (error) {
    console.error('Error uploading logo to S3:', error);
    throw error;
  }
}

// Execute the function
uploadLogoToS3()
  .then(result => {
    console.log('Upload completed successfully');
    console.log('You can now use this URL in your application:', result.url);
    process.exit(0);
  })
  .catch(error => {
    console.error('Upload failed:', error);
    process.exit(1);
  });