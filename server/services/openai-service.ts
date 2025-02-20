import OpenAI from "openai";
import { getFileContentFromS3 } from "../utils/s3";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function analyzeJobDescription(input: string): Promise<{
  title: string;
  description: string;
  responsibilities: string[];
  qualifications: string[];
  skills: string[];
  department?: string;
  seniority?: string;
  skillLevels?: { [key: string]: string };
  competencyAreas?: { [key: string]: string[] };
}> {
  try {
    console.log('Starting job description analysis...');

    if (!process.env.OPENAI_API_KEY) {
      console.error('OpenAI API key missing');
      throw new Error('OpenAI API key is not configured');
    }

    let jobDescription: string;

    // Check if input is a file key
    if (input.includes('job-descriptions/')) {
      jobDescription = await getFileContentFromS3(input);
    } else {
      jobDescription = input;
    }

    if (!jobDescription || typeof jobDescription !== 'string') {
      console.error('Invalid job description:', jobDescription);
      throw new Error('Invalid job description provided');
    }

    const systemPrompt = `Analyze the job description and extract key information in JSON format with the following structure:
{
  "title": "job title",
  "description": "2-3 sentence summary",
  "responsibilities": ["list", "of", "responsibilities"],
  "qualifications": ["list", "of", "qualifications"],
  "skills": ["list", "of", "skills"],
  "department": "department name",
  "seniority": "seniority level",
  "skillLevels": {
    "skillName": "proficiency level (Beginner/Intermediate/Advanced/Expert)"
  },
  "competencyAreas": {
    "Technical": ["related technical skills"],
    "Professional": ["related soft skills"],
    "Domain": ["industry specific skills"]
  }
}

Guidelines:
1. Extract specific, concrete skills and competencies
2. Map skills to appropriate competency areas
3. Determine skill levels based on requirements
4. Identify department and seniority from context
5. Format skills as proper nouns (e.g., "Project Management" not "project management")`;

    console.log('Analyzing job description:', jobDescription);

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: jobDescription
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 1500
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No content in OpenAI response');
    }

    const result = JSON.parse(content.trim());

    // Validate response structure
    if (!result.title || !result.description || !Array.isArray(result.responsibilities) || 
        !Array.isArray(result.qualifications) || !Array.isArray(result.skills)) {
      throw new Error('Invalid response structure from OpenAI');
    }

    return result;
  } catch (error: any) {
    console.error('Error in job description analysis:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      response: error.response?.data
    });
    throw new Error(error instanceof Error ? error.message : 'Failed to analyze job description');
  }
}