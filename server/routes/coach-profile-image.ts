import { Router, Request, Response } from 'express';
import { db } from '../db';
import { coaches } from '@shared/schema';
import { eq } from 'drizzle-orm';
import { requireAuth } from '../middleware/auth';
import fileUpload from 'express-fileupload';
import { uploadFileToS3 } from '../utils/s3';

export const coachProfileRouter = Router();

// Utility function to process uploaded files
function handleFileUpload(req: Request) {
  console.log('Handling file upload request with files:', req.files ? Object.keys(req.files) : 'no files');
  
  if (!req.files || Object.keys(req.files).length === 0) {
    throw new Error('No files were uploaded');
  }
  
  // Look for the file in common field names
  let file: fileUpload.UploadedFile | null = null;
  
  // Check if the file is in the expected field (named 'file')
  if (req.files.file) {
    file = req.files.file as fileUpload.UploadedFile;
  } else {
    // Try alternate field names that the client might be using
    const fieldNames = ['profileImage', 'image', 'avatar'];
    for (const fieldName of fieldNames) {
      if (req.files[fieldName]) {
        console.log(`Found file in alternate field: ${fieldName}`);
        file = req.files[fieldName] as fileUpload.UploadedFile;
        break;
      }
    }
    
    // If still not found, take the first file from any field
    if (!file) {
      const fileKey = Object.keys(req.files)[0];
      console.log(`Using file from unexpected field name: ${fileKey}`);
      file = req.files[fileKey] as fileUpload.UploadedFile;
    }
  }
  
  if (Array.isArray(file)) {
    console.log('Multiple files detected, using the first one');
    file = file[0];
  }
  
  if (!file) {
    throw new Error('No valid file found in request');
  }
  
  console.log('Successfully retrieved file:', {
    name: file.name,
    size: file.size,
    mimetype: file.mimetype,
    tempFilePath: file.tempFilePath || 'No temp path'
  });
  
  return file;
}

// Upload coach profile image
coachProfileRouter.post('/:id/upload-profile-image', 
  requireAuth, 
  fileUpload({
    useTempFiles: true,
    tempFileDir: '/tmp/',
    safeFileNames: true,
    preserveExtension: true,
    debug: true
  }),
  async (req: Request, res: Response) => {
    try {
      const coachId = parseInt(req.params.id);
      if (isNaN(coachId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid coach ID'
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
      
      // Handle file upload
      try {
        const file = handleFileUpload(req);
        const fileBuffer = file.data;
        const fileName = file.name;
        
        // Upload to S3
        console.log(`Uploading profile image for coach ${coachId}:`, fileName);
        const fileKey = `coach-profiles/${coachId}/${Date.now()}-${fileName}`;
        
        const uploadResult = await uploadFileToS3(
          fileBuffer,
          fileKey,
          file.mimetype,
          true
        );
        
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
        console.error('Error processing file upload:', uploadError);
        return res.status(400).json({
          success: false,
          message: uploadError instanceof Error ? uploadError.message : 'Failed to process file upload'
        });
      }
    } catch (error) {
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