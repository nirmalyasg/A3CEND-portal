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
/**
 * Intelligently chunks a large document into meaningful sections
 * @param fullText Full text content of the document
 * @param maxChunkSize Maximum size of each chunk in characters
 * @returns Array of text chunks with metadata
 */
interface TextChunk {
  text: string;
  sectionTitle?: string;
  importance: number;
  position: number;
}

function chunkDocument(fullText: string, maxChunkSize: number = 4000): TextChunk[] {
  console.log(`Starting document chunking (total length: ${fullText.length} chars)`);
  
  // Define section patterns to look for
  const sectionPatterns = [
    { pattern: /(?:executive\s+summary|summary\s+of\s+findings|assessment\s+summary|overview)/i, title: "Summary", importance: 5 },
    { pattern: /(?:strengths|areas\s+of\s+strength|strong\s+competencies|key\s+strengths|positive\s+attributes)/i, title: "Strengths", importance: 5 },
    { pattern: /(?:development\s+areas|areas\s+for\s+improvement|improvement\s+opportunities|weaknesses|areas\s+to\s+develop|growth\s+opportunities)/i, title: "Development Areas", importance: 5 },
    { pattern: /(?:competencies|skills\s+assessment|competency\s+evaluation|skill\s+profile|capabilities|abilities)/i, title: "Competencies", importance: 4 },
    { pattern: /(?:recommendations|suggested\s+actions|development\s+plan|action\s+items|next\s+steps|coaching\s+advice)/i, title: "Recommendations", importance: 4 },
    { pattern: /(?:performance\s+metrics|ratings|numerical\s+scores|assessment\s+ratings|evaluation\s+scores)/i, title: "Ratings", importance: 3 },
    { pattern: /(?:conclusion|final\s+thoughts|overall\s+assessment|summary\s+conclusion|closing\s+remarks)/i, title: "Conclusion", importance: 3 },
    { pattern: /(?:leadership\s+skills|leadership\s+competencies|leadership\s+abilities|management\s+skills)/i, title: "Leadership", importance: 4 },
    { pattern: /(?:technical\s+skills|technical\s+competencies|technical\s+abilities|technical\s+knowledge)/i, title: "Technical Skills", importance: 4 },
    { pattern: /(?:interpersonal\s+skills|communication\s+skills|teamwork|collaboration)/i, title: "Interpersonal Skills", importance: 4 }
  ];
  
  // Create chunks array
  let chunks: TextChunk[] = [];
  
  // Always include introduction (first chunk)
  const introSize = Math.min(fullText.length, 2000);
  chunks.push({
    text: fullText.substring(0, introSize),
    sectionTitle: "Introduction",
    importance: 4,
    position: 0
  });
  
  // Find sections based on patterns
  sectionPatterns.forEach(({ pattern, title, importance }) => {
    const regex = new RegExp(pattern, 'gi');
    let match: RegExpExecArray | null;
    
    // Find all matches of this pattern
    while ((match = regex.exec(fullText)) !== null) {
      if (match.index === undefined) continue;
      
      // Determine chunk boundaries
      const startPos = Math.max(0, match.index - 500); // Include some context before
      const remainingLength = fullText.length - startPos;
      const endPos = Math.min(fullText.length, startPos + Math.min(maxChunkSize, remainingLength));
      
      // Get the chunk text
      const chunkText = fullText.substring(startPos, endPos);
      
      // Add to chunks array with metadata
      chunks.push({
        text: chunkText,
        sectionTitle: title,
        importance: importance,
        position: match.index
      });
    }
  });
  
  // Sort chunks by position to maintain document order
  chunks.sort((a, b) => a.position - b.position);
  
  // Deduplicate heavily overlapping chunks
  const finalChunks: TextChunk[] = [];
  const overlapThreshold = 0.7; // 70% overlap threshold
  
  chunks.forEach((chunk, index) => {
    // Skip if this chunk is too similar to the previous one
    if (index > 0) {
      const prevChunk = chunks[index - 1];
      const smallerLength = Math.min(chunk.text.length, prevChunk.text.length);
      const overlapSize = smallerLength * overlapThreshold;
      
      // Check if chunk overlaps significantly with previous
      if (
        chunk.text.substring(0, overlapSize) === 
        prevChunk.text.substring(prevChunk.text.length - overlapSize)
      ) {
        // Skip this chunk as it heavily overlaps
        return;
      }
    }
    
    finalChunks.push(chunk);
  });
  
  console.log(`Created ${finalChunks.length} chunks after deduplication`);
  return finalChunks;
}

