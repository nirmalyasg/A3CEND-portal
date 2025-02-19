import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function analyzeJobDescription(jobDescription: string) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key is not configured');
    }

    // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "Extract job details in JSON format with these fields: title, description, responsibilities (array), qualifications (array), department, seniority"
        },
        {
          role: "user",
          content: jobDescription
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.7
    });

    const content = response.choices[0].message.content;
    console.log('Raw OpenAI Response:', content);

    if (!content) {
      throw new Error('Empty response from OpenAI');
    }

    const result = JSON.parse(content);
    return {
      title: result.title,
      description: result.description,
      responsibilities: result.responsibilities,
      qualifications: result.qualifications,
      department: result.department,
      seniority: result.seniority
    };
  } catch (error) {
    console.error('OpenAI Analysis Error:', error);
    throw new Error(error instanceof Error ? error.message : 'Failed to analyze job description');
  }
}