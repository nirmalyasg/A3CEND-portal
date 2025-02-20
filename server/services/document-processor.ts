import { getFileContentFromS3 } from '../utils/s3';
import { generateEmbeddings } from '../utils/bedrock';
import { processCourseContent } from '../utils/pinecone';
import { storage } from '../storage';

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

      return {
        success,
        documentId: request.fileKey,
        vectorId: `${request.courseId}_${request.contentId}`,
        metadata: {
          processingTime: Date.now() - startTime,
          contentLength: content.length,
          embeddingDimensions: 1536 // Standard dimension for most embedding models
        }
      };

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