import { Router } from 'express';
import { UploadedFile } from 'express-fileupload';
import { uploadCourseContent } from '../utils/s3';
import { storage } from '../storage';

const router = Router();

// Other routes remain unchanged...

router.post('/:courseId/content', async (req, res) => {
  try {
    const courseId = parseInt(req.params.courseId);
    const { title, description = '', category = '', isRequired = false } = req.body;

    if (!req.files || !req.files.document) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const file = req.files.document as UploadedFile;
    console.log('Received file upload request:', {
      filename: file.name,
      mimetype: file.mimetype,
      size: file.size,
      tempFilePath: file.tempFilePath,
      truncated: file.truncated
    });

    // Validate file
    if (file.truncated) {
      return res.status(400).json({ error: 'File size exceeds limit' });
    }

    if (!file.data || file.data.length === 0) {
      return res.status(400).json({ error: 'Empty file received' });
    }

    // Get course for folder name generation
    const course = await storage.getCourse(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    // Generate course folder name
    const sanitizedTitle = course.title.toLowerCase().replace(/[^a-z0-9]/g, '-');
    const courseFolderName = `course_${courseId}_${sanitizedTitle}`;

    console.log('Processing file upload:', {
      courseId,
      title,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.mimetype
    });

    // Upload to S3
    const { fileKey, url } = await uploadCourseContent(
      file.data,
      file.name,
      file.mimetype,
      courseFolderName
    );

    // Save content metadata to database
    const content = await storage.createCourseContent({
      courseId,
      title,
      description,
      category,
      contentType: file.mimetype.split('/')[0],
      fileKey,
      url,
      isRequired: isRequired === 'true'
    });

    console.log('Content upload completed:', {
      contentId: content.id,
      fileKey,
      url
    });

    return res.json(content);
  } catch (error) {
    console.error('Error handling content upload:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to upload content'
    });
  }
});

export default router;
