import OpenAI from 'openai';
import { AssessmentResponse } from '@shared/schema';

// Interface for assessment report analysis
interface AssessmentReportAnalysis {
  summary: string;
  strengths: string[];
  developmentAreas: string[];
  recommendations: string[];
}

// Interface for text chunks used in document analysis
export interface TextChunk {
  id?: number;  // Added ID field which is referenced in analyzeDocumentChunks
  text: string;
  type?: string;
  position?: number;
  importance?: number;
  sectionTitle?: string;
  metadata?: {
    startPosition?: number;
    endPosition?: number;
    pageNumber?: number;
    section?: string;
  };
}

// Enhanced API key validation
const validateOpenAIKey = () => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      console.error('🔴 CRITICAL: OpenAI API key is not configured in environment variables!');
      return false;
    }
    
    if (process.env.OPENAI_API_KEY.startsWith('sk-') && process.env.OPENAI_API_KEY.length > 20) {
      console.log('✅ OpenAI API key is properly formatted and available');
      return true;
    } else {
      console.error('🔴 CRITICAL: OpenAI API key appears malformed or invalid:', 
        process.env.OPENAI_API_KEY.substring(0, 5) + '...');
      return false;
    }
  } catch (errorUnknown) {
    const error = errorUnknown as { message?: string; stack?: string };
    console.error('🔴 CRITICAL: Error validating OpenAI API key:', {
      message: error.message || 'Unknown error',
      stack: error.stack || 'No stack trace',
      error: errorUnknown
    });
    return false;
  }
};

// Log OpenAI setup status at startup
const openaiKeyValid = validateOpenAIKey();
console.log(`⚡ OpenAI API Configuration Status: ${openaiKeyValid ? 'VALID' : 'INVALID'}`);

// Initialize OpenAI with API key from environment variable with error handling
let openai: OpenAI;
try {
  console.log('🔄 Initializing OpenAI client...');
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });
  console.log('✅ OpenAI client initialized successfully');
  
  // Test the OpenAI client with a simple request to verify it's working
  (async () => {
    try {
      console.log('🧪 Testing OpenAI client with a simple completion request...');
      const testResponse = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          { role: "system", content: "You are a helpful assistant." },
          { role: "user", content: "Say hello!" }
        ],
        max_tokens: 10
      });
      
      if (testResponse && testResponse.choices && testResponse.choices.length > 0) {
        console.log('✅ OpenAI test successful! Response:', testResponse.choices[0]?.message?.content);
      } else {
        console.error('❌ OpenAI test failed: Invalid response structure', testResponse);
      }
    } catch (testErrorUnknown) {
      const testError = testErrorUnknown as { message?: string };
      console.error('❌ OpenAI test request failed:', testErrorUnknown);
      // throw new Error(`OpenAI initialization failed: ${testError.message || 'Unknown error'}`);
    }
  })();
} catch (errorUnknown) {
  const error = errorUnknown as { message?: string; stack?: string };
  console.error('🔴 CRITICAL: Failed to initialize OpenAI client:', {
    message: error.message || 'Unknown error',
    stack: error.stack || 'No stack trace',
    error: errorUnknown
  });
  // Create a dummy client that will log errors instead of crashing
  openai = {
    chat: {
      completions: {
        create: async () => {
          console.error('❌ OpenAI client failed to initialize properly. Cannot make API calls.');
          throw new Error('OpenAI client not properly initialized');
        }
      }
    }
  } as unknown as OpenAI;
}

// Type definition for the analysis result
export interface AssessmentAnalysisResult {
  summary: string;
  strengths: string[];
  developmentAreas: string[];
  blindSpots: string[];
  hiddenStrengths: string[];
  recommendations: string[];
  topGaps?: CompetencyGap[];
}

// Interface for competency gaps between self and others
export interface CompetencyGap {
  competency: string;
  category: string;
  selfRating: number;
  othersRating: number;
  gap: number;
}

/**
 * Analyzes a set of assessment responses using OpenAI
 * @param responses Array of assessment responses for a user
 * @returns Analysis of strengths, development areas, and gaps
 */
export async function analyzeAssessmentResponses(
  responses: AssessmentResponse[]
): Promise<AssessmentAnalysisResult> {
  try {
    // Separate self-assessment from others' responses
    const selfResponse = responses.find(r => r.isSelfAssessment);
    const otherResponses = responses.filter(r => !r.isSelfAssessment);
    
    // Log assessment data for debugging
    console.log(`Analyzing ${responses.length} responses:`, {
      selfAssessment: selfResponse ? 'Present' : 'Not found',
      otherAssessments: otherResponses.length
    });
    
    // If no responses, return empty analysis
    if (!responses.length) {
      return {
        summary: "No assessment data available for analysis.",
        strengths: [],
        developmentAreas: [],
        blindSpots: [],
        hiddenStrengths: [],
        recommendations: []
      };
    }
    
    // Extract competency scores from responses for analysis
    const formattedData = formatAssessmentData(responses);
    
    // Call OpenAI to analyze the data
    const prompt = buildAnalysisPrompt(formattedData, selfResponse !== undefined, otherResponses.length > 0);
    
    console.log('Calling OpenAI API for assessment analysis...');
    
    const response = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview", // Using GPT-4 for complex analysis
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: 
            "You are an expert assessment analyst specializing in competency evaluations. " +
            "Analyze assessment data to identify strengths, development areas, and gaps between self and other perceptions. " +
            "Provide objective, constructive insights based on competency scores. " +
            "Format your response as a JSON object."
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.5, // Balanced between creative and deterministic
      max_tokens: 2000
    });
    
    // Parse the response
    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response content received from OpenAI");
    }
    
    console.log('OpenAI analysis received - processing results');
    
    // Parse the JSON response
    const result = JSON.parse(content) as AssessmentAnalysisResult;
    
    return {
      summary: result.summary || "Analysis completed. Review the insights below.",
      strengths: result.strengths || [],
      developmentAreas: result.developmentAreas || [],
      blindSpots: result.blindSpots || [],
      hiddenStrengths: result.hiddenStrengths || [],
      recommendations: result.recommendations || [],
      topGaps: result.topGaps || []
    };
    
  } catch (errorUnknown) {
    const error = errorUnknown as { message?: string; stack?: string };
    console.error('Error analyzing assessment with OpenAI:', {
      message: error.message || 'Unknown error',
      stack: error.stack || 'No stack trace',
      error: errorUnknown
    });
    // Return a graceful error response
    return {
      summary: "Unable to generate assessment analysis at this time.",
      strengths: [],
      developmentAreas: [],
      blindSpots: [],
      hiddenStrengths: [],
      recommendations: [],
      topGaps: []
    };
  }
}

/**
 * Formats assessment response data for analysis
 */
