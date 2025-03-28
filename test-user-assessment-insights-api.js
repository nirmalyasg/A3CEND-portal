/**
 * Test script for the user assessment insights API
 * Fetches and analyzes real assessment data using OpenAI
 */

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';
const USER_ID = 21; // Using a valid user ID from the current session

async function testUserAssessmentInsightsAPI() {
  try {
    console.log(`Testing user assessment insights API for user ${USER_ID}...`);
    
    // Fetch insights from the API
    const response = await fetch(`${BASE_URL}/api/user-assessment-insights/${USER_ID}/assessment-insights`);
    
    if (!response.ok) {
      console.error(`API request failed with status ${response.status}`);
      const errorText = await response.text();
      console.error('Response:', errorText);
      return;
    }
    
    const data = await response.json();
    
    console.log('API Response:', JSON.stringify(data, null, 2));
    
    if (data.success) {
      console.log('\nSuccessfully retrieved assessment insights!');
      console.log(`Assessment Type: ${data.metadata.assessmentType}`);
      console.log(`Response Count: ${data.metadata.responseCount}`);
      
      if (data.metadata.assessmentType === '360') {
        console.log(`Self Assessment Included: ${data.metadata.selfAssessmentIncluded}`);
        console.log(`Respondent Count: ${data.metadata.respondentCount}`);
      }
      
      console.log('\nInsights Summary:');
      console.log(data.data.summary);
      
      console.log('\nStrengths:');
      data.data.strengths.forEach((strength, i) => {
        console.log(`${i + 1}. ${strength}`);
      });
      
      console.log('\nDevelopment Areas:');
      data.data.developmentAreas.forEach((area, i) => {
        console.log(`${i + 1}. ${area}`);
      });
      
      if (data.data.blindSpots && data.data.blindSpots.length > 0) {
        console.log('\nBlind Spots (areas where self-rating exceeds others\' ratings):');
        data.data.blindSpots.forEach((spot, i) => {
          console.log(`${i + 1}. ${spot}`);
        });
      }
      
      if (data.data.hiddenStrengths && data.data.hiddenStrengths.length > 0) {
        console.log('\nHidden Strengths (areas where others\' ratings exceed self-rating):');
        data.data.hiddenStrengths.forEach((strength, i) => {
          console.log(`${i + 1}. ${strength}`);
        });
      }
      
      console.log('\nRecommendations:');
      data.data.recommendations.forEach((rec, i) => {
        console.log(`${i + 1}. ${rec}`);
      });
    } else {
      console.error('API request failed:', data.error);
    }
    
  } catch (error) {
    console.error('Error testing assessment insights API:', error);
  }
}

testUserAssessmentInsightsAPI();