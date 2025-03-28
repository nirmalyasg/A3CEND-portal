// Test script to pull assessment responses for a user and analyze them with OpenAI
import { db, pool } from './server/db';
import { assessmentResponses, assessmentAssignments } from './shared/schema';
import { eq } from 'drizzle-orm';
import { analyzeAssessmentResponses } from './server/utils/openai';

async function testUserAssessmentAnalysis() {
  try {
    // Set the user ID you want to analyze
    const userId = 21; // Change this to the user ID you want to analyze
    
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
    
    // Log some sample data to verify structure (first response only)
    if (responses.length > 0) {
      const sampleResponse = responses[0];
      console.log('Sample response structure:');
      console.log(JSON.stringify(sampleResponse, null, 2).substring(0, 500) + '...');
      
      // If there are answers, show a couple of sample answers
      if (sampleResponse.responseData?.answers?.length) {
        console.log('Sample answers:');
        console.log(JSON.stringify(sampleResponse.responseData.answers.slice(0, 2), null, 2));
      }
    }
    
    // Call OpenAI to analyze the responses
    console.log('Calling OpenAI to analyze assessment responses...');
    const analysisResult = await analyzeAssessmentResponses(responses);
    
    // Display the results
    console.log('\n--- ASSESSMENT ANALYSIS RESULTS ---\n');
    console.log('Summary:');
    console.log(analysisResult.summary);
    
    console.log('\nStrengths:');
    analysisResult.strengths.forEach((strength, i) => {
      console.log(`${i + 1}. ${strength}`);
    });
    
    console.log('\nDevelopment Areas:');
    analysisResult.developmentAreas.forEach((area, i) => {
      console.log(`${i + 1}. ${area}`);
    });
    
    console.log('\nBlind Spots:');
    analysisResult.blindSpots.forEach((spot, i) => {
      console.log(`${i + 1}. ${spot}`);
    });
    
    console.log('\nHidden Strengths:');
    analysisResult.hiddenStrengths.forEach((strength, i) => {
      console.log(`${i + 1}. ${strength}`);
    });
    
    console.log('\nRecommendations:');
    analysisResult.recommendations.forEach((rec, i) => {
      console.log(`${i + 1}. ${rec}`);
    });
    
  } catch (error) {
    console.error('Error in testUserAssessmentAnalysis:', error);
  } finally {
    // Close the database connection
    await pool.end();
  }
}

// Run the test
testUserAssessmentAnalysis();