function formatAssessmentData(responses: AssessmentResponse[]) {
  const selfResponse = responses.find(r => r.isSelfAssessment);
  const otherResponses = responses.filter(r => !r.isSelfAssessment);
  
  // Extract self assessment competency scores, keyed by question ID
  const selfScoresByQuestionId: Record<string, any> = {};
  const selfScores = selfResponse?.responseData?.answers?.reduce((acc, answer) => {
    // Check if it's a numeric rating
    if (typeof answer.answer === 'number') {
      // Save both by category/question name and by question ID for better matching
      const competencyKey = answer.category || answer.question || `Question ${answer.questionId}`;
      acc[competencyKey] = answer.answer;
      
      // Store detailed answer data by question ID for exact matching
      if (answer.questionId) {
        selfScoresByQuestionId[answer.questionId] = {
          score: answer.answer,
          category: answer.category || '',
          question: answer.question || '',
          questionId: answer.questionId
        };
      }
    }
    return acc;
  }, {} as Record<string, number>) || {};
  
  // Extract others' assessment competency scores by question ID
  const otherScoresByQuestionId: Record<string, any> = {};
  const otherScores: Record<string, number> = {};
  const competencyResponseCounts: Record<string, number> = {};
  
  // Store individual answers by question ID
  const allAnswersByQuestionId: Record<string, Array<any>> = {};
  
  otherResponses.forEach(response => {
    response.responseData?.answers?.forEach(answer => {
      if (typeof answer.answer === 'number') {
        const competencyKey = answer.category || answer.question || `Question ${answer.questionId}`;
        
        // Initialize if first time seeing this competency
        if (!otherScores[competencyKey]) {
          otherScores[competencyKey] = 0;
          competencyResponseCounts[competencyKey] = 0;
        }
        
        // Add to total for averaging
        otherScores[competencyKey] += answer.answer;
        competencyResponseCounts[competencyKey]++;
        
        // Store by question ID for exact matching
        if (answer.questionId) {
          // Initialize arrays if needed
          if (!allAnswersByQuestionId[answer.questionId]) {
            allAnswersByQuestionId[answer.questionId] = [];
          }
          
          // Add this answer to the collection
          allAnswersByQuestionId[answer.questionId].push({
            score: answer.answer,
            category: answer.category || '',
            question: answer.question || '',
            questionId: answer.questionId,
            respondentId: response.respondentId
          });
        }
      }
    });
  });
  
  // Calculate averages for each competency
  Object.keys(otherScores).forEach(key => {
    if (competencyResponseCounts[key] > 0) {
      otherScores[key] = parseFloat((otherScores[key] / competencyResponseCounts[key]).toFixed(2));
    }
  });
  
  // Calculate averages by question ID
  Object.keys(allAnswersByQuestionId).forEach(questionId => {
    const answers = allAnswersByQuestionId[questionId];
    if (answers.length > 0) {
      const total = answers.reduce((sum, ans) => sum + ans.score, 0);
      const average = parseFloat((total / answers.length).toFixed(2));
      
      otherScoresByQuestionId[questionId] = {
        score: average,
        category: answers[0].category,
        question: answers[0].question,
        questionId: questionId,
        answerCount: answers.length
      };
    }
  });
  
  // Calculate competency gaps by question ID
  const competencyGaps: any[] = [];
  
  // Process question-specific gaps
  Object.keys(selfScoresByQuestionId).forEach(questionId => {
    if (otherScoresByQuestionId[questionId]) {
      const self = selfScoresByQuestionId[questionId];
      const others = otherScoresByQuestionId[questionId];
      
      const gap = parseFloat((self.score - others.score).toFixed(2));
      const category = self.category || others.category || 'Uncategorized';
      const competency = self.question || others.question || `Question ${questionId}`;
      
      competencyGaps.push({
        questionId,
        competency,
        category,
        selfRating: self.score,
        othersRating: others.score,
        gap,
        absoluteGap: Math.abs(gap)
      });
    }
  });
  
  // Sort gaps by absolute gap size (largest first)
  competencyGaps.sort((a, b) => b.absoluteGap - a.absoluteGap);
  
  // Return formatted data for analysis
  return {
    hasSelfAssessment: Object.keys(selfScores).length > 0,
    hasOtherAssessments: Object.keys(otherScores).length > 0,
    selfScores,
    otherScores,
    competencyGaps: competencyGaps.slice(0, 5), // Top 5 gaps
    
    // Include some metadata about the assessment
    metadata: {
      totalResponses: responses.length,
      selfAssessmentPresent: !!selfResponse,
      otherAssessmentsCount: otherResponses.length
    }
  };
}

/**
 * Builds the prompt for OpenAI based on available data
 */
function buildAnalysisPrompt(
  formattedData: ReturnType<typeof formatAssessmentData>,
  hasSelfAssessment: boolean,
  hasOtherAssessments: boolean
): string {
  let prompt = "Analyze the following competency assessment data and provide insights:\n\n";
  
  // Add formatted data as JSON
  prompt += `Assessment Data: ${JSON.stringify(formattedData, null, 2)}\n\n`;
  
  // Add instructions based on available data
  if (hasSelfAssessment && hasOtherAssessments) {
    prompt += 
      "This is a 360-degree assessment with both self-ratings and ratings from others. " +
      "Compare self-perception with others' perceptions to identify blind spots (where self-rating is higher) " +
      "and hidden strengths (where others' ratings are higher).\n\n" +
      "Focus on identifying specific competencies where there are significant differences between self and others' ratings. " +
      "Calculate the gap value as (self-rating minus others-rating) for each competency. " +
      "Positive gaps indicate potential blind spots, negative gaps indicate hidden strengths.\n\n";
  } else if (hasSelfAssessment) {
    prompt += 
      "This is a self-assessment only. Focus on identifying clear strengths and development areas " +
      "based on the self-ratings.\n\n";
  } else if (hasOtherAssessments) {
    prompt += 
      "This assessment contains only ratings from others (not self). " +
      "Focus on identifying strengths and development areas based on these external ratings.\n\n";
  }
  
  // Add specific analytics request
  prompt += 
    "Provide your analysis as a JSON object with the following structure:\n" +
    "{\n" +
    "  \"summary\": \"One paragraph summary of overall assessment insights\",\n" +
    "  \"strengths\": [\"Key strength 1\", \"Key strength 2\", ...],\n" +
    "  \"developmentAreas\": [\"Development area 1\", \"Development area 2\", ...],\n";
  
  // Add comparison analysis sections conditionally
  if (hasSelfAssessment && hasOtherAssessments) {
    // If we already have competency gaps calculated, use them directly
    if (formattedData.competencyGaps && formattedData.competencyGaps.length > 0) {
      prompt += 
        "  \"blindSpots\": [\"Competency where self-rating significantly exceeds others' ratings\", ...],\n" +
        "  \"hiddenStrengths\": [\"Competency where others' ratings significantly exceed self-rating\", ...],\n" +
        "  \"topGaps\": " + JSON.stringify(formattedData.competencyGaps, null, 2) + ",\n";
    } else {
      prompt += 
        "  \"blindSpots\": [\"Competency where self-rating significantly exceeds others' ratings\", ...],\n" +
        "  \"hiddenStrengths\": [\"Competency where others' ratings significantly exceed self-rating\", ...],\n" +
        "  \"topGaps\": [\n" +
        "    {\n" +
        "      \"competency\": \"Name of the competency\",\n" +
        "      \"category\": \"Category or area the competency belongs to\",\n" +
        "      \"selfRating\": 4.5,\n" +
        "      \"othersRating\": 3.2,\n" +
        "      \"gap\": 1.3\n" +
        "    },\n" +
        "    ...\n" +
        "  ],\n";
    }
  } else {
    prompt += 
      "  \"blindSpots\": [],\n" +
      "  \"hiddenStrengths\": [],\n" +
      "  \"topGaps\": [],\n";
  }
  
  prompt += 
    "  \"recommendations\": [\"Specific development recommendation 1\", \"Recommendation 2\", ...]\n" +
    "}\n\n" +
    "For the topGaps array, use the provided competency gaps which represent significant differences between self and others' ratings. " +
    "Positive gaps indicate potential blind spots (self rates higher), negative gaps indicate hidden strengths (others rate higher).\n\n" +
    "Limit text arrays to 3-5 items, focusing on the most significant insights. " +
    "Be specific about the competency names and actionable in your recommendations.";
  
  return prompt;
}

