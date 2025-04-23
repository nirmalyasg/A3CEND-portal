/**
 * Script to debug the focus areas API endpoint
 * This will make a direct fetch to the API and log the response
 */

import fetch from 'node-fetch';
import dotenv from 'dotenv';

dotenv.config();

async function testFocusAreasApi() {
  console.log('Testing Focus Areas API...');
  
  // Get development plans for the current user
  console.log('\nStep 1: Getting development plans for current user...');
  try {
    const plansResponse = await fetch('http://localhost:3000/api/development-plans', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        // Note: In a real environment, we would need to include authentication
        // This is a direct server-side test, so no cookies/authentication are used
      }
    });
    
    const plansData = await plansResponse.json();
    console.log('Development Plans Response:', plansData);
    
    if (plansData && plansData.length > 0) {
      const planId = plansData[0].id;
      console.log(`\nFound plan ID: ${planId}. Testing focus areas endpoint for this plan...`);
      
      // Test the authenticated endpoint
      console.log('\nStep 2: Testing authenticated focus areas endpoint (might fail without auth)...');
      try {
        const focusAreasResponse = await fetch(`http://localhost:3000/api/minimal-development-plans/plan-focus-areas/${planId}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            // Note: In a real environment, we would need authentication
          }
        });
        
        const focusAreasData = await focusAreasResponse.json();
        console.log('Focus Areas Response:', focusAreasData);
        
        // Test the test endpoint which doesn't require authentication
        console.log('\nStep 3: Testing unauthenticated test endpoint...');
        try {
          const testResponse = await fetch(`http://localhost:3000/api/minimal-development-plans/test-focus-areas/${planId}`, {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json'
            }
          });
          
          const testData = await testResponse.json();
          console.log('Test Endpoint Response:', testData);
          
        } catch (testError) {
          console.error('Error testing test endpoint:', testError);
        }
        
      } catch (focusAreasError) {
        console.error('Error testing focus areas endpoint:', focusAreasError);
      }
    } else {
      console.log('No development plans found for current user.');
    }
    
  } catch (plansError) {
    console.error('Error getting development plans:', plansError);
  }
}

// Run the function
testFocusAreasApi().catch(console.error);