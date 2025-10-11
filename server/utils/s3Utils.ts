import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { fromEnv } from "@aws-sdk/credential-providers";

// S3 configuration
let BUCKET_NAME = process.env.S3_BUCKET_NAME || "ascend-lms";
const REGION = process.env.AWS_REGION || "us-east-1";
let S3_PREFIX = "";

// Clean up the bucket name - bucket names cannot contain slashes
if (BUCKET_NAME.includes("/")) {
  // Extract the bucket name and path components
  const parts = BUCKET_NAME.split("/");
  BUCKET_NAME = parts[0];
  // Join the remaining parts as the prefix path
  if (parts.length > 1) {
    S3_PREFIX = parts.slice(1).join("/");
    if (!S3_PREFIX.endsWith("/")) {
      S3_PREFIX += "/";
    }
  }
  console.log(
    `Cleaned S3 bucket name: ${BUCKET_NAME}, prefix path: ${S3_PREFIX}`,
  );
}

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
  contentType: string = "application/pdf",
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
      ResponseContentDisposition: `attachment; filename="${key.split("/").pop()}"`,
    });

    // Generate a signed URL with a reasonable expiration (6 hours)
    const signedUrl = await getSignedUrl(s3Client, command, {
      expiresIn: 6 * 60 * 60, // 6 hours in seconds
    });

    return signedUrl;
  } catch (error) {
    console.error("Error uploading to S3:", error);
    throw error;
  }
}

/**
 * Generates a key (path) for storing an assessment report in S3
 * @param assessmentId The ID of the assessment
 * @param userId The ID of the user
 * @returns The S3 key
 */
/**
 * Generates a key (path) for storing an assessment report in S3 with improved organization
 * @param assessmentId The ID of the assessment
 * @param userId The ID of the user
 * @param userName Optional username for more readable path
 * @param assessmentTitle Optional assessment title for more readable path
 * @returns The S3 key
 */
export function generateAssessmentReportKey(
  assessmentId: number,
  userId: number,
  userName?: string,
  assessmentTitle?: string,
): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const sanitizedUserName = userName
    ? `-${userName.replace(/[^a-zA-Z0-9]/g, "_")}`
    : "";
  const sanitizedTitle = assessmentTitle
    ? `-${assessmentTitle.replace(/[^a-zA-Z0-9]/g, "_")}`
    : "";

  console.log(
    "generateAssessmentReportKey",
    JSON.stringify(
      {
        assessmentId,
        userId,
        userName,
        assessmentTitle,
        timestamp,
        sanitizedUserName,
        sanitizedTitle,
      },
      null,
      2,
    ),
  );
  // Create a better organized path structure:
  // /assessment-reports/user-{id}-{name}/{assessmentId}-{title}/{timestamp}.pdf
  return `${S3_PREFIX}assessment-reports/user-${userId}${sanitizedUserName}/assessment-${assessmentId}${sanitizedTitle}/${timestamp}.pdf`;
}