/**
 * Analyzes assessment report text using OpenAI
 * @param text The assessment report text to analyze
 * @returns Assessment report analysis containing insights
 */
export async function analyzeAssessmentReport(text: string): Promise<AssessmentReportAnalysis> {
  try {
    console.log(`Analyzing assessment report text of length ${text.length}...`);
    
    const prompt = `
      Analyze the following assessment report text and extract key insights:
      
      ${text.substring(0, 8000)} 
      ${text.length > 8000 ? '... [text truncated for length]' : ''}
      
      Format your response as a JSON object with the following structure:
      {
        "summary": "Brief summary of the assessment",
        "strengths": ["Strength 1", "Strength 2", ...],
        "developmentAreas": ["Development area 1", "Development area 2", ...],
        "recommendations": ["Recommendation 1", "Recommendation 2", ...]
      }
      
      Keep each array limited to 3-5 items focusing on the most important insights.
    `;
    
    const response = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: 
            "You are an expert assessment analyst. " +
            "Your task is to extract key insights from assessment reports " +
            "and provide a structured analysis. Format your response as a JSON object."
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.5,
      max_tokens: 1000
    });
    
    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response content received from OpenAI");
    }
    
    // Parse the JSON response
    const result = JSON.parse(content) as AssessmentReportAnalysis;
    
    return {
      summary: result.summary || "Assessment analysis completed.",
      strengths: result.strengths || [],
      developmentAreas: result.developmentAreas || [],
      recommendations: result.recommendations || []
    };
    
  } catch (errorUnknown) {
    const error = errorUnknown as { message?: string; stack?: string };
    console.error('Error analyzing assessment report with OpenAI:', {
      message: error.message || 'Unknown error',
      stack: error.stack || 'No stack trace',
      error: errorUnknown
    });
    // Return a graceful error response
    return {
      summary: "Unable to analyze assessment report at this time.",
      strengths: [],
      developmentAreas: [],
      recommendations: []
    };
  }
}

/**
 * Preprocesses PDF text to improve quality for analysis
 * @param text Raw text extracted from PDF
 */
export function preprocessPdfText(text: string): string {
  if (!text) return '';
  
  // Replace multiple newlines with a single one
  let processed = text.replace(/\n{3,}/g, '\n\n');
  
  // Remove excessive spaces
  processed = processed.replace(/[ ]{2,}/g, ' ');
  
  // Remove non-printable characters
  processed = processed.replace(/[^\x20-\x7E\n]/g, '');
  
  return processed.trim();
}

/**
 * Extracts skills from a resume
 * @param text Resume text content
 * @returns Array of extracted skills
 */
export async function extractSkillsFromResume(text: string): Promise<string[]> {
  try {
    console.log(`Extracting skills from text of length ${text.length}...`);
    
    const prompt = `
      Extract a list of professional skills from the following resume text:
      
      ${text.substring(0, 8000)}
      ${text.length > 8000 ? '... [text truncated for length]' : ''}
      
      Return your response as a JSON array of strings, each representing a specific skill.
      Focus on hard skills (technical abilities, tools, methodologies) and soft skills (leadership, communication).
      Standardize skill names (e.g., "JavaScript" not "JS" or "Javascript").
      Limit to a maximum of 20 most relevant skills.
    `;
    
    const response = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: 
            "You are an expert in talent assessment and skill identification. " +
            "Your task is to extract professional skills from resume content. " +
            "Return a focused list of relevant skills as a JSON array."
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.3,
      max_tokens: 800
    });
    
    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response content received from OpenAI");
    }
    
    // Parse the JSON response
    const result = JSON.parse(content);
    
    // Ensure we have an array of skills
    if (Array.isArray(result.skills)) {
      return result.skills;
    } else if (Array.isArray(result)) {
      return result;
    }
    
    // If the structure doesn't match expectations, try to find the skills array
    for (const key in result) {
      if (Array.isArray(result[key])) {
        return result[key];
      }
    }
    
    // If we can't find a proper array, return an empty one
    console.warn("Failed to extract skills array from OpenAI response:", content);
    return [];
    
  } catch (errorUnknown) {
    const error = errorUnknown as { message?: string; stack?: string };
    console.error('Error extracting skills with OpenAI:', {
      message: error.message || 'Unknown error',
      stack: error.stack || 'No stack trace',
      error: errorUnknown
    });
    return [];
  }
}

/**
 * Splits a document into manageable chunks for processing
 * @param text Full document text
 * @param maxChunkSize Maximum characters per chunk
 * @param overlap Overlap between chunks to maintain context
 * @returns Array of text chunks
 */
