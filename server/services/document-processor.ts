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
      console.log(`Starting document processing for ${request.fileKey}`);

      // 1. Validate the course exists
      const course = await storage.getCourse(request.courseId);
      if (!course) {
        throw new Error(`Course ${request.courseId} not found`);
      }

      // 2. Extract content from S3
      console.log(`Extracting content from S3: ${request.fileKey}`);
      const content = await getFileContentFromS3(request.fileKey);
      if (!content) {
        throw new Error('Failed to extract content from S3');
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
        const MAX_CONTENT_SIZE = 500000; // 500KB max to avoid memory issues
        
        if (typeof content === 'string') {
          textContent = content.length > MAX_CONTENT_SIZE 
            ? content.substring(0, MAX_CONTENT_SIZE) + "... [content truncated for processing]" 
            : content;
        } else if (Buffer.isBuffer(content)) {
          // Extra safeguard for buffer size
          const safeBuffer = content.length > MAX_CONTENT_SIZE 
            ? content.slice(0, MAX_CONTENT_SIZE) 
            : content;
          textContent = safeBuffer.toString('utf-8');
          
          if (content.length > MAX_CONTENT_SIZE) {
            textContent += "... [content truncated for processing]";
          }
        } else {
          console.warn(`Unexpected content type: ${typeof content}. Attempting to convert to string.`);
          textContent = String(content);
        }
        
        console.log(`Prepared text content for summarization: ${textContent.length} characters`);
        
        // Track start time for performance monitoring
        const summaryStartTime = Date.now(); 
        
        // Call OpenAI for summarization with a timeout
        summary = await Promise.race([
          summarizeCourseContent(textContent),
          new Promise<string>((_, reject) => 
            setTimeout(() => reject(new Error('Summary generation timed out')), 60000) // 60 second timeout
          )
        ]);
        
        console.log(`Summary generated successfully in ${Date.now() - summaryStartTime}ms - length: ${summary?.length || 0} characters`);
        
        // 5. Update the course content metadata with the summary
        if (summary) {
          console.log(`Updating course content ${request.contentId} with summary`);
          
          // Get the current content to preserve existing metadata
          const contentItems = await storage.getCourseContent(request.courseId);
          const currentContent = contentItems.find(item => item.id === request.contentId);
          
          if (currentContent) {
            // Create updated metadata object with the summary
            const updatedMetadata = {
              ...(currentContent.metadata || {}),
              summary: summary,
              summaryGeneratedAt: new Date().toISOString(),
              textProcessed: textContent.length
            };
            
            // Update the content in the database with better error handling
            try {
              const updateResult = await storage.updateCourseContent(request.contentId, {
                metadata: updatedMetadata
              });
              
              if (updateResult) {
                console.log(`✅ Course content ${request.contentId} updated with summary`);
              } else {
                console.error(`Failed to update course content ${request.contentId} with summary - null result returned`);
                
                // Try again with a simplified operation
                console.log(`Attempting simplified metadata update for content ${request.contentId}`);
                const retryResult = await storage.updateCourseContent(request.contentId, {
                  metadata: { summary }
                });
                
                if (retryResult) {
                  console.log(`✅ Course content ${request.contentId} updated with simplified summary`);
                } else {
                  console.error(`Failed to update course content ${request.contentId} even with simplified approach`);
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
          // Still try to save the error message in metadata
          const contentItems = await storage.getCourseContent(request.courseId);
          const currentContent = contentItems.find(item => item.id === request.contentId);
          
          if (currentContent) {
            const updatedMetadata = {
              ...(currentContent.metadata || {}),
              summary,
              summaryError: summaryError instanceof Error ? summaryError.message : 'Unknown error',
              summaryErrorTime: new Date().toISOString()
            };
            
            try {
              const updateResult = await storage.updateCourseContent(request.contentId, {
                metadata: updatedMetadata
              });
              
              if (updateResult) {
                console.log(`⚠️ Course content ${request.contentId} updated with error summary`);
              } else {
                console.error(`Failed to update content ${request.contentId} with error summary metadata`);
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