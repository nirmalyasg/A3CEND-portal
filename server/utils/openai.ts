import OpenAI from "openai";

if (!process.env.OPENAI_API_KEY) {
  throw new Error('OPENAI_API_KEY is required');
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function analyzeTextForSkills(text: string): Promise<string[]> {
  try {
    console.log("Starting skill analysis with text length:", text.length);

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: `You are an expert resume analyzer focused on identifying technical and professional skills.
Extract all relevant skills from the resume text and format them as a comma-separated list.

Look for skills in these categories:
1. Technical skills (programming languages, tools, platforms)
2. Professional skills (leadership, project management)
3. Industry-specific skills (specific to their field like pharma, healthcare, etc.)
4. Management and analytical skills
5. Tools and software proficiency

Guidelines:
- Extract specific, concrete skills (not general descriptions)
- Include methodologies, frameworks, and techniques
- Consider both hard and soft skills
- Look for skills across all sections (experience, education, etc.)
- Format each skill as a proper noun (e.g., "Strategic Planning" not "strategic planning")
- Return only the comma-separated list of skills, nothing else`
        },
        {
          role: "user",
          content: text
        }
      ],
      temperature: 0.3,
      max_tokens: 1000
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No response content from OpenAI");
    }

    const skills = content.split(',').map(skill => skill.trim()).filter(skill => skill.length > 0);
    return skills;
  } catch (error) {
    console.error("Error analyzing text for skills:", error);
    throw error;
  }
}

async function extractTextFromPDF(pdfBuffer: Buffer): Promise<string> {
  try {
    if (!Buffer.isBuffer(pdfBuffer) || pdfBuffer.length === 0) {
      throw new Error('Invalid PDF buffer received');
    }

    const pdfParse = await import('pdf-parse/lib/pdf-parse.js');
    const data = await pdfParse.default(pdfBuffer);
    const text = data.text.trim();

    if (text.length === 0) {
      throw new Error('Extracted text is empty');
    }

    return text;
  } catch (error) {
    console.error("PDF parsing error:", error);
    throw new Error("Failed to extract text from PDF");
  }
}

async function analyzeSkillGaps(
  frameworkSkills: { name: string; description: string }[],
  currentSkills: string[]
): Promise<{
  gaps: string[];
  analysis: string;
  recommendations: string[];
}> {
  try {
    if (!Array.isArray(frameworkSkills) || !Array.isArray(currentSkills)) {
      throw new Error("Invalid input: Both arguments must be arrays");
    }

    if (frameworkSkills.length === 0 || currentSkills.length === 0) {
      throw new Error("Empty input: Both framework skills and current skills are required");
    }

    const prompt = `You are an expert career advisor and skills analyst. Analyze the gap between required framework skills and current skills.
Consider semantic similarities between skills (e.g., "Data Analysis" and "Statistical Analysis" are related).
Focus on:
1. Missing critical skills (accounting for semantic matches)
2. Partially covered skills (where user has related but not exact skills)
3. Areas of strength (where user's skills match or exceed requirements)

Return a JSON object with:
{
  "gaps": ["specific missing critical skills"],
  "analysis": "detailed gap analysis explanation",
  "recommendations": ["specific learning recommendations"]
}`;

    console.log('Making OpenAI API call with:', {
      frameworkSkillsCount: frameworkSkills.length,
      currentSkillsCount: currentSkills.length,
      frameworkSkills: frameworkSkills,
      currentSkills: currentSkills
    });

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: prompt
        },
        {
          role: "user",
          content: JSON.stringify({
            required_skills: frameworkSkills,
            current_skills: currentSkills
          })
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 2000
    });

    const content = response.choices[0].message.content;
    if (!content) {
      console.error('Empty response from OpenAI');
      throw new Error("Empty response from OpenAI");
    }

    console.log('OpenAI raw response:', content);

    try {
      const result = JSON.parse(content);

      // Validate response structure
      if (!result.gaps || !result.analysis || !result.recommendations) {
        console.error('Invalid response structure:', result);
        throw new Error("Invalid response structure from OpenAI");
      }

      return result;
    } catch (parseError) {
      console.error("Failed to parse OpenAI response:", content);
      throw new Error("Failed to parse skill analysis response");
    }
  } catch (error) {
    console.error("Error in skill gap analysis:", error);
    throw error;
  }
}

async function extractSkillsFromResume(fileContent: string): Promise<string[]> {
  try {
    console.log("Starting skill extraction process");

    let textContent = fileContent;
    if (fileContent.startsWith('%PDF')) {
      const buffer = Buffer.from(fileContent, 'binary');
      textContent = await extractTextFromPDF(buffer);
    }

    const skills = await analyzeTextForSkills(textContent);
    if (!skills.length) {
      throw new Error("No skills were found in the document");
    }

    return skills;
  } catch (error) {
    console.error("Error in skill extraction process:", error);
    throw error;
  }
}

export {
  analyzeTextForSkills,
  analyzeSkillGaps,
  extractSkillsFromResume
};