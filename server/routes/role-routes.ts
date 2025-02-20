import express from 'express';
import { analyzeJobDescription } from '../services/openai-service';
import { uploadFileToS3, getFileContentFromS3, testBucketPath, testFolderCreation, testS3Connection, testUpload } from '../utils/s3';
import fileUpload from 'express-fileupload';
import { db } from '../db';
import { eq } from 'drizzle-orm';
import { roles, departments } from '@shared/schema';
import { requireAuth, requireAdmin } from '../middleware/auth';

const router = express.Router();

// Middleware to handle file uploads
router.use(fileUpload({
  createParentPath: true,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  useTempFiles: true,
  tempFileDir: '/tmp/',
  debug: true
}));

// Upload JD document
router.post('/upload-jd', requireAuth, requireAdmin, async (req, res) => {
  try {
    console.log('Starting file upload process...');
    console.log('Request files:', req.files);
    console.log('Request body:', req.body);

    if (!req.files || !req.files.jdFile) {
      console.error('No file uploaded');
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    const file = req.files.jdFile as fileUpload.UploadedFile;
    console.log('File received:', {
      name: file.name,
      size: file.size,
      mimetype: file.mimetype
    });

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        error: 'File size must be less than 5MB'
      });
    }

    // Validate file type
    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
    if (!allowedTypes.includes(file.mimetype)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid file type. Please upload a PDF, DOC, DOCX, or TXT file'
      });
    }

    const username = req.user?.username || 'anonymous';
    let s3Response;

    try {
      // Upload to S3
      console.log('Attempting S3 upload...');
      s3Response = await uploadFileToS3(
        file.data,
        file.name,
        file.mimetype,
        username,
        req.user?.id || 0,
        file.name,
        'job-descriptions'
      );
      console.log('S3 upload successful:', s3Response);
    } catch (uploadError) {
      console.error('S3 upload error:', uploadError);
      return res.status(500).json({
        success: false,
        error: uploadError instanceof Error ? uploadError.message : 'Failed to upload file to S3'
      });
    }

    if (!s3Response?.fileKey) {
      return res.status(500).json({
        success: false,
        error: 'Failed to get file key from S3'
      });
    }

    try {
      // Get file content for analysis
      console.log('Retrieving file content from S3...');
      const fileContent = await getFileContentFromS3(s3Response.fileKey);
      console.log('File content retrieved successfully');

      // Analyze the content
      console.log('Starting job description analysis...');
      const analysis = await analyzeJobDescription(fileContent);
      console.log('Job description analysis completed');

      return res.json({
        success: true,
        fileKey: s3Response.fileKey,
        url: s3Response.url,
        analysis
      });
    } catch (analysisError) {
      // Even if analysis fails, we've successfully uploaded the file
      console.error('Error during content analysis:', analysisError);
      return res.json({
        success: true,
        fileKey: s3Response.fileKey,
        url: s3Response.url,
        error: 'File uploaded successfully, but analysis failed'
      });
    }
  } catch (error) {
    console.error('Error uploading JD:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to upload JD'
    });
  }
});

router.post('/roles/analyze-job-description', requireAuth, requireAdmin, async (req, res) => {
  // Set timeout to 2 minutes
  req.setTimeout(120000);

  try {
    const { jobDescription } = req.body;

    if (!jobDescription || typeof jobDescription !== 'string' || jobDescription.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Valid job description is required'
      });
    }

    // Handle request aborted
    req.on('close', () => {
      console.log('Request closed by client');
    });

    console.log('Starting job description analysis...');
    const analysis = await analyzeJobDescription(jobDescription);

    console.log('Analysis result:', analysis);
    return res.json({
      success: true,
      data: analysis
    });
  } catch (error) {
    console.error('Error analyzing job description:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to analyze job description'
    });
  }
});

router.post('/roles/project', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, description, departmentId, skills } = req.body;

    if (!name || !description || !departmentId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    // Verify department exists
    const department = await db.query.departments.findFirst({
      where: eq(departments.id, departmentId)
    });

    if (!department) {
      return res.status(404).json({
        success: false,
        error: 'Department not found'
      });
    }

    const [newRole] = await db.insert(roles).values({
      name,
      description,
      departmentId,
      isProjectRole: true
    }).returning();

    // TODO: Add skills to skill framework in a separate transaction
    if (skills && Array.isArray(skills)) {
      console.log('Skills to be added:', skills);
      // Skills will be handled by skill framework endpoint
    }

    return res.json({
      success: true,
      data: newRole
    });
  } catch (error) {
    console.error('Error creating project role:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create project role'
    });
  }
});

router.get('/test-s3-access', requireAuth, requireAdmin, async (req, res) => {
  try {
    console.log('Testing S3 access...');

    // Test basic connection first
    const connectionTest = await testS3Connection();
    console.log('Connection test result:', connectionTest);

    if (!connectionTest.success) {
      return res.status(500).json({
        success: false,
        error: 'Failed to connect to S3',
        details: connectionTest
      });
    }

    // Test content folder access
    const pathTest = await testBucketPath('content');
    console.log('Content path test result:', pathTest);

    // Test upload capability
    const uploadTest = await testUpload();
    console.log('Upload test result:', uploadTest);

    return res.json({
      success: true,
      connection: connectionTest,
      pathTest,
      uploadTest
    });

  } catch (error) {
    console.error('Error testing S3 access:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to test S3 access'
    });
  }
});


router.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error in role routes:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    details: err instanceof Error ? err.message : 'Unknown error'
  });
});

export default router;