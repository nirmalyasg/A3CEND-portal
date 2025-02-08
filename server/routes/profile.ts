import { Router } from "express";
import { db } from "../db";
import { userDocuments, users } from "@shared/schema";
import { uploadFile, getFileContent } from "../services/storage";
import { parseResume, parseLinkedInProfile, generateProfessionalOverview } from "../services/openai";
import { eq } from "drizzle-orm";
import type { UploadedFile } from "express-fileupload";

const router = Router();

// Upload and process resume
router.post("/documents/resume", async (req, res) => {
  try {
    if (!req.files || !req.files.resume) {
      return res.status(400).json({ error: "No resume file uploaded" });
    }

    const file = req.files.resume as UploadedFile;
    const fileKey = await uploadFile(file.data, file.name);
    
    // Store document reference
    const document = await db.insert(userDocuments).values({
      userId: req.user!.id,
      documentType: "resume",
      fileName: file.name,
      fileKey: fileKey,
      mimeType: file.mimetype,
      fileSize: file.size,
    }).returning();

    // Get file content and parse with OpenAI
    const content = await getFileContent(fileKey);
    const parsedData = await parseResume(content);

    // Update the document with parsed content
    await db.update(userDocuments)
      .set({ parsedContent: { raw_text: content, structured_data: parsedData } })
      .where(eq(userDocuments.id, document[0].id));

    // Update user profile with parsed data
    await db.update(users).set({
      skills: parsedData.skills,
      experience: parsedData.experience,
      education: parsedData.education,
      certifications: parsedData.certifications,
      professionalOverview: await generateProfessionalOverview(parsedData),
    }).where(eq(users.id, req.user!.id));

    res.json({ success: true, documentId: document[0].id });
  } catch (error) {
    console.error("Error processing resume:", error);
    res.status(500).json({ error: "Failed to process resume" });
  }
});

// Process LinkedIn profile
router.post("/linkedin", async (req, res) => {
  try {
    const { profileUrl, profileText } = req.body;
    
    if (!profileUrl || !profileText) {
      return res.status(400).json({ error: "Profile URL and text are required" });
    }

    // Parse LinkedIn profile
    const parsedData = await parseLinkedInProfile(profileUrl, profileText);

    // Update user profile
    await db.update(users).set({
      linkedinUrl: profileUrl,
      skills: parsedData.skills,
      experience: parsedData.experience,
      education: parsedData.education,
      certifications: parsedData.certifications,
      professionalOverview: await generateProfessionalOverview(parsedData),
    }).where(eq(users.id, req.user!.id));

    res.json({ success: true });
  } catch (error) {
    console.error("Error processing LinkedIn profile:", error);
    res.status(500).json({ error: "Failed to process LinkedIn profile" });
  }
});

export default router;
