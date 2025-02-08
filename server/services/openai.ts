import OpenAI from "openai";
import { type UserDocument } from "@shared/schema";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface ParsedProfileData {
  skills: string[];
  experience: Array<{
    title: string;
    company: string;
    startDate: string;
    endDate?: string;
    description: string;
  }>;
  education: Array<{
    institution: string;
    degree: string;
    field: string;
    startDate: string;
    endDate?: string;
  }>;
  certifications: Array<{
    name: string;
    issuer: string;
    issueDate: string;
    expiryDate?: string;
  }>;
  professionalOverview?: string;
}

export async function parseResume(text: string): Promise<ParsedProfileData> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert resume parser. Extract structured information from the resume text in the specified JSON format."
        },
        {
          role: "user",
          content: `Please analyze this resume and extract the following information in a structured format:
          - Professional skills
          - Work experience (including title, company, dates, and descriptions)
          - Education history
          - Certifications
          - A brief professional overview

          Resume text:
          ${text}`
        }
      ],
      response_format: { type: "json_object" }
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No content in OpenAI response");
    }

    const parsedData = JSON.parse(content) as ParsedProfileData;
    return parsedData;
  } catch (error) {
    console.error("Error parsing resume:", error);
    throw new Error("Failed to parse resume");
  }
}

export async function parseLinkedInProfile(profileUrl: string, profileText: string): Promise<ParsedProfileData> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert at analyzing LinkedIn profiles. Extract structured information from the profile text in the specified JSON format."
        },
        {
          role: "user",
          content: `Please analyze this LinkedIn profile and extract the following information in a structured format:
          - Professional skills
          - Work experience
          - Education history
          - Certifications
          - A brief professional overview

          Profile URL: ${profileUrl}
          Profile text:
          ${profileText}`
        }
      ],
      response_format: { type: "json_object" }
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No content in OpenAI response");
    }

    const parsedData = JSON.parse(content) as ParsedProfileData;
    return parsedData;
  } catch (error) {
    console.error("Error parsing LinkedIn profile:", error);
    throw new Error("Failed to parse LinkedIn profile");
  }
}

export async function generateProfessionalOverview(parsedData: ParsedProfileData): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert at writing professional summaries. Create a concise, engaging professional overview based on the provided career information."
        },
        {
          role: "user",
          content: `Please write a professional overview based on this career information:
          Experience: ${JSON.stringify(parsedData.experience)}
          Education: ${JSON.stringify(parsedData.education)}
          Skills: ${JSON.stringify(parsedData.skills)}
          Certifications: ${JSON.stringify(parsedData.certifications)}`
        }
      ]
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No content in OpenAI response");
    }

    return content;
  } catch (error) {
    console.error("Error generating professional overview:", error);
    throw new Error("Failed to generate professional overview");
  }
}