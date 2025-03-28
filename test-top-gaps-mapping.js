/**
 * Test script to verify competency mapping in topGaps
 */

import axios from 'axios';

async function testTopGapsMapping() {
  try {
    console.log('Testing topGaps competency mapping for user 21...');
    
    // Make the API request
    const response = await axios.get('http://localhost:5000/api/user-assessment-insights/21/assessment-insights');
    
    if (response.data && response.data.success) {
      // Extract the top gaps data
      const { topGaps } = response.data.data;
      
      console.log('Top Gaps with Competency Mapping:');
      topGaps.forEach((gap, index) => {
        console.log(`\n#${index + 1} Gap:`, {
          competency: gap.competency,
          originalName: gap.originalName || 'N/A',
          category: gap.category,
          selfRating: gap.selfRating,
          othersRating: gap.othersRating,
          gap: gap.gap,
          absoluteGap: gap.absoluteGap
        });
      });
      
      console.log('\nSuccessfully retrieved and processed top gaps!');
    } else {
      console.error('Error accessing assessment insights API:', response.data);
    }
  } catch (error) {
    console.error('Error testing topGaps mapping:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

// Run the test
testTopGapsMapping();