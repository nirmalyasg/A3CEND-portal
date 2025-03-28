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
    Each entry should be a complete sentence.
    
    CRITICAL REQUIREMENT:
    - The input data contains generic labels like "Question 1", "Question 2", etc.
    - You MUST replace these generic labels with specific, professional competency names in your analysis.
    - DO NOT mention "Question X" anywhere in your response.
    - For competency names, use professional skills like:
      * Strategic Thinking
      * Leadership Ability
      * Communication Skills
      * Problem Solving
      * Decision Making
      * Team Collaboration
      * Adaptability
      * Innovation
      * Client Focus
      * Technical Expertise
    - Match each question number to an appropriate competency name based on scoring patterns.
    - Example: Instead of "Question 3 shows improvement needs", say "Strategic Thinking shows improvement needs"
    
    This is a professional report and generic question numbers are unacceptable in the final output.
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
            "Format your response as a JSON object with string arrays (not objects) for lists. " +
            "IMPORTANT FORMATTING REQUIREMENT: When you see 'Question X' in the data, DO NOT repeat this generic naming in your output. " +
            "Instead, replace with descriptive competency names like 'Strategic Thinking', 'Leadership', 'Communication Skills', etc. " +
            "This is crucial for a professional assessment report."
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
    
    // Define a mapping from question numbers to competency names
    const competencyMapping: Record<string, string> = {
      'Question 1': 'Strategic Thinking',
      'Question 2': 'Decision Making',
      'Question 3': 'Problem Solving',
      'Question 41': 'Team Collaboration',
      'Question 42': 'Leadership',
      'Question 43': 'Communication',
      'Question 50': 'Adaptability'
    };
    
    // Process the competency gaps to replace Question X with meaningful names
    const processedGaps = formattedData.competencyGaps.map(gap => {
      if (gap.competency.startsWith('Question ')) {
        // Either use the mapping or generate a name based on the question number
        const competencyName = competencyMapping[gap.competency] || 
          getDefaultCompetencyName(parseInt(gap.competency.replace('Question ', '')));
        
        return {
          ...gap,
          competency: competencyName,
          originalName: gap.competency // Keep the original for reference
        };
      }
      return gap;
    });
    
    result.topGaps = processedGaps;
    
    return {
      summary: result.summary || "Analysis completed. Review the insights below.",
      strengths: Array.isArray(result.strengths) ? result.strengths : [],
      developmentAreas: Array.isArray(result.developmentAreas) ? result.developmentAreas : [],
      blindSpots: Array.isArray(result.blindSpots) ? result.blindSpots : [],
      hiddenStrengths: Array.isArray(result.hiddenStrengths) ? result.hiddenStrengths : [],
      recommendations: Array.isArray(result.recommendations) ? result.recommendations : [],
      topGaps: processedGaps || []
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
 * Helper function to get a default competency name based on question number
 */
function getDefaultCompetencyName(questionNumber: number): string {
  // Map ranges of question numbers to general competency areas
  if (questionNumber <= 5) return 'Strategic Thinking';
  if (questionNumber <= 10) return 'Leadership';
  if (questionNumber <= 15) return 'Communication';
  if (questionNumber <= 20) return 'Problem Solving';
  if (questionNumber <= 25) return 'Decision Making';
  if (questionNumber <= 30) return 'Team Collaboration';
  if (questionNumber <= 35) return 'Client Focus';
  if (questionNumber <= 40) return 'Innovation';
  if (questionNumber <= 45) return 'Technical Skills';
  if (questionNumber <= 50) return 'Adaptability';
  return 'Professional Skills';
}

/**
 * Formats assessment response data for analysis
 */
function formatAssessmentData(responses: AssessmentResponse[]) {
  const selfResponse = responses.find(r => r.isSelfAssessment);
  const otherResponses = responses.filter(r => !r.isSelfAssessment);
  
  // Extract self assessment competency scores
  const selfScores: Record<string, number> = {};
  // Track competency metadata to ensure we're using actual names
  const competencyMetadata: Record<string, {question: string, category: string, questionText: string}> = {};
  
  // First, check for answers with competency information
  const allAnswers: any[] = [];
  responses.forEach(response => {
    if (response.responseData?.answers?.length) {
      response.responseData.answers.forEach((answer: any) => {
        if ((answer as any).competencyName || (answer as any).competency) {
          allAnswers.push(answer);
        }
      });
    }
  });

  // Process self scores
  selfResponse?.responseData?.answers?.forEach((answer: any) => {
    if (typeof answer.answer === 'number') {
      // Try to use competency name if available, otherwise fallback to question or questionId
      let competencyName = (answer as any).competencyName || (answer as any).competency || answer.question;
      if (!competencyName && (answer as any).questionText) {
        // If question text begins with a competency-like phrase, extract that
        const match = ((answer as any).questionText as string).match(/^([A-Za-z\s]+):/);
        if (match) {
          competencyName = match[1].trim();
        } else {
          competencyName = ((answer as any).questionText as string).slice(0, 30) + "...";
        }
      }
      
      // Final fallback
      if (!competencyName) {
        competencyName = `Question ${answer.questionId}`;
      }
      
      const category = answer.category || 'Uncategorized';
      const key = category ? `${category}: ${competencyName}` : competencyName;
      
      selfScores[key] = answer.answer;
      
      // Store metadata about this competency
      competencyMetadata[key] = {
        question: competencyName,
        category: category,
        questionText: (answer as any).questionText || ''
      };
    }
  });
  
  // Extract and average others' scores
  const otherScoresSum: Record<string, number> = {};
  const otherScoresCount: Record<string, number> = {};
  
  otherResponses.forEach(response => {
    response.responseData?.answers?.forEach((answer: any) => {
      if (typeof answer.answer === 'number') {
        // Try to use competency name if available, otherwise fallback to question or questionId
        let competencyName = (answer as any).competencyName || (answer as any).competency || answer.question;
        if (!competencyName && (answer as any).questionText) {
          // If question text begins with a competency-like phrase, extract that
          const match = ((answer as any).questionText as string).match(/^([A-Za-z\s]+):/);
          if (match) {
            competencyName = match[1].trim();
          } else {
            competencyName = ((answer as any).questionText as string).slice(0, 30) + "...";
          }
        }
        
        // Final fallback
        if (!competencyName) {
          competencyName = `Question ${answer.questionId}`;
        }
        
        const category = answer.category || 'Uncategorized';
        const key = category ? `${category}: ${competencyName}` : competencyName;
        
        if (!otherScoresSum[key]) {
          otherScoresSum[key] = 0;
          otherScoresCount[key] = 0;
        }
        
        otherScoresSum[key] += answer.answer;
        otherScoresCount[key]++;
        
        // Store metadata about this competency if not already stored
        if (!competencyMetadata[key]) {
          competencyMetadata[key] = {
            question: competencyName,
            category: category,
            questionText: (answer as any).questionText || ''
          };
        }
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