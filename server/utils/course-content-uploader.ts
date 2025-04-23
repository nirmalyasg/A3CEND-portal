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

// Type-compatible client for getSignedUrl
const s3SigningClient = s3Client;

const BUCKET_NAME = 'a3cendkb';
const BASE_FOLDER = 'courses';

/**
 * Uploads a course document to S3 in the appropriate folder structure
 * Folder structure: courses/<course title>/<timestamp>-<filename>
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
 * Handles path normalization for backward compatibility
 */
export async function generateSignedUrl(fileKey: string, contentType?: string): Promise<string> {
  try {
    // Normalize the file key if it uses the old format
    let normalizedKey = fileKey;
    if (normalizedKey.startsWith('a3cendkb/')) {
      normalizedKey = normalizedKey.replace('a3cendkb/', '');
      console.log(`Normalized S3 key from ${fileKey} to ${normalizedKey}`);
    }
    
    // Ensure the key starts with 'courses/'
    if (!normalizedKey.startsWith('courses/')) {
      console.warn(`Invalid key format: ${normalizedKey} - should start with "courses/"`);
    }
    
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: normalizedKey
    });
    
    // Generate a signed URL with a 7-day expiration (maximum allowed by AWS)
    // Cast to any to avoid TypeScript errors with the AWS SDK types
    // 604800 seconds = 7 days (AWS maximum allowed expiration)
    const url = await getSignedUrl(s3Client as any, command as any, { expiresIn: 604800 });
    console.log(`Generated 7-day URL for ${normalizedKey}`);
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
  try {
    console.log(`🔍 Checking for existing file with hash ${fileHash} in ${folderPrefix}`);
    
    // Import S3 list objects command
    const { ListObjectsV2Command, GetObjectCommand } = await import('@aws-sdk/client-s3');
    
    // First list all objects in the specified folder prefix
    const listCommand = new ListObjectsV2Command({
      Bucket: BUCKET_NAME,
      Prefix: folderPrefix,
      MaxKeys: 1000 // Adjust based on expected folder size
    });
    
    console.log(`📋 Listing objects in ${BUCKET_NAME}/${folderPrefix}`);
    const listedObjects = await s3Client.send(listCommand);
    
    if (!listedObjects.Contents || listedObjects.Contents.length === 0) {
      console.log(`📭 No objects found in ${folderPrefix}`);
      return null;
    }
    
    console.log(`📦 Found ${listedObjects.Contents.length} objects in folder`);
    
    // Check each object's metadata for the hash
    for (const obj of listedObjects.Contents) {
      if (!obj.Key) continue;
      
      try {
        const getObjectCommand = new GetObjectCommand({
          Bucket: BUCKET_NAME,
          Key: obj.Key
        });
        
        const objectData = await s3Client.send(getObjectCommand);
        const objectMetadata = objectData.Metadata;
        
        if (objectMetadata && objectMetadata['md5-hash'] === fileHash) {
          console.log(`✅ Found existing file with matching hash: ${obj.Key}`);
          return obj.Key;
        }
      } catch (objError) {
        console.error(`⚠️ Error checking object ${obj.Key}:`, objError);
        // Continue checking other objects
      }
    }
    
    console.log(`❌ No matching file found for hash ${fileHash}`);
    return null;
  } catch (error) {
    console.error('Error checking for existing file:', error);
    // If there's an error in the deduplication process, we'll just return null
    // and let the upload proceed rather than causing the whole upload to fail
    console.log('Continuing with upload despite deduplication check error');
    return null;
  }
}