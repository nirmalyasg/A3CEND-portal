import { Router } from 'express';
import { UploadedFile } from 'express-fileupload';
import { uploadCourseContent } from '../utils/s3';
import { storage } from '../storage';

const router = Router();

router.post('/:courseId/content', async (req, res) => {
  const startTime = Date.now();
  try {
    const courseId = parseInt(req.params.courseId);
    const { title, description = '', category = '', isRequired = false } = req.body;

    console.log('[Route] Starting content upload:', {
      courseId,
      title,
      hasFiles: !!req.files,
      requestTime: new Date().toISOString()
    });

    // Validate request
    if (!req.files || !req.files.document) {
      console.error('[Route] No file uploaded');
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const file = req.files.document as UploadedFile;

    // Log file details
    console.log('[Route] Processing file:', {
      name: file.name,
      type: file.mimetype,
      size: file.size,
      md5: file.md5
    });

    // File validation
    if (!file.data || file.data.length === 0) {
      console.error('[Route] Empty file received');
      return res.status(400).json({ error: 'Empty file received' });
    }

    // Get course
    const course = await storage.getCourse(courseId);
    if (!course) {
      console.error('[Route] Course not found:', courseId);
      return res.status(404).json({ error: 'Course not found' });
    }

    // Generate folder name
    const sanitizedTitle = course.title.toLowerCase().replace(/[^a-z0-9]/g, '-');
    const courseFolderName = `course_${courseId}_${sanitizedTitle}`;

    try {
      console.log('[Route] Attempting S3 upload:', {
        courseFolderName,
        fileSize: file.size,
        fileType: file.mimetype
      });

      // Upload to S3
      const { fileKey, url } = await uploadCourseContent(
        file.data,
        file.name,
        file.mimetype,
        courseFolderName
      );

      console.log('[Route] S3 upload successful:', {
        fileKey,
        duration: Date.now() - startTime
      });

      // Save to database
      const content = await storage.createCourseContent({
        courseId,
        title,
        description,
        category,
        contentType: file.mimetype.split('/')[0],
        fileKey,
        url,
        isRequired: isRequired === 'true',
        metadata: {
          fileSize: file.size,
          mimeType: file.mimetype
        }
      });

      console.log('[Route] Content saved to database:', {
        contentId: content.id,
        totalDuration: Date.now() - startTime
      });

      return res.json(content);
    } catch (uploadError) {
      console.error('[Route] Upload failed:', {
        error: uploadError instanceof Error ? uploadError.message : 'Unknown error',
        duration: Date.now() - startTime
      });
      return res.status(500).json({
        error: 'Failed to upload file',
        details: uploadError instanceof Error ? uploadError.message : 'Unknown error'
      });
    }
  } catch (error) {
    console.error('[Route] Request failed:', {
      error: error instanceof Error ? error.message : 'Unknown error',
      duration: Date.now() - startTime
    });
    return res.status(500).json({
      error: 'Failed to process request',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;