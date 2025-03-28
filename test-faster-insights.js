/**
 * A simplified version of the test that uses a smaller model to speed up response time
 */
import { db } from './server/db.ts';
import { assessmentResponses, assessmentAssignments } from './shared/schema.ts';
import { eq } from 'drizzle-orm';
import OpenAI from 'openai';

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

async function testFasterUserInsights() {
  try {
    // Set the user ID you want to analyze
    const userId = 21; // Change this to the user ID you want to analyze
    
    console.log(`Testing assessment insights for user ${userId}`);
    
    // Find the most recent assessment for the user
    const recentAssessments = await db.query.assessmentAssignments.findMany({
      where: eq(assessmentAssignments.assignedToUserId, userId),
      orderBy: [
        // Order by updated date descending to get the most recent
        { updatedAt: 'desc' }
      ],
      limit: 1
    });
    
    if (!recentAssessments.length) {
      console.log(`No assessments found for user ${userId}`);
      return;
    }
    
    const assessment = recentAssessments[0];
    console.log(`Found assessment ID ${assessment.id} for user ${userId}`);
    
    // Get all responses for this assessment
    const responses = await db.query.assessmentResponses.findMany({
      where: eq(assessmentResponses.assessmentAssignmentId, assessment.id)
    });
    
    if (!responses.length) {
      console.log(`No responses found for assessment ${assessment.id}`);
      return;
    }
    
    console.log(`Found ${responses.length} responses for assessment ${assessment.id}`);
    
    // Separate self-assessment from others' responses for reporting
    const selfResponse = responses.find(r => r.isSelfAssessment);
    const otherResponses = responses.filter(r => !r.isSelfAssessment);
    
    console.log(`Self assessment: ${selfResponse ? 'Yes' : 'No'}`);
    console.log(`Other responses: ${otherResponses.length}`);
    
    // Format assessment data in a simplified way for quicker analysis
    const formattedData = formatAssessmentData(responses);
    
    // Call OpenAI with a simplified prompt and using a faster model
    console.log('Calling OpenAI for quick assessment analysis...');
    
    const prompt = `
    Analyze the following assessment data:
    ${JSON.stringify(formattedData, null, 2)}
    
    Provide a brief analysis with:
    1. A short summary (max 2 sentences)
    2. 3 key strengths
    3. 3 key development areas
    4. If self assessment exists, identify 2 blind spots (where self-rating > others) and 2 hidden strengths (where others > self-rating)
    
    Format as JSON with these fields: summary, strengths, developmentAreas, blindSpots, hiddenStrengths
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
  }
}

// Helper function to format assessment data for analysis
function formatAssessmentData(responses) {
  const selfResponse = responses.find(r => r.isSelfAssessment);
  const otherResponses = responses.filter(r => !r.isSelfAssessment);
  
  // Extract self assessment scores
  const selfScores = {};
  selfResponse?.responseData?.answers?.forEach(answer => {
    if (typeof answer.answer === 'number') {
      const key = answer.category || answer.question || `Question ${answer.questionId}`;
      selfScores[key] = answer.answer;
    }
  });
  
  // Extract and average others' scores
  const otherScoresSum = {};
  const otherScoresCount = {};
  
  otherResponses.forEach(response => {
    response.responseData?.answers?.forEach(answer => {
      if (typeof answer.answer === 'number') {
        const key = answer.category || answer.question || `Question ${answer.questionId}`;
        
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
      otherScores[key] = otherScoresSum[key] / otherScoresCount[key];
    }
  });
  
  // Calculate gaps between self and others
  const gaps = {};
  
  Object.keys(selfScores).forEach(key => {
    if (otherScores[key] !== undefined) {
      gaps[key] = {
        competency: key,
        selfRating: selfScores[key],
        othersRating: otherScores[key],
        gap: selfScores[key] - otherScores[key]
      };
    }
  });
  
  return {
    selfScores,
    otherScores,
    gaps: Object.values(gaps)
  };
}

// Run the test
testFasterUserInsights();