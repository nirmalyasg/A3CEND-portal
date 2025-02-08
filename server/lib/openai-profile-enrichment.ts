import OpenAI from "openai";
import { z } from "zod";

// Initialize OpenAI client
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user

// Schema for the extracted profile data
const extractedProfileSchema = z.object({
  professionalOverview: z.string(),
  jobHistory: z.array(z.object({
    company: z.string(),
    title: z.string(),
    startDate: z.string(),
    endDate: z.string(),
    description: z.string(),
    skills: z.array(z.string())
  })),
  certifications: z.array(z.object({
    name: z.string(),
    issuer: z.string(),
    dateIssued: z.string(),
    expiryDate: z.string().optional(),
    credentialUrl: z.string().optional()
  })),
  extractedSkills: z.array(z.object({
    name: z.string(),
    level: z.string(),
    category: z.string(),
    lastUsed: z.string().optional()
  }))
});

export type ExtractedProfile = z.infer<typeof extractedProfileSchema>;

/**
 * Extracts profile information from resume text using OpenAI
 */
export async function extractProfileFromResume(resumeText: string): Promise<ExtractedProfile> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: "You are an expert at analyzing resumes and extracting structured information. Parse the provided resume text and return a JSON object with professional overview, job history, certifications, and skills."
      },
      {
        role: "user",
        content: resumeText
      }
    ],
    response_format: { type: "json_object" }
  });

  const parsedData = JSON.parse(response.choices[0].message.content);
  return extractedProfileSchema.parse(parsedData);
}

/**
 * Extracts profile information from LinkedIn or other professional URLs
 */
export async function extractProfileFromUrl(url: string, pageContent: string): Promise<ExtractedProfile> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: "You are an expert at analyzing professional profiles and extracting structured information. Parse the provided profile content and return a JSON object with professional overview, job history, certifications, and skills."
      },
      {
        role: "user",
        content: `URL: ${url}\n\nContent: ${pageContent}`
      }
    ],
    response_format: { type: "json_object" }
  });

  const parsedData = JSON.parse(response.choices[0].message.content);
  return extractedProfileSchema.parse(parsedData);
}

/**
 * Merges multiple profile data sources, removing duplicates and reconciling conflicts
 */
export function mergeProfileData(profiles: ExtractedProfile[]): ExtractedProfile {
  // Combine all professional overviews
  const combinedOverview = profiles
    .map(p => p.professionalOverview)
    .filter(Boolean)
    .join('\n\n');

  // Merge job histories, removing duplicates based on company and dates
  const jobHistory = Array.from(
    new Map(
      profiles.flatMap(p => p.jobHistory)
        .map(job => [`${job.company}-${job.startDate}`, job])
    ).values()
  );

  // Merge certifications, removing duplicates based on name and issuer
  const certifications = Array.from(
    new Map(
      profiles.flatMap(p => p.certifications)
        .map(cert => [`${cert.name}-${cert.issuer}`, cert])
    ).values()
  );

  // Merge skills, combining levels and categories
  const skillsMap = new Map<string, typeof extractedProfileSchema.shape.extractedSkills[number]>();
  profiles.flatMap(p => p.extractedSkills).forEach(skill => {
    const existing = skillsMap.get(skill.name);
    if (!existing) {
      skillsMap.set(skill.name, skill);
    } else {
      // Keep the most recent usage date
      const lastUsed = [existing.lastUsed, skill.lastUsed]
        .filter(Boolean)
        .sort()
        .reverse()[0];
      
      skillsMap.set(skill.name, {
        ...existing,
        level: skill.level || existing.level,
        category: skill.category || existing.category,
        lastUsed
      });
    }
  });

  return {
    professionalOverview: combinedOverview,
    jobHistory: jobHistory.sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()),
    certifications: certifications.sort((a, b) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime()),
    extractedSkills: Array.from(skillsMap.values())
  };
}
