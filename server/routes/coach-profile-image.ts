import express, { Router, Request, Response } from "express";
import multer from "multer";
import { uploadFileToS3, generateSignedUrl } from "../utils/s3";
import { v4 as uuidv4 } from "uuid";
import { storage } from "../storage";
import {
  requireAuth,
  requireCoachOrLearner,
  requireCurrentUser,
  requireCoach
} from "../middleware/auth";
// Configure multer with memory storage for direct handling
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit for profile images
  },
  fileFilter: (req, file, cb) => {
    // Accept only image files
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

const router: Router = express.Router();

// POST endpoint for coach profile image upload
router.post(
  "/:id/profile-image",
  upload.single("file"),
  requireCoach,
   async (req: Request, res: Response) => {
    try {
      console.log("[Coach Profile] Starting profile image upload");

      // Check if file exists in the request
      if (!req.file) {
        console.log("[Coach Profile] No file uploaded");
        return res.status(400).json({
          success: false,
          message: "No file uploaded",
        });
      }

      // Get coach ID from URL parameter
      const coachId = parseInt(req.params.id, 10);
      if (isNaN(coachId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid coach ID",
        });
      }
      // Get the coach record first to verify it exists
      const coach = await storage.getCoach(coachId);
      if (!coach) {
        return res.status(404).json({
          success: false,
          message: "Coach not found",
        });
      }
      console.log(
        `[Coach Profile] Uploading profile image for coach ID: ${coachId}`,
      );
      console.log("[Coach Profile] File details:", {
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
      });

      // Generate a unique filename
      const uniqueFilename = `${Date.now()}-${uuidv4()}-${req.file.originalname}`;
      const folderPath = `coach-profiles/${coachId}`;
      const s3Key = `${folderPath}/${uniqueFilename}`;

      console.log("[Coach Profile] Uploading to S3 with key:", s3Key);

      // Upload directly from memory to S3
      const result = await uploadFileToS3(
        req.file.buffer,
        s3Key,
        req.file.mimetype,
      );

      if (!result) {
        throw new Error("Failed to upload file to S3");
      }

      console.log(
        "[Coach Profile] File uploaded to S3 successfully, URL:",
        result.url,
      );

      // Update coach record in database with the new profile image URL
      try {
       

        // Update the coach record with the new profile image URL
        await storage.updateCoach(coachId, {
          profileImage: s3Key,
        });

        console.log(
          "[Coach Profile] Coach record updated with new profile image",
        );
      } catch (dbError) {
        console.error("[Coach Profile] Database error:", dbError);
        // Still return success since the upload worked, but log the database error
        console.warn(
          "[Coach Profile] Failed to update coach record, but image was uploaded successfully",
        );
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
      console.error("[Coach Profile] Error:", error);

      return res.status(500).json({
        success: false,
        message: "Profile image upload failed",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  },
);
// POST endpoint for coach profile image upload
router.post(
  "/:id/cover-image",
  upload.single("file"),
  requireCoach,
   async (req: Request, res: Response) => {
    try {
      console.log("[Coach Cover] Starting cover image upload");

      // Check if file exists in the request
      if (!req.file) {
        console.log("[Coach Cover] No file uploaded");
        return res.status(400).json({
          success: false,
          message: "No file uploaded",
        });
      }

      // Get coach ID from URL parameter
      const coachId = parseInt(req.params.id, 10);
      if (isNaN(coachId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid coach ID",
        });
      }
      // Get the coach record first to verify it exists
      const coach = await storage.getCoach(coachId);
      if (!coach) {
        return res.status(404).json({
          success: false,
          message: "Coach not found",
        });
      }
      console.log(
        `[Coach Cover] Uploading profile image for coach ID: ${coachId}`,
      );
      console.log("[Coach Cover] File details:", {
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
      });

      // Generate a unique filename
      const uniqueFilename = `${Date.now()}-${uuidv4()}-${req.file.originalname}`;
      const folderPath = `coach-cover/${coachId}`;
      const s3Key = `${folderPath}/${uniqueFilename}`;

      console.log("[Coach Cover] Uploading to S3 with key:", s3Key);

      // Upload directly from memory to S3
      const result = await uploadFileToS3(
        req.file.buffer,
        s3Key,
        req.file.mimetype,
      );

      if (!result) {
        throw new Error("Failed to upload file to S3");
      }

      console.log(
        "[Coach Cover] File uploaded to S3 successfully, URL:",
        result.url,
      );

      // Update coach record in database with the new profile image URL
      try {
       

        // Update the coach record with the new profile image URL
        await storage.updateCoach(coachId, {
          coverImage: s3Key,
        });

        console.log(
          "[Coach Cover] Coach record updated with new profile image",
        );
      } catch (dbError) {
        console.error("[Coach Cover] Database error:", dbError);
        // Still return success since the upload worked, but log the database error
        console.warn(
          "[Coach Cover] Failed to update coach record, but image was uploaded successfully",
        );
      }

      // Return success response with file details and S3 URL
      return res.status(200).json({
        success: true,
        message: "Cover image uploaded successfully",
        file: {
          originalName: req.file.originalname,
          size: req.file.size,
          mimetype: req.file.mimetype,
          s3Key: s3Key,
          s3Url: result.url,
        },
      });
    } catch (error) {
      console.error("[Coach Cover] Error:", error);

      return res.status(500).json({
        success: false,
        message: "Cover image upload failed",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  },
);

// GET endpoint to retrieve the coach's profile image URL
router.get("/:id/profile-image", async (req: Request, res: Response) => {
  try {
    const coachId = parseInt(req.params.id, 10);
    if (isNaN(coachId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid coach ID",
      });
    }

    // Get coach record from database
    const coach = await storage.getCoach(coachId);
    if (!coach) {
      return res.status(404).json({
        success: false,
        message: "Coach not found",
      });
    }

    // If coach has no profile image, return empty response
    if (!coach.profileImage) {
      return res.status(200).json({
        success: true,
        hasProfileImage: false,
      });
    }

    // Generate signed URL for the profile image
    const signedUrl = await generateSignedUrl(coach.profileImage);

    return res.status(200).json({
      success: true,
      hasProfileImage: true,
      profileImageUrl: signedUrl,
    });
  } catch (error) {
    console.error("[Coach Profile] Error retrieving profile image:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve profile image",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});
// GET endpoint to retrieve the coach's profile image URL
router.get("/:id/cover-image", async (req: Request, res: Response) => {
  try {
    const coachId = parseInt(req.params.id, 10);
    if (isNaN(coachId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid coach ID",
      });
    }

    // Get coach record from database
    const coach = await storage.getCoach(coachId);
    if (!coach) {
      return res.status(404).json({
        success: false,
        message: "Coach not found",
      });
    }

    // If coach has no profile image, return empty response
    if (!coach.coverImage) {
      return res.status(200).json({
        success: true,
        hasProfileCover: false,
      });
    }

    // Generate signed URL for the profile image
    const signedUrl = await generateSignedUrl(coach.coverImage);

    return res.status(200).json({
      success: true,
      hasProfileCover: true,
      coverImageUrl: signedUrl,
    });
  } catch (error) {
    console.error("[Coach Cover] Error retrieving profile image:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve profile image",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

export const coachProfileImageRouter = router;
