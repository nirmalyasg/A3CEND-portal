/**
 * Script to test the focus areas API endpoint directly
 */

import fetch from 'node-fetch';

async function testFocusAreasApi() {
  try {
    console.log('Testing focus areas API for plan ID 4...');
    
    // Try to fetch focus areas for plan ID 4
    const response = await fetch('/api/minimal-development-plans/plan-focus-areas/4', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      console.error(`Error: API returned status ${response.status}`);
      console.error('Response:', await response.text());
      return;
    }
    
    const data = await response.json();
    console.log('API Response:', JSON.stringify(data, null, 2));
    
    // Log focus areas specifically
    console.log('\nFocus Areas:', data.focusAreas);
    
  } catch (error) {
    console.error('Error testing focus areas API:', error);
  }
}

// Run the function
testFocusAreasApi().catch(console.error);