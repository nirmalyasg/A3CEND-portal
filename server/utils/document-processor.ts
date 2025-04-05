import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { Readable } from 'stream';
import { summarizeCourseContent } from './openai';
import { storage } from '../storage';
import { parsePDF } from '../lib/pdf-parser';

// S3 client configuration
const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'eu-north-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  }
});

const BUCKET_NAME = 'a3cendkb';

// This enforces that all file paths should start with this prefix
const VALID_FILE_PREFIX = 'courses/';

/**
 * Process a document to extract text and generate a summary
 */
export async function processDocument(contentId: number): Promise<{
  success: boolean;
  error?: string;
  summary?: string;
}> {
  try {
    console.log(`🔄 Starting document processing for content ID ${contentId}`);
    
    // Get content details
    const content = await storage.getCourseContentById(contentId);
    
    if (!content) {
      console.error(`❌ Content ID ${contentId} not found`);
      return {
        success: false,
        error: `Content with ID ${contentId} not found`
      };
    }
    
    if (!content.fileKey) {
      console.error(`❌ Content ID ${contentId} has no file associated`);
      return {
        success: false,
        error: 'No file associated with this content'
      };
    }
    
    // Check and normalize the file key
    let normalizedFileKey = content.fileKey;
    
    // Handle the case where the old a3cendkb prefix is present
    if (normalizedFileKey.startsWith('a3cendkb/')) {
      console.log(`⚠️ Content ID ${contentId} has old format path with a3cendkb prefix, normalizing it.`);
      // If the path starts with a3cendkb/courses/ we can remove the a3cendkb/ prefix
      if (normalizedFileKey.startsWith('a3cendkb/courses/')) {
        normalizedFileKey = normalizedFileKey.replace('a3cendkb/', '');
        console.log(`✓ Normalized path to: ${normalizedFileKey}`);
      } else {
        console.error(`❌ Content ID ${contentId} has invalid file path: ${content.fileKey}`);
        await storage.updateCourseContent(contentId, {
          status: 'error',
          error: 'Invalid file path format. Expected format: courses/...'
        });
        return {
          success: false,
          error: 'Invalid file path format'
        };
      }
    }
    
    // Ensure the file key starts with the valid prefix
    if (!normalizedFileKey.startsWith(VALID_FILE_PREFIX)) {
      console.error(`❌ Content ID ${contentId} has invalid file path: ${normalizedFileKey}`);
      await storage.updateCourseContent(contentId, {
        status: 'error',
        error: 'Invalid file path format. Expected format: courses/...'
      });
      return {
        success: false,
        error: 'Invalid file path format'
      };
    }
    
    // Update status to processing
    await storage.updateCourseContent(contentId, {
      status: 'processing',
      error: null
    });
    
    // Extract text from document
    console.log(`📑 Extracting text from document: ${normalizedFileKey}`);
    
    let documentText: string;
    try {
      documentText = await extractTextFromS3(normalizedFileKey);
      console.log(`📄 Extracted ${documentText.length} characters from document`);
    } catch (error) {
      console.error(`❌ Failed to extract text:`, error);
      await storage.updateCourseContent(contentId, {
        status: 'error',
        error: `Failed to extract text from document: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
      return {
        success: false,
        error: `Text extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
    
    // Check if we have enough text to summarize
    if (!documentText || documentText.length < 50) {
      console.warn(`⚠️ Document has insufficient text for summarization: ${documentText.length} chars`);
      await storage.updateCourseContent(contentId, {
        status: 'error',
        error: 'Document contains insufficient text for summarization. It may be an image-based or scanned PDF.'
      });
      return {
        success: false,
        error: 'Document contains insufficient text for summarization'
      };
    }
    
    // Generate summary using OpenAI
    console.log(`🧠 Generating summary for document of length ${documentText.length}`);
    let summary: string;
    try {
      summary = await summarizeCourseContent(documentText);
      console.log(`✅ Summary generated successfully: ${summary.length} chars`);
    } catch (error) {
      console.error(`❌ Summary generation failed:`, error);
      await storage.updateCourseContent(contentId, {
        status: 'error',
        error: `Summary generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
      return {
        success: false,
        error: `Summary generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
    
    // Update content with summary
    await storage.updateCourseContent(contentId, {
      summary,
      status: 'completed',
      error: null
    });
    
    console.log(`✅ Successfully processed document and saved summary`);
    return {
      success: true,
      summary
    };
    
  } catch (error) {
    console.error(`❌ Document processing error:`, error);
    
    // Try to update content status
    try {
      await storage.updateCourseContent(contentId, {
        status: 'error',
        error: `Processing error: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    } catch (updateError) {
      console.error(`Failed to update content status after error:`, updateError);
    }
    
    return {
      success: false,
      error: `Processing error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Extract text from a document stored in S3
 */
async function extractTextFromS3(fileKey: string): Promise<string> {
  try {
    console.log(`📥 Extracting text from S3 document: ${fileKey}`);
    
    // Handle any lingering path issues
    let normalizedKey = fileKey;
    if (normalizedKey.startsWith('a3cendkb/')) {
      normalizedKey = normalizedKey.replace('a3cendkb/', '');
      console.log(`Normalized S3 key from ${fileKey} to ${normalizedKey}`);
    }
    
    // Get the document from S3
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: normalizedKey,
    });
    
    const response = await s3Client.send(command);
    
    if (!response.Body) {
      throw new Error('Empty response body from S3');
    }
    
    // Convert stream to buffer
    const stream = response.Body as Readable;
    const chunks: Buffer[] = [];
    
    for await (const chunk of stream) {
      chunks.push(Buffer.from(chunk));
    }
    
    const buffer = Buffer.concat(chunks);
    console.log(`📄 Retrieved document: ${buffer.length} bytes`);
    
    if (buffer.length === 0) {
      throw new Error('Empty document');
    }
    
    // Determine document type from file extension or content type
    const isPdf = fileKey.toLowerCase().endsWith('.pdf') || 
                  (response.ContentType || '').toLowerCase().includes('pdf');
    
    if (isPdf) {
      console.log(`🔍 Processing PDF document`);
      
      // Extract text from PDF using our custom parser
      try {
        console.log('Using custom PDF parser');
        const data = await parsePDF(buffer);
        
        const text = data.text;
        console.log(`📄 Extracted ${text.length} characters from PDF`);
        
        // Clean up extracted text
        return cleanupExtractedText(text);
      } catch (pdfError) {
        console.error('PDF parsing error:', pdfError);
        throw new Error(`PDF parsing failed: ${pdfError instanceof Error ? pdfError.message : 'Unknown error'}`);
      }
    } else {
      // For text-based documents, convert buffer to string
      const text = buffer.toString('utf-8');
      console.log(`📄 Extracted ${text.length} characters from text document`);
      return cleanupExtractedText(text);
    }
  } catch (error) {
    console.error(`❌ Error extracting text from S3:`, error);
    throw error;
  }
}

/**
 * Clean up extracted text for better summarization
 */
function cleanupExtractedText(text: string): string {
  if (!text) return '';
  
  // Replace multiple newlines with a single one
  let processed = text.replace(/\n{3,}/g, '\n\n');
  
  // Remove excessive spaces
  processed = processed.replace(/[ ]{2,}/g, ' ');
  
  // Remove non-printable characters
  processed = processed.replace(/[^\x20-\x7E\n]/g, '');
  
  return processed.trim();
}