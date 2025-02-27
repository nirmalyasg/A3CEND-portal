import { Request, Response } from "express";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { insertElearningCourseSchema } from "@shared/schema";
import { db } from "../db";
import { elearningCourses } from "@shared/schema";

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

    // Create course record in database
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
    return res.json({ uploadUrl, key });
  } catch (error) {
    console.error("Error generating upload URL:", error);
    return res.status(500).json({ error: "Failed to generate upload URL" });
  }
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