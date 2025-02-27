import { S3Client, ListBucketsCommand, HeadObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import { ListObjectsV2Command } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Readable } from "stream";
import pdfParse from 'pdf-parse/lib/pdf-parse.js';

// S3 client configuration
const s3ClientConfig = {
  region: process.env.AWS_REGION || 'ap-south-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
  logger: console
};

// Get clean bucket name without any paths
const BUCKET_NAME = 'a3cend-kb';
// Define bucket prefix for organizing content
const BUCKET_PREFIX = 'content';

console.log("S3 Configuration:", {
  region: s3ClientConfig.region,
  hasAccessKey: !!s3ClientConfig.credentials.accessKeyId,
  hasSecretKey: !!s3ClientConfig.credentials.secretAccessKey,
  bucketName: BUCKET_NAME,
  bucketPrefix: BUCKET_PREFIX
});

export const s3Client = new S3Client(s3ClientConfig);

// Update validateBucketAccess to be more thorough
export async function validateBucketAccess(bucketName: string): Promise<{
  success: boolean;
  message: string;
  permissions?: string[];
  credentials?: {
    valid: boolean;
    message?: string;
  };
}> {
  try {
    console.log('[S3] Starting bucket access validation:', {
      bucket: bucketName,
      region: s3ClientConfig.region,
      hasCredentials: !!process.env.AWS_ACCESS_KEY_ID && !!process.env.AWS_SECRET_ACCESS_KEY
    });

    // First verify credentials
    if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
      console.error('[S3] Missing AWS credentials');
      return {
        success: false,
        message: 'AWS credentials are not configured',
        credentials: {
          valid: false,
          message: 'Missing AWS credentials'
        }
      };
    }

    // Test basic connectivity with ListBuckets
    const listBucketsCommand = new ListBucketsCommand({});
    try {
      const bucketsResponse = await s3Client.send(listBucketsCommand);
      console.log('[S3] Successfully listed buckets:', {
        count: bucketsResponse.Buckets?.length || 0,
        names: bucketsResponse.Buckets?.map(b => b.Name)
      });
    } catch (listError) {
      console.error('[S3] Failed to list buckets:', listError);
      return {
        success: false,
        message: 'Failed to connect to AWS S3',
        credentials: {
          valid: false,
          message: 'Invalid credentials or insufficient permissions'
        }
      };
    }

    // Test specific bucket access
    console.log('[S3] Testing specific bucket access:', bucketName);
    const permissions: string[] = [];

    // Test LIST permission
    try {
      const listCommand = new ListObjectsV2Command({
        Bucket: bucketName,
        MaxKeys: 1
      });
      await s3Client.send(listCommand);
      permissions.push('list');
      console.log('[S3] LIST permission verified');
    } catch (listError) {
      console.error('[S3] LIST permission test failed:', listError);
      return {
        success: false,
        message: `Cannot list objects in bucket: ${listError instanceof Error ? listError.message : 'Unknown error'}`,
        credentials: { valid: true }
      };
    }

    // Test PUT permission with a test file
    try {
      const testKey = `test-permissions-${Date.now()}.txt`;
      const testContent = 'Testing write permissions';

      const upload = new Upload({
        client: s3Client,
        params: {
          Bucket: bucketName,
          Key: testKey,
          Body: Buffer.from(testContent),
          ContentType: 'text/plain'
        }
      });

      await upload.done();
      permissions.push('write');
      console.log('[S3] WRITE permission verified');

      // Clean up test file
      const deleteCommand = new DeleteObjectCommand({
        Bucket: bucketName,
        Key: testKey
      });
      await s3Client.send(deleteCommand);
      permissions.push('delete');
      console.log('[S3] DELETE permission verified');
    } catch (writeError) {
      console.error('[S3] Write/Delete permission test failed:', writeError);
      return {
        success: false,
        message: `Cannot write to bucket: ${writeError instanceof Error ? writeError.message : 'Unknown error'}`,
        credentials: { valid: true }
      };
    }

    return {
      success: true,
      message: 'Successfully validated bucket access',
      permissions,
      credentials: { valid: true }
    };
  } catch (error) {
    console.error('[S3] Bucket access validation failed:', error);
    return {
      success: false,
      message: `Bucket access validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      credentials: {
        valid: false,
        message: error instanceof Error ? error.message : 'Unknown error'
      }
    };
  }
}

// Function to check and create course folder if it doesn't exist
export async function ensureCourseFolder(courseFolderName: string): Promise<boolean> {
  try {
    console.log('[S3] Ensuring course folder exists:', courseFolderName);

    if (!BUCKET_NAME) {
      throw new Error('S3_BUCKET_NAME environment variable is not properly configured');
    }

    // Clean up the folder name and ensure proper path
    const folderPath = `courses/${courseFolderName}/`.toLowerCase().replace(/\/+/g, '/');

    console.log('[S3] Checking folder path:', folderPath);

    // First check if folder exists
    try {
      const listCommand = new ListObjectsV2Command({
        Bucket: BUCKET_NAME,
        Prefix: folderPath,
        MaxKeys: 1
      });

      const response = await s3Client.send(listCommand);
      if (response.Contents && response.Contents.length > 0) {
        console.log('[S3] Course folder already exists:', folderPath);
        return true;
      }
    } catch (error) {
      console.warn('[S3] Error checking folder existence:', error);
      // Continue to folder creation attempt
    }

    console.log('[S3] Creating course folder:', folderPath);

    // Create empty object to represent the folder
    const upload = new Upload({
      client: s3Client,
      params: {
        Bucket: BUCKET_NAME,
        Key: folderPath,
        Body: Buffer.from(''),
        ContentType: 'application/x-directory',
        Metadata: {
          createdAt: new Date().toISOString(),
          purpose: 'course-content-folder'
        }
      }
    });

    await upload.done();
    console.log('[S3] Course folder created successfully:', folderPath);

    // Verify folder was created
    const verifyCommand = new ListObjectsV2Command({
      Bucket: BUCKET_NAME,
      Prefix: folderPath,
      MaxKeys: 1
    });

    const verifyResponse = await s3Client.send(verifyCommand);
    const folderExists = verifyResponse.Contents && verifyResponse.Contents.length > 0;

    if (!folderExists) {
      throw new Error('Failed to verify folder creation');
    }

    console.log('[S3] Folder creation verified:', folderPath);
    return true;

  } catch (error) {
    console.error('[S3] Error in ensureCourseFolder:', error);
    throw new Error(`Failed to ensure course folder: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Update uploadCourseContent to use the new function
export async function uploadCourseContent(
  fileBuffer: Buffer,
  fileName: string,
  contentType: string,
  courseFolderName: string
): Promise<{ fileKey: string; url: string }> {
  try {
    console.log('[S3] Starting course content upload:', {
      fileName,
      contentType,
      courseFolderName,
      bufferDetails: {
        isBuffer: Buffer.isBuffer(fileBuffer),
        length: fileBuffer?.length,
        type: typeof fileBuffer,
        firstBytes: fileBuffer?.slice(0, 16)?.toString('hex')
      }
    });

    // Validate AWS configuration
    if (!BUCKET_NAME || !process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
      throw new Error('Missing required AWS configuration');
    }

    // Validate input buffer
    if (!Buffer.isBuffer(fileBuffer)) {
      throw new Error(`Invalid file buffer type: ${typeof fileBuffer}`);
    }

    if (!fileBuffer.length) {
      throw new Error('Empty file buffer provided');
    }

    // Validate course folder name
    if (!courseFolderName.match(/^course_\d+_/)) {
      throw new Error(`Invalid course folder name format: ${courseFolderName}`);
    }

    // First ensure the course folder exists
    await ensureCourseFolder(courseFolderName);

    // Verify bucket access
    const accessCheck = await validateBucketAccess(BUCKET_NAME);
    if (!accessCheck.success) {
      throw new Error(`Bucket access validation failed: ${accessCheck.message}`);
    }

    // Construct the file path
    const timestamp = Date.now();
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '-');
    const key = `courses/${courseFolderName}/${timestamp}-${sanitizedFileName}`.toLowerCase().replace(/\/+/g, '/');

    console.log('[S3] Uploading file:', {
      bucket: BUCKET_NAME,
      key,
      contentType,
      fileSize: fileBuffer.length
    });

    // Perform the upload
    const upload = new Upload({
      client: s3Client,
      params: {
        Bucket: BUCKET_NAME,
        Key: key,
        Body: fileBuffer,
        ContentType: contentType,
        ContentDisposition: contentType.toLowerCase().includes('pdf')
          ? `inline; filename="${sanitizedFileName}"`
          : `attachment; filename="${sanitizedFileName}"`,
        Metadata: {
          originalFileName: fileName,
          uploadTimestamp: timestamp.toString(),
          fileSize: fileBuffer.length.toString()
        }
      }
    });

    try {
      await upload.done();
      console.log('[S3] Upload completed successfully:', {
        key,
        size: fileBuffer.length
      });
    } catch (uploadError) {
      console.error('[S3] Upload failed:', uploadError);
      throw new Error(`Failed to upload file: ${uploadError instanceof Error ? uploadError.message : 'Unknown error'}`);
    }

    // Generate signed URL
    let url: string;
    try {
      url = await generateSignedUrl(key, contentType);
      console.log('[S3] Generated signed URL successfully');
    } catch (urlError) {
      console.error('[S3] Failed to generate signed URL:', urlError);
      throw new Error(`Failed to generate signed URL: ${urlError instanceof Error ? urlError.message : 'Unknown error'}`);
    }

    return { fileKey: key, url };
  } catch (error) {
    console.error('[S3] Error in uploadCourseContent:', {
      error: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : error,
      fileName,
      courseFolderName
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

// Add new function to list available S3 buckets
export async function listAvailableS3Buckets() {
  try {
    console.log("[S3] Listing available buckets");
    const command = new ListBucketsCommand({});
    const response = await s3Client.send(command);

    if (!response.Buckets) {
      console.log("[S3] No buckets found");
      return {
        success: false,
        message: "No S3 buckets found in your account",
        buckets: []
      };
    }

    const buckets = response.Buckets.map(bucket => ({
      name: bucket.Name,
      creationDate: bucket.CreationDate
    }));

    console.log("[S3] Found buckets:", buckets);
    return {
      success: true,
      message: `Found ${buckets.length} buckets`,
      buckets
    };
  } catch (error) {
    console.error("[S3] Error listing buckets:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to list S3 buckets",
      buckets: []
    };
  }
}

// Add function to validate bucket access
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

// Update generateSignedUrl function with better error handling
export async function generateSignedUrl(key: string, contentType?: string): Promise<string> {
  try {
    if (!BUCKET_NAME) {
      throw new Error('S3_BUCKET_NAME environment variable is not properly configured');
    }

    console.log('Generating signed URL for:', {
      bucket: BUCKET_NAME,
      key,
      contentType
    });

    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      ResponseContentType: contentType,
      ResponseContentDisposition: contentType?.toLowerCase().includes('pdf')
        ? `inline; filename="${key.split('/').pop()}"`
        : `attachment; filename="${key.split('/').pop()}"`
    });

    try {
      const url = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
      console.log('Successfully generated signed URL');
      return url;
    } catch (signError) {
      console.error('Error generating signed URL:', signError);
      throw new Error(`Failed to generate signed URL: ${signError instanceof Error ? signError.message : 'Unknown error'}`);
    }
  } catch (error) {
    console.error('Error in generateSignedUrl:', error);
    throw error;
  }
}

// Update uploadFileToS3 function with better error handling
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
    throw new Error('S3_BUCKET_NAME environment variable is not properly configured');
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
      fileSize: fileBuffer.length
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

    await upload.done();
    console.log('File uploaded successfully to S3:', key);

    // Generate signed URL with error handling
    let url;
    try {
      url = await generateSignedUrl(key, contentType);
      console.log('Generated signed URL successfully');
    } catch (urlError) {
      console.error('Error generating signed URL:', urlError);
      throw new Error(`Failed to generate signed URL: ${urlError instanceof Error ? urlError.message : 'Unknown error'}`);
    }

    return { fileKey: key, url };
  } catch (error) {
    console.error('Error uploading file to S3:', error);
    throw error;
  }
}

// Get file content from S3 with enhanced logging
export async function getFileContentFromS3(fileKey: string): Promise<string> {
  if (!BUCKET_NAME) {
    throw new Error('S3_BUCKET_NAME environment variable is not properly configured');
  }

  try {
    // Clean up the file key to ensure no double slashes
    const cleanFileKey = fileKey.replace(/\/+/g, '/');
    console.log('[S3] Getting file content:', {
      bucket: BUCKET_NAME,
      originalKey: fileKey,
      cleanFileKey,
      hasCredentials: !!process.env.AWS_ACCESS_KEY_ID && !!process.env.AWS_SECRET_ACCESS_KEY
    });

    // First check if file exists
    try {
      const headCommand = new HeadObjectCommand({
        Bucket: BUCKET_NAME,
        Key: cleanFileKey,
      });
      await s3Client.send(headCommand);
      console.log('[S3] File exists:', cleanFileKey);
    } catch (error) {
      console.error('[S3] File does not exist:', {
        bucket: BUCKET_NAME,
        key: cleanFileKey,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw new Error(`File not found in S3: ${cleanFileKey}`);
    }

    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: cleanFileKey,
    });

    const response = await s3Client.send(command);
    console.log("[S3] GetObject response metadata:", {
      contentType: response.ContentType,
      contentLength: response.ContentLength,
      lastModified: response.LastModified,
      key: cleanFileKey
    });

    if (!response.Body) {
      console.error('[S3] Empty response body:', cleanFileKey);
      throw new Error('Empty response body from S3');
    }

    const stream = response.Body as Readable;
    const chunks: Buffer[] = [];

    return new Promise((resolve, reject) => {
      stream.on('data', (chunk) => {
        console.log('[S3] Received chunk size:', chunk.length);
        chunks.push(Buffer.from(chunk));
      });

      stream.on('error', (err) => {
        console.error('[S3] Stream error:', err);
        reject(err);
      });

      stream.on('end', async () => {
        try {
          const fullBuffer = Buffer.concat(chunks);
          console.log('[S3] Total buffer size:', fullBuffer.length);

          if (fullBuffer.length === 0) {
            throw new Error('Received empty buffer from S3');
          }

          const contentType = response.ContentType?.toLowerCase() || '';
          console.log('[S3] Processing content type:', contentType);

          // For PDFs, use pdf-parse
          if (contentType.includes('pdf')) {
            console.log('[S3] Starting PDF processing...');
            try {
              const data = await pdfParse(fullBuffer);
              console.log('[S3] PDF processing complete:', {
                pages: data.numpages,
                textLength: data.text.length
              });

              if (!data.text || data.text.length === 0) {
                throw new Error('No text content extracted from PDF');
              }

              return data.text;
            } catch (pdfError: any) {
              console.error('[S3] PDF parsing error:', pdfError);
              throw new Error(`Failed to parse PDF: ${pdfError.message}`);
            }
          }

          // For text content
          const content = fullBuffer.toString('utf-8');
          console.log('[S3] Text content length:', content.length);

          return content;
        } catch (error) {
          console.error('[S3] Error processing file content:', error);
          reject(error);
        }
      });
    });
  } catch (error) {
    console.error('[S3] Error reading file:', {
      fileKey,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    throw error;
  }
}

// Update the testBucketPath function to be more specific
export async function testBucketPath(path: string = 'content') {
  try {
    if (!BUCKET_NAME) {
      console.error('Missing S3_BUCKET_NAME configuration');
      throw new Error('S3_BUCKET_NAME environment variable is not properly configured');
    }

    // Log S3 configuration details
    console.log('Testing S3 configuration:', {
      bucketName: BUCKET_NAME,
      region: s3ClientConfig.region,
      hasCredentials: !!s3ClientConfig.credentials.accessKeyId && !!s3ClientConfig.credentials.secretAccessKey,
      testPath: path
    });

    console.log(`Testing bucket path: ${BUCKET_NAME}/${path}`);

    const command = new ListObjectsV2Command({
      Bucket: BUCKET_NAME,
      Prefix: path,
      MaxKeys: 1
    });

    console.log('Sending ListObjectsV2Command with params:', {
      Bucket: BUCKET_NAME,
      Prefix: path
    });

    const response = await s3Client.send(command);

    console.log('Bucket path test response:', {
      path,
      statusCode: response.$metadata.httpStatusCode,
      exists: response.Contents && response.Contents.length > 0,
      itemCount: response.Contents?.length || 0,
      firstKey: response.Contents?.[0]?.Key
    });

    return {
      success: true,
      message: `Successfully accessed path ${path}`,
      exists: response.Contents && response.Contents.length > 0,
      details: {
        path,
        firstKey: response.Contents?.[0]?.Key,
        itemCount: response.Contents?.length || 0
      }
    };
  } catch (error) {
    console.error('Error testing bucket path:', {
      path,
      error: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : error
    });

    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error occurred',
      error,
      details: {
        path,
        bucketName: BUCKET_NAME
      }
    };
  }
}

// Simple test upload
export async function testUpload() {
  try {
    console.log('Testing simple upload to S3...');

    const testContent = Buffer.from('Test content upload');
    const key = `${BUCKET_PREFIX}/test-upload-${Date.now()}.txt`;

    console.log('Attempting to upload test file:', {
      bucket: BUCKET_NAME,
      key,
      contentLength: testContent.length
    });

    const upload = new Upload({
      client: s3Client,
      params: {
        Bucket: BUCKET_NAME,
        Key: key,
        Body: testContent,
        ContentType: 'text/plain',
        ACL: 'private'
      },
    });

    await upload.done();
    console.log('Test upload successful:', key);

    return {
      success: true,
      message: `Successfully uploaded test file to ${key}`,
      key
    };
  } catch (error) {
    console.error('Error in test upload:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    };
  }
}

// Test folder creation and upload
export async function testFolderCreation() {
  try {
    console.log('Testing folder creation in S3...');

    // Test content folder access
    const testResult = await testBucketPath('content');
    console.log('Content folder test result:', testResult);

    // Create a test file directly in the content folder
    const testContent = Buffer.from('Test content folder access');
    const key = 'content/test-access.txt';

    console.log('Attempting to upload test file to:', key);

    const upload = new Upload({
      client: s3Client,
      params: {
        Bucket: BUCKET_NAME,
        Key: key,
        Body: testContent,
        ContentType: 'text/plain',
        ACL: 'private'
      },
    });

    await upload.done();
    console.log('Test file uploaded successfully');

    return {
      success: true,
      message: `Successfully created test file at ${key}`,
      path: key
    };
  } catch (error) {
    console.error('Error in test folder creation:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    };
  }
}

export function getCleanS3Path(courseId: number, courseName: string = ''): string {
  // Sanitize course name for use in path and ensure consistent casing
  const sanitizedCourseName = courseName.toLowerCase().replace(/[^a-z0-9]/g, '-');
  return `courses/course_${courseId}_${sanitizedCourseName}`.toLowerCase();
}