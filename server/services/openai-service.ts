import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function analyzeJobDescription(jobDescription: string): Promise<{
  title: string;
  description: string;
  responsibilities: string[];
  qualifications: string[];
  department?: string;
  seniority?: string;
}> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key is not configured');
    }

    console.log('Starting job description analysis...', jobDescription.substring(0, 100) + '...');

    const systemPrompt = `You are an expert at analyzing job descriptions and extracting structured information. 
    Given a job description, extract and return the following information in a structured JSON format:
    - Job title (the exact title from the description)
    - A concise description (2-3 sentences summarizing the role)
    - Key responsibilities (list of specific duties from the description)
    - Required qualifications (list of requirements from the description)
    - Department suggestion (based on the role and responsibilities)
    - Seniority level (e.g., Entry, Mid, Senior, Lead based on requirements)

    Format the response EXACTLY as follows:
    {
      "title": "string",
      "description": "string",
      "responsibilities": ["string"],
      "qualifications": ["string"],
      "department": "string",
      "seniority": "string"
    }`;

    const response = await openai.chat.completions.create({
      model: "gpt-4", // Using GPT-4 for better analysis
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
      response_format: { type: "json_object" }
    });

    console.log('OpenAI Response received:', response.choices[0].message.content);

    if (!response.choices[0].message.content) {
      throw new Error('No content in OpenAI response');
    }

    const content = response.choices[0].message.content.trim();

    let result;
    try {
      result = JSON.parse(content);
    } catch (parseError) {
      console.error('Failed to parse OpenAI response:', parseError);
      throw new Error('Invalid JSON response from OpenAI');
    }

    // Validate required fields
    if (!result.title || !result.description || !Array.isArray(result.responsibilities) || !Array.isArray(result.qualifications)) {
      console.error('Invalid response structure:', result);
      throw new Error('Invalid response structure from OpenAI');
    }

    return {
      title: result.title,
      description: result.description,
      responsibilities: result.responsibilities,
      qualifications: result.qualifications,
      department: result.department,
      seniority: result.seniority
    };
  } catch (error: any) {
    console.error('Error analyzing job description:', error);
    throw new Error(error instanceof Error ? error.message : 'Failed to analyze job description');
  }
}