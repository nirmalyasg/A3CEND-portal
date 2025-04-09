import { Request, Response, Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { uploadFileToS3 } from '../utils/s3';

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../../uploads');
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Create a unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// Configure upload middleware
const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: function (req, file, cb) {
    // Accept only images
    const filetypes = /jpeg|jpg|png|gif/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    
    if (mimetype && extname) {
      return cb(null, true);
    }
    
    cb(new Error('Only image files (jpeg, jpg, png, gif) are allowed'));
  }
});

const router = Router();

router.post('/test-upload', upload.single('file'), async (req: Request, res: Response) => {
  console.log('Test upload route hit');
  
  try {
    if (!req.file) {
      console.log('No file uploaded');
      return res.status(400).json({ 
        success: false, 
        message: 'No file uploaded' 
      });
    }
    
    console.log('File details:', {
      originalname: req.file.originalname,
      filename: req.file.filename,
      path: req.file.path,
      size: req.file.size,
      mimetype: req.file.mimetype
    });
    
    // Upload to S3 if needed
    let s3Url = null;
    try {
      const fileBuffer = fs.readFileSync(req.file.path);
      const s3Result = await uploadFileToS3(
        fileBuffer,
        `test-uploads/${Date.now()}-${req.file.originalname}`,
        req.file.mimetype,
        true
      );
      
      if (s3Result) {
        s3Url = s3Result.url;
        console.log('File uploaded to S3:', s3Url);
      }
    } catch (s3Error) {
      console.error('Error uploading to S3:', s3Error);
      // We'll continue even if S3 upload fails, to test local uploads
    }
    
    // Return success with file details
    return res.status(200).json({
      success: true,
      message: 'File uploaded successfully',
      file: {
        originalname: req.file.originalname,
        filename: req.file.filename,
        size: req.file.size,
        mimetype: req.file.mimetype,
        path: req.file.path,
        s3Url
      }
    });
    
  } catch (error) {
    console.error('Error handling file upload:', error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error occurred during upload'
    });
  }
});

export default router;