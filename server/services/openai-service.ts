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
    Given a job description, extract and return information that matches our role table fields and requirements:

    Role Table Fields:
    - name (string): The title/name of the role
    - description (string): A clear, concise description
    - departmentId (number): We'll map this later from department name
    - isProjectRole (boolean): Set to true for project-based roles
    - createdAt: (handled by system)
    - updatedAt: (handled by system)

    Extract and structure the information in this format:
    {
      "title": "The role title/name",
      "description": "A concise 2-3 sentence description",
      "responsibilities": ["List of key responsibilities"],
      "qualifications": ["List of required qualifications"],
      "department": "Suggested department name",
      "seniority": "Job level (e.g. Junior, Mid-level, Senior)"
    }

    Ensure your response is a valid JSON object with these exact fields.`;

    console.log('Analyzing job description with OpenAI:', jobDescription);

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
      temperature: 0.3
    });

    if (!response.choices[0].message.content) {
      throw new Error('No content in OpenAI response');
    }

    const content = response.choices[0].message.content.trim();
    console.log('Raw OpenAI Response:', content);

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