import { S3Client, ListBucketsCommand } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";

// Initialize S3 client with debug logging
const s3ClientConfig = {
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
  logger: console
};

console.log("Initializing S3 client with config:", {
  region: s3ClientConfig.region,
  hasAccessKey: !!s3ClientConfig.credentials.accessKeyId,
  hasSecretKey: !!s3ClientConfig.credentials.secretAccessKey,
  bucketName: process.env.S3_BUCKET_NAME // Add bucket name to logging
});

export const s3Client = new S3Client(s3ClientConfig);

// Test S3 connection
export async function testS3Connection() {
  try {
    const bucketName = process.env.S3_BUCKET_NAME;
    if (!bucketName) {
      console.error('Missing S3_BUCKET_NAME environment variable');
      throw new Error('S3_BUCKET_NAME environment variable is not set');
    }

    if (!s3ClientConfig.credentials.accessKeyId || !s3ClientConfig.credentials.secretAccessKey) {
      console.error('Missing AWS credentials');
      throw new Error('AWS credentials are not properly configured');
    }

    console.log("Testing S3 connection...");
    console.log("Creating ListBucketsCommand...");
    const command = new ListBucketsCommand({});

    console.log("Sending command to S3...");
    const response = await s3Client.send(command);
    console.log("Received response:", response);

    const bucketExists = response.Buckets?.some(bucket => bucket.Name === bucketName);
    console.log(`Checking if bucket ${bucketName} exists:`, bucketExists);

    if (!bucketExists) {
      return {
        success: false,
        message: `Bucket ${bucketName} not found in your account`
      };
    }

    return {
      success: true,
      message: 'Successfully connected to S3 bucket',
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

// Upload file to S3
export async function uploadFileToS3(
  fileBuffer: Buffer,
  fileName: string,
  contentType: string
): Promise<string> {
  const bucketName = process.env.S3_BUCKET_NAME;
  if (!bucketName) {
    throw new Error('S3_BUCKET_NAME environment variable is not set');
  }

  const key = `uploads/${Date.now()}-${fileName}`;

  try {
    console.log('Starting S3 upload:', {
      bucketName,
      key,
      contentType,
      fileSize: fileBuffer.length
    });

    const upload = new Upload({
      client: s3Client,
      params: {
        Bucket: bucketName,
        Key: key,
        Body: fileBuffer,
        ContentType: contentType,
      },
    });

    await upload.done();
    console.log('Successfully uploaded file to S3:', key);
    return key;
  } catch (error) {
    console.error('Error uploading file to S3:', error);
    throw error;
  }
}