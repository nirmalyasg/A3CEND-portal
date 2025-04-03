import { storage } from '../storage';

// Types for document processing
export interface DocumentProcessingRequest {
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

export interface ProcessingResult {
  success: boolean;
  error?: string;
  documentId?: string;
  metadata?: {
    processingTime: number;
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
      
      // Mark the content as completed - no AI processing needed
      await storage.updateCourseContent(request.contentId, {
        status: 'completed',
        error: null // Clear any previous errors
      });
      
      // Calculate processing duration
      const processingDuration = Date.now() - startTime;
      console.log(`✅ Document processing completed in ${processingDuration}ms (direct upload - no processing)`);
      
      // Prepare result
      return {
        success: true,
        documentId: request.contentId.toString(),
        metadata: {
          processingTime: processingDuration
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
}