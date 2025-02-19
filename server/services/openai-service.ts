import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function analyzeJobDescription(jobDescription: string): Promise<{
  title: string;
  description: string;
  responsibilities: string[];
  qualifications: string[];
  skills: string[];
  department?: string;
  seniority?: string;
}> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key is not configured');
    }

    const systemPrompt = `You are an expert at analyzing job descriptions and extracting structured information. 
    Given a job description, extract and return the following information in a structured JSON format:
    - Job title: Extract the most appropriate title
    - A concise description (2-3 sentences)
    - Key responsibilities as a list
    - Required qualifications as a list
    - Required skills as a list (technical, soft skills, tools, etc.)
    - Department suggestion (e.g., Engineering, Marketing, etc.)
    - Seniority level (e.g., Entry, Mid, Senior, Lead)

    Guidelines:
    1. Keep descriptions concise and professional
    2. Extract specific, actionable responsibilities
    3. List both technical and soft skills
    4. Identify the most appropriate department based on role requirements
    5. Determine seniority based on qualifications and responsibilities

    Format your response EXACTLY as a JSON object with this structure:
    {
      "title": "string",
      "description": "string",
      "responsibilities": ["string"],
      "qualifications": ["string"],
      "skills": ["string"],
      "department": "string",
      "seniority": "string"
    }`;

    console.log('Starting OpenAI analysis with job description length:', jobDescription.length);
    console.log('System prompt length:', systemPrompt.length);

    const response = await openai.chat.completions.create({
      model: "gpt-4-1106-preview",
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
      max_tokens: 1500,
      response_format: { type: "json_object" }
    });

    if (!response.choices[0]?.message?.content) {
      throw new Error('No content in OpenAI response');
    }

    const content = response.choices[0].message.content.trim();
    
    try {
      return JSON.parse(content);
    } catch (parseError) {
      console.error('Failed to parse OpenAI response:', content);
      throw new Error('Failed to parse OpenAI response as JSON');
    }

    console.log('OpenAI API call completed');

    if (!response.choices[0].message.content) {
      throw new Error('No content in OpenAI response');
    }

    const content = response.choices[0].message.content.trim();
    console.log('Raw OpenAI response:', content);

    try {
      const result = JSON.parse(content);
      console.log('Successfully parsed JSON response:', JSON.stringify(result, null, 2));

      // Validate response structure
      if (!result.title || !result.description || !Array.isArray(result.responsibilities) || 
          !Array.isArray(result.qualifications) || !Array.isArray(result.skills)) {
        console.error('Invalid response structure:', result);
        throw new Error('Invalid response structure from OpenAI');
      }

      return {
        title: result.title,
        description: result.description,
        responsibilities: result.responsibilities,
        qualifications: result.qualifications,
        skills: result.skills,
        department: result.department,
        seniority: result.seniority
      };
    } catch (parseError) {
      console.error("Failed to parse OpenAI response. Content:", content);
      console.error("Parse error:", parseError);
      throw new Error("Failed to parse OpenAI response as JSON");
    }
  } catch (error: any) {
    console.error('Error in job description analysis:', error);
    throw new Error(error instanceof Error ? error.message : 'Failed to analyze job description');
  }
}