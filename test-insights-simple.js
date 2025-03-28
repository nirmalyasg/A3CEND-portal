/**
 * Simpler test for assessment insights API
 */
import fetch from 'node-fetch';

async function testInsights() {
  const userId = 21;
  const url = `http://localhost:5000/api/user-assessment-insights/${userId}/assessment-insights`;
  
  console.log(`Testing: ${url}`);
  
  try {
    const response = await fetch(url);
    const data = await response.json();
    
    console.log(JSON.stringify(data, null, 2));
    
    if (data.success) {
      console.log('Success! API is working correctly.');
    } else {
      console.log('API returned an error:', data.error);
    }
  } catch (error) {
    console.error('Error testing API:', error);
  }
}

testInsights();