import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function extractTextFromPDF(pdfBuffer: Buffer): Promise<string> {
  try {
    console.log("Starting PDF parsing...");
    const pdfParse = await import('pdf-parse');
    const data = await pdfParse.default(pdfBuffer);

    if (!data || !data.text) {
      throw new Error('PDF parsing resulted in empty content');
    }

    console.log("PDF parsing completed. Extracted text length:", data.text.length);
    console.log("First 200 characters of extracted text:", data.text.substring(0, 200));

    return data.text.trim();
  } catch (error) {
    console.error("Error parsing PDF:", error);
    throw new Error("Failed to extract text from PDF. The file might be corrupted or password protected.");
  }
}

async function analyzeTextForSkills(text: string): Promise<string[]> {
  try {
    console.log("Starting skill analysis with text length:", text.length);

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: `You are an expert resume analyzer focused on identifying technical and professional skills.
Your task is to extract all skills mentioned in the text.

Look for skills in these categories:
1. Technical skills (programming languages, tools, platforms)
2. Professional skills (leadership, project management)
3. Industry-specific skills
4. Certifications and qualifications

Guidelines:
- Focus on concrete skills, not general descriptions
- Include technologies, methodologies, and frameworks
- Consider both hard and soft skills
- Look for skills in all sections (summary, experience, education)

Return ONLY a JSON object with a 'skills' array containing unique skills found.`
        },
        {
          role: "user",
          content: text
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 1000
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No response content from OpenAI");
    }

    console.log("OpenAI response:", content);

    const result = JSON.parse(content);
    if (!Array.isArray(result.skills)) {
      throw new Error("Invalid response format: skills array not found");
    }

    return result.skills;

  } catch (error) {
    console.error("Error analyzing text for skills:", error);
    throw error;
  }
}

export async function extractSkillsFromResume(fileContent: string): Promise<string[]> {
  try {
    console.log("Starting skill extraction process");

    // Step 1: Handle PDF content if needed
    let textContent = fileContent;
    if (fileContent.startsWith('%PDF')) {
      console.log("Detected PDF content, extracting text...");
      textContent = await extractTextFromPDF(Buffer.from(fileContent));
      console.log("PDF text extracted successfully");
    }

    if (!textContent.trim()) {
      throw new Error("No readable content found in the document");
    }

    // Step 2: Analyze the text content for skills
    console.log("Analyzing text for skills...");
    const skills = await analyzeTextForSkills(textContent);

    if (skills.length === 0) {
      throw new Error("No skills were found in the document. Please ensure the resume contains relevant skill information.");
    }

    console.log(`Successfully extracted ${skills.length} skills`);
    return skills;

  } catch (error) {
    console.error("Error in skill extraction process:", error);
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("Failed to extract skills from resume");
  }
}