export function chunkDocument(text: string, maxChunkSize = 4000, overlap = 200): TextChunk[] {
  if (!text || text.length === 0) {
    return [];
  }
  
  const chunks: TextChunk[] = [];
  let position = 0;
  let chunkId = 1;
  
  // Try to identify sections using headings
  const headingRegex = /\n(?:#{1,6}|[A-Z][A-Z\s]+:)\s+([^\n]+)/g;
  const sections: { title: string, startPos: number }[] = [];
  
  let match;
  while ((match = headingRegex.exec(text)) !== null) {
    sections.push({
      title: match[1],
      startPos: match.index
    });
  }
  
  // If we have sections, use them to guide chunking
  if (sections.length > 0) {
    for (let i = 0; i < sections.length; i++) {
      const currentSection = sections[i];
      const nextSection = sections[i + 1];
      const sectionEndPos = nextSection ? nextSection.startPos : text.length;
      
      const sectionText = text.substring(currentSection.startPos, sectionEndPos);
      
      // If section is shorter than max chunk size, use it as is
      if (sectionText.length <= maxChunkSize) {
        chunks.push({
          id: chunkId++,
          text: sectionText,
          type: 'section',
          metadata: {
            section: currentSection.title,
            startPosition: currentSection.startPos,
            endPosition: sectionEndPos
          }
        });
      } else {
        // Split section into multiple chunks if too large
        let sectionPosition = currentSection.startPos;
        while (sectionPosition < sectionEndPos) {
          const chunkEndPos = Math.min(sectionPosition + maxChunkSize, sectionEndPos);
          const chunkText = text.substring(sectionPosition, chunkEndPos);
          
          chunks.push({
            id: chunkId++,
            text: chunkText,
            type: 'section-chunk',
            metadata: {
              section: currentSection.title,
              startPosition: sectionPosition,
              endPosition: chunkEndPos
            }
          });
          
          sectionPosition = chunkEndPos - overlap;
          if (sectionPosition >= sectionEndPos) break;
        }
      }
    }
  } else {
    // If no sections identified, chunk by size
    while (position < text.length) {
      const end = Math.min(position + maxChunkSize, text.length);
      chunks.push({
        id: chunkId++,
        text: text.substring(position, end),
        type: 'size-based',
        metadata: {
          startPosition: position,
          endPosition: end
        }
      });
      
      position = end - overlap;
      if (position >= text.length) break;
    }
  }
  
  console.log(`Document chunked into ${chunks.length} pieces`);
  return chunks;
}

/**
 * Analyzes document chunks using OpenAI to extract insights
 * @param chunks Array of document text chunks
 * @returns Assessment analysis with combined results
 */
export async function analyzeDocumentChunks(chunks: TextChunk[]): Promise<AssessmentReportAnalysis> {
  if (!chunks.length) {
    return {
      summary: "No document content available for analysis.",
      strengths: [],
      developmentAreas: [],
      recommendations: []
    };
  }
  
  try {
    console.log(`Analyzing ${chunks.length} document chunks...`);
    
    // If only one chunk, analyze directly
    if (chunks.length === 1) {
      return await analyzeAssessmentReport(chunks[0].text);
    }
    
    // Analyze each chunk individually
    const chunkAnalyses: AssessmentReportAnalysis[] = [];
    
    for (let i = 0; i < chunks.length; i++) {
      // Add fallback for id, using position or index as id if needed
      const chunkId = chunks[i].id || chunks[i].position || (i + 1);
      console.log(`Analyzing chunk ${i + 1}/${chunks.length} (id: ${chunkId})...`);
      const analysis = await analyzeAssessmentReport(chunks[i].text);
      chunkAnalyses.push(analysis);
    }
    
    // Combine multiple chunk analyses
    const combinedAnalysis: AssessmentReportAnalysis = {
      summary: "",
      strengths: [],
      developmentAreas: [],
      recommendations: []
    };
    
    // Process summaries into an overall summary
    // We'll send all summaries to OpenAI for a meta-summary
    const summaryPrompt = `
      Combine these assessment section summaries into a single coherent summary:
      
      ${chunkAnalyses.map((a, i) => `SECTION ${i + 1}: ${a.summary}`).join('\n\n')}
      
      Your combined summary should be concise (1-2 paragraphs) and capture the key themes across all sections.
    `;
    
    const summaryResponse = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      messages: [
        {
          role: "system",
          content: "You are an assessment analysis expert. Create a cohesive summary from multiple assessment section summaries."
        },
        { role: "user", content: summaryPrompt }
      ],
      temperature: 0.5,
      max_tokens: 500
    });
    
    combinedAnalysis.summary = summaryResponse.choices[0]?.message?.content || 
      "Combined assessment analysis across multiple sections.";
    
    // Combine and deduplicate strengths, areas, and recommendations
    const allStrengths = chunkAnalyses.flatMap(a => a.strengths);
    const allDevelopmentAreas = chunkAnalyses.flatMap(a => a.developmentAreas);
    const allRecommendations = chunkAnalyses.flatMap(a => a.recommendations);
    
    // Remove duplicates and select top 5 of each category
    const uniqueStrengths: string[] = [];
    const uniqueDevelopmentAreas: string[] = [];
    const uniqueRecommendations: string[] = [];
    
    // Manual deduplication
    allStrengths.forEach(item => {
      if (!uniqueStrengths.includes(item)) {
        uniqueStrengths.push(item);
      }
    });
    
    allDevelopmentAreas.forEach(item => {
      if (!uniqueDevelopmentAreas.includes(item)) {
        uniqueDevelopmentAreas.push(item);
      }
    });
    
    allRecommendations.forEach(item => {
      if (!uniqueRecommendations.includes(item)) {
        uniqueRecommendations.push(item);
      }
    });
    
    combinedAnalysis.strengths = uniqueStrengths.slice(0, 5);
    combinedAnalysis.developmentAreas = uniqueDevelopmentAreas.slice(0, 5);
    combinedAnalysis.recommendations = uniqueRecommendations.slice(0, 5);
    
    return combinedAnalysis;
    
  } catch (errorUnknown) {
    const error = errorUnknown as { message?: string; stack?: string };
    console.error('Error analyzing document chunks with OpenAI:', {
      message: error.message || 'Unknown error',
      stack: error.stack || 'No stack trace',
      error: errorUnknown
    });
    return {
      summary: "Unable to complete document analysis at this time.",
      strengths: [],
      developmentAreas: [],
      recommendations: []
    };
  }
}

/**
 * Analyzes skill gaps between framework skills and user skills
 * @param frameworkSkills Array of skills required for the user's role
 * @param userSkills Array of skills the user currently has
 * @returns Analysis of skill gaps with recommendations
 */
export async function analyzeSkillGaps(
  frameworkSkills: { name: string; description: string }[],
  userSkills: string[]
) {
  try {
    console.log(`Analyzing skill gaps between ${frameworkSkills.length} framework skills and ${userSkills.length} user skills`);
    
    const prompt = `
      I need to analyze skill gaps between a user's current skills and the skills required for their role.
      
      FRAMEWORK SKILLS (Required for the role):
      ${JSON.stringify(frameworkSkills, null, 2)}
      
      USER SKILLS (Current skills based on their resume):
      ${JSON.stringify(userSkills, null, 2)}
      
      Please provide the following analysis in JSON format:
      1. A list of matched skills (skills the user already has that match the framework)
      2. A list of skill gaps (framework skills the user is missing)
      3. A list of skill strengths (user skills that exceed or complement the framework)
      4. A prioritized list of skills to develop (most important gaps to address)
      5. A learning path recommendation outlining steps to address the gaps
      
      For the matched skills, find the closest matches even if they're not exact string matches.
      For skill gaps, focus on the most critical skills based on the descriptions.
      For strengths, highlight skills that might be valuable even if not in the framework.
      
      Return only the JSON object with these keys: "matchedSkills", "skillGaps", "strengths", "prioritySkills", "learningPathRecommendation"
    `;
    
    const response = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: 
            "You are an expert in skill analysis and professional development. " +
            "Your task is to analyze skill gaps between a professional's current skills " +
            "and what's required for their role. Provide structured, actionable insights."
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.5,
      max_tokens: 1500
    });
    
    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response content received from OpenAI");
    }
    
    // Parse the JSON response
    return JSON.parse(content);
    
  } catch (errorUnknown) {
    const error = errorUnknown as { message?: string; stack?: string };
    console.error('Error analyzing skill gaps with OpenAI:', {
      message: error.message || 'Unknown error',
      stack: error.stack || 'No stack trace',
      error: errorUnknown
    });
    throw new Error('Failed to analyze skill gaps: ' + (errorUnknown instanceof Error ? error.message : 'Unknown error'));
  }
}

/**
 * Summarizes course content for better discoverability
 * @param text The course content to summarize
 * @returns A concise summary of the course content
 */
