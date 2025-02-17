import { S3Client, ListBucketsCommand, HeadObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { storage } from "../storage";
import { Readable } from "stream";
import { ListObjectsV2Command } from "@aws-sdk/client-s3";

// Initialize S3 client with debug logging
const s3ClientConfig = {
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
  logger: console
};

// Get clean bucket name without any paths
const BUCKET_NAME = process.env.S3_BUCKET_NAME?.split('/')[0] || 'a3cend-kb';
const BUCKET_PREFIX = process.env.S3_BUCKET_NAME?.includes('/') ?
  process.env.S3_BUCKET_NAME.split('/').slice(1).join('/') :
  'Courses';

console.log("Initializing S3 client with config:", {
  region: s3ClientConfig.region,
  hasAccessKey: !!s3ClientConfig.credentials.accessKeyId,
  hasSecretKey: !!s3ClientConfig.credentials.secretAccessKey,
  bucketName: BUCKET_NAME,
  bucketPrefix: BUCKET_PREFIX
});

export const s3Client = new S3Client(s3ClientConfig);

// Test S3 connection
export async function testS3Connection() {
  try {
    if (!BUCKET_NAME) {
      console.error('Missing or invalid S3_BUCKET_NAME environment variable');
      throw new Error('S3_BUCKET_NAME environment variable is not properly configured');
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

    const bucketExists = response.Buckets?.some(bucket => bucket.Name === BUCKET_NAME);
    console.log(`Checking if bucket ${BUCKET_NAME} exists:`, bucketExists);

    if (!bucketExists) {
      return {
        success: false,
        message: `Bucket ${BUCKET_NAME} not found in your account. Available buckets: ${response.Buckets?.map(b => b.Name).join(', ')}`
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

// Add new function to check if file exists in S3
export async function checkFileExistsInS3(fileKey: string): Promise<boolean> {
  try {
    console.log('Checking if file exists in S3:', fileKey);

    const command = new HeadObjectCommand({
      Bucket: BUCKET_NAME,
      Key: fileKey,
    });

    await s3Client.send(command);
    console.log('File exists in S3:', fileKey);
    return true;
  } catch (error) {
    console.log('File does not exist in S3:', fileKey);
    return false;
  }
}

// Check if document already exists
async function checkDocumentExists(userId: number, title: string, documentType: string): Promise<boolean> {
  try {
    const existingDocs = await storage.getUserDocuments(userId);
    return existingDocs.some(doc =>
      doc.title.toLowerCase() === title.toLowerCase() &&
      doc.documentType === documentType &&
      doc.isActive
    );
  } catch (error) {
    console.error('Error checking document existence:', error);
    return false;
  }
}

// Add new function to generate signed URLs with proper content handling
export async function generateSignedUrl(key: string, contentType?: string): Promise<string> {
  try {
    console.log('Generating signed URL for:', {
      bucket: BUCKET_NAME,
      key,
      contentType
    });

    const isPdf = contentType?.toLowerCase().includes('pdf');
    const commandParams: any = {
      Bucket: BUCKET_NAME,
      Key: key
    };

    // Add content type and disposition headers
    if (contentType) {
      commandParams.ResponseContentType = contentType;
    }

    // Special handling for PDFs
    if (isPdf) {
      commandParams.ResponseContentDisposition = 'inline';
    } else {
      commandParams.ResponseContentDisposition = 'attachment';
    }

    const command = new GetObjectCommand(commandParams);

    const url = await getSignedUrl(s3Client, command, {
      expiresIn: 3600 // URL expires in 1 hour
    });

    console.log('Generated signed URL:', {
      key,
      isPdf,
      contentType,
      urlLength: url.length
    });

    return url;
  } catch (error) {
    console.error('Error generating signed URL:', error);
    throw new Error(`Failed to generate signed URL: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Upload file to S3
export async function uploadFileToS3(
  fileBuffer: Buffer,
  fileName: string,
  contentType: string,
  username: string,
  userId: number,
  title: string,
  documentType: string
): Promise<{ fileKey: string; url: string }> {
  if (!BUCKET_NAME) {
    console.error('Missing S3_BUCKET_NAME configuration');
    throw new Error('S3_BUCKET_NAME environment variable is not properly configured');
  }

  // Check for duplicate document
  const exists = await checkDocumentExists(userId, title, documentType);
  if (exists) {
    throw new Error('A document with this title and type already exists');
  }

  // Create unique folder structure: uploads/username/documentType/timestamp-filename
  const userFolder = username.toLowerCase().replace(/[^a-z0-9]/g, '-');
  const timestamp = Date.now();
  const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '-');
  const key = `${BUCKET_PREFIX}/${userFolder}/${documentType}/${timestamp}-${sanitizedFileName}`;

  try {
    console.log('Starting S3 upload:', {
      bucketName: BUCKET_NAME,
      key,
      contentType,
      fileSize: fileBuffer.length,
      userFolder
    });

    const upload = new Upload({
      client: s3Client,
      params: {
        Bucket: BUCKET_NAME,
        Key: key,
        Body: fileBuffer,
        ContentType: contentType,
        ACL: 'private'
      },
    });

    upload.on('httpUploadProgress', (progress) => {
      console.log('Upload progress:', {
        loaded: progress.loaded,
        total: progress.total,
        key
      });
    });

    await upload.done();

    // Generate signed URL
    const url = await generateSignedUrl(key, contentType);

    console.log('Successfully uploaded file to S3:', {
      bucket: BUCKET_NAME,
      key,
      url
    });

    return { fileKey: key, url };
  } catch (error) {
    console.error('Error uploading file to S3:', {
      error,
      bucket: BUCKET_NAME,
      key
    });
    throw error;
  }
}

// Get file content from S3
export async function getFileContentFromS3(fileKey: string): Promise<string> {
  if (!BUCKET_NAME) {
    throw new Error('S3_BUCKET_NAME environment variable is not properly configured');
  }

  try {
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: fileKey,
    });

    const response = await s3Client.send(command);

    if (!response.Body) {
      throw new Error('Empty response body from S3');
    }

    // Convert the readable stream to a string
    const stream = response.Body as Readable;
    const chunks: Buffer[] = [];

    console.log("S3 Response metadata:", {
      ContentType: response.ContentType,
      ContentLength: response.ContentLength,
      LastModified: response.LastModified
    });

    return new Promise((resolve, reject) => {
      stream.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
      stream.on('error', (err) => reject(err));
      stream.on('end', () => {
        const fullBuffer = Buffer.concat(chunks);
        console.log("Retrieved file buffer:", {
          totalLength: fullBuffer.length,
          firstBytes: fullBuffer.slice(0, 50).toString('hex'),
          isPDF: fullBuffer.toString().startsWith('%PDF')
        });
        resolve(fullBuffer.toString('binary'));
      });
    });
  } catch (error) {
    console.error('Error reading file from S3:', error);
    throw error;
  }
}

// Add test for specific bucket path
export async function testBucketPath(path: string = BUCKET_PREFIX) {
  try {
    if (!BUCKET_NAME) {
      throw new Error('S3_BUCKET_NAME environment variable is not properly configured');
    }

    console.log(`Testing bucket path: ${BUCKET_NAME}/${path}`);

    const command = new ListObjectsV2Command({
      Bucket: BUCKET_NAME,
      Prefix: path,
      MaxKeys: 1
    });

    const response = await s3Client.send(command);
    console.log('Bucket path test response:', {
      path,
      exists: response.$metadata.httpStatusCode === 200,
      items: response.Contents?.length
    });

    return {
      success: true,
      message: `Successfully accessed path ${path}`,
      exists: response.Contents && response.Contents.length > 0
    };
  } catch (error) {
    console.error('Error testing bucket path:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error occurred',
      error
    };
  }
}

// Upload course content to S3
export async function uploadCourseContent(
  fileBuffer: Buffer,
  fileName: string,
  contentType: string,
  courseFolderName: string
): Promise<{ fileKey: string; url: string }> {
  try {
    if (!BUCKET_NAME) {
      throw new Error('S3_BUCKET_NAME environment variable is not properly configured');
    }

    // Clean and normalize the course folder name
    const normalizedCourseName = courseFolderName.trim().replace(/^\/+|\/+$/g, '');

    // Create timestamp for unique file name
    const timestamp = Date.now();
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '-');

    // Construct the key with normalized path segments
    const key = `${BUCKET_PREFIX}/${normalizedCourseName}/${timestamp}-${sanitizedFileName}`.replace(/\/+/g, '/');

    console.log('Starting course content upload:', {
      bucketName: BUCKET_NAME,
      key,
      contentType,
      fileSize: fileBuffer.length
    });

    const isPdf = contentType.toLowerCase().includes('pdf');
    const uploadParams = {
      Bucket: BUCKET_NAME,
      Key: key,
      Body: fileBuffer,
      ContentType: contentType,
      ContentDisposition: isPdf ? 'inline' : 'attachment',
      CacheControl: 'no-cache',
      ACL: 'private',
      Metadata: {
        originalFileName: fileName,
        uploadTimestamp: timestamp.toString(),
        mimeType: contentType
      }
    };

    const upload = new Upload({
      client: s3Client,
      params: uploadParams
    });

    upload.on('httpUploadProgress', (progress) => {
      console.log('Upload progress:', {
        loaded: progress.loaded,
        total: progress.total,
        key
      });
    });

    await upload.done();
    console.log('File uploaded successfully to S3:', key);

    // Verify the file exists in S3
    try {
      const headCommand = new HeadObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key
      });
      await s3Client.send(headCommand);
      console.log('Verified file exists in S3');

      const url = await generateSignedUrl(key, contentType);
      console.log('Generated signed URL for uploaded file');
      return { fileKey: key, url };
    } catch (verifyError) {
      console.error('Error verifying uploaded file:', verifyError);
      throw new Error('File upload could not be verified');
    }
  } catch (error) {
    console.error('Error uploading course content to S3:', {
      error,
      bucket: BUCKET_NAME,
      errorMessage: error instanceof Error ? error.message : 'Unknown error'
    });
    throw error;
  }
}

// Add function to list course content
export async function listCourseContent(courseId: number, category: string): Promise<string[]> {
  if (!BUCKET_NAME) {
    throw new Error('S3_BUCKET_NAME environment variable is not properly configured');
  }

  const sanitizedCategory = category.toLowerCase().replace(/[^a-z0-9]/g, '-');
  const prefix = `${BUCKET_PREFIX}/${sanitizedCategory}/${courseId}/`;

  try {
    const command = new ListObjectsV2Command({
      Bucket: BUCKET_NAME,
      Prefix: prefix,
    });

    const response = await s3Client.send(command);
    return (response.Contents || []).map(item => item.Key!);
  } catch (error) {
    console.error('Error listing course content:', error);
    throw error;
  }
}

// Add new function to check for user's resume
export async function checkUserResumeExists(username: string): Promise<boolean> {
  if (!BUCKET_NAME) {
    throw new Error('S3_BUCKET_NAME environment variable is not properly configured');
  }

  try {
    // Create folder path for user's resumes
    const userFolder = username.toLowerCase().replace(/[^a-z0-9]/g, '-');
    const prefix = `${BUCKET_PREFIX}/${userFolder}/resume/`;

    console.log('Checking for resume in path:', prefix);

    const command = new ListObjectsV2Command({
      Bucket: BUCKET_NAME,
      Prefix: prefix,
      MaxKeys: 1
    });

    const response = await s3Client.send(command);
    const hasResume = (response.Contents?.length ?? 0) > 0;

    console.log('Resume check result:', {
      prefix,
      hasResume,
      filesFound: response.Contents?.length
    });

    return hasResume;
  } catch (error) {
    console.error('Error checking user resume:', error);
    throw error;
  }
}

const COURSES_PREFIX = 'Courses';