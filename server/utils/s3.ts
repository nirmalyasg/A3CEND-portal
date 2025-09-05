import { S3Client, ListBucketsCommand, HeadObjectCommand, GetObjectCommand, DeleteObjectCommand,PutObjectCommand } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import { ListObjectsV2Command } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Readable } from "stream";
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import crypto from 'crypto';
import { storage } from "../storage";

// S3 client configuration
const s3ClientConfig = {
  region: process.env.AWS_REGION || 'eu-north-1', // Stockholm region
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
  logger: console
};

// Get clean bucket name without any paths - removing any trailing slashes or paths
const BUCKET_NAME = (process.env.S3_BUCKET_NAME || 'a3cendkb').split('/')[0];

// Define bucket prefix for organizing content
// Extract prefix from S3_BUCKET_NAME if it exists (everything after the first slash)
const ENV_PREFIX = process.env.S3_BUCKET_NAME && process.env.S3_BUCKET_NAME.includes('/')
  ? process.env.S3_BUCKET_NAME.substring(BUCKET_NAME.length + 1)
  : '';

// Combine any environment prefix with our default assessment reports folder
const BUCKET_PREFIX = ENV_PREFIX 
  ? (ENV_PREFIX.endsWith('/') ? ENV_PREFIX : ENV_PREFIX + '/') + 'Assessment Reports' 
  : 'Assessment Reports';

// Debug the actual configuration being used
console.log("S3 Configuration Details: ", {
  region: s3ClientConfig.region,
  accessKeyIdExists: !!process.env.AWS_ACCESS_KEY_ID,
  secretKeyExists: !!process.env.AWS_SECRET_ACCESS_KEY,
  usingBucketName: BUCKET_NAME,
  bucketPrefix: BUCKET_PREFIX
});

console.log("S3 Configuration:", {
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
    
    // Remove bucket name from key if it's accidentally included
    let cleanKey = fileKey;
    if (BUCKET_NAME && cleanKey.startsWith(BUCKET_NAME + '/')) {
      cleanKey = cleanKey.substring(BUCKET_NAME.length + 1);
      console.log('Removed bucket name from key:', cleanKey);
    }

    const command = new HeadObjectCommand({
      Bucket: BUCKET_NAME,
      Key: cleanKey,
    });

    await s3Client.send(command);
    console.log('File exists in S3:', cleanKey);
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
    return existingDocs.some((doc: any) =>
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
    console.log('[S3 URL] Starting generateSignedUrl for key:', key);
    
    if (!key) {
      console.error('[S3 URL] Empty key provided to generateSignedUrl');
      throw new Error('Empty key provided to generateSignedUrl');
    }
    
    if (!BUCKET_NAME) {
      console.warn('[S3 URL] S3_BUCKET_NAME environment variable is not properly configured. Using fallback URL.');
      
      // For coach profile images, return a placeholder image
      if (key.includes('coach-profiles')) {
        const placeholder = `https://placehold.co/400x400/png?text=${encodeURIComponent('Coach Image')}`;
        console.log('[S3 URL] Returning placeholder coach image:', placeholder);
        return placeholder;
      }
      
      // For user profile images, return a placeholder image
      if (key.includes('user-profiles')) {
        const placeholder = `https://placehold.co/400x400/png?text=${encodeURIComponent('User Image')}`;
        console.log('[S3 URL] Returning placeholder user image:', placeholder);
        return placeholder;
      }
      
      // For other content, return a generic placeholder
      const placeholder = `https://placehold.co/800x400/png?text=${encodeURIComponent('Content')}`;
      console.log('[S3 URL] Returning generic placeholder:', placeholder);
      return placeholder;
    }
    
    // Remove bucket name from key if it's accidentally included
    let cleanKey = key;
    if (BUCKET_NAME && cleanKey.startsWith(BUCKET_NAME + '/')) {
      cleanKey = cleanKey.substring(BUCKET_NAME.length + 1);
      console.log('[S3 URL] Removed bucket name from key for URL generation:', cleanKey);
    }

    console.log('[S3 URL] Generating signed URL for:', {
      bucket: BUCKET_NAME,
      key: cleanKey,
      contentType
    });

    // Try to check if the file exists first
    try {
      const headCommand = new HeadObjectCommand({
        Bucket: BUCKET_NAME,
        Key: cleanKey,
      });
      
      await s3Client.send(headCommand);
      console.log('[S3 URL] File exists in S3, generating URL');
    } catch (headError) {
      console.error('[S3 URL] Error checking if file exists:', headError);
      console.log('[S3 URL] Will still try to generate URL, but file may not exist');
    }

    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: cleanKey,
      // For images, we want to display inline rather than force a download
      ...(contentType?.toLowerCase().startsWith('image/') 
        ? { ResponseContentType: contentType }
        : {
            ResponseContentType: contentType,
            ResponseContentDisposition: contentType?.toLowerCase().includes('pdf')
              ? `inline; filename="${cleanKey.split('/').pop()}"`
              : `attachment; filename="${cleanKey.split('/').pop()}"`
          })
    });

    console.log('[S3 URL] GetObjectCommand created:', JSON.stringify(command.input, null, 2));

    try {
      // Generate a URL with the maximum allowed expiration (7 days)
      // 604800 seconds = 7 days (AWS maximum allowed expiration)
      // Cast to any to avoid TypeScript errors with the AWS SDK types
      const url = await getSignedUrl(s3Client as any, command as any, { expiresIn: 604800 });
      console.log('[S3 URL] Successfully generated 7-day URL:', url.substring(0, 100) + '...');
      
      // Don't try to execute the command - this is just for URL generation
      // and would actually download the file which we don't need
      
      return url;
    } catch (signError) {
      console.error('[S3 URL] Error generating signed URL:', signError);
      throw new Error(`Failed to generate signed URL: ${signError instanceof Error ? signError.message : 'Unknown error'}`);
    }
  } catch (error) {
    console.error('[S3 URL] Error in generateSignedUrl:', error);
    throw error;
  }
}

