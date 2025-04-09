import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { uploadFileToS3 } from './utils/s3';

const router = express.Router();

// Set up a separate disk storage for multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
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

// Create multer instance with only disk storage
const upload = multer({ storage });

// Direct upload endpoint without any middleware
router.post('/direct-upload', upload.single('file'), async (req, res) => {
  try {
    console.log('Direct upload endpoint hit');
    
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
        `direct-test-uploads/${Date.now()}-${req.file.originalname}`,
        req.file.mimetype
      );
      
      console.log('S3 upload result:', s3Result);
      
      // Clean up local file after successful S3 upload
      fs.unlinkSync(req.file.path);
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
        s3Url: s3Result?.url || null
      }
    });
  } catch (error) {
    console.error('Error in direct upload endpoint:', error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

// Simple endpoint to test if direct upload router is accessible
router.get('/direct-upload-status', (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Direct upload router is working',
    config: {
      uploadEndpoint: '/api/direct-upload',
      maxSize: '5MB',
      allowedTypes: 'All'
    }
  });
});

// Export in ESM format
export default router;
export { router };