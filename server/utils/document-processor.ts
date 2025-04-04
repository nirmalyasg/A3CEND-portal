import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { Readable } from 'stream';
import { summarizeCourseContent } from './openai';
import { storage } from '../storage';

// Lazy import for pdf-parse to avoid startup errors
let pdfParse: any = null;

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
const VALID_FILE_PREFIX = 'a3cendkb/';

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
    
    // Ensure the file key starts with the valid prefix
    if (!content.fileKey.startsWith(VALID_FILE_PREFIX)) {
      console.error(`❌ Content ID ${contentId} has invalid file path: ${content.fileKey}`);
      await storage.updateCourseContent(contentId, {
        status: 'error',
        error: 'Invalid file path format. Expected format: a3cendkb/courses/...'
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
    console.log(`📑 Extracting text from document: ${content.fileKey}`);
    
    let documentText: string;
    try {
      documentText = await extractTextFromS3(content.fileKey);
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
    
    // Get the document from S3
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: fileKey,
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
      
      // Lazy load pdf-parse
      if (!pdfParse) {
        console.log('Loading pdf-parse library dynamically');
        try {
          pdfParse = (await import('pdf-parse')).default;
        } catch (importError) {
          console.error('Failed to import pdf-parse:', importError);
          throw new Error('PDF parsing library unavailable');
        }
      }
      
      // Extract text from PDF
      try {
        const data = await pdfParse(buffer, {
          // Additional options for PDF parsing
          pagerender: function(pageData: any) {
            if (pageData && pageData.getTextContent) {
              return pageData.getTextContent({
                normalizeWhitespace: true,
                disableCombineTextItems: false
              });
            }
            return null;
          }
        });
        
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