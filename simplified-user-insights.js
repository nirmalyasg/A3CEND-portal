/**
 * A simplified version of the assessment insights API
 * Uses real database data but with a faster OpenAI model
 */
import { db } from './server/db.ts';
import { assessmentResponses, assessmentAssignments } from './shared/schema.ts';
import { eq, desc } from 'drizzle-orm';
import OpenAI from 'openai';

// Initialize OpenAI client with API key from environment variable
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

async function testSimplifiedUserInsights() {
  try {
    // Set the user ID you want to analyze
    const userId = 21; // Change this to test a different user
    
    console.log(`Testing assessment insights for user ${userId}`);
    
    // Find the most recent assessment for the user
    const recentAssessments = await db.query.assessmentAssignments.findMany({
      where: eq(assessmentAssignments.assignedToUserId, userId),
      orderBy: [desc(assessmentAssignments.updatedAt)],
      limit: 1
    });
    
    if (!recentAssessments || recentAssessments.length === 0) {
      console.log(`No assessments found for user ${userId}`);
      return;
    }
    
    const assessment = recentAssessments[0];
    console.log(`Found assessment ID ${assessment.id} for user ${userId}`);
    
    // Get all responses for this assessment
    const responses = await db.query.assessmentResponses.findMany({
      where: eq(assessmentResponses.assessmentAssignmentId, assessment.id)
    });
    
    if (!responses || responses.length === 0) {
      console.log(`No responses found for assessment ${assessment.id}`);
      return;
    }
    
    console.log(`Found ${responses.length} responses for assessment ${assessment.id}`);
    
    // Separate self-assessment from others' responses
    const selfResponse = responses.find(r => r.isSelfAssessment);
    const otherResponses = responses.filter(r => !r.isSelfAssessment);
    
    console.log(`Self assessment: ${selfResponse ? 'Yes' : 'No'}`);
    console.log(`Other responses: ${otherResponses.length}`);
    
    // Format assessment data for analysis using the simplified formatter
    const formattedData = formatAssessmentData(responses);
    
    console.log('Formatted data prepared, calling OpenAI...');
    
    // Create a simplified prompt for OpenAI analysis
    const prompt = `
    Analyze the following 360 assessment data:
    ${JSON.stringify(formattedData, null, 2)}
    
    Provide a brief analysis with:
    1. A short summary (max 2 sentences)
    2. 3 key strengths
    3. 3 key development areas
    4. If self assessment exists, identify blind spots (where self-rating > others) and hidden strengths (where others > self-rating)
    
    Format as JSON with these fields: summary, strengths, developmentAreas, blindSpots, hiddenStrengths, topGaps
    Include the top 3 competency gaps in the topGaps array.
    `;
    
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo", // Using a faster model for testing
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: 
            "You are a brief assessment analyst. Provide concise insights in JSON format."
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.3,
      max_tokens: 800
    });
    
    // Get the response content
    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response content received from OpenAI");
    }
    
    console.log('OpenAI analysis received:');
    
    // Parse the JSON response
    const result = JSON.parse(content);
    
    // Display the results
    console.log(JSON.stringify(result, null, 2));
    
  } catch (error) {
    console.error('Error in test:', error);
    if (error.stack) {
      console.error(error.stack);
    }
  }
}

// Helper function to format assessment data for analysis - simplified version
function formatAssessmentData(responses) {
  const selfResponse = responses.find(r => r.isSelfAssessment);
  const otherResponses = responses.filter(r => !r.isSelfAssessment);
  
  // Extract self assessment scores
  const selfScores = {};
  selfResponse?.responseData?.answers?.forEach(answer => {
    if (typeof answer.answer === 'number') {
      const key = answer.category ? `${answer.category}: ${answer.question}` : answer.question || `Question ${answer.questionId}`;
      selfScores[key] = answer.answer;
    }
  });
  
  // Extract and average others' scores
  const otherScoresSum = {};
  const otherScoresCount = {};
  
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
  const otherScores = {};
  Object.keys(otherScoresSum).forEach(key => {
    if (otherScoresCount[key] > 0) {
      otherScores[key] = parseFloat((otherScoresSum[key] / otherScoresCount[key]).toFixed(2));
    }
  });
  
  // Calculate gaps between self and others
  const gaps = [];
  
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

// Run the test
testSimplifiedUserInsights();