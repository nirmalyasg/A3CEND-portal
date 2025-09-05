import { Router } from "express";
import { S3Client, ListObjectsV2Command, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { requireAuth } from "../middleware/auth";
import { storage } from "../storage";

export const s3ReportsRouter = Router();

// S3 client configuration
const s3ClientConfig = {
  region: process.env.AWS_REGION || 'eu-north-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  }
};

const s3Client = new S3Client(s3ClientConfig);

// Get clean bucket name
const BUCKET_NAME = (process.env.S3_BUCKET_NAME || 'a3cendkb').split('/')[0];
const BUCKET_PREFIX = 'Assessment Reports';

// Apply authentication middleware to all routes
// s3ReportsRouter.use(requireAuth);

// List assessment reports for a user
s3ReportsRouter.get("/:userId", async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    
    if (isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }

    // Only allow admins or the user themselves to access their reports
    if (userId !== req.user?.id && !req.user?.isAdmin) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to access these reports"
      });
    }

    // Get user details to find their folder
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Create the folder prefix for the user's reports
    // Using the same pattern as in uploadFileToS3WithMeta
    const userFolder = (user.username || 'anonymous').toLowerCase().replace(/[^a-z0-9]/g, '-');
    const folderPrefix = `${BUCKET_PREFIX}/${userFolder}_${userId}/`;

    console.log(`[S3 Reports] Listing reports in folder: ${folderPrefix}`);

    // List objects in the user's folder
    const command = new ListObjectsV2Command({
      Bucket: BUCKET_NAME,
      Prefix: folderPrefix
    });

    const response = await s3Client.send(command);
    console.log(`[S3 Reports] Found ${response.Contents?.length || 0} objects in folder ${folderPrefix}`);

    if (!response.Contents || response.Contents.length === 0) {
      return res.status(200).json({
        success: true,
        data: []
      });
    }

    // Process and generate signed URLs for each report
    const reports = await Promise.all(
      response.Contents.map(async (item) => {
        // Skip folders
        if (item.Key?.endsWith('/')) {
          return null;
        }

        // Generate a signed URL for viewing the file
        const getCommand = new GetObjectCommand({
          Bucket: BUCKET_NAME,
          Key: item.Key,
          ResponseContentDisposition: item.Key?.toLowerCase().includes('.pdf') 
            ? `inline; filename="${item.Key?.split('/').pop()}"` 
            : `attachment; filename="${item.Key?.split('/').pop()}"`
        });

        try {
          const url = await getSignedUrl(s3Client, getCommand, { expiresIn: 3600 });
          
          return {
            key: item.Key,
            fileName: item.Key?.split('/').pop() || 'Unknown File',
            lastModified: item.LastModified?.toISOString() || new Date().toISOString(),
            size: item.Size || 0,
            url
          };
        } catch (urlError) {
          console.error(`[S3 Reports] Error generating URL for ${item.Key}:`, urlError);
          return null;
        }
      })
    );

    // Filter out null entries (skipped folders)
    const validReports = reports.filter(Boolean);

    return res.status(200).json({
      success: true,
      data: validReports
    });
  } catch (error) {
    console.error("[S3 Reports] Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve S3 assessment reports",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Get specific assessment report by key
s3ReportsRouter.get("/file/:key", async (req, res) => {
  try {
    const key = req.params.key;
    
    if (!key) {
      return res.status(400).json({
        success: false,
        message: "Missing file key"
      });
    }

    // Check if the user is allowed to access this report
    // This is a simplified check, in a real application you might want to validate more thoroughly
    const userFolder = key.split('/')[1]; // Format is 'Assessment Reports/username_userid/...'
    if (userFolder) {
      const userId = userFolder.split('_')[1]; // Extract userId from the folder name
      if (userId && parseInt(userId) !== req.user?.id && !req.user?.isAdmin) {
        return res.status(403).json({
          success: false,
          message: "You don't have permission to access this report"
        });
      }
    }

    // Generate a signed URL for viewing the file
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      ResponseContentDisposition: key.toLowerCase().includes('.pdf')
        ? `inline; filename="${key.split('/').pop()}"` 
        : `attachment; filename="${key.split('/').pop()}"`
    });

    // Generate URL with a 7-day expiration (AWS maximum allowed)
    // 604800 seconds = 7 days
    const url = await getSignedUrl(s3Client as any, command as any, { expiresIn: 604800 });

    return res.status(200).json({
      success: true,
      data: {
        url,
        fileName: key.split('/').pop()
      }
    });
  } catch (error) {
    console.error("[S3 Reports] Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve S3 assessment report",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});