/**
 * Analyzes assessment report chunks with OpenAI and merges results
 * @param chunks Array of document chunks to analyze
 * @returns Merged analysis results
 */
async function analyzeDocumentChunks(chunks: TextChunk[]): Promise<{
  summary: string;
  strengths: string[];
  developmentAreas: string[];
  recommendations: string[];
}> {
  // Define maximum tokens for each model
  const GPT4_MAX_TOKENS = 6000;
  
  // Skip if no chunks
  if (!chunks.length) {
    throw new Error("No document chunks to analyze");
  }
  
  // If only one small chunk exists, analyze directly
  if (chunks.length === 1 && chunks[0].text.length < 5000) {
    return analyzeAssessmentChunk(chunks[0].text);
  }
  
  console.log(`Processing ${chunks.length} document chunks`);
  
  // Sort chunks by importance
  const sortedChunks = [...chunks].sort((a, b) => {
    // First priority: importance
    if (b.importance !== a.importance) {
      return b.importance - a.importance;
    }
    // Second priority: position (earlier in document)
    return a.position - b.position;
  });
  
  // Take most important chunks up to token limit
  const selectedChunks: TextChunk[] = [];
  let currentTokenEstimate = 0;
  
  for (const chunk of sortedChunks) {
    // Very rough token estimate (chars/4)
    const chunkTokens = Math.ceil(chunk.text.length / 4);
    
    if (currentTokenEstimate + chunkTokens <= GPT4_MAX_TOKENS) {
      selectedChunks.push(chunk);
      currentTokenEstimate += chunkTokens;
    } else if (selectedChunks.length === 0) {
      // If first chunk is already too big, truncate it
      const truncatedChunk = {
        ...chunk,
        text: chunk.text.substring(0, GPT4_MAX_TOKENS * 4) + "...[truncated]"
      };
      selectedChunks.push(truncatedChunk);
      break;
    }
  }
  
  // For single chunk analysis
  if (selectedChunks.length === 1) {
    console.log(`Analyzing single chunk (${selectedChunks[0].text.length} chars)`);
    return analyzeAssessmentChunk(selectedChunks[0].text);
  }
  
  // For multiple chunks, analyze each one and merge results
  console.log(`Analyzing ${selectedChunks.length} chunks individually`);
  
  const chunkResults = await Promise.all(
    selectedChunks.map(async (chunk) => {
      try {
        const sectionTitle = chunk.sectionTitle || "Document Section";
        console.log(`Analyzing chunk: ${sectionTitle} (${chunk.text.length} chars)`);
        return await analyzeAssessmentChunk(chunk.text, `This is the ${sectionTitle} section of an assessment report.`);
      } catch (error) {
        console.error(`Error analyzing chunk (${chunk.sectionTitle || "unnamed"}):`, error);
        // Return empty results for failed chunks
        return {
          summary: "",
          strengths: [],
          developmentAreas: [],
          recommendations: []
        };
      }
    })
  );
  
  // Merge results
  console.log("Merging analysis results from all chunks");
  
  // Collect all items
  const allStrengths = chunkResults.flatMap(r => r.strengths).filter(Boolean);
  const allDevelopmentAreas = chunkResults.flatMap(r => r.developmentAreas).filter(Boolean);
  const allRecommendations = chunkResults.flatMap(r => r.recommendations).filter(Boolean);
  
  // Remove duplicates (case-insensitive)
  const uniqueItems = <T>(items: T[]): T[] => {
    const seen = new Set<string>();
    return items.filter(item => {
      const itemStr = String(item).toLowerCase();
      if (seen.has(itemStr)) return false;
      seen.add(itemStr);
      return true;
    });
  };
  
  const uniqueStrengths = uniqueItems(allStrengths);
  const uniqueDevelopmentAreas = uniqueItems(allDevelopmentAreas);
  const uniqueRecommendations = uniqueItems(allRecommendations);
  
  // Generate meta-summary
  let metaSummary = "";
  try {
    // Create a summary of summaries
    const allSummaries = chunkResults.map(r => r.summary).filter(Boolean).join("\n\n");
    
    // If summaries are substantial, create a meta-summary
    if (allSummaries.length > 100) {
      console.log("Generating meta-summary from all chunk summaries");
      const metaResponse = await openai.chat.completions.create({
        model: "gpt-3.5-turbo", // Use 3.5 for cost efficiency on this step
        messages: [
          {
            role: "system",
            content: "You are an expert at summarizing assessment reports. Create a concise 2-3 sentence overview of the following assessment summaries."
          },
          {
            role: "user",
            content: allSummaries
          }
        ],
        temperature: 0.3,
        max_tokens: 150
      });
      
      metaSummary = metaResponse.choices[0]?.message?.content || "";
    }
  } catch (error) {
    console.error("Error generating meta-summary:", error);
    // Use first chunk summary as fallback
    metaSummary = chunkResults[0]?.summary || "Assessment analysis completed but could not generate a complete summary.";
  }
  
  // Limit to top items (most frequently mentioned)
  const topN = (items: string[], n: number = 5): string[] => items.slice(0, n);
  
  return {
    summary: metaSummary || chunkResults[0]?.summary || "Analysis based on key sections of the assessment document.",
    strengths: topN(uniqueStrengths),
    developmentAreas: topN(uniqueDevelopmentAreas),
    recommendations: topN(uniqueRecommendations)
  };
}

