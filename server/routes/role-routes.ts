import express from 'express';
import { analyzeJobDescription } from '../services/openai-service';
import { uploadFileToS3, getFileContentFromS3 } from '../utils/s3';
import fileUpload from 'express-fileupload';
import { db } from '../db';
import { eq } from 'drizzle-orm';
import { roles, departments } from '@shared/schema';
import { requireAuth, requireAdmin } from '../middleware/auth';

const router = express.Router();

// Middleware to ensure JSON responses
router.use((req, res, next) => {
  res.setHeader('Content-Type', 'application/json');
  next();
});

// Upload JD document
router.post('/roles/upload-jd', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!req.files || !req.files.jdFile) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    const file = req.files.jdFile as fileUpload.UploadedFile;
    const username = req.user?.username || 'anonymous';

    // Upload to S3 with proper folder structure
    const { fileKey, fileUrl } = await uploadFileToS3(
      file.data,
      file.name,
      file.mimetype,
      username,
      req.user?.id || 0,
      file.name,
      'job-descriptions'
    );

    // Get file content for analysis
    const fileContent = await getFileContentFromS3(fileKey);

    // Analyze the content
    const analysis = await analyzeJobDescription(fileContent);

    return res.json({
      success: true,
      fileKey,
      fileUrl,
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