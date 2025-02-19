import express from 'express';
import { analyzeJobDescription } from '../services/openai-service';
import { uploadFileToS3, getFileContentFromS3, testBucketPath, testFolderCreation } from '../utils/s3';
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
  useTempFiles: false, // Keep files in memory
  debug: true, // Enable debug logs
  abortOnLimit: true
}));

// Middleware to ensure JSON responses
router.use((req, res, next) => {
  res.setHeader('Content-Type', 'application/json');
  next();
});

// Upload JD document
router.post('/roles/upload-jd', requireAuth, requireAdmin, async (req, res) => {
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
      mimetype: file.mimetype,
      encoding: file.encoding,
      tempFilePath: file.tempFilePath
    });

    if (!file.data) {
      throw new Error('File data is missing');
    }

    const username = req.user?.username || 'anonymous';

    // Upload to S3 with proper folder structure
    console.log('Attempting S3 upload...');
    const s3Response = await uploadFileToS3(
      file.data,
      file.name,
      file.mimetype,
      username,
      req.user?.id || 0,
      file.name,
      'job-descriptions'
    );
    console.log('S3 upload successful:', s3Response);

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

// Update the test endpoint
router.get('/roles/test-s3-access', requireAuth, requireAdmin, async (req, res) => {
  try {
    console.log('Testing S3 access for content folder...');

    // Test the specific content path
    const pathTest = await testBucketPath('content');
    console.log('Content path test result:', pathTest);

    // If content path exists, test folder creation
    if (pathTest.success) {
      const folderTest = await testFolderCreation();
      console.log('Folder creation test result:', folderTest);

      return res.json({
        success: true,
        pathTest,
        folderTest
      });
    }

    return res.json({
      success: false,
      error: 'Could not access content folder',
      pathTest
    });

  } catch (error) {
    console.error('Error testing S3 access:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to test S3 access'
    });
  }
});

// Error handling middleware
router.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error in role routes:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    details: err instanceof Error ? err.message : 'Unknown error'
  });
});

export default router;