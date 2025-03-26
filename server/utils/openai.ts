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

    // Log file size in MB for better debugging
    const fileSizeMB = pdfBuffer.length / (1024 * 1024);
    console.log(`Attempting PDF extraction with buffer size: ${pdfBuffer.length} bytes (${fileSizeMB.toFixed(2)} MB)`);
    
    // Check if file is very large
    const isVeryLarge = pdfBuffer.length > 10 * 1024 * 1024; // Greater than 10MB
    if (isVeryLarge) {
      console.log("Large PDF detected, using optimized extraction approach");
    }
    
    // First attempt: Standard pdf-parse with options for large files
    try {
      const pdfParse = await import('pdf-parse/lib/pdf-parse.js');
      
      // For large files, use more restrictive options
      const options: any = isVeryLarge ? {
        // For very large files, limit to first 10 pages
        max: 10,
        // Set a reasonable timeout for large files
        timeout: 60000, // 60 seconds
        pagerender: (pageData: any) => {
          // Extract only text content from each page
          return pageData.getTextContent({ normalizeWhitespace: true })
            .then((textContent: any) => {
              let text = '';
              textContent.items.forEach((item: any) => {
                text += item.str + ' ';
              });
              return text;
            });
        }
      } : {
        // For smaller files, parse all pages
        max: 0
      };
      
      console.log(`Using pdf-parse with options: ${JSON.stringify(options)}`);
      const data = await pdfParse.default(pdfBuffer, options);
      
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
    
    // Second attempt for large files: Extract text page by page
    if (isVeryLarge) {
      try {
        console.log("Attempting page-by-page extraction for large PDF");
        const pdfParse = await import('pdf-parse/lib/pdf-parse.js');
        
        // Try to get the number of pages first
        const metadata = await pdfParse.default(pdfBuffer, { max: 1 });
        const pageCount = metadata.numpages || 0;
        console.log(`PDF has ${pageCount} pages, extracting text from first 5 pages`);
        
        // Extract text from first 5 pages only
        let allText = '';
        const pagesToExtract = Math.min(5, pageCount);
        
        for (let i = 1; i <= pagesToExtract; i++) {
          try {
            const pageData = await pdfParse.default(pdfBuffer, { 
              max: 1, 
              pagerender: (pageData: any) => pageData.getTextContent().then((content: any) => {
                let text = '';
                content.items.forEach((item: any) => text += item.str + ' ');
                return text;
              })
            });
            allText += pageData.text + ' ';
            console.log(`Extracted text from page ${i}, length: ${pageData.text.length}`);
          } catch (pageError) {
            console.error(`Error extracting page ${i}:`, pageError);
          }
        }
        
        if (allText.length > 100) {
          console.log(`Successfully extracted ${allText.length} characters using page-by-page method`);
          return allText.trim();
        }
      } catch (pageByPageError) {
        console.error("Page-by-page extraction failed:", pageByPageError);
      }
    }
    
    // Third attempt: Raw Buffer extraction with pattern matching (for some problematic PDFs)
    try {
      console.log("Attempting raw buffer pattern extraction");
      
      // For very large files, just process a sample of the buffer
      const bufferToProcess = isVeryLarge 
        ? pdfBuffer.slice(0, 1024 * 1024) // First 1MB for very large files
        : pdfBuffer;
      
      // Convert buffer to string directly - this sometimes works for PDFs with simple text encoding
      const rawText = bufferToProcess.toString('utf8');
      // Extract anything that looks like text
      const textMatches = rawText.match(/[A-Za-z0-9\s.,;:'"!?()[\]{}\/\\<>@#$%^&*=+_-]{10,}/g);
      
      if (textMatches && textMatches.length > 0) {
        const extractedText = textMatches.join(' ').trim();
        if (extractedText.length > 100) {
          console.log(`Extracted ${extractedText.length} chars with raw buffer method`);
          if (isVeryLarge) {
            console.log("Note: Only extracted from the first portion of the document due to size");
          }
          return extractedText;
        }
      }
    } catch (rawError) {
      console.error("Raw buffer extraction failed:", rawError);
    }
    
    // Final attempt for very large files: Extract metadata and return partial content
    if (isVeryLarge) {
      console.log("Document is very large, returning partial content notification");
      return `This is a large document (${fileSizeMB.toFixed(2)} MB) that couldn't be fully processed. The system extracted a sample from the beginning of the document for analysis. [Document size: ${pdfBuffer.length} bytes]`;
    }
    
    // If we've reached here, all methods failed to extract sufficient text
    console.error("All PDF extraction methods failed");
    throw new Error(`Could not extract meaningful text from PDF (size: ${fileSizeMB.toFixed(2)} MB)`);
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
    
    // Handle very large documents by chunking and processing only key sections
    let contentToAnalyze = assessmentContent;
    let isLargeDocument = false;
    
    // Document size thresholds
    const LARGE_DOC_THRESHOLD = 100000; // 100K chars
    const MAX_GPT4_SIZE = 60000; // Safe size for GPT-4
    
    if (assessmentContent.length > LARGE_DOC_THRESHOLD) {
      isLargeDocument = true;
      console.log(`Very large document detected (${assessmentContent.length} chars). Performing intelligent extraction.`);
      
      // Try to identify key sections from the document to extract
      // Look for sections like "Summary", "Competencies", "Strengths", "Development Areas", etc.
      const sectionPatterns = [
        { pattern: /(?:executive\s+summary|summary\s+of\s+findings|assessment\s+summary)/i, importance: 5 },
        { pattern: /(?:strengths|areas\s+of\s+strength|strong\s+competencies|key\s+strengths)/i, importance: 5 },
        { pattern: /(?:development\s+areas|areas\s+for\s+improvement|improvement\s+opportunities|weaknesses|areas\s+to\s+develop)/i, importance: 5 },
        { pattern: /(?:competencies|skills\s+assessment|competency\s+evaluation|skill\s+profile)/i, importance: 4 },
        { pattern: /(?:recommendations|suggested\s+actions|development\s+plan|action\s+items)/i, importance: 4 },
        { pattern: /(?:performance\s+metrics|ratings|numerical\s+scores|assessment\s+ratings)/i, importance: 3 },
        { pattern: /(?:conclusion|final\s+thoughts|overall\s+assessment|summary\s+conclusion)/i, importance: 3 }
      ];
      
      // Extract chunks of text around key sections
      let extractedChunks: string[] = [];
      const chunkWindowSize = 3000; // Characters before and after the matched section
      
      // First extract intro (first 5000 chars)
      extractedChunks.push(assessmentContent.substring(0, 5000));
      
      // Then find and extract sections
      sectionPatterns.forEach(({ pattern, importance }) => {
        // Create an array to hold all matches
        let allMatches: RegExpExecArray[] = [];
        const regex = new RegExp(pattern, 'gi');
        let match: RegExpExecArray | null;
        
        // Use exec in a loop to find all matches
        while ((match = regex.exec(assessmentContent)) !== null) {
          if (match.index !== undefined) {
            allMatches.push(match);
          }
        }
        
        // Process each match
        allMatches.forEach(match => {
          if (match.index === undefined) return;
          
          const startPos = Math.max(0, match.index - chunkWindowSize);
          const endPos = Math.min(assessmentContent.length, match.index + chunkWindowSize);
          
          // Extract the section with context
          extractedChunks.push(assessmentContent.substring(startPos, endPos));
        });
      });
      
      // Combine chunks, remove duplicates using a simple approach that works with ES5
      const uniqueChunksMap: {[key: string]: boolean} = {};
      const uniqueChunks = extractedChunks.filter(chunk => {
        if (uniqueChunksMap[chunk]) {
          return false;
        }
        uniqueChunksMap[chunk] = true;
        return true;
      });
      
      let combinedChunks = uniqueChunks.join("\n\n");
      
      // If still too large, truncate
      if (combinedChunks.length > MAX_GPT4_SIZE) {
        combinedChunks = combinedChunks.substring(0, MAX_GPT4_SIZE) + 
          "\n\n... [Document truncated due to size. Analysis based on available sections.]\n\n";
      }
      
      contentToAnalyze = combinedChunks;
      console.log(`Extracted ${contentToAnalyze.length} characters from key sections for analysis`);
    } else if (assessmentContent.length > MAX_GPT4_SIZE) {
      // For moderately large documents, simple truncation
      contentToAnalyze = assessmentContent.substring(0, MAX_GPT4_SIZE) + 
        "... [Content truncated due to length]";
      console.log(`Using ${contentToAnalyze.length} characters for analysis (truncated)`);
    } else {
      console.log(`Using full document (${contentToAnalyze.length} characters) for analysis`);
    }

    // For very short content, let's use a fallback approach
    if (contentToAnalyze.length < 100) {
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
    
    // Add timeout handling - extend for large documents
    const timeoutDuration = isLargeDocument ? 120000 : 60000; // 120 seconds for large docs, 60 for normal
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(new Error(`OpenAI request timed out after ${timeoutDuration/1000} seconds`));
      }, timeoutDuration);
    });
    
    // Construct a prompt that acknowledges large document handling
    let systemPrompt = `You are an expert assessment analyst specializing in professional development and competency evaluations.
Analyze the assessment report and extract key insights about the individual's strengths and development areas.`;

    if (isLargeDocument) {
      systemPrompt += `\n\nNote: This is a large document that has been processed to extract key sections. 
Focus your analysis on the provided sections, which include the introduction and important parts of the assessment.`;
    }

    systemPrompt += `\n\nFormat your response EXACTLY as a JSON object with this structure:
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
- If the document appears to be an invalid or corrupted assessment, note this in your analysis`;
    
    const apiPromise = openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: contentToAnalyze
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
      
      // For large documents, add a note to the summary
      let finalSummary = result.summary;
      if (isLargeDocument) {
        finalSummary = "This analysis is based on key sections extracted from a large assessment document. " + finalSummary;
      }
      
      return {
        summary: finalSummary,
        strengths: result.strengths,
        developmentAreas: result.developmentAreas,
        recommendations: result.recommendations
      };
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
  openai,
  analyzeTextForSkills,
  analyzeSkillGaps,
  extractSkillsFromResume,
  summarizeCourseContent,
  analyzeCourseContentRelevance,
  analyzeAssessmentReport
};