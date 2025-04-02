import { getFileContentFromS3 } from '../utils/s3';
import { generateEmbeddings } from '../utils/bedrock';
import { processCourseContent } from '../utils/pinecone';
import { storage } from '../storage';
import { summarizeCourseContent } from '../utils/openai';

// Types for document processing
interface DocumentProcessingRequest {
  courseId: number;
  contentId: number;
  fileKey: string;
  title: string;
  metadata: {
    mimeType: string;
    fileSize: number;
    uploadDate: string;
    [key: string]: any;
  };
}

interface ProcessingResult {
  success: boolean;
  error?: string;
  documentId?: string;
  vectorId?: string;
  metadata?: {
    processingTime: number;
    contentLength: number;
    embeddingDimensions: number;
    // Add any additional metadata properties we need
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

      // 1. Validate the course exists
      console.log(`🔍 Verifying course ${request.courseId} exists`);
      const course = await storage.getCourse(request.courseId);
      if (!course) {
        console.error(`❌ Course ${request.courseId} not found`);
        throw new Error(`Course ${request.courseId} not found`);
      }
      
      console.log(`✅ Course ${request.courseId} found: "${course.title}"`);
      

      // 2. Extract content from S3
      console.log(`Extracting content from S3: ${request.fileKey}`);
      let content;
      try {
        content = await getFileContentFromS3(request.fileKey);
        
        if (!content) {
          console.error(`❌ S3 returned null/undefined content for: ${request.fileKey}`);
          throw new Error('Failed to extract content from S3: Empty content returned');
        }
        
        // Log content information for debugging
        if (Buffer.isBuffer(content)) {
          console.log(`✅ Retrieved buffer from S3: ${content.length} bytes, MIME: ${request.metadata.mimeType}`);
        } else if (typeof content === 'string') {
          console.log(`✅ Retrieved text from S3: ${content.length} characters, MIME: ${request.metadata.mimeType}`);
        } else {
          console.warn(`⚠️ Unexpected content type from S3: ${typeof content}`);
        }
      } catch (s3Error) {
        console.error(`❌ Error retrieving content from S3:`, s3Error);
        throw new Error(`Failed to extract content from S3: ${s3Error instanceof Error ? s3Error.message : 'Unknown error'}`);
      }

      // 3. Process and index in Pinecone
      console.log(`Processing content for course ${request.courseId}`);
      const success = await processCourseContent(
        request.courseId,
        request.contentId,
        request.fileKey,
        request.title,
        {
          ...request.metadata,
          processingDate: new Date().toISOString(),
          processingDuration: Date.now() - startTime,
          contentLength: content.length
        }
      );
      
      // 4. Generate document summary using OpenAI
      let summary = null;
      try {
        console.log(`Generating summary for document: ${request.fileKey}`);
        
        // Convert Buffer to string if needed and limit size if too large
        let textContent = '';
        const MAX_CONTENT_SIZE = 800000; // 800KB max to avoid memory issues but allow larger docs
        const MIN_CONTENT_SIZE = 100;    // Don't process tiny documents
        
        try {
          // Process based on content type
          if (typeof content === 'string') {
            // For string content
            if (content.length < MIN_CONTENT_SIZE) {
              console.warn(`Content too small (${content.length} chars) for effective summarization`);
              textContent = content;
            } else if (content.length > MAX_CONTENT_SIZE) {
              console.warn(`Content too large (${content.length} chars), truncating to ${MAX_CONTENT_SIZE} chars`);
              // Take first 70% and last 30% of allowed size to capture both beginning and end of document
              const firstPart = Math.floor(MAX_CONTENT_SIZE * 0.7);
              const lastPart = MAX_CONTENT_SIZE - firstPart;
              textContent = content.substring(0, firstPart) + 
                "\n\n... [content truncated for processing] ...\n\n" + 
                content.substring(content.length - lastPart);
            } else {
              textContent = content;
            }
          } else if (Buffer.isBuffer(content)) {
            // For buffer content
            const contentLength = content.length;
            
            if (contentLength < MIN_CONTENT_SIZE) {
              console.warn(`Buffer too small (${contentLength} bytes) for effective summarization`);
              textContent = content.toString('utf-8');
            } else if (contentLength > MAX_CONTENT_SIZE) {
              console.warn(`Buffer too large (${contentLength} bytes), truncating to ${MAX_CONTENT_SIZE} bytes`);
              // Take first 70% and last 30% of allowed size to capture both beginning and end of document
              const firstPart = Math.floor(MAX_CONTENT_SIZE * 0.7);
              const lastPart = MAX_CONTENT_SIZE - firstPart;
              
              const firstBuffer = content.slice(0, firstPart);
              const lastBuffer = content.slice(content.length - lastPart);
              
              textContent = firstBuffer.toString('utf-8') + 
                "\n\n... [content truncated for processing] ...\n\n" + 
                lastBuffer.toString('utf-8');
            } else {
              textContent = content.toString('utf-8');
            }
          } else {
            console.warn(`⚠️ Unexpected content type: ${typeof content}. Attempting to convert to string.`);
            textContent = String(content);
          }
        } catch (textProcessingError) {
          console.error('❌ Error processing text content:', textProcessingError);
          throw new Error(`Text processing failed: ${textProcessingError instanceof Error ? textProcessingError.message : 'Unknown error'}`);
        }
        
        // Log content stats for debugging
        console.log(`✅ Prepared text content for summarization:`, {
          originalType: Buffer.isBuffer(content) ? 'Buffer' : typeof content,
          originalSize: Buffer.isBuffer(content) ? content.length + ' bytes' : (typeof content === 'string' ? content.length + ' chars' : 'unknown'),
          processedSize: textContent.length,
          truncated: Buffer.isBuffer(content) ? content.length > MAX_CONTENT_SIZE : 
                    (typeof content === 'string' ? content.length > MAX_CONTENT_SIZE : false)
        });
        
        // Track start time for performance monitoring
        const summaryStartTime = Date.now();
        
        // Call OpenAI for summarization with improved error handling and timeout
        try {
          console.log(`🤖 Calling AI service to generate summary...`);
          summary = await Promise.race([
            summarizeCourseContent(textContent),
            new Promise<string>((_, reject) => 
              setTimeout(() => reject(new Error('Summary generation timed out after 90 seconds')), 90000) // 90 second timeout
            )
          ]);
        } catch (aiError) {
          console.error(`❌ AI summary generation error:`, aiError);
          // Will be caught by the outer catch block
          throw aiError;
        }
        
        console.log(`Summary generated successfully in ${Date.now() - summaryStartTime}ms - length: ${summary?.length || 0} characters`);
        
        // 5. Update the course content metadata with the summary
        if (summary) {
          console.log(`Updating course content ${request.contentId} with summary`);
          
          // Get the current content directly by ID to preserve existing metadata
          const currentContent = await storage.getCourseContentById(request.contentId);
          
          if (currentContent) {
            // Create updated metadata object with summary metadata (but not the summary itself)
            const updatedMetadata = {
              ...(currentContent.metadata || {}),
              summaryGeneratedAt: new Date().toISOString(),
              textProcessed: textContent.length,
              hasSummary: true
            };
            
            // Update the content in the database with better error handling
            try {
              const updateResult = await storage.updateCourseContent(request.contentId, {
                metadata: updatedMetadata,
                summary: summary, // Store summary in the dedicated column
                status: 'completed' // Update status to completed when summary is successful
              });
              
              if (updateResult) {
                console.log(`✅ Course content ${request.contentId} updated with summary and status=completed`);
              } else {
                console.error(`Failed to update course content ${request.contentId} with summary - null result returned`);
                
                // Try again with a simplified operation
                console.log(`Attempting simplified metadata update for content ${request.contentId}`);
                const retryResult = await storage.updateCourseContent(request.contentId, {
                  metadata: { hasSummary: true },
                  summary: summary,
                  status: 'completed'
                });
                
                if (retryResult) {
                  console.log(`✅ Course content ${request.contentId} updated with simplified summary and status=completed`);
                } else {
                  console.error(`Failed to update course content ${request.contentId} even with simplified approach`);
                  
                  // Implement a third retry with timeout
                  console.log(`🔄 Final retry for content ${request.contentId} with timeout`);
                  try {
                    await new Promise((resolve) => setTimeout(resolve, 1000)); // Wait 1 second
                    const finalRetryResult = await storage.updateCourseContent(request.contentId, {
                      metadata: { 
                        summaryGeneratedAt: new Date().toISOString(),
                        hasSummary: true
                      },
                      summary: summary,
                      status: 'completed'
                    });
                    
                    if (finalRetryResult) {
                      console.log(`✅ Content ${request.contentId} updated on final retry with status=completed`);
                    } else {
                      console.error(`❌ All attempts to update content ${request.contentId} failed`);
                    }
                  } catch (finalError) {
                    console.error(`❌ Final retry also failed for content ${request.contentId}:`, finalError);
                  }
                }
              }
            } catch (updateError) {
              console.error(`❌ Error updating content ${request.contentId} with summary:`, updateError);
            }
          } else {
            console.warn(`Could not find course content ${request.contentId} to update summary`);
          }
        } else {
          console.warn(`No summary was generated for content ID ${request.contentId}`);
        }
      } catch (summaryError) {
        console.error('Error generating or saving summary:', summaryError);
        // Create a fallback summary if error occurs
        summary = "This document could not be automatically summarized. Please review the full content.";
        
        try {
          // Still try to save the error message in metadata, using direct lookup
          const currentContent = await storage.getCourseContentById(request.contentId);
          
          if (currentContent) {
            const updatedMetadata = {
              ...(currentContent.metadata || {}),
              summaryError: summaryError instanceof Error ? summaryError.message : 'Unknown error',
              summaryErrorTime: new Date().toISOString(),
              hasSummary: true  // We do have a fallback summary
            };
            
            try {
              const updateResult = await storage.updateCourseContent(request.contentId, {
                metadata: updatedMetadata,
                summary: summary, // Save the error fallback message in dedicated summary field
                status: 'error', // Set status to error when summarization fails
                error: summaryError instanceof Error ? summaryError.message : 'Unknown summarization error'
              });
              
              if (updateResult) {
                console.log(`⚠️ Course content ${request.contentId} updated with error summary and status=error`);
              } else {
                console.error(`Failed to update content ${request.contentId} with error summary metadata`);
                
                // Try again with simplified approach
                console.log(`Attempting simplified error update for content ${request.contentId}`);
                const retryResult = await storage.updateCourseContent(request.contentId, {
                  status: 'error',
                  error: 'Summarization failed',
                  summary: summary // Still store the fallback message in dedicated summary field
                });
                
                if (retryResult) {
                  console.log(`✅ Course content ${request.contentId} updated with status=error`);
                } else {
                  console.error(`Failed to update content ${request.contentId} even with simplified error status`);
                }
              }
            } catch (updateErr) {
              console.error(`❌ Exception updating content ${request.contentId} with error summary:`, updateErr);
            }
          }
        } catch (metadataUpdateError) {
          console.error('Failed to update content with error summary:', metadataUpdateError);
        }
      }

      // Create result object with metadata including summary status
      const result: ProcessingResult = {
        success,
        documentId: request.fileKey,
        vectorId: `${request.courseId}_${request.contentId}`,
        metadata: {
          processingTime: Date.now() - startTime,
          contentLength: content.length,
          embeddingDimensions: 1536, // Standard dimension for most embedding models
          hasSummary: !!summary,      // Now this is valid with our [key: string]: any
          summaryLength: summary ? summary.length : 0
        }
      };
      
      return result;

    } catch (error: any) {
      console.error('Error processing document:', error);
      return {
        success: false,
        error: error.message || 'Unknown error occurred during document processing'
      };
    }
  }

  async processDocumentBatch(requests: DocumentProcessingRequest[]): Promise<ProcessingResult[]> {
    console.log(`Processing batch of ${requests.length} documents`);

    const results = await Promise.all(
      requests.map(request => this.processDocument(request))
    );

    // Log batch processing summary
    const successful = results.filter(r => r.success).length;
    const failed = results.length - successful;
    console.log(`Batch processing complete:
      - Total: ${requests.length}
      - Successful: ${successful}
      - Failed: ${failed}
      - Success rate: ${((successful / requests.length) * 100).toFixed(2)}%`
    );

    return results;
  }

  // Helper method to validate metadata
  private validateMetadata(metadata: any): boolean {
    const requiredFields = ['mimeType', 'fileSize', 'uploadDate'];
    const hasRequiredFields = requiredFields.every(field => metadata[field] !== undefined);

    if (!hasRequiredFields) {
      console.warn('Missing required metadata fields:', 
        requiredFields.filter(field => metadata[field] === undefined)
      );
    }

    return hasRequiredFields;
  }
}

// Export singleton instance
export const documentProcessor = new DocumentProcessor();