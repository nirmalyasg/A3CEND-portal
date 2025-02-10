import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function extractTextFromPDF(pdfBuffer: Buffer): Promise<string> {
  try {
    console.log("Starting PDF parsing with buffer length:", pdfBuffer.length);

    // Check if buffer is valid
    if (!Buffer.isBuffer(pdfBuffer) || pdfBuffer.length === 0) {
      throw new Error('Invalid PDF buffer received');
    }

    // Import pdf-parse dynamically
    const pdfParse = await import('pdf-parse/lib/pdf-parse.js');

    // First attempt: Try parsing with default options
    try {
      console.log("Attempting first parse with default options");
      const data = await pdfParse.default(pdfBuffer);
      if (data.text && data.text.trim().length > 0) {
        return data.text.trim();
      }
      console.log("First parse returned empty text, trying with modified options");
    } catch (parseError) {
      console.log("First parse attempt failed:", parseError);
    }

    // Second attempt: Try with modified options
    try {
      console.log("Attempting second parse with modified options");
      const options = {
        pagerender: function(pageData: any) {
          const renderOptions = {
            normalizeWhitespace: false,
            disableCombineTextItems: false
          };
          return pageData.getTextContent(renderOptions).then(function(textContent: any) {
            let lastY, text = '';
            for (let item of textContent.items) {
              if (lastY == item.transform[5] || !lastY){
                text += item.str;
              } else {
                text += '\n' + item.str;
              }    
              lastY = item.transform[5];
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
    } catch (parseError) {
      console.error("Second parse attempt failed:", parseError);
      throw parseError;
    }
  } catch (error) {
    console.error("PDF parsing error:", {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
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
    console.log("File content type:", typeof fileContent);
    console.log("File content length:", fileContent.length);

    // Step 1: Handle PDF content if needed
    let textContent = fileContent;
    if (fileContent.startsWith('%PDF')) {
      console.log("Detected PDF content, extracting text...");
      // Create buffer from binary content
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