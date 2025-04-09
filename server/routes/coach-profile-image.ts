import { Router, Request, Response } from 'express';
import { db } from '../db';
import { coaches } from '@shared/schema';
import { eq } from 'drizzle-orm';
import { requireAuth } from '../middleware/auth';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { uploadFileToS3 } from '../utils/s3';

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, '/tmp/'); // Save files to the temp directory
  },
  filename: function (req, file, cb) {
    // Create a unique name to avoid overwriting files
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

// File filter to only allow image files
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Accept only image files
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'));
  }
};

// Create the multer instance with the configuration
const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

export const coachProfileRouter = Router();

// Test endpoint without multer
coachProfileRouter.post('/test-upload', upload.single('file'), (req, res) => {
  try {
    console.log('TEST UPLOAD REQUEST RECEIVED');
    console.log('Headers:', req.headers);
    console.log('Body:', req.body);
    console.log('File:', req.file);
    
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }
    
    return res.json({
      success: true,
      message: 'File received',
      file: {
        filename: req.file.filename,
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        path: req.file.path
      }
    });
  } catch (error) {
    console.error('Error in test upload:', error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Error in test upload'
    });
  }
});

// Upload coach profile image
coachProfileRouter.post('/:id/upload-profile-image', 
  requireAuth, 
  upload.single('file'), // Use multer with the 'file' field name
  async (req: Request, res: Response) => {
    try {
      const coachId = parseInt(req.params.id);
      if (isNaN(coachId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid coach ID'
        });
      }
      
      // Check if a file was uploaded
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded'
        });
      }

      // Verify the coach exists
      const existingCoach = await db.select().from(coaches).where(eq(coaches.id, coachId)).limit(1);
      if (existingCoach.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Coach not found'
        });
      }
      
      try {
        // Read the file from the temp location
        const fileBuffer = fs.readFileSync(req.file.path);
        const fileName = req.file.originalname;
        
        // Upload to S3
        console.log(`Uploading profile image for coach ${coachId}:`, fileName, 'size:', fileBuffer.length);
        const fileKey = `coach-profiles/${coachId}/${Date.now()}-${fileName}`;
        
        const uploadResult = await uploadFileToS3(
          fileBuffer,
          fileKey,
          req.file.mimetype,
          true
        );
        
        // Delete the temp file
        fs.unlinkSync(req.file.path);
        
        // Update coach profile in database
        if (uploadResult && uploadResult.url) {
          await db
            .update(coaches)
            .set({ profileImage: uploadResult.url })
            .where(eq(coaches.id, coachId));
            
          return res.json({
            success: true,
            message: 'Profile image uploaded successfully',
            data: {
              profileImage: uploadResult.url
            }
          });
        } else {
          throw new Error('Failed to upload file to S3');
        }
      } catch (uploadError) {
        // Clean up temp file if it exists
        if (req.file?.path && fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
        
        console.error('Error processing file upload:', uploadError);
        return res.status(400).json({
          success: false,
          message: uploadError instanceof Error ? uploadError.message : 'Failed to process file upload'
        });
      }
    } catch (error) {
      // Clean up temp file if it exists
      if (req.file?.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      
      console.error('Error uploading coach profile image:', error);
      return res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
});

// Update coach profile image with URL
coachProfileRouter.patch('/:id/profile-image', requireAuth, async (req: Request, res: Response) => {
  try {
    const coachId = parseInt(req.params.id);
    if (isNaN(coachId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid coach ID'
      });
    }
    
    // Get the image URL from the request body
    const { profileImageUrl } = req.body;
    if (!profileImageUrl) {
      return res.status(400).json({
        success: false,
        message: 'Profile image URL is required'
      });
    }
    
    // Verify the coach exists
    const existingCoach = await db.select().from(coaches).where(eq(coaches.id, coachId)).limit(1);
    if (existingCoach.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Coach not found'
      });
    }
    
    // Update coach profile in database
    await db
      .update(coaches)
      .set({ profileImage: profileImageUrl })
      .where(eq(coaches.id, coachId));
      
    return res.json({
      success: true,
      message: 'Profile image updated successfully',
      data: {
        profileImage: profileImageUrl
      }
    });
  } catch (error) {
    console.error('Error updating coach profile image:', error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Internal server error'
    });
  }
});