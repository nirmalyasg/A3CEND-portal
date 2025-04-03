import { storage } from '../storage';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { summarizeCourseContent } from '../utils/openai';

// Import pdf-parse with lazy loading to prevent errors during startup
let pdfParse: any = null;
try {
  // We'll only load pdf-parse when it's actually used, not during import
  console.log('Deferring pdf-parse loading until needed');
} catch (err) {
  console.error('Error setting up pdf-parse library (will attempt to load when needed):', err);
}

// S3 configuration for document access
const s3 = new S3Client({
  region: process.env.AWS_REGION || 'eu-north-1'
});

// Types for document processing
export interface DocumentProcessingRequest {
  courseId: number;
  contentId: number;
  fileKey: string;
  title: string;
  contentType?: string;
  metadata?: {
    mimeType?: string;
    fileSize?: number;
    uploadDate?: string;
    [key: string]: any;
  };
}

export interface ProcessingResult {
  success: boolean;
  error?: string;
  documentId?: string;
  metadata?: {
    processingTime: number;
    hasSummary?: boolean;
    contentLength?: number;
    [key: string]: any;
  };
}

export class DocumentProcessor {
  async processDocument(request: DocumentProcessingRequest): Promise<ProcessingResult> {
    const startTime = Date.now();
    try {
      console.log(`📄 Starting document processing for ${request.fileKey}`);

      // Validate request parameters
      if (!request.fileKey) {
        console.error('❌ Missing required parameter: fileKey');
        return {
          success: false,
          error: 'Missing required parameter: fileKey'
        };
      }

      if (!request.courseId || !request.contentId) {
        console.error(`❌ Missing required parameters: courseId=${request.courseId}, contentId=${request.contentId}`);
        return {
          success: false,
          error: 'Missing required parameters: courseId or contentId'
        };
      }

      // Validate the course exists
      console.log(`🔍 Verifying course ${request.courseId} exists`);
      const course = await storage.getCourse(request.courseId);
      if (!course) {
        console.error(`❌ Course ${request.courseId} not found`);
        throw new Error(`Course ${request.courseId} not found`);
      }
      
      console.log(`✅ Course ${request.courseId} found: "${course.title}"`);
      
      // Get the content item to determine its type
      const content = await storage.getCourseContentById(request.contentId);
      if (!content) {
        throw new Error(`Content with ID ${request.contentId} not found`);
      }
      
      // Check if this is a text/PDF document we can summarize
      const fileKey = request.fileKey;
      const mimeType = content.metadata?.mimeType || '';
      const canSummarize = (
        mimeType.includes('pdf') || 
        mimeType.includes('text') || 
        mimeType.includes('document')
      );
      
      let summary = null;
      
      if (canSummarize) {
        try {
          console.log(`📑 Attempting to generate summary for document: ${fileKey} (${mimeType})`);
          
          // Extract document content for summarization
          let documentText = '';
          try {
            documentText = await this.extractTextFromS3(fileKey);
            console.log(`📄 Successfully extracted ${documentText.length} characters of text from document`);
          } catch (extractError) {
            console.error(`❌ Error extracting text from document:`, extractError);
            // Throw to handle in the main catch block
            throw new Error(`Failed to extract text from document: ${extractError instanceof Error ? extractError.message : 'Unknown error'}`);
          }
          
          if (documentText && documentText.length > 0) {
            try {
              // Generate summary using OpenAI
              summary = await summarizeCourseContent(documentText);
              console.log(`📝 Successfully generated summary of length: ${summary.length}`);
            } catch (aiError) {
              console.error(`❌ Error from OpenAI summarization:`, aiError);
              throw new Error(`OpenAI summarization failed: ${aiError instanceof Error ? aiError.message : 'Unknown AI error'}`);
            }
            
            // Update content with summary
            await storage.updateCourseContent(request.contentId, {
              summary,
              status: 'completed',
              error: null // Clear any previous errors
            });
            
            console.log(`✅ Successfully updated content ${request.contentId} with summary`);
          } else {
            console.warn(`⚠️ Could not extract usable text from document for summarization`);
            // Still mark as completed even if we couldn't summarize
            await storage.updateCourseContent(request.contentId, {
              status: 'completed',
              error: 'Could not extract text content from document'
            });
          }
        } catch (error) {
          const summaryError = error as Error;
          console.error(`❌ Error generating summary:`, summaryError);
          
          // If we fail to summarize, still mark as completed
          await storage.updateCourseContent(request.contentId, {
            status: 'completed',
            error: `Summary generation failed: ${summaryError.message || 'Unknown error'}`
          });
        }
      } else {
        console.log(`ℹ️ Document type ${mimeType} is not eligible for automatic summarization`);
        
        // Mark non-summarizable content as completed
        await storage.updateCourseContent(request.contentId, {
          status: 'completed',
          error: null
        });
      }
      
      // Calculate processing duration
      const processingDuration = Date.now() - startTime;
      console.log(`✅ Document processing completed in ${processingDuration}ms - Summary: ${summary ? 'Generated' : 'Not generated'}`);
      
      // Prepare result
      return {
        success: true,
        documentId: request.contentId.toString(),
        metadata: {
          processingTime: processingDuration,
          hasSummary: !!summary,
          contentLength: summary?.length
        }
      };
    } catch (error) {
      console.error('❌ Document processing error:', error);
      
      // Attempt to mark content as error status if possible
      try {
        await storage.updateCourseContent(request.contentId, {
          status: 'error',
          error: error instanceof Error ? error.message : 'Unknown processing error'
        });
        console.log(`Updated content status to 'error' after processing failure`);
      } catch (statusUpdateError) {
        console.error(`Failed to update content status after error:`, statusUpdateError);
      }
      
      // Return error result
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown document processing error',
        metadata: {
          processingTime: Date.now() - startTime
        }
      };
    }
  }
  
  /**
   * Extracts text content from a document stored in S3
   * @param fileKey The S3 key for the document
   * @returns The extracted text content
   */
  private async extractTextFromS3(fileKey: string): Promise<string> {
    try {
      console.log(`📥 Extracting text from S3 document: ${fileKey}`);
      
      // Directly use the file key as provided, which should be the exact path in S3
      // S3 file keys should never include the bucket name in the key itself
      
      // Log the precise file path we're trying to access for debugging purposes
      console.log(`Accessing S3 document with key: ${fileKey}`);
      
      // We want to ensure consistent file key handling
      // The fileKey should already be in the correct format (without bucket prefix)
      // But let's add a defensive check just in case
      const strippedKey = fileKey;
      
      // Get bucket name from environment variables
      const bucketName = process.env.S3_BUCKET_NAME || 'a3cendkb';
      
      const command = new GetObjectCommand({
        Bucket: bucketName,
        Key: strippedKey
      });
      
      console.log('Retrieving document with GetObjectCommand:', {
        bucket: bucketName,
        originalKey: fileKey,
        strippedKey
      });
      
      const response = await s3.send(command);
      
      if (!response.Body) {
        throw new Error('Empty document body received from S3');
      }
      
      // Determine if this is a PDF based on file extension or mime type from response
      const fileExtensionIsPdf = fileKey.toLowerCase().endsWith('.pdf');
      const mimeType = response.ContentType || '';
      const contentTypeIsPdf = mimeType.toLowerCase().includes('pdf');
      const isPdf = fileExtensionIsPdf || contentTypeIsPdf;
      
      if (isPdf) {
        console.log(`🔍 Detected PDF document, using enhanced pdf-parse extraction`);
        
        // For PDF, we need to convert to buffer and use pdf-parse
        const arrayBuffer = await response.Body.transformToByteArray();
        const buffer = Buffer.from(arrayBuffer);
        
        try {
          // Lazy load pdf-parse only when needed
          if (!pdfParse) {
            console.log('Loading pdf-parse library dynamically');
            try {
              // Dynamic import to avoid startup errors
              pdfParse = (await import('pdf-parse')).default;
            } catch (importError) {
              console.error('Failed to import pdf-parse:', importError);
              throw new Error('PDF parsing library unavailable');
            }
          }
          
          // Enhanced PDF extraction with more reliable text extraction options
          const options = {
            // We'll extract page by page for more reliable text extraction
            pagerender: function(pageData: any) {
              // Check if the page has content
              if (pageData && pageData.getTextContent) {
                return pageData.getTextContent().then(function(textContent: any) {
                  let lastY, lastX, text = '';
                  const items = textContent.items || [];
                  
                  if (items.length === 0) {
                    console.warn('Page had no text items');
                    return '';
                  }
                  
                  // More intelligent text positioning logic
                  for (let i = 0; i < items.length; i++) {
                    const item = items[i];
                    
                    // Check if this item is on same line as previous
                    const isSameLine = lastY !== undefined && 
                                      Math.abs(lastY - item.transform[5]) < 3; // Tolerance for slight y-position differences
                    
                    // Check if this item is far to the right of previous
                    const isNewXPosition = lastX !== undefined && 
                                          (item.transform[4] - lastX) > 15; // Tolerance for x-position gaps
                    
                    // Add appropriate spacing based on position
                    if (!lastY) {
                      // First item
                      text += item.str;
                    } else if (isSameLine) {
                      if (isNewXPosition) {
                        // Same line but separated horizontally (might be columns or tabs)
                        text += ' ' + item.str;
                      } else {
                        // Same line, adjacent text
                        text += item.str;
                      }
                    } else {
                      // New line
                      text += '\n' + item.str;
                    }
                    
                    // Update positions for next iteration
                    lastY = item.transform[5];
                    lastX = item.transform[4] + (item.width || 0);
                  }
                  
                  return text;
                });
              }
              return null;
            }
          };
          
          console.log('Starting PDF parsing with enhanced options');
          
          // First attempt with enhanced options
          let pdfData;
          try {
            pdfData = await pdfParse(buffer, options);
          } catch (initialError) {
            console.warn('Enhanced PDF parsing failed, falling back to basic parsing:', initialError);
            // Fall back to basic parsing if enhanced fails
            pdfData = await pdfParse(buffer);
          }
          
          if (!pdfData || !pdfData.text) {
            console.error('PDF parse returned empty or invalid result');
            throw new Error('PDF parser returned invalid data');
          }
          
          console.log(`Raw PDF extraction complete. Pages: ${pdfData.numpages}, Text length: ${pdfData.text.length}`);
          
          // Apply multiple cleaning passes to handle different PDF formatting issues
          let cleanedText = pdfData.text;
          
          // First pass: handle basic formatting cleanup
          cleanedText = cleanedText
            .replace(/(\r\n){3,}/gm, "\n\n") // Replace multiple line breaks with double line break
            .replace(/\t/g, " ")            // Replace tabs with spaces
            .replace(/\f/g, "\n\n")         // Replace form feeds with paragraph breaks
            .replace(/\u0000/g, "")         // Remove null bytes
            .replace(/[^\x20-\x7E\s]/g, "") // Remove non-printable ASCII characters
            .trim();
          
          // Second pass: fix common PDF formatting issues
          cleanedText = cleanedText
            .replace(/(\w)-\s*\n\s*(\w)/g, "$1$2") // Fix hyphenated words broken across lines
            .replace(/(\w)\s*\n\s*(\w)/g, "$1 $2")  // Fix words broken across lines without hyphen
            .replace(/\n([.,:;)])/g, "$1")         // Fix punctuation on new lines
            .replace(/\s{2,}/g, " ")               // Replace multiple spaces with single space
            .trim();
            
          console.log(`📄 Enhanced PDF text extraction complete, final length: ${cleanedText.length}`);
          
          // Verify we have meaningful content
          if (cleanedText.length > 50) {
            return cleanedText;
          } else {
            // Last resort - try raw text without any options or cleaning
            console.warn("Extracted text too short, attempting alternate extraction method");
            try {
              const rawPdfData = await pdfParse(buffer);
              if (rawPdfData && rawPdfData.text && rawPdfData.text.length > 50) {
                console.log(`📄 Alternate extraction successful, length: ${rawPdfData.text.length}`);
                return rawPdfData.text;
              }
            } catch (fallbackError) {
              console.error("All PDF extraction methods failed:", fallbackError);
            }
            throw new Error("PDF extraction produced insufficient text content");
          }
        } catch (pdfError) {
          console.error(`❌ Error parsing PDF:`, pdfError);
          throw new Error("PDF text extraction failed: " + (pdfError instanceof Error ? pdfError.message : "Unknown error"));
        }
      } else {
        // For non-PDF documents, just convert to text directly
        const bodyContents = await response.Body.transformToString();
        console.log(`📄 Successfully retrieved text document from S3, content length: ${bodyContents.length}`);
        return bodyContents;
      }
    } catch (err) {
      const error = err as Error;
      console.error(`❌ Error extracting text from S3 document:`, error.message || 'Unknown error');
      
      // Throw error to properly handle the failure
      throw new Error('Could not extract text content from document');
    }
  }
}