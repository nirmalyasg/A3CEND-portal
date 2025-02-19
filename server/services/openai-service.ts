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

    const systemPrompt = `You are an expert at analyzing job descriptions and extracting structured information. 
    Parse the following job description and extract key information in a strict JSON format:

    Rules:
    1. Extract a concise title
    2. Create a brief 2-3 sentence description
    3. List key responsibilities (maximum 5)
    4. List required qualifications (maximum 5)
    5. Suggest a department
    6. Determine seniority level

    Return ONLY a JSON object with this exact structure (no additional text or formatting):
    {
      "title": "string",
      "description": "string",
      "responsibilities": ["string"],
      "qualifications": ["string"],
      "department": "string",
      "seniority": "string"
    }`;

    console.log('Sending request to OpenAI with job description:', jobDescription.substring(0, 100) + '...');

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
      temperature: 0.7,
      max_tokens: 1000
    });

    if (!response.choices[0].message.content) {
      throw new Error('No content in OpenAI response');
    }

    const content = response.choices[0].message.content;
    if (!content) {
      console.error('Empty response from OpenAI');
      throw new Error('Empty response from OpenAI');
    }

    console.log('Raw OpenAI Response:', content);

    let result;
    try {
      // Clean and validate the response before parsing
      const cleanContent = content.trim()
        .replace(/^```json\n?|\n?```$/g, '') // Remove JSON code blocks
        .replace(/[\u0000-\u0019]+/g, '') // Remove control characters
        .replace(/\n/g, ' ') // Replace newlines with spaces
        .replace(/\s+/g, ' '); // Normalize whitespace
        
      result = JSON.parse(cleanContent);
    } catch (parseError) {
      console.error('Failed to parse OpenAI response:', parseError);
      console.error('Raw content that failed to parse:', content);
      console.error('Cleaned content that failed to parse:', cleanContent);
      throw new Error(`Invalid JSON response from OpenAI: ${parseError.message}`);
    }

    if (!result || typeof result !== 'object') {
      console.error('Invalid response structure:', result);
      throw new Error('Invalid response structure from OpenAI');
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
    if (error?.response?.status === 401) {
      throw new Error('Invalid or expired OpenAI API key');
    }
    throw new Error(error instanceof Error ? error.message : 'Failed to analyze job description');
  }
}