export async function summarizeCourseContent(text: string): Promise<string> {
  const MAX_RETRY_ATTEMPTS = 3;  // Increased from 2 to 3 for better reliability
  const EXPONENTIAL_BACKOFF_BASE = 1500; // Base time in ms for exponential backoff
  
  try {
    console.log('📝 OPENAI_SUMMARY: Starting document summarization process');
    
    // Validate OpenAI setup with more detailed logging
    if (!openaiKeyValid) {
      console.error('❌ OPENAI_SUMMARY: OpenAI API key validation failed! Cannot generate summary.');
      return "Summary not available due to configuration issues.";
    }
    
    // Double-check OpenAI API key is still available
    if (!process.env.OPENAI_API_KEY) {
      console.error('❌ OPENAI_SUMMARY: API key not available! Cannot generate summary.');
      return "Summary not available due to configuration issues.";
    }

    console.log(`✅ OPENAI_SUMMARY: OpenAI API key validation passed. Key length: ${process.env.OPENAI_API_KEY.length}`);
    
    // Verify text content with improved checks
    if (!text) {
      console.error('❌ OPENAI_SUMMARY: Text is null or undefined');
      return "No content available to summarize.";
    }
    
    if (typeof text !== 'string') {
      console.error(`❌ OPENAI_SUMMARY: Invalid text type: ${typeof text}`);
      return "Invalid content format for summarization.";
    }
    
    if (text.length < 10) {
      console.log('⚠️ OPENAI_SUMMARY: Text too short for summarization (length: ' + text.length + ')');
      return "Document content too short to summarize.";
    }
    
    // Limit text length to prevent excessive API usage and timeouts
    const MAX_TOTAL_TEXT_LENGTH = 100000; // Cap at 100K chars for reasonable processing time
    let processedText = text;
    
    if (text.length > MAX_TOTAL_TEXT_LENGTH) {
      console.log(`⚠️ OPENAI_SUMMARY: Text length (${text.length}) exceeds maximum allowed (${MAX_TOTAL_TEXT_LENGTH}). Truncating...`);
      processedText = text.substring(0, MAX_TOTAL_TEXT_LENGTH);
    }
    
    console.log(`📝 OPENAI_SUMMARY: Beginning summarization of document with ${processedText.length} characters`);
    
    // For very long documents, first create chunk summaries, then summarize those
    const MAX_CHUNK_SIZE = 3000; // Smaller chunks for faster processing
    const OVERLAP_SIZE = 100;
    
    console.log(`📊 OPENAI_SUMMARY: Document statistics:`, {
      textLength: processedText.length,
      firstChars: processedText.substring(0, 50).replace(/\n/g, ' '),
      lastChars: processedText.substring(Math.max(0, processedText.length - 50)).replace(/\n/g, ' '),
      maxChunkSize: MAX_CHUNK_SIZE,
      overlapSize: OVERLAP_SIZE,
      wasTruncated: processedText.length < text.length
    });
    
    if (text.length <= MAX_CHUNK_SIZE * 1.5) {
      // For smaller documents, summarize directly with enhanced retry logic
      console.log(`🔍 OPENAI_SUMMARY: Document small enough for direct summarization (length: ${text.length})`);
      
      let lastError;
      for (let attempt = 0; attempt <= MAX_RETRY_ATTEMPTS; attempt++) {
        try {
          // Add a small delay between attempts to prevent API rate issues
          if (attempt > 0) {
            // Use exponential backoff with jitter for better retry distribution
            const baseWaitTime = EXPONENTIAL_BACKOFF_BASE * Math.pow(2, attempt - 1);
            const jitter = Math.random() * 500; // Add up to 500ms of random jitter
            const waitTime = baseWaitTime + jitter;
            
            console.log(`⏱️ OPENAI_SUMMARY: Waiting ${Math.round(waitTime)}ms before retry ${attempt + 1}/${MAX_RETRY_ATTEMPTS + 1}`);
            await new Promise(resolve => setTimeout(resolve, waitTime));
          }
          
          console.log(`🔄 OPENAI_SUMMARY: Starting direct summarization attempt ${attempt + 1}/${MAX_RETRY_ATTEMPTS + 1}`);
          const summary = await generateSummaryFromText(text);
          
          console.log(`✅ OPENAI_SUMMARY: Direct summarization complete on attempt ${attempt + 1}. Summary length: ${summary.length}`);
          return summary;
        } catch (err) {
          lastError = err;
          if (attempt < MAX_RETRY_ATTEMPTS) {
            console.warn(`⚠️ OPENAI_SUMMARY: Summary attempt ${attempt + 1} failed, will retry...`, err);
          }
        }
      }
      
      console.error(`❌ OPENAI_SUMMARY: All ${MAX_RETRY_ATTEMPTS + 1} direct summarization attempts failed`, lastError);
      return "Unable to generate summary after multiple attempts. Please try again later.";
    } else {
      // For larger documents, break into chunks, summarize each, then combine
      console.log(`📋 OPENAI_SUMMARY: Large document detected. Chunking for summarization (length: ${text.length})`);
      
      // Split text into chunks with some overlap for context
      const chunks: string[] = [];
      let position = 0;
      
      while (position < text.length) {
        const end = Math.min(position + MAX_CHUNK_SIZE, text.length);
        chunks.push(text.substring(position, end));
        position = end - OVERLAP_SIZE; // Overlap to maintain context
        
        // If we're near the end, just include the rest
        if (position + MAX_CHUNK_SIZE >= text.length) {
          position = text.length;
        }
      }
      
      console.log(`📋 OPENAI_SUMMARY: Created ${chunks.length} chunks for summarization`, {
        avgChunkSize: chunks.reduce((sum, chunk) => sum + chunk.length, 0) / chunks.length,
        smallestChunk: Math.min(...chunks.map(c => c.length)),
        largestChunk: Math.max(...chunks.map(c => c.length))
      });
      
      // Process chunks in parallel with a concurrency limit of 2
      const chunkSummaries: string[] = [];
      const CONCURRENCY_LIMIT = 2;
      let failedChunks = 0;
      
      // Process chunks in batches to control concurrency
      for (let i = 0; i < chunks.length; i += CONCURRENCY_LIMIT) {
        const batch = chunks.slice(i, i + CONCURRENCY_LIMIT);
        console.log(`🔄 OPENAI_SUMMARY: Processing batch ${Math.floor(i/CONCURRENCY_LIMIT) + 1} of ${Math.ceil(chunks.length/CONCURRENCY_LIMIT)}`);
        
        const batchSummaries = await Promise.all(
          batch.map(async (chunk, index) => {
            const chunkNumber = i + index + 1;
            console.log(`🔍 OPENAI_SUMMARY: Processing chunk ${chunkNumber}/${chunks.length} (length: ${chunk.length})`);
            
            // Add retry logic for each chunk with exponential backoff
            for (let attempt = 0; attempt <= MAX_RETRY_ATTEMPTS; attempt++) {
              try {
                // Add a small delay between attempts to prevent API rate issues
                if (attempt > 0) {
                  // Use exponential backoff with jitter for better retry distribution
                  const baseWaitTime = EXPONENTIAL_BACKOFF_BASE * Math.pow(1.5, attempt - 1);
                  const jitter = Math.random() * 300; // Add up to 300ms of random jitter
                  const waitTime = baseWaitTime + jitter;
                  
                  console.log(`⏱️ OPENAI_SUMMARY: Chunk ${chunkNumber} - Waiting ${Math.round(waitTime)}ms before retry ${attempt + 1}/${MAX_RETRY_ATTEMPTS + 1}`);
                  await new Promise(resolve => setTimeout(resolve, waitTime));
                }
                
                console.log(`🔄 OPENAI_SUMMARY: Starting chunk ${chunkNumber} summarization attempt ${attempt + 1}/${MAX_RETRY_ATTEMPTS + 1}`);
                const result = await generateSummaryFromText(chunk, true);
                console.log(`✅ OPENAI_SUMMARY: Chunk ${chunkNumber} summarization complete on attempt ${attempt + 1}.`);
                return result;
              } catch (err) {
                if (attempt < MAX_RETRY_ATTEMPTS) {
                  console.warn(`⚠️ OPENAI_SUMMARY: Chunk ${chunkNumber} attempt ${attempt + 1} failed, will retry...`, err);
                } else {
                  console.error(`❌ OPENAI_SUMMARY: All attempts for chunk ${chunkNumber} failed`);
                  failedChunks++;
                  return `[Content section ${chunkNumber} could not be summarized after ${MAX_RETRY_ATTEMPTS + 1} attempts]`;
                }
              }
            }
            
            // Should never reach here due to return in the loop
            return "[Error processing chunk]";
          })
        );
        
        chunkSummaries.push(...batchSummaries);
        console.log(`✅ OPENAI_SUMMARY: Batch ${Math.floor(i/CONCURRENCY_LIMIT) + 1} summarization complete`);
      }
      
      if (failedChunks === chunks.length) {
        console.error(`❌ OPENAI_SUMMARY: All chunk summarizations failed!`);
        return "Unable to generate summary. All document sections failed to process.";
      }
      
      // Now summarize the combined chunk summaries with retry logic
      const combinedChunkSummary = chunkSummaries.join("\n\n");
      console.log(`🔄 OPENAI_SUMMARY: Generating final summary from ${chunkSummaries.length} chunk summaries`, {
        totalLength: combinedChunkSummary.length,
        sampleSummaries: chunkSummaries.slice(0, 2).map(s => s.substring(0, 100) + '...'),
        failedChunks
      });
      
      // Add enhanced retry logic for final summary with exponential backoff
      let lastFinalError;
      for (let attempt = 0; attempt <= MAX_RETRY_ATTEMPTS; attempt++) {
        try {
          // Add a small delay between attempts to prevent API rate issues
          if (attempt > 0) {
            // Use exponential backoff with jitter for better retry distribution
            // Use a higher base value for final summary since it's more important
            const baseWaitTime = EXPONENTIAL_BACKOFF_BASE * 1.5 * Math.pow(2, attempt - 1);
            const jitter = Math.random() * 700; // Add up to 700ms of random jitter
            const waitTime = baseWaitTime + jitter;
            
            console.log(`⏱️ OPENAI_SUMMARY: Final Summary - Waiting ${Math.round(waitTime)}ms before retry ${attempt + 1}/${MAX_RETRY_ATTEMPTS + 1}`);
            await new Promise(resolve => setTimeout(resolve, waitTime));
          }
          
          console.log(`🔄 OPENAI_SUMMARY: Starting final summary generation attempt ${attempt + 1}/${MAX_RETRY_ATTEMPTS + 1}`);
          const finalSummary = await generateSummaryFromText(combinedChunkSummary);
          console.log(`✅ OPENAI_SUMMARY: Final summary generation complete on attempt ${attempt + 1}. Summary length: ${finalSummary.length}`);
          return finalSummary;
        } catch (err) {
          lastFinalError = err;
          if (attempt < MAX_RETRY_ATTEMPTS) {
            console.warn(`⚠️ OPENAI_SUMMARY: Final summary attempt ${attempt + 1} failed, will retry with backoff...`, err);
          }
        }
      }
      
      console.error(`❌ OPENAI_SUMMARY: All ${MAX_RETRY_ATTEMPTS + 1} final summary attempts failed`, lastFinalError);
      
      // Fallback: return the combined chunk summaries if final summary generation fails
      return failedChunks > 0
        ? `${combinedChunkSummary}\n\n[Note: This is a compilation of section summaries. Some sections could not be processed. A cohesive summary could not be generated.]`
        : `${combinedChunkSummary}\n\n[Note: This is a compilation of section summaries. A cohesive summary could not be generated.]`;
    }
  } catch (errorUnknown) {
    const error = errorUnknown as { message?: string; stack?: string };
    console.error('❌ OPENAI_SUMMARY: Error summarizing course content:', {
      message: error.message || 'Unknown error',
      stack: error.stack || 'No stack trace',
      error: errorUnknown
    });
    return "Unable to generate summary at this time. Please try again later.";
  }
}

