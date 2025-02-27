import { Request, Response } from "express";
import { S3Client, PutObjectCommand, GetObjectCommand, PutObjectCommandInput } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { insertElearningCourseSchema } from "@shared/schema";
import { db } from "../db";
import { elearningCourses } from "@shared/schema";
import { Upload } from "@aws-sdk/lib-storage";
import * as unzipper from "unzipper";
import { Readable } from "stream";

const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

const BUCKET_NAME = "a3cend-kb";
const COURSE_PREFIX = "elearning";

export async function createElearningCourse(req: Request, res: Response) {
  try {
    const courseData = insertElearningCourseSchema.parse(req.body);
    const [course] = await db.insert(elearningCourses).values(courseData).returning();
    return res.json(course);
  } catch (error) {
    console.error("Error creating e-learning course:", error);
    return res.status(500).json({ error: "Failed to create e-learning course" });
  }
}

export async function getUploadUrl(req: Request, res: Response) {
  try {
    const { filename } = req.query;
    if (!filename || typeof filename !== 'string') {
      return res.status(400).json({ error: "Filename is required" });
    }

    const key = `${COURSE_PREFIX}/${filename}`;
    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      ContentType: "application/zip",
    });

    const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 });

    // Extract course name from filename (remove .zip extension)
    const courseName = filename.replace(/\.zip$/, '');
    const launchUrl = `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${COURSE_PREFIX}/${courseName}/index.html`;
    const packageUrl = `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;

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

export async function extractPackage(req: Request, res: Response) {
  try {
    const { key } = req.query;
    if (!key || typeof key !== 'string') {
      return res.status(400).json({ error: "Package key is required" });
    }

    // Download the zip file from S3
    const getCommand = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });

    const zipFile = await s3Client.send(getCommand);
    if (!zipFile.Body) {
      throw new Error("Could not read zip file");
    }

    // Create readable stream from zip file
    const zipStream = zipFile.Body as Readable;
    const directory = await unzipper.Open.buffer(await streamToBuffer(zipStream));

    // Extract files and upload them to S3
    for (const entry of directory.files) {
      if (entry.type === 'File') {
        const content = await entry.buffer();
        const extractKey = `${key.replace('.zip', '')}/${entry.path}`;

        // Determine content type
        const contentType = getContentType(entry.path);

        await s3Client.send(new PutObjectCommand({
          Bucket: BUCKET_NAME,
          Key: extractKey,
          Body: content,
          ContentType: contentType,
        }));
      }
    }

    // Generate launch URL
    const launchUrl = `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key.replace('.zip', '')}/index.html`;
    const packageUrl = `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;

    return res.json({
      success: true,
      launchUrl,
      packageUrl
    });
  } catch (error) {
    console.error("Error extracting package:", error);
    return res.status(500).json({ error: "Failed to extract package" });
  }
}

// Helper function to convert stream to buffer
async function streamToBuffer(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = [];
  return new Promise((resolve, reject) => {
    stream.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    stream.on('error', (err) => reject(err));
    stream.on('end', () => resolve(Buffer.concat(chunks)));
  });
}

// Helper function to determine content type
function getContentType(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase();
  const contentTypes: { [key: string]: string } = {
    'html': 'text/html',
    'css': 'text/css',
    'js': 'application/javascript',
    'json': 'application/json',
    'png': 'image/png',
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'gif': 'image/gif',
    'svg': 'image/svg+xml',
  };
  return contentTypes[ext || ''] || 'application/octet-stream';
}

export async function getDownloadUrl(req: Request, res: Response) {
  try {
    const { key } = req.query;
    if (!key || typeof key !== 'string') {
      return res.status(400).json({ error: "Key is required" });
    }

    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });

    const downloadUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
    return res.json({ downloadUrl });
  } catch (error) {
    console.error("Error generating download URL:", error);
    return res.status(500).json({ error: "Failed to generate download URL" });
  }
}