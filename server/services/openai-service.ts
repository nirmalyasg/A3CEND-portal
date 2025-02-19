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

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: "You are an expert at analyzing job descriptions and extracting structured information. Format the response as a valid JSON object."
        },
        {
          role: "user",
          content: `Analyze this job description and extract key information:

${jobDescription}

Format the response as a JSON object with these exact fields:
{
  "title": "extracted job title",
  "description": "2-3 sentence summary",
  "responsibilities": ["list of key responsibilities"],
  "qualifications": ["list of required qualifications"],
  "department": "suggested department",
  "seniority": "job level (e.g. Junior, Mid-level, Senior)"
}`
        }
      ],
      response_format: { type: "json_object" }
    });

    if (!response.choices[0].message.content) {
      throw new Error('No content in OpenAI response');
    }

    let result;
    try {
      result = JSON.parse(response.choices[0].message.content);
    } catch (error) {
      console.error('Failed to parse OpenAI response:', error);
      throw new Error('Invalid response format from OpenAI');
    }

    // Validate the response structure
    if (!result.title || !result.description || !Array.isArray(result.responsibilities) || !Array.isArray(result.qualifications)) {
      throw new Error('Invalid response structure from OpenAI');
    }

    return result;
  } catch (error: any) {
    console.error('Error analyzing job description:', error);
    throw new Error('Failed to analyze job description: ' + (error.message || 'Unknown error'));
  }
}