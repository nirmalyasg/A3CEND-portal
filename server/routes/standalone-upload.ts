import express, { Router, Request, Response } from "express";
import multer from "multer";
import * as fs from "fs";
import * as path from "path";
import { uploadFileToS3, generateSignedUrl } from "../utils/s3";
import { v4 as uuidv4 } from "uuid";

// Configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, "../../uploads");
    // Create the directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Create a unique filename
    const uniqueFilename = `${Date.now()}-${uuidv4()}-${file.originalname}`;
    cb(null, uniqueFilename);
  },
});

// Create multer upload instance with size limits
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept all file types for testing
    cb(null, true);
  },
});

const router: Router = express.Router();

// POST endpoint for standalone file upload
router.post("/standalone-upload", upload.single("file"), async (req: Request, res: Response) => {
  try {
    console.log("[Standalone Upload] Starting file upload");
    
    // Check if file exists in the request
    if (!req.file) {
      console.log("[Standalone Upload] No file uploaded");
      return res.status(400).json({ 
        success: false, 
        message: "No file uploaded" 
      });
    }
    
    console.log("[Standalone Upload] File details:", {
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      filename: req.file.filename,
    });
    
    // Upload the file to S3
    const fileBuffer = fs.readFileSync(req.file.path);
    const folderPath = "standalone-uploads";
    const s3Key = `${folderPath}/${req.file.filename}`;
    
    console.log("[Standalone Upload] Uploading to S3 with key:", s3Key);
    
    await uploadFileToS3(fileBuffer, s3Key, req.file.mimetype);
    console.log("[Standalone Upload] File uploaded to S3 successfully");
    
    // Generate a signed URL to access the file
    const signedUrl = await generateSignedUrl(s3Key, req.file.mimetype);
    console.log("[Standalone Upload] Generated signed URL");
    
    // Clean up the temporary file
    fs.unlinkSync(req.file.path);
    console.log("[Standalone Upload] Temporary file removed");
    
    // Return success response with file details and S3 URL
    return res.status(200).json({
      success: true,
      message: "File uploaded successfully",
      file: {
        originalName: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype,
        s3Key: s3Key,
        s3Url: signedUrl,
      },
    });
  } catch (error) {
    console.error("[Standalone Upload] Error:", error);
    
    // Clean up the temporary file if it exists
    if (req.file && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
        console.log("[Standalone Upload] Temporary file removed after error");
      } catch (cleanupError) {
        console.error("[Standalone Upload] Error removing temporary file:", cleanupError);
      }
    }
    
    return res.status(500).json({
      success: false,
      message: "File upload failed",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

export default router;