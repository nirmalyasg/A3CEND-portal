import OpenAI from "openai";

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

    console.log("OpenAI response:", content);

    // Split the comma-separated list into an array and clean up each skill
    const skills = content.split(',').map(skill => skill.trim()).filter(skill => skill.length > 0);

    return skills;
  } catch (error) {
    console.error("Error analyzing text for skills:", error);
    throw error;
  }
}

async function extractTextFromPDF(pdfBuffer: Buffer): Promise<string> {
  try {
    console.log("Starting PDF parsing with buffer length:", pdfBuffer.length);

    // Check if buffer is valid
    if (!Buffer.isBuffer(pdfBuffer) || pdfBuffer.length === 0) {
      throw new Error('Invalid PDF buffer received');
    }

    // Import pdf-parse dynamically
    const pdfParse = await import('pdf-parse/lib/pdf-parse.js');

    const options = {
      pagerender: function(pageData: any) {
        return pageData.getTextContent().then(function(textContent: any) {
          let text = '';
          for (let item of textContent.items) {
            text += item.str + ' ';
          }
          return text;
        });
      }
    };

    const data = await pdfParse.default(pdfBuffer, options);
    const text = data.text.trim();

    if (text.length === 0) {
      throw new Error('Extracted text is empty');
    }

    console.log("Successfully extracted text:", {
      textLength: text.length,
      firstChars: text.substring(0, 100)
    });

    return text;
  } catch (error) {
    console.error("PDF parsing error:", {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
    throw new Error("Failed to extract text from PDF. The file might be corrupted or password protected.");
  }
}

async function extractSkillsFromResume(fileContent: string): Promise<string[]> {
  try {
    console.log("Starting skill extraction process");
    console.log("File content type:", typeof fileContent);
    console.log("File content length:", fileContent.length);

    // Step 1: Handle PDF content if needed
    let textContent = fileContent;
    if (fileContent.startsWith('%PDF')) {
      console.log("Detected PDF content, extracting text...");
      const buffer = Buffer.from(fileContent, 'binary');
      console.log("Created buffer from content:", {
        bufferLength: buffer.length,
        bufferType: typeof buffer,
        isBuffer: Buffer.isBuffer(buffer),
        startsWithPDF: buffer.toString().substring(0, 4) === '%PDF'
      });

      textContent = await extractTextFromPDF(buffer);

      if (!textContent || textContent.trim().length === 0) {
        throw new Error("Failed to extract readable content from PDF");
      }

      console.log("PDF text extracted successfully:", {
        length: textContent.length,
        preview: textContent.substring(0, 200)
      });
    } else {
      console.log("Content is not in PDF format, using as plain text");
    }

    // Step 2: Analyze the text content for skills
    console.log("Analyzing text for skills...");
    const skills = await analyzeTextForSkills(textContent);

    if (skills.length === 0) {
      throw new Error("No skills were found in the document. Please ensure the resume contains relevant skill information.");
    }

    console.log(`Successfully extracted ${skills.length} skills:`, skills);
    return skills;

  } catch (error) {
    console.error("Error in skill extraction process:", {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      fileContentLength: fileContent.length,
      fileContentType: typeof fileContent
    });
    throw error;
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
    console.log("Starting skill gap analysis");
    console.log("Framework skills:", frameworkSkills);
    console.log("Current skills:", currentSkills);

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: `You are an expert career advisor and skills analyst. Analyze the gap between required framework skills and current skills from a resume.
Consider semantic similarities between skills - for example, "Data Analysis" and "Statistical Analysis" are related skills.
Provide a comprehensive analysis focusing on:
1. Missing critical skills (accounting for semantic similarities)
2. Partially covered skills (where the user has related but not exact skills)
3. Areas of strength (where user's skills exceed or match requirements)

Provide a detailed analysis in JSON format with the following structure:
{
  "gaps": ["list of missing critical skills, considering semantic matches"],
  "analysis": "detailed analysis explaining skill gaps, partial matches, and strengths",
  "recommendations": ["list of specific actions or learning paths to address the gaps"]
}`
        },
        {
          role: "user",
          content: JSON.stringify({
            frameworkSkills,
            currentSkills
          })
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 1000
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No response content from OpenAI");
    }

    console.log("OpenAI analysis response:", content);
    return JSON.parse(content);

  } catch (error) {
    console.error("Error analyzing skill gaps:", error);
    throw error;
  }
}

// Export all functions at once to avoid duplicate exports
export {
  analyzeTextForSkills,
  extractSkillsFromResume,
  analyzeSkillGaps,
};