// Helper function to generate a summary from text
async function generateSummaryFromText(text: string, isChunk: boolean = false): Promise<string> {
  try {
    console.log(`🔆🔆🔆 OPENAI_SUMMARY: Generating ${isChunk ? 'chunk' : 'full'} summary for text of length ${text.length}`);
    
    // Enhanced prompt designed specifically for educational document summarization with better structure
    const systemPrompt = `You are an expert educational content summarizer who specializes in creating concise, 
accurate summaries of learning materials. Focus on extracting the key concepts, main ideas, and important 
details from the document. 

Format your summary as follows:
1. Begin with a concise 1-2 paragraph OVERVIEW that captures the essence of the content.
2. List 3-5 KEY HIGHLIGHTS or main points from the content.
3. Conclude with 2-3 TAKEAWAYS for the reader.

Your summary must:
- Accurately represent the main concepts from the original content
- Be clear, educational, and professionally written
- Exclude document metadata or technical artifacts
- Focus only on the actual educational content
- If the content is primarily non-textual or garbled, clearly indicate this`;
    
    // Build the user prompt based on whether this is a chunk or full summary
    const userPrompt = isChunk
      ? `Summarize the following section of educational content. Focus on the actual content and ignore any formatting artifacts or metadata:
         ${text.substring(0, Math.min(text.length, 3000))}`
      : `Provide a comprehensive yet concise summary of the following educational content. Include the OVERVIEW, KEY HIGHLIGHTS, and TAKEAWAYS sections as instructed:
         ${text.substring(0, Math.min(text.length, 4000))}`;
    
    // Increase max tokens to allow for more detailed summaries with structure
    const maxTokens = isChunk ? 350 : 500;
    
    // Validate OpenAI setup again at point of use
    if (!process.env.OPENAI_API_KEY) {
      console.error('⛔⛔⛔ OPENAI_SUMMARY: API key not available! Cannot generate summary.');
      return "Summary not available due to configuration issues.";
    }
    
    // Log detailed information for debugging
    console.log(`📋 OPENAI_SUMMARY: About to send request to OpenAI API with the following parameters`, {
      model: "gpt-3.5-turbo", // Using GPT-3.5 for balance of quality and speed
      promptLength: userPrompt.length,
      promptStart: userPrompt.substring(0, 100) + "...",
      maxTokens,
      isChunk,
      hasApiKey: !!process.env.OPENAI_API_KEY
    });
    
    // Create a fresh OpenAI client instance for this request with specified timeout
    const localOpenai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: 60000, // 60 second timeout to allow for longer processing
      maxRetries: 2   // Allow automatic retries for transient errors
    });
    
    // Execute the API call with timing and extensive error handling
    const startTime = Date.now();
    console.log('🚀 OPENAI_SUMMARY: Sending request to OpenAI API now...');
    
    try {
      const response = await localOpenai.chat.completions.create({
        model: "gpt-3.5-turbo-1106", // Use a specific model version for stability
        messages: [
          {
            role: "system",
            content: systemPrompt
          },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.3,      // Lower temperature for more focused, deterministic outputs
        max_tokens: maxTokens,
        top_p: 1,              // Keep diversity high to ensure comprehensive coverage
        frequency_penalty: 0,  // Default to not penalize repetition
        presence_penalty: 0.1  // Slight penalty to encourage covering different aspects
      });
      
      const endTime = Date.now();
      console.log(`⏱️ OPENAI_SUMMARY: Request completed in ${endTime - startTime}ms`);
      
      // Check the response and log the results
      const summary = response.choices[0]?.message?.content;
      
      if (summary) {
        console.log(`✅ OPENAI_SUMMARY: Received summary in ${endTime - startTime}ms:`, {
          length: summary.length,
          preview: summary.substring(0, 100) + (summary.length > 100 ? '...' : ''),
          usage: response.usage,
          requestTimeMs: endTime - startTime
        });
        return summary;
      } else {
        console.error(`❌ OPENAI_SUMMARY: No content in OpenAI response:`, JSON.stringify(response));
        return isChunk ? "Section summary unavailable." : "Summary could not be generated.";
      }
    } catch (apiErrorUnknown) {
      // Catch specific OpenAI API errors and safely type them
      const apiError = apiErrorUnknown as { 
        message?: string; 
        stack?: string; 
        name?: string; 
        cause?: unknown; 
        status?: number; 
        headers?: unknown;
      };
      
      console.error(`🔥 OPENAI_SUMMARY: OpenAI API error during summarization:`, {
        message: apiError.message || 'Unknown error',
        stack: apiError.stack || 'No stack trace',
        name: apiError.name || 'Unknown error type',
        cause: apiError.cause || 'Unknown cause',
        status: apiError.status || 'No status',
        headers: apiError.headers || 'No headers',
        error: apiErrorUnknown
      });
      
      // Attempt to create a meaningful message from the error
      let errorMessage = "Unknown API error";
      if (apiError.message) {
        errorMessage = apiError.message;
      }

      // Check if this is a specific type of known OpenAI error
      if (errorMessage.includes("rate limit") || errorMessage.includes("billing")) {
        return "Summary unavailable: API rate limit or billing issue detected.";
      } else if (errorMessage.includes("authentication") || errorMessage.includes("invalid")) {
        return "Summary unavailable: API authentication issue detected.";
      } else if (errorMessage.includes("timeout") || errorMessage.includes("timed out")) {
        return "Summary unavailable: API request timed out.";
      }
      
      return isChunk 
        ? `Error generating section summary: ${errorMessage}` 
        : `Error generating document summary: ${errorMessage}`;
    }
  } catch (errorUnknown) {
    // Catch unexpected errors outside the OpenAI request and type safely
    const error = errorUnknown as { message?: string; stack?: string };
    
    console.error(`💥 OPENAI_SUMMARY: Unexpected error in summarization function:`, {
      message: error.message || 'Unknown error message',
      stack: error.stack || 'No stack trace available',
      error: errorUnknown
    });
    return isChunk 
      ? "Error generating section summary: unexpected error." 
      : "Error generating document summary: unexpected error.";
  }
}

