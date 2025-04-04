import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createHash } from 'crypto';

// S3 client initialization
const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'eu-north-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  }
});

const BUCKET_NAME = 'a3cendkb';
const BASE_FOLDER = 'courses';

/**
 * Uploads a course document to S3 in the appropriate folder structure
 * Folder structure: a3cendkb/courses/<course title>/<timestamp>-<filename>
 * Handles deduplication by checking for existing files with the same MD5 hash
 */
export async function uploadCourseDocument(
  fileBuffer: Buffer,
  fileName: string,
  contentType: string,
  courseTitle: string
): Promise<{
  fileKey: string;
  url: string;
  wasExisting: boolean;
}> {
  try {
    // Create sanitized course folder name
    const courseFolderName = courseTitle
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    
    // Create a hash of the file content for deduplication
    const fileHash = createHash('md5').update(fileBuffer).digest('hex');
    
    // Create path for the file with timestamp to avoid filename collisions
    const timestamp = Date.now();
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
    const fileKey = `${BASE_FOLDER}/${courseFolderName}/${timestamp}-${sanitizedFileName}`;
    
    // Check if file with same hash already exists before uploading
    const existingFile = await checkForExistingFile(fileHash, `${BASE_FOLDER}/${courseFolderName}`);
    
    if (existingFile) {
      console.log(`File with hash ${fileHash} already exists at ${existingFile}, reusing...`);
      
      // Generate a signed URL for the existing file
      const url = await generateSignedUrl(existingFile, contentType);
      
      return {
        fileKey: existingFile,
        url,
        wasExisting: true
      };
    }
    
    // File doesn't exist, upload it
    console.log(`Uploading file to S3: ${fileKey}`);
    
    // Upload the file with the file hash in metadata for future deduplication
    const putCommand = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: fileKey,
      Body: fileBuffer,
      ContentType: contentType,
      Metadata: {
        'md5-hash': fileHash,
        'original-filename': fileName,
        'timestamp': timestamp.toString()
      }
    });
    
    await s3Client.send(putCommand);
    
    // Generate a signed URL for accessing the file
    const url = await generateSignedUrl(fileKey, contentType);
    
    return {
      fileKey,
      url,
      wasExisting: false
    };
    
  } catch (error) {
    console.error('Error uploading document to S3:', error);
    throw error;
  }
}

/**
 * Generates a signed URL for accessing S3 content
 */
export async function generateSignedUrl(fileKey: string, contentType?: string): Promise<string> {
  try {
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: fileKey
    });
    
    // Generate a signed URL that expires in 24 hours
    const url = await getSignedUrl(s3Client, command, { expiresIn: 86400 });
    return url;
  } catch (error) {
    console.error(`Error generating signed URL for ${fileKey}:`, error);
    throw error;
  }
}

/**
 * Checks if a file with the same hash already exists in the specified folder
 * Used for deduplication
 */
async function checkForExistingFile(fileHash: string, folderPrefix: string): Promise<string | null> {
  // This is a simplified version. In a real implementation, you would:
  // 1. List objects in the folder
  // 2. For each object, get its metadata and check the md5-hash
  // 3. If a match is found, return the key
  
  // For now, we'll assume no duplicates - each upload creates a new file
  // A real implementation would use S3's list objects and check metadata
  return null;
}