import express, { Router, Request, Response } from "express";
import multer from "multer";
import { uploadFileToS3, generateSignedUrl } from "../utils/s3";
import { v4 as uuidv4 } from "uuid";

// Configure multer with memory storage for more direct handling
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  }
});

const router: Router = express.Router();

// POST endpoint for standalone file upload using in-memory storage
router.post("/standalone-upload", upload.single("file"), async (req: Request, res: Response) => {
  try {
    console.log("[Standalone Upload] Starting file upload (memory storage)");
    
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
    });
    
    // Generate a unique filename
    const uniqueFilename = `${Date.now()}-${uuidv4()}-${req.file.originalname}`;
    const folderPath = "standalone-uploads";
    const s3Key = `${folderPath}/${uniqueFilename}`;
    
    console.log("[Standalone Upload] Uploading to S3 with key:", s3Key);
    
    // Upload directly from memory to S3
    const result = await uploadFileToS3(
      req.file.buffer, 
      s3Key, 
      req.file.mimetype
    );
    
    if (!result) {
      throw new Error("Failed to upload file to S3");
    }
    
    console.log("[Standalone Upload] File uploaded to S3 successfully, URL:", result.url);
    
    // Return success response with file details and S3 URL
    return res.status(200).json({
      success: true,
      message: "File uploaded successfully",
      file: {
        originalName: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype,
        s3Key: s3Key,
        s3Url: result.url,
      },
    });
  } catch (error) {
    console.error("[Standalone Upload] Error:", error);
    
    return res.status(500).json({
      success: false,
      message: "File upload failed",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

export default router;