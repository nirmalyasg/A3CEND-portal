import OpenAI from 'openai';
import { AssessmentResponse } from '@shared/schema';

// Initialize OpenAI with API key from environment variable
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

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
 * A faster implementation of assessment analysis using a smaller OpenAI model
 * @param responses Array of assessment responses for a user
 * @returns Analysis of strengths, development areas, and gaps
 */
export async function fasterAnalyzeAssessmentResponses(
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
    
    // Call OpenAI to analyze the data with a simplified prompt
    const prompt = `
    Analyze the following 360 assessment data:
    ${JSON.stringify(formattedData, null, 2)}
    
    Provide a brief analysis with:
    1. A concise summary (max 2 sentences)
    2. 3-5 key strengths (as strings in an array)
    3. 3-5 key development areas (as strings in an array)
    4. If self assessment exists, identify blind spots (where self-rating > others) and hidden strengths (where others > self-rating)
    5. 3-5 specific recommendations for development
    
    Format as JSON with these fields: summary, strengths, developmentAreas, blindSpots, hiddenStrengths, recommendations
    
    For strengths, developmentAreas, blindSpots and hiddenStrengths: return as arrays of strings, NOT objects.
    Each entry should be a complete sentence mentioning the competency name.
    `;
    
    console.log('Calling OpenAI API for faster assessment analysis...');
    
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo", // Using a faster model for quicker response
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: 
            "You are an expert assessment analyst specializing in competency evaluations. " +
            "Analyze assessment data to identify strengths, development areas, and gaps between self and other perceptions. " +
            "Provide objective, constructive insights based on competency scores. " +
            "Format your response as a JSON object with string arrays (not objects) for lists."
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.4,
      max_tokens: 1000
    });
    
    // Parse the response
    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response content received from OpenAI");
    }
    
    console.log('OpenAI analysis received - processing results');
    
    // Parse the JSON response
    const result = JSON.parse(content) as AssessmentAnalysisResult;
    
    // Add the topGaps to the result
    result.topGaps = formattedData.competencyGaps;
    
    return {
      summary: result.summary || "Analysis completed. Review the insights below.",
      strengths: Array.isArray(result.strengths) ? result.strengths : [],
      developmentAreas: Array.isArray(result.developmentAreas) ? result.developmentAreas : [],
      blindSpots: Array.isArray(result.blindSpots) ? result.blindSpots : [],
      hiddenStrengths: Array.isArray(result.hiddenStrengths) ? result.hiddenStrengths : [],
      recommendations: Array.isArray(result.recommendations) ? result.recommendations : [],
      topGaps: formattedData.competencyGaps || []
    };
    
  } catch (error) {
    console.error('Error analyzing assessment with OpenAI:', error);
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
  
  // Extract self assessment competency scores
  const selfScores: Record<string, number> = {};
  selfResponse?.responseData?.answers?.forEach(answer => {
    if (typeof answer.answer === 'number') {
      const key = answer.category ? `${answer.category}: ${answer.question}` : answer.question || `Question ${answer.questionId}`;
      selfScores[key] = answer.answer;
    }
  });
  
  // Extract and average others' scores
  const otherScoresSum: Record<string, number> = {};
  const otherScoresCount: Record<string, number> = {};
  
  otherResponses.forEach(response => {
    response.responseData?.answers?.forEach(answer => {
      if (typeof answer.answer === 'number') {
        const key = answer.category ? `${answer.category}: ${answer.question}` : answer.question || `Question ${answer.questionId}`;
        
        if (!otherScoresSum[key]) {
          otherScoresSum[key] = 0;
          otherScoresCount[key] = 0;
        }
        
        otherScoresSum[key] += answer.answer;
        otherScoresCount[key]++;
      }
    });
  });
  
  // Calculate averages
  const otherScores: Record<string, number> = {};
  Object.keys(otherScoresSum).forEach(key => {
    if (otherScoresCount[key] > 0) {
      otherScores[key] = parseFloat((otherScoresSum[key] / otherScoresCount[key]).toFixed(2));
    }
  });
  
  // Calculate gaps between self and others
  const gaps: any[] = [];
  
  Object.keys(selfScores).forEach(key => {
    if (otherScores[key] !== undefined) {
      const parts = key.split(': ');
      const category = parts.length > 1 ? parts[0] : 'Uncategorized';
      const competency = parts.length > 1 ? parts[1] : key;
      
      const selfRating = selfScores[key];
      const othersRating = otherScores[key];
      const gap = parseFloat((selfRating - othersRating).toFixed(2));
      
      gaps.push({
        competency,
        category,
        selfRating,
        othersRating,
        gap,
        absoluteGap: Math.abs(gap)
      });
    }
  });
  
  // Sort gaps by absolute gap size (largest first)
  gaps.sort((a, b) => b.absoluteGap - a.absoluteGap);
  
  // Return formatted data for analysis
  return {
    hasSelfAssessment: Object.keys(selfScores).length > 0,
    hasOtherAssessments: Object.keys(otherScores).length > 0,
    selfScores,
    otherScores,
    competencyGaps: gaps.slice(0, 5), // Top 5 gaps by size
    metadata: {
      totalResponses: responses.length,
      selfAssessmentPresent: !!selfResponse,
      otherAssessmentsCount: otherResponses.length
    }
  };
}