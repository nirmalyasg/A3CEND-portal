import { Router } from "express";
import { z } from "zod";
import multer from "multer";
import { extractProfileFromResume, extractProfileFromUrl, mergeProfileData } from "../lib/openai-profile-enrichment";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { users } from "../../shared/schema";
import { PDFExtract } from 'pdf.js-extract';
import fetch from "node-fetch";
import { JSDOM } from "jsdom";

const router = Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
});

// Schema for profile enrichment request
const enrichProfileSchema = z.object({
  userId: z.number(),
  linkedinUrl: z.string().url().optional(),
  otherLinks: z.array(z.string().url()).optional(),
});

/**
 * Extract text content from PDF buffer
 */
async function extractTextFromPdf(pdfBuffer: Buffer): Promise<string> {
  const pdfExtract = new PDFExtract();
  const data = await pdfExtract.extractBuffer(pdfBuffer);
  return data.pages.map(page => page.content.map(item => item.str).join(' ')).join('\n');
}

/**
 * Fetch and extract content from URLs
 */
async function fetchUrlContent(url: string): Promise<string> {
  const response = await fetch(url);
  const html = await response.text();
  const dom = new JSDOM(html);
  const { document } = dom.window;
  
  // Remove script and style elements
  document.querySelectorAll('script, style').forEach(el => el.remove());
  
  return document.body.textContent || '';
}

/**
 * POST /api/profile/enrich
 * Enriches user profile using resume and professional links
 */
router.post('/enrich', upload.single('resume'), async (req, res) => {
  try {
    const { userId, linkedinUrl, otherLinks } = enrichProfileSchema.parse(req.body);

    const profileData = [];

    // Process resume if uploaded
    if (req.file) {
      const resumeText = await extractTextFromPdf(req.file.buffer);
      const resumeProfile = await extractProfileFromResume(resumeText);
      profileData.push(resumeProfile);
    }

    // Process LinkedIn URL if provided
    if (linkedinUrl) {
      const linkedinContent = await fetchUrlContent(linkedinUrl);
      const linkedinProfile = await extractProfileFromUrl(linkedinUrl, linkedinContent);
      profileData.push(linkedinProfile);
    }

    // Process other professional links
    if (otherLinks?.length) {
      for (const url of otherLinks) {
        const urlContent = await fetchUrlContent(url);
        const urlProfile = await extractProfileFromUrl(url, urlContent);
        profileData.push(urlProfile);
      }
    }

    // Merge all profile data
    const mergedProfile = mergeProfileData(profileData);

    // Update user profile in database
    await db.update(users)
      .set({
        professionalOverview: mergedProfile.professionalOverview,
        jobHistory: mergedProfile.jobHistory,
        certifications: mergedProfile.certifications,
        extractedSkills: mergedProfile.extractedSkills,
        linkedinUrl,
        otherLinks,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    res.json({
      success: true,
      profile: mergedProfile
    });

  } catch (error) {
    console.error('Profile enrichment error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

export default router;
