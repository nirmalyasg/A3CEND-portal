import express, { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { uploadFileToS3 } from '../utils/s3';

const router = express.Router();

// Configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// Set up multer upload
const upload = multer({ storage });

// Test upload endpoint
router.post('/multer-upload-test', upload.single('file'), async (req: Request, res: Response) => {
  try {
    console.log('Multer test endpoint hit');
    
    if (!req.file) {
      console.log('No file uploaded');
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }
    
    console.log('File received:', {
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      path: req.file.path
    });
    
    // Upload to S3
    let s3Result = null;
    try {
      const fileBuffer = fs.readFileSync(req.file.path);
      s3Result = await uploadFileToS3(
        fileBuffer,
        `test-uploads/${Date.now()}-${req.file.originalname}`,
        req.file.mimetype,
        true
      );
      
      console.log('S3 upload result:', s3Result);
    } catch (s3Error) {
      console.error('S3 upload error:', s3Error);
    }
    
    return res.status(200).json({
      success: true,
      message: 'File uploaded successfully',
      file: {
        originalname: req.file.originalname,
        filename: req.file.filename,
        size: req.file.size,
        mimetype: req.file.mimetype,
        path: req.file.path,
        s3Url: s3Result?.url || null
      }
    });
  } catch (error) {
    console.error('Error in multer test endpoint:', error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

// Return information about the upload configuration
router.get('/multer-test-info', (req: Request, res: Response) => {
  return res.status(200).json({
    success: true,
    config: {
      endpoint: '/api/multer-upload-test',
      fieldName: 'file',
      maxSize: '5MB',
      acceptedTypes: 'image/*',
      storageType: 'disk + S3'
    }
  });
});

export default router;