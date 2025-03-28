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
      const { default: pdfParse } = await import('pdf-parse');
      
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
      const data = await pdfParse(pdfBuffer, options);
      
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
        const { default: pdfParse } = await import('pdf-parse');
        
        // Try to get the number of pages first
        const metadata = await pdfParse(pdfBuffer, { max: 1 });
        const pageCount = metadata.numpages || 0;
        console.log(`PDF has ${pageCount} pages, extracting text from first 5 pages`);
        
        // Extract text from first 5 pages only
        let allText = '';
        const pagesToExtract = Math.min(5, pageCount);
        
        for (let i = 1; i <= pagesToExtract; i++) {
          try {
            const pageData = await pdfParse(pdfBuffer, { 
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
 * Preprocesses PDF-extracted text to improve analysis quality
 * @param text Text extracted from PDF
 * @returns Cleaned and normalized text
 */
function preprocessPdfText(text: string): string {
  if (!text) return '';
  
  // Handle common PDF extraction artifacts
  let processed = text;
  
  // Replace multiple spaces with a single space
  processed = processed.replace(/[ \t]{2,}/g, ' ');
  
  // Fix broken line endings and paragraph breaks
  processed = processed.replace(/(?<!\n)\n(?!\n)/g, ' ');
  processed = processed.replace(/\n{3,}/g, '\n\n');
  
  // Fix common PDF extraction artifacts
  processed = processed.replace(/([a-z])-\s*\n\s*([a-z])/gi, '$1$2'); // Fix hyphenated words across lines
  
  // Handle bullet points and numbering
  processed = processed.replace(/•\s*/g, '• '); // Normalize bullet points
  processed = processed.replace(/(\d+)\.\s*/g, '$1. '); // Normalize numbered lists
  
  // Clean up header/footer artifacts (page numbers, etc.)
  processed = processed.replace(/page\s+\d+\s+of\s+\d+/gi, '');
  processed = processed.replace(/^\s*\d+\s*$\n/gm, '');
  
  // Normalize section headings
  processed = processed.replace(/([A-Z][A-Z\s]{3,}:)/g, '\n\n$1\n');
  
  // Fix common PDF table extraction issues (pattern of spaces, then numbers)
  processed = processed.replace(/(\d)\s{2,}(\d)/g, '$1, $2');
  
  // Fix rating scales that might be misformatted
  processed = processed.replace(/(\d)\s*\/\s*(\d)/g, '$1/$2');
  
  // Normalize whitespace
  processed = processed.trim()
                      .replace(/\s+/g, ' ')
                      .replace(/\n\s+/g, '\n')
                      .replace(/\n{3,}/g, '\n\n');
  
  return processed;
}

/**
 * Intelligently chunks a large document into meaningful sections
 * @param fullText Full text content of the document
 * @param maxChunkSize Maximum size of each chunk in characters
 * @returns Array of text chunks with metadata
 */
// Using the exported TextChunk interface defined at the bottom of the file

function chunkDocument(fullText: string, maxChunkSize: number = 4000): TextChunk[] {
  console.log(`Starting document chunking (total length: ${fullText.length} chars)`);
  
  // Define section patterns to look for - expanded for more document types
  const sectionPatterns = [
    { pattern: /(?:executive\s+summary|summary\s+of\s+findings|assessment\s+summary|overview|profile\s+summary)/i, title: "Summary", importance: 5 },
    { pattern: /(?:strengths|areas\s+of\s+strength|strong\s+competencies|key\s+strengths|positive\s+attributes|what\s+you\s+do\s+well)/i, title: "Strengths", importance: 5 },
    { pattern: /(?:development\s+areas|areas\s+for\s+improvement|improvement\s+opportunities|weaknesses|areas\s+to\s+develop|growth\s+opportunities|development\s+needs)/i, title: "Development Areas", importance: 5 },
    { pattern: /(?:competencies|skills\s+assessment|competency\s+evaluation|skill\s+profile|capabilities|abilities|core\s+competencies)/i, title: "Competencies", importance: 4 },
    { pattern: /(?:recommendations|suggested\s+actions|development\s+plan|action\s+items|next\s+steps|coaching\s+advice|suggestions|proposed\s+development)/i, title: "Recommendations", importance: 5 },
    { pattern: /(?:performance\s+metrics|ratings|numerical\s+scores|assessment\s+ratings|evaluation\s+scores|rating\s+summary|score\s+analysis)/i, title: "Ratings", importance: 4 },
    { pattern: /(?:conclusion|final\s+thoughts|overall\s+assessment|summary\s+conclusion|closing\s+remarks|final\s+assessment|overall\s+evaluation)/i, title: "Conclusion", importance: 4 },
    { pattern: /(?:leadership\s+skills|leadership\s+competencies|leadership\s+abilities|management\s+skills|leading\s+others|people\s+management)/i, title: "Leadership", importance: 4 },
    { pattern: /(?:technical\s+skills|technical\s+competencies|technical\s+abilities|technical\s+knowledge|domain\s+expertise|subject\s+matter\s+expertise)/i, title: "Technical Skills", importance: 4 },
    { pattern: /(?:interpersonal\s+skills|communication\s+skills|teamwork|collaboration|working\s+with\s+others|relationship\s+management)/i, title: "Interpersonal Skills", importance: 4 },
    { pattern: /(?:blind\s+spots|hidden\s+weaknesses|self-awareness\s+gaps|perception\s+differences|self\s+vs\s+other\s+ratings)/i, title: "Blind Spots", importance: 5 },
    { pattern: /(?:hidden\s+strengths|undervalued\s+skills|underestimated\s+abilities|untapped\s+potential)/i, title: "Hidden Strengths", importance: 4 },
    { pattern: /(?:feedback\s+summary|key\s+observations|respondent\s+comments|qualitative\s+feedback|verbatim\s+comments)/i, title: "Feedback", importance: 4 }
  ];
  
  // Create chunks array
  let chunks: TextChunk[] = [];
  
  // Always include introduction (first chunk)
  const introSize = Math.min(fullText.length, 2500);
  chunks.push({
    text: fullText.substring(0, introSize),
    sectionTitle: "Introduction",
    importance: 4,
    position: 0
  });
  
  // Find section boundaries
  // First, identify all potential section headings and their positions
  type SectionMarker = { title: string; importance: number; position: number; text: string };
  const sectionMarkers: SectionMarker[] = [];
  
  // Find all sections based on patterns
  sectionPatterns.forEach(({ pattern, title, importance }) => {
    // Use regex with lookarounds to better identify section headings
    // Look for patterns that appear at the beginning of a line or after multiple spaces
    const headingRegex = new RegExp(`(^|\\n|\\r|\\s{2,})${pattern.source}\\s*(?:\\n|\\:|\\-|\\s{2,}|$)`, 'gim');
    let match: RegExpExecArray | null;
    
    // Find all matches of this pattern
    while ((match = headingRegex.exec(fullText)) !== null) {
      if (match.index === undefined) continue;
      
      // Get the actual matched text for debugging
      const matchedText = match[0];
      
      // Adjust position to the start of the actual section name (after newline/whitespace)
      const actualPosition = match.index + (match[1]?.length || 0);
      
      sectionMarkers.push({
        title,
        importance,
        position: actualPosition,
        text: matchedText.trim()
      });
      
      console.log(`Found section "${title}" at position ${actualPosition}: "${matchedText.trim()}"`);
    }
  });
  
  // Sort section markers by position
  sectionMarkers.sort((a, b) => a.position - b.position);
  
  // Create chunks from identified sections
  if (sectionMarkers.length > 0) {
    console.log(`Found ${sectionMarkers.length} distinct sections in document`);
    
    // Process each section marker
    sectionMarkers.forEach((marker, index) => {
      // Determine chunk boundaries
      const startPos = Math.max(0, marker.position - 200); // Include some context before
      
      // End position is either the start of the next section or the end of the document
      const nextSectionPos = index < sectionMarkers.length - 1 
        ? sectionMarkers[index + 1].position 
        : fullText.length;
      
      // Ensure we don't exceed max chunk size or document bounds
      let endPos: number;
      
      if (nextSectionPos - startPos <= maxChunkSize) {
        // If the section fits within max size, include it all
        endPos = nextSectionPos;
      } else {
        // Otherwise, take a chunk up to max size, but try to break at a natural point
        const maxEnd = startPos + maxChunkSize;
        const textSegment = fullText.substring(startPos, maxEnd);
        
        // Try to find a good breaking point (end of paragraph)
        const lastParagraphBreak = Math.max(
          textSegment.lastIndexOf("\n\n"),
          textSegment.lastIndexOf(". "),
          textSegment.lastIndexOf(".\n")
        );
        
        endPos = lastParagraphBreak > startPos + 1000 
          ? startPos + lastParagraphBreak 
          : maxEnd;
      }
      
      // Get the chunk text
      const chunkText = fullText.substring(startPos, endPos);
      
      // Add to chunks array with metadata
      chunks.push({
        text: chunkText,
        sectionTitle: marker.title,
        importance: marker.importance,
        position: marker.position
      });
    });
  }
  
  // If we couldn't find enough section markers, fall back to sequential chunking
  if (chunks.length < 3 && fullText.length > maxChunkSize * 1.5) {
    console.log("Few section markers found, applying fallback sequential chunking");
    
    // Keep the introduction chunk
    const newChunks = [chunks[0]];
    
    // Divide the remaining text into sequential chunks
    const remainingText = fullText.substring(introSize);
    let currentPos = 0;
    
    while (currentPos < remainingText.length) {
      // Calculate end position, trying to break at paragraph
      const proposedEnd = Math.min(remainingText.length, currentPos + maxChunkSize);
      let actualEnd = proposedEnd;
      
      // Try to find paragraph break for cleaner chunking
      if (proposedEnd < remainingText.length) {
        const segment = remainingText.substring(currentPos, proposedEnd);
        const lastBreak = Math.max(
          segment.lastIndexOf("\n\n"),
          segment.lastIndexOf(". "),
          segment.lastIndexOf(".\n")
        );
        
        if (lastBreak > currentPos + 1000) {
          actualEnd = currentPos + lastBreak + 1; // Include the break character
        }
      }
      
      newChunks.push({
        text: remainingText.substring(currentPos, actualEnd),
        sectionTitle: `Document Part ${newChunks.length}`,
        importance: 3, // Lower importance for auto-generated chunks
        position: introSize + currentPos
      });
      
      currentPos = actualEnd;
    }
    
    chunks = newChunks;
    console.log(`Created ${chunks.length} chunks using sequential fallback method`);
  }
  
  // Sort chunks by position to maintain document order
  chunks.sort((a, b) => a.position - b.position);
  
  // Deduplicate heavily overlapping chunks with improved overlap detection
  const finalChunks: TextChunk[] = [];
  const overlapThreshold = 0.7; // 70% overlap threshold
  
  chunks.forEach((chunk, index) => {
    // Skip if this chunk is too similar to any previously added chunk
    let isDuplicate = false;
    
    // Compare with chunks we've already decided to keep
    for (const existingChunk of finalChunks) {
      const smallerLength = Math.min(chunk.text.length, existingChunk.text.length);
      
      // Skip very small chunks
      if (smallerLength < 200) continue;
      
      // Check for substantial content overlap using a more robust method
      // 1. Check if one text is completely contained within the other
      const isContained = existingChunk.text.includes(chunk.text) || 
                          chunk.text.includes(existingChunk.text);
                          
      // 2. Check for significant text overlap at the beginning or end
      const overlapSize = Math.floor(smallerLength * overlapThreshold);
      const chunkStart = chunk.text.substring(0, overlapSize);
      const chunkEnd = chunk.text.substring(chunk.text.length - overlapSize);
      const existingStart = existingChunk.text.substring(0, overlapSize);
      const existingEnd = existingChunk.text.substring(existingChunk.text.length - overlapSize);
      
      const hasSignificantOverlap = existingChunk.text.includes(chunkStart) || 
                                    existingChunk.text.includes(chunkEnd) ||
                                    chunk.text.includes(existingStart) ||
                                    chunk.text.includes(existingEnd);
                                    
      if (isContained || hasSignificantOverlap) {
        // If there's significant overlap or containment, keep the higher importance chunk
        if (chunk.importance > existingChunk.importance) {
          // This new chunk is more important, so we'll keep it and filter out the existing one later
          console.log(`Replacing lower importance chunk "${existingChunk.sectionTitle}" with "${chunk.sectionTitle}"`);
          isDuplicate = false;
          // Mark the existing chunk for later filtering
          existingChunk.importance = -1;
        } else {
          // Existing chunk is more important or equal, so skip this new one
          isDuplicate = true;
          break;
        }
      }
    }
    
    // Filter out chunks marked for removal
    const filteredChunks = finalChunks.filter(c => c.importance >= 0);
    if (filteredChunks.length < finalChunks.length) {
      finalChunks.length = 0;
      finalChunks.push(...filteredChunks);
    }
    
    // Add this chunk if it's not a duplicate
    if (!isDuplicate) {
      finalChunks.push(chunk);
    }
  });
  
  // Ensure the final chunks are sorted by position
  finalChunks.sort((a, b) => a.position - b.position);
  
  console.log(`Created ${finalChunks.length} chunks after intelligent deduplication`);
  
  // Add diagnostics about each chunk
  finalChunks.forEach((chunk, i) => {
    console.log(`Chunk ${i+1}: "${chunk.sectionTitle}" (${chunk.text.length} chars, importance: ${chunk.importance})`);
  });
  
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
    
    // Pre-process the text to handle common PDF extraction issues
    const processedText = preprocessPdfText(chunkText);
    console.log(`Preprocessed text length: ${processedText.length} chars`);
    
    // Add context to system prompt
    let systemPrompt = `You are an expert assessment analyst specializing in professional development and competency evaluations.
Analyze the 360-degree assessment report content and extract key insights about the individual's strengths, development areas, and specific competencies.

This text comes from a PDF assessment report and may contain formatting artifacts. Focus on extracting meaningful content while ignoring formatting issues.`;

    if (contextHint) {
      systemPrompt += `\n\n${contextHint}`;
    }
    
    systemPrompt += `\n\nFormat your response EXACTLY as a JSON object with this structure:
{
  "summary": "A concise overview of the assessment (2-3 sentences)",
  "strengths": ["List specific strength areas identified", "Include 3-5 key strengths with specific competencies when possible"],
  "developmentAreas": ["List specific development areas identified", "Include 3-5 key development needs with specific competencies when possible"],
  "recommendations": ["Specific development recommendations", "Include 3-5 actionable suggestions that directly address the development areas"]
}

Guidelines:
- Be specific and concrete (avoid vague statements)
- Include competency names and behavioral descriptions when available
- Extract numerical ratings or scores if present in the text
- Include specific behavioral examples mentioned in the assessment
- Base all insights strictly on the content provided
- Focus on leadership competencies, skills, and behavioral patterns
- Identify patterns across different feedback sources if present (self vs. others)
- Ensure recommendations directly address development areas
- Look for blind spots (areas where self-perception differs from others' perception)`;

    console.log("Preparing API request to OpenAI...");
    
    // Timeout handling with longer timeout for large chunks
    const baseTimeout = 90000; // 90 seconds base timeout
    const additionalTimePerChar = 0.01; // Additional milliseconds per character
    const timeoutDuration = Math.min(
      180000, // Cap at 3 minutes max
      baseTimeout + (processedText.length * additionalTimePerChar)
    );
    
    console.log(`Setting timeout to ${timeoutDuration/1000} seconds based on content length`);
    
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
        { role: "user", content: processedText }
      ],
      response_format: { type: "json_object" },
      temperature: 0.2, // Lower temperature for more consistent results
      max_tokens: 1200  // Increased token limit for more comprehensive analysis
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
  processingMethod?: 'standard' | 'chunked';
  textLength?: number;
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
      
      // Add processing metadata for tracking in the UI
      const resultWithMetadata = {
        ...result,
        processingMethod: 'standard' as const,
        textLength: assessmentContent.length
      };
      
      console.log("Successfully completed small document analysis with result:", 
        JSON.stringify({
          summary: result.summary.substring(0, 50) + "...",
          strengthsCount: result.strengths.length,
          developmentAreasCount: result.developmentAreas.length,
          recommendationsCount: result.recommendations.length,
          processingMethod: resultWithMetadata.processingMethod
        }));
      return resultWithMetadata;
    }
    
    // For large documents, use the chunking approach
    console.log(`Using advanced chunking for large document (${assessmentContent.length} chars)`);
    console.log("Calling chunkDocument...");
    const chunks = chunkDocument(assessmentContent);
    console.log(`Generated ${chunks.length} chunks for processing`);
    
    console.log("Calling analyzeDocumentChunks...");
    const result = await analyzeDocumentChunks(chunks);
    
    // Add processing metadata for tracking and UI display
    const resultWithMetadata = {
      ...result,
      processingMethod: 'chunked' as const,
      textLength: assessmentContent.length
    };
    
    console.log("Successfully completed large document analysis with result:", 
      JSON.stringify({
        summary: result.summary.substring(0, 50) + "...",
        strengthsCount: result.strengths.length,
        developmentAreasCount: result.developmentAreas.length,
        recommendationsCount: result.recommendations.length,
        processingMethod: resultWithMetadata.processingMethod,
        chunksProcessed: chunks.length
      }));
    console.log("==== ASSESSMENT REPORT ANALYSIS COMPLETE ====");
    return resultWithMetadata;
    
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
      ],
      // Include processing metadata even in fallback for UI consistency
      processingMethod: 'standard' as const,
      textLength: assessmentContent?.length || 0
    };
    console.log("==== ASSESSMENT REPORT ANALYSIS ERROR - USING FALLBACK ====");
    return fallbackResult;
  }
}

