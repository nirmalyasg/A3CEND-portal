import { Request, Response } from "express";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Initialize S3 client with explicit configuration
const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'ap-south-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
  endpoint: `https://s3.${process.env.AWS_REGION || 'ap-south-1'}.amazonaws.com`,
  forcePathStyle: true
});

const BUCKET_NAME = "a3cend-kb";
const COURSE_PREFIX = "elearning";

// Get a signed URL for uploading to S3
export async function getUploadUrl(req: Request, res: Response) {
  try {
    console.log("Getting upload URL with params:", req.query);

    const { filename, courseTitle } = req.query;
    if (!filename || typeof filename !== 'string' || !courseTitle || typeof courseTitle !== 'string') {
      return res.status(400).json({ error: "Filename and course title are required" });
    }

    // Create a sanitized course folder name from the title
    const courseFolderName = courseTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const key = `${COURSE_PREFIX}/${courseFolderName}/${filename}`;

    console.log("Generated S3 key:", key);

    // Create PutObject command
    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      ContentType: "application/zip",
    });

    // Generate presigned URL with specific headers
    const uploadUrl = await getSignedUrl(s3Client, command, { 
      expiresIn: 3600,
      signableHeaders: new Set([
        'content-type',
        'content-length',
        'host'
      ])
    });

    console.log("Generated signed URL:", uploadUrl);

    // Generate final URLs
    const s3Domain = `s3.${process.env.AWS_REGION}.amazonaws.com`;
    const packageUrl = `https://${BUCKET_NAME}.${s3Domain}/${key}`;
    const launchUrl = `https://${BUCKET_NAME}.${s3Domain}/${COURSE_PREFIX}/${courseFolderName}/index.html`;

    return res.json({ 
      uploadUrl, 
      key,
      packageUrl,
      launchUrl
    });
  } catch (error) {
    console.error("Error generating upload URL:", error);
    return res.status(500).json({ error: "Failed to generate upload URL" });
  }
}