import express, { Router, Request, Response } from "express";
import multer from "multer";
import { uploadFileToS3, generateSignedUrl } from "../utils/s3";
import { v4 as uuidv4 } from "uuid";
import { storage } from "../storage";

// Configure multer with memory storage for direct handling
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit for profile images
  },
  fileFilter: (req, file, cb) => {
    // Accept only image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

const router: Router = express.Router();

// POST endpoint for user profile image upload
router.post("/:id/profile-image", upload.single("file"), async (req: Request, res: Response) => {
  try {
    console.log("[User Profile] Starting profile image upload");
    
    // Check if file exists in the request
    if (!req.file) {
      console.log("[User Profile] No file uploaded");
      return res.status(400).json({ 
        success: false, 
        message: "No file uploaded" 
      });
    }
    
    // Get user ID from URL parameter
    const userId = parseInt(req.params.id, 10);
    if (isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }
    
    // Check if the requesting user is authorized to update this profile
    // Only allow the user or an admin to update their own profile image
    if (!req.user || (req.user.id !== userId && !req.user.isAdmin)) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized to update this profile image"
      });
    }
    
    console.log(`[User Profile] Uploading profile image for user ID: ${userId}`);
    console.log("[User Profile] File details:", {
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
    });
    
    // Generate a unique filename
    const uniqueFilename = `${Date.now()}-${uuidv4()}-${req.file.originalname}`;
    const folderPath = `user-profiles/${userId}`;
    const s3Key = `${folderPath}/${uniqueFilename}`;
    
    console.log("[User Profile] Uploading to S3 with key:", s3Key);
    
    // Upload directly from memory to S3
    const result = await uploadFileToS3(
      req.file.buffer, 
      s3Key, 
      req.file.mimetype
    );
    
    if (!result) {
      throw new Error("Failed to upload file to S3");
    }
    
    console.log("[User Profile] File uploaded to S3 successfully, URL:", result.url);
    
    // Update user record in database with the new profile image URL
    try {
      // Get the user record first to verify it exists
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found"
        });
      }
      
      // Update the user record with the new profile image URL
      await storage.updateUser(userId, {
        profileImage: s3Key
      });
      
      console.log("[User Profile] User record updated with new profile image");
    } catch (dbError) {
      console.error("[User Profile] Database error:", dbError);
      // Still return success since the upload worked, but log the database error
      console.warn("[User Profile] Failed to update user record, but image was uploaded successfully");
    }
    
    // Return success response with file details and S3 URL
    return res.status(200).json({
      success: true,
      message: "Profile image uploaded successfully",
      file: {
        originalName: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype,
        s3Key: s3Key,
        s3Url: result.url,
      },
    });
  } catch (error) {
    console.error("[User Profile] Error:", error);
    
    return res.status(500).json({
      success: false,
      message: "Profile image upload failed",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// GET endpoint to retrieve the user's profile image URL
router.get("/:id/profile-image", async (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.params.id, 10);
    if (isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }
    
    // Get user record from database
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }
    
    // If user has no profile image, return empty response
    if (!user.profileImage) {
      return res.status(200).json({
        success: true,
        hasProfileImage: false
      });
    }
    
    // Generate signed URL for the profile image
    const signedUrl = await generateSignedUrl(user.profileImage);
    
    return res.status(200).json({
      success: true,
      hasProfileImage: true,
      profileImageUrl: signedUrl
    });
  } catch (error) {
    console.error("[User Profile] Error retrieving profile image:", error);
    
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve profile image",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

export const userProfileImageRouter = router;