// Define exported interface for text chunks
export interface TextChunk {
  text: string;
  sectionTitle?: string;
  importance: number;
  position: number;
}

/**
 * Directly analyzes assessment response data from the database
 * @param assessmentResponses The array of assessment response objects from the database
 * @returns Structured insights including strengths, development areas, and recommendations
 */
async function analyzeAssessmentResponses(assessmentResponses: any[]): Promise<{
  summary: string;
  strengths: string[];
  developmentAreas: string[];
  blindSpots: string[];
  hiddenStrengths: string[];
  recommendations: string[];
}> {
  try {
    // Validate input
    if (!assessmentResponses || !Array.isArray(assessmentResponses) || assessmentResponses.length === 0) {
      console.warn("No valid assessment responses provided for analysis");
      throw new Error("No valid assessment responses provided for analysis");
    }
    
    console.log(`Analyzing ${assessmentResponses.length} assessment responses`);
    
    // Separate self-assessment from others' responses
    const selfAssessment = assessmentResponses.find(r => r.isSelfAssessment);
    const othersAssessments = assessmentResponses.filter(r => !r.isSelfAssessment);
    
    // Check if we have valid data to analyze
    if (!selfAssessment?.responseData?.answers) {
      console.warn("Self-assessment data is missing or incomplete");
    }
    
    if (othersAssessments.length === 0) {
      console.warn("No responses from others to analyze. Will proceed with analysis based on self-assessment only.");
    }
    
    // Validate that we have at least some data to analyze
    const hasAnySelfAssessmentData = selfAssessment?.responseData?.answers && Array.isArray(selfAssessment.responseData.answers) && selfAssessment.responseData.answers.length > 0;
    const hasAnyOtherAssessmentData = othersAssessments.some(assessment => 
      assessment.responseData?.answers && 
      Array.isArray(assessment.responseData.answers) && 
      assessment.responseData.answers.length > 0
    );
    
    if (!hasAnySelfAssessmentData && !hasAnyOtherAssessmentData) {
      throw new Error("No valid assessment response data found in any responses");
    }
    
    // Prepare data for analysis by OpenAI
    // Group answers by category and calculate averages
    const categoriesData: Record<string, {
      selfRating?: number;
      selfAnswers: number;
      othersRating: number;
      othersAnswers: number;
      questions: string[];
    }> = {};
    
    // Process self-assessment answers
    if (selfAssessment?.responseData?.answers) {
      selfAssessment.responseData.answers.forEach((answer: any) => {
        if (typeof answer.answer === 'number' && answer.category) {
          const category = answer.category.trim();
          
          if (!categoriesData[category]) {
            categoriesData[category] = {
              selfRating: 0,
              selfAnswers: 0,
              othersRating: 0,
              othersAnswers: 0,
              questions: []
            };
          }
          
          categoriesData[category].selfRating = (categoriesData[category].selfRating || 0) + answer.answer;
          categoriesData[category].selfAnswers += 1;
          
          if (!categoriesData[category].questions.includes(answer.question)) {
            categoriesData[category].questions.push(answer.question);
          }
        }
      });
    }
    
    // Process others' assessment answers
    othersAssessments.forEach(response => {
      if (response.responseData?.answers) {
        response.responseData.answers.forEach((answer: any) => {
          if (typeof answer.answer === 'number' && answer.category) {
            const category = answer.category.trim();
            
            if (!categoriesData[category]) {
              categoriesData[category] = {
                selfRating: 0,
                selfAnswers: 0,
                othersRating: 0,
                othersAnswers: 0,
                questions: []
              };
            }
            
            categoriesData[category].othersRating += answer.answer;
            categoriesData[category].othersAnswers += 1;
            
            if (!categoriesData[category].questions.includes(answer.question)) {
              categoriesData[category].questions.push(answer.question);
            }
          }
        });
      }
    });
    
    // Calculate averages and prepare the analysis data
    const analysisData: any[] = [];
    
    Object.entries(categoriesData).forEach(([category, data]) => {
      const selfAvg = data.selfAnswers > 0 && data.selfRating !== undefined ? data.selfRating / data.selfAnswers : null;
      const othersAvg = data.othersAnswers > 0 ? data.othersRating / data.othersAnswers : null;
      
      analysisData.push({
        category,
        selfRating: selfAvg,
        othersRating: othersAvg,
        gap: selfAvg !== null && othersAvg !== null ? selfAvg - othersAvg : null,
        questions: data.questions
      });
    });
    
    // Determine if we only have self-assessment data
    const hasSelfAssessmentOnly = !analysisData.some(item => item.othersRating !== null);
    
    // Generate prompt for OpenAI analysis
    const prompt = `
    You are an executive coach analyzing ${hasSelfAssessmentOnly ? 'self-assessment' : '360-degree assessment'} data. 
    
    Analyze this assessment data to identify ${hasSelfAssessmentOnly ? 'strengths and development areas' : 'strengths, development areas, blind spots, and hidden strengths'}:
    
    Assessment Data: ${JSON.stringify(analysisData, null, 2)}
    
    Guidelines:
    - Strengths: Categories with highest ratings (typically above 4 on a 5-point scale)
    - Development Areas: Categories with lowest ratings (typically below 3.5 on a 5-point scale)
    ${!hasSelfAssessmentOnly ? `- Blind Spots: Areas where self-rating exceeds others' rating by 0.5+ points
    - Hidden Strengths: Areas where others' rating exceeds self-rating by 0.5+ points` : ''}
    - Provide specific, actionable recommendations based on the development areas
    
    Format your response EXACTLY as a JSON object with this structure:
    {
      "summary": "Brief overall summary of the assessment results",
      "strengths": ["List 3-5 specific strengths"],
      "developmentAreas": ["List 3-5 specific development areas"],
      ${!hasSelfAssessmentOnly ? `"blindSpots": ["List any blind spots identified"],
      "hiddenStrengths": ["List any hidden strengths identified"],` : `"blindSpots": [],
      "hiddenStrengths": [],`}
      "recommendations": ["List 3-5 specific development recommendations"]
    }
    
    ${hasSelfAssessmentOnly ? 'Note: Since this is only self-assessment data, focus on providing insights based solely on the self-ratings.' : ''}
    Keep each entry in the arrays concise but specific. Focus on competencies, not just category names.
    `;
    
    // Call OpenAI for analysis
    console.log("Calling OpenAI to analyze assessment responses...");
    
    const response = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",  // Use a model that supports json_object response format
      messages: [
        {
          role: "system",
          content: prompt
        }
      ],
      temperature: 0.3,
      max_tokens: 1500,
      response_format: { type: "json_object" }
    });
    
    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("Empty response from OpenAI");
    }
    
    try {
      // Parse and validate the response
      const result = JSON.parse(content);
      
      // Ensure all required fields are present
      const defaultResponse = {
        summary: "Analysis completed based on the assessment data.",
        strengths: [],
        developmentAreas: [],
        blindSpots: [],
        hiddenStrengths: [],
        recommendations: []
      };
      
      // Merge default values with actual response
      const validatedResult = {
        ...defaultResponse,
        ...result,
        strengths: result.strengths || defaultResponse.strengths,
        developmentAreas: result.developmentAreas || defaultResponse.developmentAreas,
        blindSpots: result.blindSpots || defaultResponse.blindSpots,
        hiddenStrengths: result.hiddenStrengths || defaultResponse.hiddenStrengths,
        recommendations: result.recommendations || defaultResponse.recommendations
      };
      
      console.log("Successfully analyzed assessment responses");
      return validatedResult;
      
    } catch (parseError) {
      console.error("Failed to parse OpenAI response:", parseError);
      throw new Error("Failed to parse assessment analysis response");
    }
  } catch (error) {
    console.error("Error in assessment response analysis:", error);
    throw error;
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
  analyzeDocumentChunks,
  chunkDocument,
  preprocessPdfText,
  analyzeAssessmentResponses
};