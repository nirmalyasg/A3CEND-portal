import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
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
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert at analyzing job descriptions. Extract key information and structure it appropriately."
        },
        {
          role: "user",
          content: `Please analyze this job description and extract key information. Return a JSON object with the following structure:
          {
            "title": "job title",
            "description": "brief role description (2-3 sentences max)",
            "responsibilities": ["list", "of", "key", "responsibilities"],
            "qualifications": ["list", "of", "required", "qualifications"],
            "department": "suggested department",
            "seniority": "job level (e.g. Junior, Mid-level, Senior)"
          }

          Job Description:
          ${jobDescription}`
        }
      ],
      response_format: { type: "json_object" }
    });

    if (!response.choices[0].message.content) {
      throw new Error('No content in OpenAI response');
    }

    const result = JSON.parse(response.choices[0].message.content);
    return result;
  } catch (error) {
    console.error('Error analyzing job description:', error);
    throw new Error('Failed to analyze job description');
  }
}