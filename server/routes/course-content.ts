import { Express, Request, Response } from 'express';
import { uploadCourseDocument, generateSignedUrl } from '../utils/course-content-uploader';
import { processDocument } from '../utils/document-processor';
import { summarizeDocument } from '../utils/document-summarizer';
import { storage } from '../storage';
import fs from 'fs';
import { fileUploadMiddleware, largeFileUploadMiddleware } from '../index';

/**
 * Register course content routes
 */
export function registerCourseContentRoutes(app: Express) {
  
  // Generic content file upload endpoint (for creating new content with files)
  // Uses larger file limit (500 MB) for video uploads
  app.post('/api/content/upload', largeFileUploadMiddleware, async (req: Request, res: Response) => {
    try {
      // Check authentication
      if (!req.isAuthenticated()) {
        return res.status(401).json({
          success: false,
          message: 'Not authenticated'
        });
      }
      
      // Check if user is admin
      const user = req.user as any;
      if (!user?.isAdmin) {
        return res.status(403).json({
          success: false,
          message: 'Only admins can upload content'
        });
      }
      
      // Ensure this is a multipart form with files
      if (!req.files || Object.keys(req.files).length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No files were uploaded'
        });
      }
      
      // Get file from request
      const uploadedFile = req.files.file as any;
      if (!uploadedFile) {
        return res.status(400).json({
          success: false,
          message: 'No file found in the request'
        });
      }
      
      const { fileType, title } = req.body;
      const fileName = uploadedFile.name;
      const fileMimeType = uploadedFile.mimetype;
      const filePath = uploadedFile.tempFilePath;
      
      // Check for transcript file (optional, for video uploads)
      const transcriptFile = req.files.transcript as any;
      
      console.log('📤 Content upload request:', {
        fileType,
        title,
        fileName,
        fileMimeType,
        fileSize: uploadedFile.size,
        hasTranscript: !!transcriptFile
      });
      
      // Read file buffer from temp path
      const fileBuffer = await fs.promises.readFile(filePath);
      if (!fileBuffer || fileBuffer.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Empty file buffer'
        });
      }
      
      // Use a generic folder for content uploads
      const folderName = title ? 
        title.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') : 
        'content';
      
      // Upload main file to S3
      const { fileKey, url, wasExisting } = await uploadCourseDocument(
        fileBuffer,
        fileName,
        fileMimeType,
        folderName
      );
      
      console.log(`✅ Content upload successful:`, {
        fileKey,
        urlGenerated: !!url,
        wasExisting,
        fileType
      });
      
      // Process transcript if provided (for video uploads)
      let transcriptText: string | null = null;
      let transcriptFileKey: string | null = null;
      
      if (transcriptFile) {
        try {
          const transcriptPath = transcriptFile.tempFilePath;
          const transcriptBuffer = await fs.promises.readFile(transcriptPath);
          
          // Upload transcript to S3
          const transcriptUploadResult = await uploadCourseDocument(
            transcriptBuffer,
            transcriptFile.name,
            transcriptFile.mimetype,
            `${folderName}/transcripts`
          );
          transcriptFileKey = transcriptUploadResult.fileKey;
          
          // Read transcript text for summarization
          // Handle different transcript formats (txt, srt, vtt, doc, pdf)
          const transcriptMime = transcriptFile.mimetype;
          if (transcriptMime === 'text/plain' || transcriptFile.name.endsWith('.txt') || transcriptFile.name.endsWith('.srt') || transcriptFile.name.endsWith('.vtt')) {
            transcriptText = transcriptBuffer.toString('utf-8');
            // Clean up SRT/VTT formatting if needed
            if (transcriptFile.name.endsWith('.srt') || transcriptFile.name.endsWith('.vtt')) {
              // Remove timestamps and formatting, keep just the text
              transcriptText = transcriptText
                .replace(/^\d+$/gm, '') // Remove line numbers
                .replace(/\d{2}:\d{2}:\d{2}[,\.]\d{3}\s*-->\s*\d{2}:\d{2}:\d{2}[,\.]\d{3}/g, '') // Remove timestamps
                .replace(/WEBVTT/g, '') // Remove VTT header
                .replace(/<[^>]*>/g, '') // Remove HTML tags
                .replace(/\n{2,}/g, '\n') // Clean up multiple newlines
                .trim();
            }
          } else if (transcriptMime === 'application/pdf' || transcriptFile.name.endsWith('.pdf')) {
            // Use document processor for PDFs
            const { extractedText } = await processDocument(transcriptBuffer, 'application/pdf', 'transcript.pdf');
            transcriptText = extractedText;
          } else if (transcriptMime.includes('word') || transcriptFile.name.endsWith('.doc') || transcriptFile.name.endsWith('.docx')) {
            // Use document processor for Word docs
            const { extractedText } = await processDocument(transcriptBuffer, transcriptMime, transcriptFile.name);
            transcriptText = extractedText;
          }
          
          console.log(`📝 Transcript processed: ${transcriptText?.length || 0} characters`);
          
          // Clean up transcript temp file
          try {
            await fs.promises.unlink(transcriptPath);
          } catch (e) {
            console.warn('Failed to clean up transcript temp file:', e);
          }
        } catch (transcriptError) {
          console.error('Error processing transcript:', transcriptError);
          // Continue without transcript - don't fail the whole upload
        }
      }
      
      // Generate summary from transcript if available
      let transcriptSummary: string | null = null;
      if (transcriptText && transcriptText.length > 50) {
        try {
          console.log(`🧠 Generating summary from transcript (${transcriptText.length} characters)...`);
          transcriptSummary = await summarizeDocument(transcriptText);
          console.log(`✅ Summary generated: ${transcriptSummary?.length || 0} characters`);
        } catch (summaryError) {
          console.error('Error generating summary from transcript:', summaryError);
          // Continue without summary - don't fail the upload
        }
      }
      
      // Clean up main temp file
      try {
        await fs.promises.unlink(filePath);
      } catch (e) {
        console.warn('Failed to clean up temp file:', e);
      }
      
      return res.status(200).json({
        success: true,
        data: {
          url,
          fileKey,
          fileName,
          fileType,
          wasExisting,
          transcriptText,
          transcriptFileKey,
          transcriptSummary
        },
        message: 'File uploaded successfully'
      });
      
    } catch (error) {
      console.error('Content upload error:', error);
      return res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to upload content'
      });
    }
  });
  
  // Upload course content
  app.post('/api/courses/:courseId/content', fileUploadMiddleware, async (req: Request, res: Response) => {
    try {
      // Check authentication
      if (!req.isAuthenticated()) {
        return res.status(401).json({
          success: false,
          message: 'Not authenticated'
        });
      }
      
      // Get courseId from params
      const courseId = parseInt(req.params.courseId);
      if (isNaN(courseId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid course ID'
        });
      }
      
      // Get course details to validate existence and get course title
      const course = await storage.getCourse(courseId);
      if (!course) {
        return res.status(404).json({
          success: false,
          message: 'Course not found'
        });
      }
      
      // Validate common request body fields
      const { category, title, description, isRequired, contentType } = req.body;
      if (!category || !title) {
        return res.status(400).json({
          success: false,
          message: 'Category and title are required'
        });
      }
      
      console.log('📊 Content upload request:', {
        courseId,
        courseTitle: course.title,
        contentType,
        category,
        title,
        description
      });
      
      // Determine if this is a file upload or video link
      if (contentType === 'video') {
        // Handle video link content type
        const { videoUrl, summary } = req.body;
        
        if (!videoUrl) {
          return res.status(400).json({
            success: false,
            message: 'Video URL is required for video content type'
          });
        }
        
        // Create course content record in database for video link
        const contentData = {
          courseId,
          title,
          description: description || '',
          contentType: 'video',
          category,
          url: videoUrl,
          fileKey: null,
          isRequired: isRequired === 'true',
          status: 'completed', // Video links are already complete - no processing needed
          summary: summary || null,
          error: null,
          metadata: {
            videoUrl: videoUrl,
            uploadedAt: new Date().toISOString(),
            uploadedBy: req.user ? (req.user as any).id : null
          }
        };
        
        // Store in database
        const content = await storage.createCourseContent(contentData);
        
        if (!content) {
          return res.status(500).json({
            success: false,
            message: 'Failed to store video content record in database'
          });
        }
        
        console.log(`✅ Created video content record with ID ${content.id}`);
        
        // Return success response
        return res.status(200).json({
          success: true,
          data: content,
          message: 'Video link added successfully'
        });
      } 
      else {
        // Handle file upload content type (original functionality)
        
        // Ensure this is a multipart form with files
        if (!req.files || Object.keys(req.files).length === 0) {
          return res.status(400).json({
            success: false,
            message: 'No files were uploaded'
          });
        }
        
        // Get file from request
        const uploadedFile = req.files.file as any;
        if (!uploadedFile) {
          return res.status(400).json({
            success: false,
            message: 'No file found in the request'
          });
        }
        
        // Get file details
        const fileName = uploadedFile.name;
        const fileMimeType = uploadedFile.mimetype;
        const filePath = uploadedFile.tempFilePath;
        
        console.log('📊 File upload details:', {
          fileName,
          fileMimeType,
          fileSize: uploadedFile.size
        });
        
        // Read file buffer from temp path
        const fileBuffer = await fs.promises.readFile(filePath);
        if (!fileBuffer || fileBuffer.length === 0) {
          return res.status(400).json({
            success: false,
            message: 'Empty file buffer'
          });
        }
        
        // Upload file to S3 in the correct folder structure
        const { fileKey, url, wasExisting } = await uploadCourseDocument(
          fileBuffer,
          fileName,
          fileMimeType,
          course.title
        );
        
        console.log(`🔄 Document upload result:`, {
          fileKey,
          urlGenerated: !!url,
          wasExisting
        });
        
        // Detect content type from MIME type
        let detectedContentType = 'document';
        if (fileMimeType.startsWith('video/')) {
          detectedContentType = 'video';
        } else if (fileMimeType.startsWith('audio/')) {
          detectedContentType = 'audio';
        } else if (fileMimeType.startsWith('image/')) {
          detectedContentType = 'image';
        } else if (fileMimeType === 'application/pdf') {
          detectedContentType = 'pdf';
        } else if (fileMimeType.includes('spreadsheet') || fileMimeType.includes('excel') || fileName.endsWith('.xlsx') || fileName.endsWith('.xls') || fileName.endsWith('.csv')) {
          detectedContentType = 'spreadsheet';
        } else if (fileMimeType.includes('presentation') || fileMimeType.includes('powerpoint') || fileName.endsWith('.pptx') || fileName.endsWith('.ppt')) {
          detectedContentType = 'presentation';
        }
        
        console.log(`📝 Detected content type: ${detectedContentType} (MIME: ${fileMimeType})`);
        
        // Create course content record in database
        const contentData = {
          courseId,
          title,
          description: description || '',
          contentType: detectedContentType,
          category,
          fileKey,
          url,
          isRequired: isRequired === 'true',
          status: detectedContentType === 'video' ? 'completed' : 'pending',
          summary: null,
          error: null,
          metadata: {
            fileSize: uploadedFile.size,
            mimeType: fileMimeType,
            fileName: fileName,
            uploadedAt: new Date().toISOString(),
            wasExisting,
            uploadedBy: req.user ? (req.user as any).id : null
          }
        };
        
        // Store in database
        const content = await storage.createCourseContent(contentData);
        
        if (!content) {
          return res.status(500).json({
            success: false,
            message: 'Failed to store content record in database'
          });
        }
        
        console.log(`✅ Created content record with ID ${content.id}`);
        
        // Return success response immediately (summary generation will be triggered manually)
        return res.status(200).json({
          success: true,
          data: content,
          message: wasExisting 
            ? 'Document already existed and linked to course' 
            : 'Document uploaded successfully'
        });
      }
      
    } catch (error) {
      console.error('Error uploading course content:', error);
      return res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  });
  
  // Get course content listing
  app.get('/api/courses/:courseId/content', async (req: Request, res: Response) => {
    try {
      const courseId = parseInt(req.params.courseId);
      if (isNaN(courseId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid course ID'
        });
      }
      
      // Get course content
      const content = await storage.getCourseContent(courseId);
      
      // For each content item with a fileKey, generate a fresh signed URL
      // This ensures URLs don't expire while users are viewing content
      const contentWithUrls = await Promise.all(
        content.map(async (item) => {
          if (item.fileKey) {
            try {
              // Generate a fresh non-expiring URL for this content
              const contentType = item.metadata?.mimeType || 'application/octet-stream';
              const freshUrl = await generateSignedUrl(item.fileKey, contentType);
              console.log(`Generated fresh non-expiring URL for content ID ${item.id}, fileKey: ${item.fileKey}`);
              
              return {
                ...item,
                url: freshUrl // Use the fresh URL instead of the stored one
              };
            } catch (urlError) {
              console.error(`Error generating fresh URL for content ID ${item.id}:`, urlError);
              // Fall back to the existing URL if there's an error
              return item;
            }
          }
          return item;
        })
      );
      
      return res.status(200).json({
        success: true,
        data: contentWithUrls
      });
      
    } catch (error) {
      console.error('Error getting course content:', error);
      return res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  });
  
  // Generate summary for existing content
  app.post('/api/courses/:courseId/content/:contentId/summarize', async (req: Request, res: Response) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({
          success: false,
          message: 'Not authenticated'
        });
      }
      
      const courseId = parseInt(req.params.courseId);
      const contentId = parseInt(req.params.contentId);
      
      if (isNaN(courseId) || isNaN(contentId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid course or content ID'
        });
      }
      
      // Check content exists and belongs to the course
      const content = await storage.getCourseContentById(contentId);
      if (!content) {
        return res.status(404).json({
          success: false,
          message: 'Content not found'
        });
      }
      
      if (content.courseId !== courseId) {
        return res.status(400).json({
          success: false,
          message: 'Content does not belong to the specified course'
        });
      }
      
      if (!content.fileKey) {
        return res.status(400).json({
          success: false,
          message: 'Content has no associated file'
        });
      }
      
      // Update status to processing
      await storage.updateCourseContent(contentId, {
        status: 'processing',
        error: null
      });
      
      // Return response immediately while processing continues in background
      res.status(202).json({
        success: true,
        message: 'Summary generation started',
        contentId
      });
      
      // Process document in the background
      setTimeout(async () => {
        try {
          console.log(`🔄 Background: Processing document ${contentId}`);
          const result = await processDocument(contentId);
          
          if (result.success) {
            console.log(`✅ Background: Document ${contentId} processed successfully`);
          } else {
            console.error(`❌ Background: Document ${contentId} processing failed:`, result.error);
          }
        } catch (error) {
          console.error(`❌ Background: Error processing document ${contentId}:`, error);
        }
      }, 100);
      
    } catch (error) {
      console.error('Error generating summary:', error);
      return res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  });
  
  // Delete course content
  app.delete('/api/courses/:courseId/content/:contentId', async (req: Request, res: Response) => {
    try {
      // Check authentication
      if (!req.isAuthenticated()) {
        return res.status(401).json({
          success: false,
          message: 'Not authenticated'
        });
      }
      
      // Check admin permissions
      if (!req.user?.isAdmin) {
        return res.status(403).json({
          success: false,
          message: 'Administrator access required to delete course content'
        });
      }
      
      const courseId = parseInt(req.params.courseId);
      const contentId = parseInt(req.params.contentId);
      
      if (isNaN(courseId) || isNaN(contentId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid course or content ID'
        });
      }
      
      // First, check if the content exists
      const existingContent = await storage.getCourseContentById(contentId);
      
      if (!existingContent) {
        return res.status(404).json({
          success: false,
          message: 'Course content not found'
        });
      }
      
      // Check if content belongs to the specified course
      if (existingContent.courseId !== courseId) {
        return res.status(400).json({
          success: false,
          message: 'Content does not belong to the specified course'
        });
      }
      
      // Delete the content
      await storage.deleteCourseContent(contentId);
      
      return res.status(200).json({
        success: true,
        message: `Course content "${existingContent.title}" has been successfully deleted`
      });
      
    } catch (error) {
      console.error('Error deleting course content:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to delete course content',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Download content file
  app.get('/api/content/:contentId/download', async (req: Request, res: Response) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({
          success: false,
          message: 'Not authenticated'
        });
      }
      
      const contentId = parseInt(req.params.contentId);
      
      if (isNaN(contentId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid content ID'
        });
      }
      
      // Get content details
      const content = await storage.getCourseContentById(contentId);
      if (!content) {
        return res.status(404).json({
          success: false,
          message: 'Content not found'
        });
      }
      
      if (!content.fileKey) {
        return res.status(400).json({
          success: false,
          message: 'Content has no associated file'
        });
      }
      
      try {
        // Generate a non-expiring URL for the file
        const contentType = content.metadata?.mimeType || 'application/octet-stream';
        const url = await generateSignedUrl(content.fileKey, contentType);
        console.log(`Generated non-expiring download URL for content ID ${contentId}, fileKey: ${content.fileKey}`);
        
        // Redirect to the non-expiring URL
        return res.redirect(url);
      } catch (error) {
        console.error(`Error generating signed URL for content ${contentId}:`, error);
        return res.status(500).json({
          success: false,
          message: 'Failed to generate access URL for this content'
        });
      }
    } catch (error) {
      console.error('Error downloading content file:', error);
      return res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  });
}