/**
 * Analyzes course content relevance to skill requirements
 * @param courseContent The course content to analyze
 * @param skillRequirements The skill requirements to compare against
 * @returns Analysis of the content's relevance to skills
 */
export async function analyzeCourseContentRelevance(
  courseContent: string,
  skillRequirements: { skillName: string; description?: string }[]
): Promise<{
  relevanceScore: number;
  matchedSkills: string[];
  gaps: string[];
  recommendations: string;
}> {
  try {
    const prompt = `
      Analyze how relevant the following course content is to the listed skill requirements.
      
      COURSE CONTENT:
      ${courseContent.substring(0, 8000)}
      ${courseContent.length > 8000 ? '... [content truncated for length]' : ''}
      
      SKILL REQUIREMENTS:
      ${JSON.stringify(skillRequirements, null, 2)}
      
      Provide your analysis as a JSON object with the following structure:
      {
        "relevanceScore": (a number from 0 to 100 indicating content relevance),
        "matchedSkills": [list of skill names that the content addresses well],
        "gaps": [list of skill requirements the content doesn't adequately address],
        "recommendations": "A paragraph with suggestions to improve relevance"
      }
    `;
    
    const response = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "You are an expert curriculum analyst who evaluates learning content against skill requirements."
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.5,
      max_tokens: 1000
    });
    
    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response content received from OpenAI");
    }
    
    // Parse the JSON response
    const analysis = JSON.parse(content);
    
    return {
      relevanceScore: analysis.relevanceScore || 0,
      matchedSkills: analysis.matchedSkills || [],
      gaps: analysis.gaps || [],
      recommendations: analysis.recommendations || "No recommendations available."
    };
    
  } catch (errorUnknown) {
    const error = errorUnknown as { message?: string; stack?: string };
    console.error('Error analyzing course relevance with OpenAI:', {
      message: error.message || 'Unknown error',
      stack: error.stack || 'No stack trace',
      error: errorUnknown
    });
    return {
      relevanceScore: 0,
      matchedSkills: [],
      gaps: [],
      recommendations: "Unable to analyze content relevance at this time."
    };
  }
}

/**
 * Interface for structured self-assessment analysis result
 */
export interface SelfAssessmentAnalysisResult {
  dimensionScores: {
    [dimensionId: string]: {
      score: number;
      level: string;
      interpretation: string;
      rawScore?: number;
    };
  };
  profileArchetype: {
    name: string;
    description: string;
    matchConfidence: number;
  };
  overallScore: number;
  insights: string[];
  strengths: string[];
  growthAreas: string[];
  recommendations: string[];
  rawAnalysis?: string;
}

/**
 * Generate OpenAI analysis for micro assessments using custom prompt templates
 */
