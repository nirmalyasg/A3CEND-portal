import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function analyzeJobDescription(jobDescription: string) {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: "Extract key information from job descriptions in this exact JSON format: {\"title\": string, \"description\": string, \"skills\": string[], \"responsibilities\": string[], \"qualifications\": string[], \"department\": string, \"seniority\": string}"
        },
        {
          role: "user",
          content: jobDescription
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
    });

    const content = response.choices[0].message.content;

    if (!content) {
      throw new Error("Empty response from OpenAI");
    }

    return JSON.parse(content);

  } catch (error) {
    console.error("OpenAI API error:", error);
    throw new Error("Failed to analyze job description");
  }
}