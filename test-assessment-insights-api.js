// Test script for the user assessment insights API endpoint
import fetch from 'node-fetch';

async function testUserAssessmentInsights() {
  try {
    // Set the user ID you want to analyze
    const userId = 21; // Change this to the user ID you want to analyze
    
    console.log(`Testing assessment insights API for user ${userId}`);
    
    // Make API request to our endpoint
    const response = await fetch(`http://localhost:3000/api/user-assessment-insights/${userId}/assessment-insights`);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Error response (${response.status}):`, errorText);
      return;
    }
    
    const result = await response.json();
    
    if (!result.success) {
      console.log('API returned an error:', result.message);
      return;
    }
    
    const analysis = result.data;
    
    // Display the results
    console.log('\n--- ASSESSMENT ANALYSIS RESULTS ---\n');
    console.log('Summary:');
    console.log(analysis.summary);
    
    console.log('\nStrengths:');
    analysis.strengths.forEach((strength, i) => {
      console.log(`${i + 1}. ${strength}`);
    });
    
    console.log('\nDevelopment Areas:');
    analysis.developmentAreas.forEach((area, i) => {
      console.log(`${i + 1}. ${area}`);
    });
    
    if (analysis.blindSpots && analysis.blindSpots.length) {
      console.log('\nBlind Spots:');
      analysis.blindSpots.forEach((spot, i) => {
        console.log(`${i + 1}. ${spot}`);
      });
    }
    
    if (analysis.hiddenStrengths && analysis.hiddenStrengths.length) {
      console.log('\nHidden Strengths:');
      analysis.hiddenStrengths.forEach((strength, i) => {
        console.log(`${i + 1}. ${strength}`);
      });
    }
    
    console.log('\nRecommendations:');
    analysis.recommendations.forEach((rec, i) => {
      console.log(`${i + 1}. ${rec}`);
    });
    
  } catch (error) {
    console.error('Error in testUserAssessmentInsights:', error);
  }
}

// Run the test
testUserAssessmentInsights();