export async function generateOpenAIAnalysis(promptTemplate: string, analysisData: any): Promise<any> {
  try {
    // Replace template variables in the prompt
    let finalPrompt = promptTemplate;
    
    // Replace common variables
    if (analysisData.assessmentTitle) {
      finalPrompt = finalPrompt.replace(/\{\{assessmentTitle\}\}/g, analysisData.assessmentTitle);
    }
    
    if (analysisData.frameworks) {
      const frameworksText = analysisData.frameworks.map((f: any) => 
        `${f.name} (${f.category}): ${f.description}`
      ).join('\n');
      finalPrompt = finalPrompt.replace(/\{\{frameworks\}\}/g, frameworksText);
    }
    
    if (analysisData.responses) {
      const responsesText = analysisData.responses.map((r: any, index: number) => 
        `Question ${index + 1}: ${r.response}${r.rating ? ` (Rating: ${r.rating})` : ''}`
      ).join('\n');
      finalPrompt = finalPrompt.replace(/\{\{responses\}\}/g, responsesText);
    }
    
    // Replace any custom variables from promptVariables
    if (analysisData.promptVariables) {
      Object.entries(analysisData.promptVariables).forEach(([key, value]) => {
        const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
        finalPrompt = finalPrompt.replace(regex, String(value));
      });
    }

    console.log("🎯 Generating micro assessment analysis with OpenAI...");
    console.log("📝 Final prompt preview:", finalPrompt.substring(0, 200) + "...");

    const completion = await openai.chat.completions.create({
      model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
      messages: [
        {
          role: "system",
          content: "You are an expert psychological assessment analyst. Provide comprehensive, actionable insights based on the assessment responses and selected psychological frameworks. Format your response as structured text that can be easily parsed and displayed."
        },
        {
          role: "user",
          content: finalPrompt
        }
      ],
      temperature: 0.7,
      max_tokens: 2000,
    });

    const analysis = completion.choices[0]?.message?.content;
    
    if (!analysis) {
      throw new Error("No analysis content received from OpenAI");
    }

    console.log("✅ OpenAI micro assessment analysis generated successfully");
    console.log("📊 Analysis preview:", analysis.substring(0, 150) + "...");

    return analysis;

  } catch (error) {
    console.error("❌ Error generating OpenAI analysis:", error);
    throw new Error(`Failed to generate AI analysis: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Generate structured self-assessment analysis with scoring logic and profile matching
 */
export async function generateStructuredSelfAssessmentAnalysis(
  analysisData: {
    assessmentTitle: string;
    frameworkName: string;
    dimensions: { id: string; name: string; description: string; weight: number }[];
    scoringLogic: { dimensionId: string; scoreRange: { min: number; max: number }; level: string; interpretation: string }[];
    profileArchetypes: { name: string; condition: string; description: string }[];
    questions: { id: number; question: string; type: string; dimensionId: string; reverseScored?: boolean }[];
    responses: { questionId: number; response: string; rating?: number }[];
    aiPromptTemplate?: string;
  }
): Promise<SelfAssessmentAnalysisResult> {
  try {
    console.log("🎯 Generating structured self-assessment analysis...");

    // Build the comprehensive prompt
    const dimensionsText = analysisData.dimensions.map(d => 
      `- ${d.id} (${d.name}): ${d.description} [Weight: ${(d.weight * 100).toFixed(0)}%]`
    ).join('\n');

    const scoringLogicText = analysisData.scoringLogic.map(s => 
      `- ${s.dimensionId}: Score ${s.scoreRange.min}-${s.scoreRange.max} = ${s.level} (${s.interpretation})`
    ).join('\n');

    const profilesText = analysisData.profileArchetypes.map(p => 
      `- ${p.name}: Condition [${p.condition}] - ${p.description}`
    ).join('\n');

    const responsesWithQuestions = analysisData.responses.map(r => {
      const question = analysisData.questions.find(q => q.id === r.questionId);
      return {
        ...r,
        question: question?.question || `Question ${r.questionId}`,
        dimensionId: question?.dimensionId || 'unknown',
        reverseScored: question?.reverseScored || false,
      };
    });

    const responsesText = responsesWithQuestions.map(r => 
      `Q: ${r.question}\nDimension: ${r.dimensionId}\nResponse: ${r.response}${r.rating !== undefined ? ` (Rating: ${r.rating}/5)` : ''}${r.reverseScored ? ' [Reverse Scored]' : ''}`
    ).join('\n\n');

    const systemPrompt = `You are an expert psychological assessment analyst specializing in self-assessment profiling.
Your task is to analyze self-assessment responses and provide structured analysis following the scoring logic and profile archetypes provided.

IMPORTANT: You MUST respond with ONLY a valid JSON object. Do not include any text before or after the JSON.

The JSON must follow this exact structure:
{
  "dimensionScores": {
    "[dimensionId]": {
      "score": <number 1-5>,
      "level": "<Low|Moderate|High>",
      "interpretation": "<interpretation text>",
      "rawScore": <average of responses for this dimension>
    }
  },
  "profileArchetype": {
    "name": "<matched profile name>",
    "description": "<profile description>",
    "matchConfidence": <number 0-100>
  },
  "overallScore": <weighted average 1-5>,
  "insights": ["<insight 1>", "<insight 2>", ...],
  "strengths": ["<strength 1>", "<strength 2>", ...],
  "growthAreas": ["<area 1>", "<area 2>", ...],
  "recommendations": ["<recommendation 1>", "<recommendation 2>", ...]
}`;

    const userPrompt = `Analyze this self-assessment for "${analysisData.assessmentTitle}" using the ${analysisData.frameworkName} framework.

## DIMENSIONS
${dimensionsText}

## SCORING LOGIC
${scoringLogicText}

## PROFILE ARCHETYPES
${profilesText}

## RESPONSES
${responsesText}

Calculate dimension scores by averaging the ratings for each dimension (accounting for reverse-scored items).
Match the profile archetype based on the conditions provided.
Provide actionable insights, strengths, growth areas, and recommendations.

${analysisData.aiPromptTemplate ? `\n## ADDITIONAL INSTRUCTIONS\n${analysisData.aiPromptTemplate}` : ''}

Respond ONLY with the JSON object, no other text.`;

    console.log("📝 Sending structured analysis request to OpenAI...");

    const completion = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.5,
      max_tokens: 3000,
      response_format: { type: "json_object" }
    });

    const rawResponse = completion.choices[0]?.message?.content;
    
    if (!rawResponse) {
      throw new Error("No analysis content received from OpenAI");
    }

    console.log("✅ Structured self-assessment analysis received");
    
    // Parse the JSON response
    let analysisResult: SelfAssessmentAnalysisResult;
    try {
      analysisResult = JSON.parse(rawResponse);
      analysisResult.rawAnalysis = rawResponse;
    } catch (parseError) {
      console.error("❌ Failed to parse JSON response, attempting to extract JSON...");
      // Try to extract JSON from the response
      const jsonMatch = rawResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        analysisResult = JSON.parse(jsonMatch[0]);
        analysisResult.rawAnalysis = rawResponse;
      } else {
        throw new Error("Failed to parse OpenAI response as JSON");
      }
    }

    // Validate required fields
    if (!analysisResult.dimensionScores) {
      analysisResult.dimensionScores = {};
    }
    if (!analysisResult.profileArchetype) {
      analysisResult.profileArchetype = {
        name: "Balanced",
        description: "Profile could not be determined",
        matchConfidence: 50
      };
    }
    if (!analysisResult.insights) analysisResult.insights = [];
    if (!analysisResult.strengths) analysisResult.strengths = [];
    if (!analysisResult.growthAreas) analysisResult.growthAreas = [];
    if (!analysisResult.recommendations) analysisResult.recommendations = [];

    console.log("📊 Analysis complete - Profile:", analysisResult.profileArchetype.name);
    console.log("📈 Dimension scores:", Object.keys(analysisResult.dimensionScores).length);

    return analysisResult;

  } catch (error) {
    console.error("❌ Error generating structured self-assessment analysis:", error);
    throw new Error(`Failed to generate structured AI analysis: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}