import express, { Router, Request, Response } from "express";
import { uploadFileToS3, generateSignedUrl, getFileAsBase64 } from "../utils/s3";
import { v4 as uuidv4 } from "uuid";
import { storage } from "../storage";
import fileUpload from "express-fileupload";

// Extend the Request type to include user and files properties
interface ExtendedRequest extends Request {
  user?: {
    id: number;
    isAdmin?: boolean;
  };
  files?: {
    [fieldname: string]: fileUpload.UploadedFile | fileUpload.UploadedFile[];
  };
}

const router: Router = express.Router();

// POST endpoint for user profile image upload
router.post("/:id/profile-image", async (req: ExtendedRequest, res: Response) => {
  try {
    console.log("[User Profile] Starting profile image upload");
    
    // Check if file exists in the request
    if (!req.files || Object.keys(req.files).length === 0) {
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
    
    // Access uploaded file (assuming field name is 'file')
    const uploadedFile = req.files.file;
    
    // Handle case where 'file' might be an array (multiple files)
    if (Array.isArray(uploadedFile)) {
      return res.status(400).json({
        success: false,
        message: "Multiple files detected. Please upload only one profile image."
      });
    }
    
    console.log(`[User Profile] Uploading profile image for user ID: ${userId}`);
    console.log("[User Profile] File details:", {
      originalname: uploadedFile.name,
      mimetype: uploadedFile.mimetype,
      size: uploadedFile.size,
    });
    
    // Validate file type
    if (!uploadedFile.mimetype.startsWith('image/')) {
      return res.status(400).json({
        success: false,
        message: "Only image files are allowed"
      });
    }
    
    // Validate file size (0 byte files are not allowed)
    if (uploadedFile.size === 0) {
      return res.status(400).json({
        success: false,
        message: "Empty files are not allowed. The uploaded file has 0 bytes."
      });
    }
    
    // Generate a unique filename
    const uniqueFilename = `${Date.now()}-${uuidv4()}-${uploadedFile.name}`;
    const folderPath = `user-profiles/${userId}`;
    const s3Key = `${folderPath}/${uniqueFilename}`;
    
    console.log("[User Profile] Uploading to S3 with key:", s3Key);
    
    // Upload directly from memory to S3 and make it public
    const result = await uploadFileToS3(
      uploadedFile.data, 
      s3Key, 
      uploadedFile.mimetype,
      true // Make it public, just like coach profile images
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
    
    // Return success response with file details, S3 URL, and base64 data
    // Get base64 representation right after upload to avoid CORS issues
    const base64Data = await getFileAsBase64(s3Key);
    
    return res.status(200).json({
      success: true,
      message: "Profile image uploaded successfully",
      file: {
        originalName: uploadedFile.name,
        size: uploadedFile.size,
        mimetype: uploadedFile.mimetype,
        s3Key: s3Key,
        s3Url: result.url,
        imageBase64: base64Data,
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
router.get("/:id/profile-image", async (req: ExtendedRequest, res: Response) => {
  try {
    console.log("[User Profile] Retrieving profile image for user ID:", req.params.id);
    
    const userId = parseInt(req.params.id, 10);
    if (isNaN(userId)) {
      console.log("[User Profile] Invalid user ID:", req.params.id);
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }
    
    // Get user record from database
    console.log("[User Profile] Getting user with ID:", userId);
    const user = await storage.getUser(userId);
    console.log("[User Profile] User retrieved:", user ? "Yes" : "No", "Profile image:", user?.profileImage);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }
    
    // If user has no profile image, return empty response
    if (!user.profileImage) {
      console.log("[User Profile] No profile image for user", userId);
      return res.status(200).json({
        success: true,
        hasProfileImage: false
      });
    }
    
    // Generate signed URL for the profile image AND base64 for direct embedding
    console.log("[User Profile] Generating signed URL for:", user.profileImage);
    const signedUrl = await generateSignedUrl(user.profileImage);
    console.log("[User Profile] Signed URL generated:", signedUrl ? "Yes (length: " + signedUrl.length + ")" : "No");
    
    // Also get the file as base64 for direct embedding in the browser (avoids CORS issues)
    console.log("[User Profile] Getting file as base64 for:", user.profileImage);
    const imageBase64 = await getFileAsBase64(user.profileImage);
    console.log("[User Profile] Base64 image generated:", imageBase64 ? "Yes (length: " + imageBase64.length + ")" : "No");
    
    const response = {
      success: true,
      hasProfileImage: true,
      profileImageUrl: signedUrl,
      imageBase64: imageBase64
    };
    console.log("[User Profile] Sending response:", JSON.stringify(response).substring(0, 100) + "...");
    
    return res.status(200).json(response);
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