// Function to get file content as base64 from S3
export async function getFileAsBase64(fileKey: string | null | undefined): Promise<string | null> {
  try {
    if (!fileKey || !BUCKET_NAME) {
      console.error('[S3 Base64] Missing file key or bucket name');
      return null;
    }

    // Clean the file key to ensure it's properly formatted
    const cleanKey = fileKey.startsWith('/') ? fileKey.substring(1) : fileKey;
    
    console.log('[S3 Base64] Getting file as base64:', {
      bucket: BUCKET_NAME,
      key: cleanKey,
    });

    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: cleanKey
    });

    try {
      const response = await s3Client.send(command);
      if (!response.Body) {
        console.error('[S3 Base64] No body in response');
        return null;
      }

      // Convert the readable stream to a buffer
      const chunks: Uint8Array[] = [];
      for await (const chunk of response.Body as unknown as Readable) {
        chunks.push(chunk instanceof Buffer ? chunk : Buffer.from(chunk));
      }
      
      const buffer = Buffer.concat(chunks);
      const base64 = buffer.toString('base64');
      
      // Determine mime type from file extension
      const extension = cleanKey.split('.').pop()?.toLowerCase() || '';
      let mimeType = 'application/octet-stream';
      
      if (extension === 'png') mimeType = 'image/png';
      else if (extension === 'jpg' || extension === 'jpeg') mimeType = 'image/jpeg';
      else if (extension === 'gif') mimeType = 'image/gif';
      else if (extension === 'webp') mimeType = 'image/webp';
      
      console.log(`[S3 Base64] Successfully retrieved file (${buffer.length} bytes, mime: ${mimeType})`);
      
      return `data:${mimeType};base64,${base64}`;
    } catch (err) {
      console.error('[S3 Base64] Error getting file:', err);
      return null;
    }
  } catch (error) {
    console.error('[S3 Base64] Error in getFileAsBase64:', error);
    return null;
  }
}

