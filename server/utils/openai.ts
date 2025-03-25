import OpenAI from "openai";

if (!process.env.OPENAI_API_KEY) {
  throw new Error('OPENAI_API_KEY is required');
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// This function is implemented below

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

    console.log(`Attempting PDF extraction with buffer size: ${pdfBuffer.length} bytes`);
    
    // First attempt: Standard pdf-parse
    try {
      const pdfParse = await import('pdf-parse/lib/pdf-parse.js');
      const data = await pdfParse.default(pdfBuffer, {
        // Setting max pages to 0 means parse all pages
        max: 0
      });
      
      const text = data.text.trim();
      
      if (text && text.length > 100) {
        console.log(`Successfully extracted ${text.length} characters with standard pdf-parse`);
        return text;
      }
      console.log(`Standard pdf-parse produced insufficient text (${text.length} chars), trying fallback methods`);
    } catch (standardError) {
      console.error("Standard PDF parsing failed:", standardError);
      // Continue to fallback methods
    }
    
    // Second attempt: Raw Buffer extraction (for some problematic PDFs)
    try {
      // Convert buffer to string directly - this sometimes works for PDFs with simple text encoding
      const rawText = pdfBuffer.toString('utf8');
      // Extract anything that looks like text
      const textMatches = rawText.match(/[A-Za-z0-9\s.,;:'"!?()[\]{}\/\\<>@#$%^&*=+_-]{10,}/g);
      
      if (textMatches && textMatches.length > 0) {
        const extractedText = textMatches.join(' ').trim();
        if (extractedText.length > 100) {
          console.log(`Extracted ${extractedText.length} chars with raw buffer method`);
          return extractedText;
        }
      }
    } catch (rawError) {
      console.error("Raw buffer extraction failed:", rawError);
    }
    
    // If we've reached here, both methods failed to extract sufficient text
    console.error("All PDF extraction methods failed");
    throw new Error("Could not extract meaningful text from PDF");
  } catch (error) {
    console.error("PDF parsing error:", error);
    throw new Error(`Failed to extract text from PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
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

Format your response EXACTLY as a JSON object with this structure:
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

// Add new function for course content summarization
async function summarizeCourseContent(content: string): Promise<{
  summary: string;
  keyPoints: string[];
  estimatedReadingTime: number;
}> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: `You are a learning content analyst. Analyze the provided course content and create:
1. A concise summary
2. Key learning points
3. Estimated reading time in minutes

Format your response as a JSON object with this structure:
{
  "summary": "concise summary",
  "keyPoints": ["key point 1", "key point 2", ...],
  "estimatedReadingTime": number
}`
        },
        {
          role: "user",
          content
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 1000
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");

    return {
      summary: result.summary || "",
      keyPoints: result.keyPoints || [],
      estimatedReadingTime: result.estimatedReadingTime || 
        Math.ceil(content.split(/\s+/).length / 200) // Fallback: ~200 words per minute
    };
  } catch (error) {
    console.error("Error summarizing course content:", error);
    throw error;
  }
}

// Add new function to analyze content relevance to course objectives
async function analyzeCourseContentRelevance(
  content: string,
  courseObjectives: string[]
): Promise<{
  relevanceScore: number;
  analysis: string;
  recommendations: string[];
}> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: `You are a learning content analyst. Analyze how well the content matches the course objectives.
Provide:
1. A relevance score (0-100)
2. Brief analysis
3. Recommendations for improvement

Format as JSON:
{
  "relevanceScore": number,
  "analysis": "string",
  "recommendations": ["string"]
}`
        },
        {
          role: "user",
          content: JSON.stringify({
            content,
            objectives: courseObjectives
          })
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 1000
    });

    return JSON.parse(response.choices[0].message.content || "{}");
  } catch (error) {
    console.error("Error analyzing content relevance:", error);
    throw error;
  }
}

/**
 * Analyzes an assessment report to extract insights about a user's strengths and development areas
 * @param assessmentContent Text content of the assessment report
 * @returns Structured insights including summary, strengths, and development areas
 */
async function analyzeAssessmentReport(assessmentContent: string): Promise<{
  summary: string;
  strengths: string[];
  developmentAreas: string[];
  recommendations: string[];
}> {
  try {
    // Validate incoming content
    if (!assessmentContent || assessmentContent.length < 10) {
      throw new Error(`Invalid assessment content: Too short (${assessmentContent.length} chars)`);
    }

    console.log("Starting assessment report analysis with text length:", assessmentContent.length);
    
    // If text is very long, truncate it to avoid OpenAI token limits
    const truncatedContent = assessmentContent.length > 60000 
      ? assessmentContent.substring(0, 60000) + "... [Content truncated due to length]"
      : assessmentContent;
    
    console.log(`Using ${truncatedContent.length} characters for analysis`);

    // For very short content, let's use a fallback approach
    if (truncatedContent.length < 100) {
      console.log("Assessment content is very short, using simple analysis");
      return {
        summary: "The provided assessment document appears to be incomplete or contains minimal text. A proper analysis couldn't be performed.",
        strengths: ["Document requires review", "Unable to extract meaningful strengths from limited content"],
        developmentAreas: ["Document needs proper upload", "Assessment report may need to be rescanned or reformatted"],
        recommendations: ["Reupload a complete assessment report", "Ensure the PDF is properly formatted and not password protected"]
      };
    }

    // Check if OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      console.error("OPENAI_API_KEY is missing or invalid");
      throw new Error("OpenAI API key is not configured. Please contact system administrator.");
    }

    console.log("Making OpenAI API request for assessment analysis");
    
    // Add timeout handling
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(new Error("OpenAI request timed out after 60 seconds"));
      }, 60000);
    });
    
    const apiPromise = openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: `You are an expert assessment analyst specializing in professional development and competency evaluations.
Analyze the assessment report and extract key insights about the individual's strengths and development areas.

Format your response EXACTLY as a JSON object with this structure:
{
  "summary": "A concise overview of the assessment findings (2-3 sentences)",
  "strengths": ["List of specific strength areas identified", "Include 3-5 key strengths"],
  "developmentAreas": ["List of specific development areas identified", "Include 3-5 key development needs"],
  "recommendations": ["Specific development recommendations", "Include 3-5 actionable suggestions"]
}

Guidelines:
- Focus on competencies, skills, and behavioral patterns
- Be specific and concrete (avoid vague statements)
- Use professional development terminology
- Base all insights strictly on content from the assessment
- Identify patterns across different assessment sections
- Ensure recommendations directly address development areas
- If the document appears to be an invalid or corrupted assessment, note this in your analysis`
        },
        {
          role: "user",
          content: truncatedContent
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 1500
    });
    
    // Race the API promise against a timeout
    const response = await Promise.race([apiPromise, timeoutPromise]);

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response content from OpenAI");
    }

    console.log('Assessment analysis raw response length:', content.length);
    console.log('Assessment analysis raw response (first 200 chars):', content.substring(0, 200));

    try {
      const result = JSON.parse(content);

      // Validate response structure
      if (!result.summary || !result.strengths || !result.developmentAreas || !result.recommendations) {
        console.error('Invalid assessment analysis structure:', result);
        
        // Return a fallback response with information about the issue
        return {
          summary: "The system was unable to properly analyze this assessment document. It may be in an unsupported format or contain insufficient assessment data.",
          strengths: ["Unable to extract strengths from document"],
          developmentAreas: ["Document analysis failed", "May require manual review"],
          recommendations: ["Try uploading a different format of the assessment document", "Contact support if the issue persists"]
        };
      }

      return result;
    } catch (parseError) {
      console.error("Failed to parse OpenAI assessment analysis:", parseError);
      // Return a fallback response for JSON parsing errors
      return {
        summary: "The assessment analysis completed but produced results in an unexpected format.",
        strengths: ["Document processed successfully but results need review"],
        developmentAreas: ["System encountered format issues with analysis results"],
        recommendations: ["Try again with a cleaner document", "Contact support if the issue persists"]
      };
    }
  } catch (error) {
    console.error("Error analyzing assessment report:", error);
    
    // For any errors, provide a graceful fallback
    return {
      summary: "The system encountered an issue while analyzing your assessment document.",
      strengths: ["Document was processed but analysis failed to complete"],
      developmentAreas: ["System error during document analysis"],
      recommendations: [
        "Try again later", 
        "Ensure your document is a proper assessment report", 
        `Error details: ${error instanceof Error ? error.message : "Unknown error"}`
      ]
    };
  }
}

export {
  analyzeTextForSkills,
  analyzeSkillGaps,
  extractSkillsFromResume,
  summarizeCourseContent,
  analyzeCourseContentRelevance,
  analyzeAssessmentReport
};