import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { fromEnv } from '@aws-sdk/credential-providers';

// S3 configuration
const BUCKET_NAME = process.env.S3_BUCKET_NAME || 'ascend-lms';
const REGION = process.env.AWS_REGION || 'us-east-1';

// Create S3 client
const s3Client = new S3Client({
  region: REGION,
  // Use default credentials provider chain
  credentials: fromEnv(),
});

/**
 * Uploads a buffer to S3 and returns the URL
 * @param buffer The buffer to upload
 * @param key The key (path) in S3
 * @param contentType The content type of the file
 * @returns The URL of the uploaded file
 */
export async function uploadBufferToS3(
  buffer: Buffer,
  key: string,
  contentType: string = 'application/pdf'
): Promise<string> {
  try {
    // Upload the buffer to S3
    const uploadParams = {
      Bucket: BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    };

    await s3Client.send(new PutObjectCommand(uploadParams));

    // Generate a signed URL for GET access (for downloading) not PUT
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      ResponseContentDisposition: `attachment; filename="${key.split('/').pop()}"`
    });

    // Generate a signed URL with a reasonable expiration (6 hours)
    const signedUrl = await getSignedUrl(s3Client, command, { 
      expiresIn: 6 * 60 * 60  // 6 hours in seconds
    });

    return signedUrl;
  } catch (error) {
    console.error('Error uploading to S3:', error);
    throw error;
  }
}

/**
 * Generates a key (path) for storing an assessment report in S3
 * @param assessmentId The ID of the assessment
 * @param userId The ID of the user
 * @returns The S3 key
 */
export function generateAssessmentReportKey(assessmentId: number, userId: number): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  return `assessment-reports/${userId}/${assessmentId}/${timestamp}.pdf`;
}