// Update uploadFileToS3 function with better error handling and deduplication
// Generic file upload function that supports direct buffer uploads
export async function uploadFileToS3(
  fileBuffer: Buffer,
  fileKey: string,
  contentType: string,
  makePublic: boolean = false
): Promise<{ fileKey: string; url: string } | null> {
  try {
    // Check for empty buffer and prevent uploading empty files
    if (!fileBuffer || fileBuffer.length === 0) {
      console.error('[S3] Attempted to upload empty file buffer');
      throw new Error('Cannot upload empty file');
    }
    
    console.log(`[S3] Uploading file: ${fileKey}, size: ${fileBuffer.length} bytes, type: ${contentType}`);
    
    if (!BUCKET_NAME) {
      console.warn('S3_BUCKET_NAME environment variable is not properly configured. Using fallback URL.');
      
      // Return a placeholder URL based on file type
      if (fileKey.includes('/coach-profiles/')) {
        return {
          fileKey: fileKey,
          url: `https://placehold.co/400x400/png?text=${encodeURIComponent('Coach Profile')}`
        };
      }
      
      return {
        fileKey: fileKey,
        url: `https://placehold.co/800x400/png?text=${encodeURIComponent('Content')}`
      };
    }
    
    // Generate a content hash from the file buffer to identify duplicate files
    const fileHash = crypto.createHash('md5').update(fileBuffer).digest('hex');
    console.log(`File hash for ${fileKey}: ${fileHash}`);
    
    // Check if file already exists - first by key (exact match)
    let existingFile = null;
    try {
      const headCommand = new HeadObjectCommand({
        Bucket: BUCKET_NAME,
        Key: fileKey,
      });
      
      try {
        await s3Client.send(headCommand);
        console.log(`File with key ${fileKey} already exists, using existing file`);
        existingFile = fileKey;
      } catch (notFoundErr) {
        // File doesn't exist with this exact key, which is expected
        console.log(`File with key ${fileKey} doesn't exist yet, will upload`);
      }
    } catch (checkError) {
      console.error('Error checking if file exists:', checkError);
      // Continue with upload even if check fails
    }
    
    // If file doesn't exist yet, we'll upload it
    if (!existingFile) {
      console.log('Uploading file to S3:', {
        bucket: BUCKET_NAME,
        key: fileKey,
        contentType,
        size: fileBuffer.length,
        makePublic
      });
      
      const uploadParams = {
        Bucket: BUCKET_NAME,
        Key: fileKey,
        Body: fileBuffer,
        ContentType: contentType,
        // Removed ACL setting as the bucket doesn't support ACLs
        Metadata: {
          contentHash: fileHash,
          uploadTimestamp: Date.now().toString()
        }
      };
      
      const upload = new Upload({
        client: s3Client,
        params: uploadParams
      });
      
      await upload.done();
      console.log('File uploaded successfully:', fileKey);
    }
    
    // Always generate a signed URL since ACLs aren't supported
    // This ensures we can access all files regardless of bucket policy
    const url = await generateSignedUrl(fileKey, contentType);
    
    return { fileKey, url };
  } catch (error) {
    console.error('Error uploading file to S3:', error);
    return null;
  }
}
export async function uploadAudioFileToS3(
  fileBuffer: Buffer,
  fileKey: string,
  contentType: string
): Promise<{ fileKey: string; url: string } | null> {
  try {
    if (!fileBuffer || fileBuffer.length === 0) {
      console.error('[S3] Attempted to upload empty file buffer');
      throw new Error('Cannot upload empty file');
    }

    console.log(`[S3] Uploading audio file: ${fileKey}, size: ${fileBuffer.length} bytes`);

    if (!BUCKET_NAME) {
      console.warn('S3_BUCKET_NAME not configured');
      return null;
    }

    // Always use simple PutObject for audio files to avoid multipart issues
    const uploadParams = {
      Bucket: BUCKET_NAME,
      Key: fileKey,
      Body: fileBuffer,
      ContentType: contentType,
      Metadata: {
        uploadType: 'audio',
        uploadTimestamp: Date.now().toString()
      }
    };

    console.log('Uploading audio file using PutObject...');
    const putCommand = new PutObjectCommand(uploadParams);
    await s3Client.send(putCommand);

    console.log('Audio file uploaded successfully:', fileKey);

    const url = await generateSignedUrl(fileKey, contentType);
    return { fileKey, url };

  } catch (error) {
    console.error('Error uploading audio file to S3:', error);
    return null;
  }
}
// Original document upload function (compatibility layer)
export async function uploadFileToS3WithMeta(
  fileBuffer: Buffer,
  fileName: string,
  contentType: string,
  username: string,
  userId: number,
  title: string,
  documentType: string
): Promise<{ fileKey: string; url: string }> {
  if (!BUCKET_NAME) {
    console.warn('S3_BUCKET_NAME environment variable is not properly configured. Using fallback URL.');
    
    // For resume files, return a dummy URL
    if (documentType === 'resume') {
      return {
        fileKey: `local/${username}/${documentType}/${fileName}`,
        url: `https://placehold.co/400x600/png?text=${encodeURIComponent('Resume')}`
      };
    }
    
    // For other document types
    return {
      fileKey: `local/${username}/${documentType}/${fileName}`,
      url: `https://placehold.co/800x400/png?text=${encodeURIComponent(documentType)}`
    };
  }

  // Create unique folder structure: uploads/username/documentType/timestamp-filename
  // Ensure username exists and sanitize it properly
  const userFolder = (username || 'anonymous').toLowerCase().replace(/[^a-z0-9]/g, '-');
  const timestamp = Date.now();
  const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '-');
  
  // Create a folder structure that includes userId for uniqueness
  const key = `${BUCKET_PREFIX}/${userFolder}_${userId}/${documentType}/${timestamp}-${sanitizedFileName}`;
  
  console.log(`Creating S3 file path: ${key}`);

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
        // Removed ACL setting as the bucket does not support ACLs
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
export async function getFileContentFromS3(fileKey: string): Promise<string | Buffer> {
  // Track document retrieval time for analytics
  const startTime = Date.now();
  
  console.log(`📄 S3_RETRIEVE: Retrieving file content for: ${fileKey}`);
  
  // Verify we have all necessary configurations
  if (!process.env.OPENAI_API_KEY) {
    console.error('⚠️ S3_RETRIEVE: OPENAI_API_KEY is not configured! This will affect document summarization.');
  } else {
    console.log('✅ S3_RETRIEVE: OPENAI_API_KEY is configured.');
  }
  
  // Validate input
  if (!fileKey) {
    console.error('❌ S3_RETRIEVE: Empty file key provided');
    throw new Error('Empty file key provided to getFileContentFromS3');
  }
  
  if (!BUCKET_NAME) {
    console.error('❌ S3_RETRIEVE: S3_BUCKET_NAME environment variable is not properly configured.');
    throw new Error('S3 bucket not configured. Please set up AWS credentials and bucket name.');
  }
  
  if (!s3ClientConfig.credentials.accessKeyId || !s3ClientConfig.credentials.secretAccessKey) {
    console.error('❌ S3_RETRIEVE: Missing AWS credentials for S3 access');
    throw new Error('Missing AWS credentials for S3 access. Please configure AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY.');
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
          const downloadTime = Date.now() - startTime;
          console.log('[S3] Total buffer size:', fullBuffer.length, `(Downloaded in ${downloadTime}ms)`);

          if (fullBuffer.length === 0) {
            console.error('[S3] Empty buffer received from S3');
            throw new Error('Received empty buffer from S3. The file may be corrupt or empty.');
          }

          const contentType = response.ContentType?.toLowerCase() || '';
          console.log('[S3] Processing content type:', contentType, 'for file:', cleanFileKey);

          // For PDFs, use pdf-parse if requested via file extension or content type
          if (contentType.includes('pdf') || cleanFileKey.toLowerCase().endsWith('.pdf')) {
            // For assessment documents, we'll return the raw buffer for processing in the route handler
            if (cleanFileKey.includes('Assessment Reports') || cleanFileKey.includes('/assessment/')) {
              console.log('[S3] Returning raw buffer for assessment document processing');
              // For assessment documents, return the buffer directly to let the route handle parsing
              return fullBuffer; 
            }
            
            console.log('[S3] Starting PDF processing for file:', cleanFileKey);
            const pdfStartTime = Date.now();
            try {
              // Import dynamically to avoid issues
              const pdfParse = await import('pdf-parse/lib/pdf-parse.js');
              
              // Process with timeouts and error handling
              const pdfParsePromise = pdfParse.default(fullBuffer);
              
              // Set a timeout for PDF parsing (30 seconds max)
              const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => reject(new Error('PDF parsing timed out after 30 seconds')), 30000);
              });
              
              // Race between parsing and timeout
              const data = await Promise.race([pdfParsePromise, timeoutPromise]) as any;
              
              const processingTime = Date.now() - pdfStartTime;
              console.log('[S3] PDF processing complete:', {
                pages: data.numpages,
                textLength: data.text?.length || 0,
                processingTimeMs: processingTime,
                fileKey: cleanFileKey
              });

              if (!data.text || data.text.length === 0) {
                console.warn('[S3] No text extracted from PDF - may be image-based or encrypted');
                return fullBuffer;
              }
              
              // Return extracted text for processing
              return data.text;
            } catch (pdfError: any) {
              const errorTime = Date.now() - pdfStartTime;
              console.error('[S3] PDF parsing error:', {
                error: pdfError.message || 'Unknown PDF parsing error',
                fileKey: cleanFileKey,
                timeSpentMs: errorTime,
                bufferSize: fullBuffer.length
              });
              
              // Provide more specific error information
              if (pdfError.message?.includes('file is encrypted')) {
                console.warn('[S3] Cannot extract text from password-protected PDF');
              } else if (pdfError.message?.includes('timed out')) {
                console.warn('[S3] PDF processing timed out - file may be too large or complex');
              }
              
              console.log('[S3] Returning raw buffer due to PDF parsing error');
              // Return the buffer if parsing fails, let the route handler decide what to do
              return fullBuffer;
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
      console.warn('S3_BUCKET_NAME environment variable is not properly configured. Returning mock test result.');
      return {
        success: false,
        message: 'S3 is not configured, but the application can continue with fallback functionality',
        exists: false,
        details: {
          path,
          bucketName: 'MISSING_BUCKET_NAME'
        }
      };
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

    if (!BUCKET_NAME) {
      console.warn('S3_BUCKET_NAME environment variable is not properly configured. Returning mock test result.');
      return {
        success: false,
        message: 'S3 is not configured, but the application can continue with fallback functionality',
        key: 'mock/test-upload.txt'
      };
    }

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
        // Removed ACL setting as the bucket does not support ACLs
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

    if (!BUCKET_NAME) {
      console.warn('S3_BUCKET_NAME environment variable is not properly configured. Returning mock test result.');
      return {
        success: false,
        message: 'S3 is not configured, but the application can continue with fallback functionality',
        path: 'mock/content/folder'
      };
    }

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
        // Removed ACL setting as the bucket does not support ACLs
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
  // Fix the path to use the correct structure (a3cendkb/courses/<course title>)
  return `courses/${sanitizedCourseName}`.toLowerCase();
}

