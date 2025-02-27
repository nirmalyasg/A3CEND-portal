import { Router } from 'express';
import { UploadedFile } from 'express-fileupload';
import { uploadCourseContent, validateBucketAccess } from '../utils/s3';
import { storage } from '../storage';

const router = Router();

// Other routes remain unchanged...

router.post('/:courseId/content', async (req, res) => {
  try {
    const courseId = parseInt(req.params.courseId);
    const { title, description = '', category = '', isRequired = false } = req.body;

    console.log('[Upload] Starting content upload process:', {
      courseId,
      title,
      category,
      requestBody: req.body,
      hasFiles: !!req.files,
      fileKeys: req.files ? Object.keys(req.files) : []
    });

    if (!req.files || !req.files.document) {
      console.error('[Upload] No file received in request');
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const file = req.files.document as UploadedFile;
    console.log('[Upload] File details:', {
      filename: file.name,
      mimetype: file.mimetype,
      size: file.size,
      encoding: file.encoding,
      tempFilePath: file.tempFilePath,
      truncated: file.truncated,
      md5: file.md5,
      hasData: !!file.data,
      dataLength: file.data?.length
    });

    // Validate file
    if (file.truncated) {
      console.error('[Upload] File size exceeds limit:', file.size);
      return res.status(400).json({ error: 'File size exceeds limit' });
    }

    if (!file.data || file.data.length === 0) {
      console.error('[Upload] Empty file data received');
      return res.status(400).json({ error: 'Empty file received' });
    }

    // Get course for folder name generation
    console.log('[Upload] Fetching course details for:', courseId);
    const course = await storage.getCourse(courseId);
    if (!course) {
      console.error('[Upload] Course not found:', courseId);
      return res.status(404).json({ error: 'Course not found' });
    }

    // Generate course folder name
    const sanitizedTitle = course.title.toLowerCase().replace(/[^a-z0-9]/g, '-');
    const courseFolderName = `course_${courseId}_${sanitizedTitle}`;

    console.log('[Upload] Generated course folder name:', {
      original: course.title,
      sanitized: sanitizedTitle,
      folderName: courseFolderName
    });

    // Validate bucket access before upload
    console.log('[Upload] Validating bucket access...');
    const bucketAccess = await validateBucketAccess('a3cend-kb');
    console.log('[Upload] Bucket access validation result:', bucketAccess);

    if (!bucketAccess.success) {
      console.error('[Upload] Failed to validate bucket access:', bucketAccess.message);
      return res.status(500).json({ error: 'S3 bucket access validation failed' });
    }

    console.log('[Upload] Processing file upload:', {
      courseId,
      title,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.mimetype,
      courseFolderName
    });

    // Upload to S3
    const { fileKey, url } = await uploadCourseContent(
      file.data,
      file.name,
      file.mimetype,
      courseFolderName
    );

    console.log('[Upload] File uploaded successfully:', {
      fileKey,
      url,
      size: file.size
    });

    // Save content metadata to database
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
        mimeType: file.mimetype,
        uploadDate: new Date().toISOString()
      }
    });

    console.log('[Upload] Content metadata saved to database:', {
      contentId: content.id,
      fileKey,
      url
    });

    return res.json(content);
  } catch (error) {
    console.error('[Upload] Error handling content upload:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to upload content',
      details: error instanceof Error ? error.stack : undefined
    });
  }
});

export default router;