/**
 * Analyze a single chunk of assessment content
 * @param chunkText The text content to analyze
 * @param contextHint Optional hint about the content
 * @returns Analysis results
 */
async function analyzeAssessmentChunk(
  chunkText: string, 
  contextHint: string = ""
): Promise<{
  summary: string;
  strengths: string[];
  developmentAreas: string[];
  recommendations: string[];
}> {
  console.log("==== CHUNK ANALYSIS START ====");
  console.log(`Analyzing chunk of length: ${chunkText.length} chars`);
  if (contextHint) {
    console.log(`Context hint: ${contextHint}`);
  }
  
  try {
    // Validate content
    if (!chunkText || chunkText.length < 100) {
      console.warn(`Content too short to analyze (${chunkText?.length || 0} chars)`);
      throw new Error(`Content too short to analyze (${chunkText?.length || 0} chars)`);
    }
    
    // Add context to system prompt
    let systemPrompt = `You are an expert assessment analyst specializing in professional development and competency evaluations.
Analyze the assessment report content and extract key insights about the individual's strengths and development areas.`;

    if (contextHint) {
      systemPrompt += `\n\n${contextHint}`;
    }
    
    systemPrompt += `\n\nFormat your response EXACTLY as a JSON object with this structure:
{
  "summary": "A concise overview of this content (1-2 sentences)",
  "strengths": ["List specific strength areas identified", "Include 2-4 key strengths"],
  "developmentAreas": ["List specific development areas identified", "Include 2-4 key development needs"],
  "recommendations": ["Specific development recommendations", "Include 2-4 actionable suggestions"]
}

Guidelines:
- Be specific and concrete (avoid vague statements)
- Use professional development terminology
- Base all insights strictly on the content provided
- Focus on competencies, skills, and behavioral patterns
- Identify patterns across different sections if present
- Ensure recommendations directly address development areas`;

    console.log("Preparing API request to OpenAI...");
    
    // Timeout handling
    const timeoutDuration = 90000; // 90 seconds
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(new Error(`OpenAI request timed out after ${timeoutDuration/1000} seconds`));
      }, timeoutDuration);
    });
    
    // Make API request
    console.log("Making OpenAI API request using model: gpt-4...");
    const startTime = Date.now();
    
    const apiPromise = openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: chunkText }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 1000
    });
    
    // Race against timeout
    console.log("Waiting for OpenAI response (with timeout)...");
    const response = await Promise.race([apiPromise, timeoutPromise]);
    const responseTime = Date.now() - startTime;
    console.log(`Received OpenAI response in ${responseTime}ms`);
    
    const content = response.choices[0]?.message?.content;
    if (!content) {
      console.error("Empty content in OpenAI response");
      throw new Error("Empty response from OpenAI");
    }
    
    console.log(`Response content length: ${content.length} chars`);
    console.log(`Response content preview: ${content.substring(0, 100)}...`);
    
    try {
      console.log("Parsing JSON response...");
      const result = JSON.parse(content);
      
      // Validate structure
      if (!result.summary || !Array.isArray(result.strengths) || 
          !Array.isArray(result.developmentAreas) || !Array.isArray(result.recommendations)) {
        console.error("Invalid response structure:", result);
        throw new Error("Invalid response structure");
      }
      
      console.log("Successfully parsed and validated response");
      console.log("Strengths found:", result.strengths.length);
      console.log("Development areas found:", result.developmentAreas.length);
      console.log("Recommendations found:", result.recommendations.length);
      console.log("==== CHUNK ANALYSIS COMPLETE ====");
      
      return {
        summary: result.summary,
        strengths: result.strengths,
        developmentAreas: result.developmentAreas,
        recommendations: result.recommendations
      };
    } catch (parseError) {
      console.error("Failed to parse OpenAI response:", parseError);
      console.error("Raw response content:", content);
      throw new Error("Failed to parse analysis results");
    }
  } catch (error) {
    console.error("Error in chunk analysis:", error);
    console.error("Stack trace:", error instanceof Error ? error.stack : "No stack trace available");
    console.log("==== CHUNK ANALYSIS ERROR ====");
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
  console.log("==== ASSESSMENT REPORT ANALYSIS START ====");
  try {
    // Validate incoming content
    if (!assessmentContent || assessmentContent.length < 10) {
      console.warn(`Invalid assessment content: Too short (${assessmentContent?.length || 0} chars)`);
      throw new Error(`Invalid assessment content: Too short (${assessmentContent?.length || 0} chars)`);
    }

    console.log(`Starting assessment report analysis with text length: ${assessmentContent.length} chars`);
    console.log(`First 100 chars of content: "${assessmentContent.substring(0, 100).replace(/\n/g, ' ')}..."`);
    
    // Document size thresholds
    const LARGE_DOC_THRESHOLD = 20000; // 20K chars - reduced from previous to enable more chunking
    
    // For very short content, analyze directly
    if (assessmentContent.length < 100) {
      console.log("Assessment content is very short, using simple placeholder analysis");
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
    
    // For small documents, process directly
    if (assessmentContent.length < LARGE_DOC_THRESHOLD) {
      console.log(`Processing small document directly (${assessmentContent.length} chars)`);
      console.log("Calling analyzeAssessmentChunk...");
      const result = await analyzeAssessmentChunk(assessmentContent);
      console.log("Successfully completed small document analysis with result:", 
        JSON.stringify({
          summary: result.summary.substring(0, 50) + "...",
          strengthsCount: result.strengths.length,
          developmentAreasCount: result.developmentAreas.length,
          recommendationsCount: result.recommendations.length
        }));
      return result;
    }
    
    // For large documents, use the chunking approach
    console.log(`Using advanced chunking for large document (${assessmentContent.length} chars)`);
    console.log("Calling chunkDocument...");
    const chunks = chunkDocument(assessmentContent);
    console.log(`Generated ${chunks.length} chunks for processing`);
    
    console.log("Calling analyzeDocumentChunks...");
    const result = await analyzeDocumentChunks(chunks);
    console.log("Successfully completed large document analysis with result:", 
      JSON.stringify({
        summary: result.summary.substring(0, 50) + "...",
        strengthsCount: result.strengths.length,
        developmentAreasCount: result.developmentAreas.length,
        recommendationsCount: result.recommendations.length
      }));
    console.log("==== ASSESSMENT REPORT ANALYSIS COMPLETE ====");
    return result;
    
  } catch (error) {
    console.error("Error analyzing assessment report:", error);
    console.error("Stack trace:", error instanceof Error ? error.stack : "No stack trace available");
    
    // For any errors, provide a graceful fallback
    const fallbackResult = {
      summary: "The system encountered an issue while analyzing your assessment document.",
      strengths: ["Document was processed but analysis failed to complete"],
      developmentAreas: ["System error during document analysis"],
      recommendations: [
        "Try again later", 
        "Ensure your document is a proper assessment report", 
        `Error details: ${error instanceof Error ? error.message : "Unknown error"}`
      ]
    };
    console.log("==== ASSESSMENT REPORT ANALYSIS ERROR - USING FALLBACK ====");
    return fallbackResult;
  }
}

export {
  openai,
  analyzeTextForSkills,
  analyzeSkillGaps,
  extractSkillsFromResume,
  summarizeCourseContent,
  analyzeCourseContentRelevance,
  analyzeAssessmentReport,
  TextChunk,
  chunkDocument,
  analyzeDocumentChunks,
  analyzeAssessmentChunk
};