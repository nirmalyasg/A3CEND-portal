/**
 * Test script to verify S3 connection
 */
import { S3Client, ListBucketsCommand } from "@aws-sdk/client-s3";

// S3 client configuration
const s3ClientConfig = {
  region: process.env.AWS_REGION || 'eu-north-1', 
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
};

console.log("S3 Configuration:", {
  region: s3ClientConfig.region,
  hasAccessKey: !!s3ClientConfig.credentials.accessKeyId,
  hasSecretKey: !!s3ClientConfig.credentials.secretAccessKey,
  bucketName: process.env.S3_BUCKET_NAME,
});

const s3Client = new S3Client(s3ClientConfig);

// Test S3 connection
async function testS3Connection() {
  try {
    console.log("Testing S3 connection...");
    const command = new ListBucketsCommand({});
    const response = await s3Client.send(command);
    
    console.log("Available buckets:", response.Buckets?.map(b => b.Name).join(', '));
    
    const bucketExists = response.Buckets?.some(bucket => bucket.Name === process.env.S3_BUCKET_NAME);
    console.log(`Checking if bucket ${process.env.S3_BUCKET_NAME} exists:`, bucketExists);

    return {
      success: true,
      message: 'Successfully connected to S3',
      buckets: response.Buckets?.map(b => b.Name)
    };
  } catch (error) {
    console.error('S3 connection test failed:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error occurred',
      error: error
    };
  }
}

// Run the test
testS3Connection()
  .then(result => {
    console.log('Test result:', JSON.stringify(result, null, 2));
  })
  .catch(err => {
    console.error('Test failed with error:', err);
  });