export async function createCourseFolderInS3(courseId: number, courseName: string): Promise<boolean> {
  try {
    if (!BUCKET_NAME) {
      console.warn('S3_BUCKET_NAME environment variable is not properly configured. Returning mock success.');
      return true;
    }

    const folderPath = getCleanS3Path(courseId, courseName);
    console.log('[S3] Creating course folder:', {
      bucket: BUCKET_NAME,
      folderPath,
      courseId,
      courseName
    });

    // Create an empty object to represent the folder
    const upload = new Upload({
      client: s3Client,
      params: {
        Bucket: BUCKET_NAME,
        Key: `${folderPath}/.folder`,
        Body: Buffer.from(''),
        ContentType: 'application/x-directory'
      },
    });

    await upload.done();
    console.log('[S3] Successfully created course folder:', folderPath);
    return true;
  } catch (error) {
    console.error('[S3] Error creating course folder:', error);
    return false;
  }
}

export async function uploadCourseContent(
  fileBuffer: Buffer,
  fileName: string,
  contentType: string,
  courseName: string
): Promise<{ fileKey: string; url: string }> {
  try {
    if (!BUCKET_NAME) {
      console.warn('S3_BUCKET_NAME environment variable is not properly configured. Using fallback URL.');
      // Return a dummy URL for development/testing purposes
      return {
        fileKey: `local/${courseName}/${fileName}`,
        url: `https://placehold.co/400x400/png?text=${encodeURIComponent('Document')}`
      };
    }

    // Validate input buffer
    if (!Buffer.isBuffer(fileBuffer)) {
      throw new Error('Invalid file buffer provided');
    }

    if (fileBuffer.length === 0) {
      throw new Error('Empty file buffer provided');
    }

    console.log('Starting file upload:', {
      fileName,
      contentType,
      courseName,
      bufferSize: fileBuffer.length,
      bufferPreview: fileBuffer.slice(0, 50).toString('hex')
    });

    // Generate a content hash from the file buffer to identify duplicate files
    const fileHash = crypto.createHash('md5').update(fileBuffer).digest('hex');
    console.log(`File hash for ${fileName}: ${fileHash}`);

    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '-');
    const sanitizedCourseName = courseName.toLowerCase().replace(/[^a-z0-9]/g, '-');
    let key;
    let existingFile = null;

    // Create the proper path structure: courses/<title of the course>
    // Note: Never include the bucket name in the path to avoid double prefixing
    const coursePath = `courses/${sanitizedCourseName}`;
    
    // Check if the course folder exists, if not create it
    try {
      const folderCheckCommand = new ListObjectsV2Command({
        Bucket: BUCKET_NAME,
        Prefix: `${coursePath}/`,
        MaxKeys: 1
      });
      
      const folderResponse = await s3Client.send(folderCheckCommand);
      
      if (!folderResponse.Contents || folderResponse.Contents.length === 0) {
        console.log(`Creating course folder in S3: ${coursePath}`);
        
        // Create an empty folder marker object
        const folderUpload = new Upload({
          client: s3Client,
          params: {
            Bucket: BUCKET_NAME,
            Key: `${coursePath}/.folder`,
            Body: Buffer.from(''),
            ContentType: 'application/x-directory'
          },
        });
        
        await folderUpload.done();
      }
    } catch (folderError) {
      console.error('Error checking/creating course folder:', folderError);
      // Continue with upload anyway
    }

    // Check for duplicate files based on content hash
    try {
      // List any existing objects in the course folder
      const command = new ListObjectsV2Command({
        Bucket: BUCKET_NAME,
        Prefix: `${coursePath}/`,
        MaxKeys: 1000
      });
      
      const response = await s3Client.send(command);
      
      // Check if we can find a matching file
      if (response.Contents && response.Contents.length > 0) {
        console.log(`Found ${response.Contents.length} files in course folder ${coursePath}`);
        
        // First, try to find an exact name match (ignoring timestamp prefix)
        const exactNameMatches = response.Contents.filter(item => 
          item.Key && item.Key.endsWith(sanitizedFileName)
        );
        
        if (exactNameMatches.length > 0) {
          console.log(`Found ${exactNameMatches.length} files with matching name ${sanitizedFileName}`);
          
          // For each potential match, we need to check its content hash in metadata
          for (const match of exactNameMatches) {
            if (!match.Key) continue;
            
            // Get the object's metadata
            try {
              const headCommand = new HeadObjectCommand({
                Bucket: BUCKET_NAME,
                Key: match.Key
              });
              
              const headResponse = await s3Client.send(headCommand);
              
              // Check if the content hash matches
              if (headResponse.Metadata?.contenthash === fileHash) {
                existingFile = match.Key;
                console.log(`Found duplicate file with matching hash: ${existingFile}`);
                break;
              }
            } catch (headError) {
              console.error(`Error checking metadata for ${match.Key}:`, headError);
              // Continue checking other files
            }
          }
        }
      }
    } catch (listError) {
      console.error('Error checking for existing files:', listError);
      // Continue with upload even if check fails
    }
    
    // If we found a duplicate file, use it, otherwise create a new key with timestamp
    if (existingFile) {
      key = existingFile;
      console.log(`Using existing file (duplicate content): ${key}`);
    } else {
      // Create a new key with timestamp to ensure uniqueness
      const timestamp = Date.now();
      key = `${coursePath}/${timestamp}-${sanitizedFileName}`.replace(/\/+/g, '/').toLowerCase();
      console.log(`Creating new file with key: ${key}`);
    }

    // Only perform the actual upload if we don't have an existing file
    if (!existingFile) {
      const isPdf = contentType.toLowerCase().includes('pdf');
      
      const uploadParams = {
        Bucket: BUCKET_NAME,
        Key: key,
        Body: fileBuffer,
        ContentType: contentType,
        ContentDisposition: isPdf ? `inline; filename="${sanitizedFileName}"` : `attachment; filename="${sanitizedFileName}"`,
        Metadata: {
          originalFileName: fileName,
          uploadTimestamp: Date.now().toString(),
          mimeType: contentType,
          fileSize: fileBuffer.length.toString(),
          contentHash: fileHash // Store the hash in metadata for future reference
        }
      };

      console.log('Uploading to S3 with params:', {
        bucket: BUCKET_NAME,
        key,
        contentType,
        fileSize: fileBuffer.length,
        metadata: uploadParams.Metadata
      });

      const upload = new Upload({
        client: s3Client,
        params: uploadParams
      });

      await upload.done();
      console.log('File uploaded successfully to S3:', {
        key,
        size: fileBuffer.length,
        contentType
      });
    }

    // Generate signed URL
    const url = await generateSignedUrl(key, contentType);
    console.log('Generated signed URL for uploaded file');
    return { fileKey: key, url };

  } catch (error) {
    console.error('Error uploading content to S3:', {
      error,
      fileName,
      courseName,
      bufferSize: fileBuffer?.length
    });
    throw error;
  }
}

// Add function to list course content
export async function listCourseContent(courseId: number, category: string): Promise<string[]> {
  if (!BUCKET_NAME) {
    console.warn('S3_BUCKET_NAME environment variable is not properly configured. Returning empty result.');
    return [];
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
    console.warn('S3_BUCKET_NAME environment variable is not properly configured. Returning false.');
    return false;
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
export async function validateBucketAccess(bucketName: string): Promise<{
  success: boolean;
  message: string;
  permissions?: string[];
}> {
  try {
    console.log("[S3] Validating access for bucket:", bucketName);

    // Test list objects permission
    const listCommand = new ListObjectsV2Command({
      Bucket: bucketName,
      MaxKeys: 1
    });

    await s3Client.send(listCommand);

    // If we get here, we have list permission
    const permissions = ["list"];

    // Test write permission with a dummy object
    try {
      const testKey = `.test-permissions-${Date.now()}`;
      const upload = new Upload({
        client: s3Client,
        params: {
          Bucket: bucketName,
          Key: testKey,
          Body: Buffer.from("test"),
        },
      });

      await upload.done();
      permissions.push("write");

      // Clean up test object
      const deleteCommand = new DeleteObjectCommand({
        Bucket: bucketName,
        Key: testKey
      });
      await s3Client.send(deleteCommand);
    } catch (writeError) {
      console.log("[S3] Write permission test failed:", writeError);
    }

    return {
      success: true,
      message: `Successfully validated access to bucket ${bucketName}`,
      permissions
    };
  } catch (error) {
    console.error("[S3] Error validating bucket access:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to validate bucket access"
    };
  }
}

// Add new function for uploading e-learning course packages
export async function uploadElearningPackage(
  fileBuffer: Buffer,
  fileName: string,
  contentType: string,
  courseType: 'scorm' | 'html5',
  courseId: number
): Promise<{ packageUrl: string; launchUrl: string }> {
  try {
    if (!BUCKET_NAME) {
      console.warn('S3_BUCKET_NAME environment variable is not properly configured. Returning fallback URLs.');
      return {
        packageUrl: `https://placehold.co/800x600/png?text=${encodeURIComponent('E-Learning Package')}`,
        launchUrl: `https://placehold.co/800x600/png?text=${encodeURIComponent('E-Learning Launch')}`
      };
    }

    // Create a structured path for e-learning content
    const timestamp = Date.now();
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '-');
    const key = `${BUCKET_PREFIX}/elearning/${courseType}/${courseId}/${timestamp}-${sanitizedFileName}`;

    console.log('Starting e-learning package upload:', {
      bucketName: BUCKET_NAME,
      key,
      contentType,
      courseType,
      fileSize: fileBuffer.length
    });

    const upload = new Upload({
      client: s3Client,
      params: {
        Bucket: BUCKET_NAME,
        Key: key,
        Body: fileBuffer,
        ContentType: contentType,
        // Removed ACL setting as the bucket does not support ACLs
        Metadata: {
          courseType,
          courseId: courseId.toString(),
          uploadTimestamp: timestamp.toString()
        }
      },
    });

    await upload.done();
    console.log('E-learning package uploaded successfully:', key);

    // For SCORM packages, we assume index.html is the launch point
    // For HTML5, we use the root directory
    const launchUrl = `${key}${courseType === 'scorm' ? '/index.html' : ''}`;

    // Generate signed URLs
    const packageUrl = await generateSignedUrl(key, contentType);
    const launchUrlSigned = await generateSignedUrl(launchUrl, 'text/html');

    return {
      packageUrl,
      launchUrl: launchUrlSigned
    };
  } catch (error) {
    console.error('Error uploading e-learning package:', error);
    throw error;
  }
}

// Add function to validate e-learning package structure
export async function validateElearningPackage(
  fileBuffer: Buffer,
  courseType: 'scorm' | 'html5'
): Promise<boolean> {
  try {
    // Basic validation - check if it's a zip file
    const isZip = fileBuffer.slice(0, 4).toString('hex') === '504b0304';
    if (!isZip) {
      throw new Error('Invalid package format. Must be a ZIP file.');
    }

    // TODO: Add more specific validation for SCORM packages
    // This would involve unzipping and checking for manifest files
    // For now, we just verify it's a zip file

    return true;
  } catch (error) {
    console.error('Error validating e-learning package:', error);
    throw error;
  }
}

// Add function to get course content URL
export async function getElearningCourseUrl(courseId: number, isLaunchUrl: boolean = false): Promise<string> {
  try {
    if (!BUCKET_NAME) {
      console.warn('S3_BUCKET_NAME environment variable is not properly configured. Returning placeholder URL.');
      return `https://placehold.co/800x600/png?text=${encodeURIComponent('E-Learning ' + (isLaunchUrl ? 'Launch' : 'Package'))}`;
    }

    const prefix = `${BUCKET_PREFIX}/elearning`;
    const command = new ListObjectsV2Command({
      Bucket: BUCKET_NAME,
      Prefix: `${prefix}/${courseId}/`,
      MaxKeys: 1
    });

    const response = await s3Client.send(command);
    if (!response.Contents || response.Contents.length === 0) {
      throw new Error(`No content found for course ${courseId}`);
    }

    const key = response.Contents[0].Key!;
    const url = await generateSignedUrl(
      isLaunchUrl ? `${key}/index.html` : key,
      isLaunchUrl ? 'text/html' : 'application/zip'
    );

    return url;
  } catch (error) {
    console.error('Error getting e-learning course URL:', error);
    throw error;
  }
}

/**
 * Deletes a file from S3 by its key
 * @param key The S3 key of the file to delete
 * @returns Promise resolving to true if the delete was successful
 */
export async function deleteFileFromS3(key: string): Promise<boolean> {
  try {
    if (!key) {
      console.error('[S3 Delete] No key provided');
      return false;
    }
    
    // Remove bucket name from key if it's accidentally included
    let cleanKey = key;
    
    if (BUCKET_NAME && cleanKey.startsWith(BUCKET_NAME + '/')) {
      cleanKey = cleanKey.substring(BUCKET_NAME.length + 1);
      console.log('[S3 Delete] Removed bucket name from key:', cleanKey);
    }
    
    console.log(`[S3 Delete] Deleting file with key: ${cleanKey}`);
    
    // Use the global s3Client instance
    
    // Create delete command
    const deleteCommand = new DeleteObjectCommand({
      Bucket: BUCKET_NAME,
      Key: cleanKey
    });
    
    // Execute the delete operation
    await s3Client.send(deleteCommand);
    console.log(`[S3 Delete] Successfully deleted file with key: ${cleanKey}`);
    return true;
  } catch (error) {
    console.error('[S3 Delete] Error deleting file:', error);
    return false;
  }
}