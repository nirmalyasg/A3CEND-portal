/**
 * Script to test focus areas retrieval for development plans
 * This directly accesses the database to verify focus_areas values
 */

import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config(); // Load environment variables

// Create a database connection
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

async function testFocusAreas() {
  const client = await pool.connect();
  
  try {
    console.log('Testing focus areas retrieval...');

    // Check plan ID 2 (New Manager plan for user 21)
    const plan2Result = await client.query(
      'SELECT id, title, user_id, focus_areas FROM development_plans WHERE id = $1',
      [2]
    );

    if (plan2Result.rows.length === 0) {
      console.log('Error: Development plan ID 2 not found!');
    } else {
      console.log('Plan ID 2 data:', plan2Result.rows[0]);
      console.log('Focus areas (raw):', plan2Result.rows[0].focus_areas);
      
      // Convert PostgreSQL array format to JavaScript array
      let focusAreasArray = [];
      const focusAreas = plan2Result.rows[0].focus_areas;
      
      if (focusAreas) {
        // Remove the curly braces and parse the array
        const arrayStr = focusAreas.toString().replace(/^\{|\}$/g, '');
        console.log('Array string after brace removal:', arrayStr);
        
        // Parse multi-word focus areas
        if (arrayStr.includes('"')) {
          // Handle properly quoted PostgreSQL text[] format
          focusAreasArray = arrayStr
            .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)  // Split by comma, but not inside quotes
            .map(item => item.trim().replace(/^"|"$/g, '')); // Trim and remove quotes
        } else {
          // Try a different approach for unquoted but comma-separated values
          focusAreasArray = arrayStr.split(',').map(item => item.trim());
        }
        
        console.log('Array after splitting:', focusAreasArray);
      }
    }

    // Check plan ID 3 for comparison (Test plan for user 21)
    const plan3Result = await client.query(
      'SELECT id, title, user_id, focus_areas FROM development_plans WHERE id = $1',
      [3]
    );

    if (plan3Result.rows.length === 0) {
      console.log('Error: Development plan ID 3 not found!');
    } else {
      console.log('\nPlan ID 3 data:', plan3Result.rows[0]);
      console.log('Focus areas (raw):', plan3Result.rows[0].focus_areas);
      
      // Convert PostgreSQL array format to JavaScript array
      let focusAreasArray = [];
      const focusAreas = plan3Result.rows[0].focus_areas;
      
      if (focusAreas) {
        // Remove the curly braces and parse the array
        const arrayStr = focusAreas.toString().replace(/^\{|\}$/g, '');
        console.log('Array string after brace removal:', arrayStr);
        
        // Parse multi-word focus areas
        if (arrayStr.includes('"')) {
          // Handle properly quoted PostgreSQL text[] format
          focusAreasArray = arrayStr
            .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)  // Split by comma, but not inside quotes
            .map(item => item.trim().replace(/^"|"$/g, '')); // Trim and remove quotes
        } else {
          // Try a different approach for unquoted but comma-separated values
          focusAreasArray = arrayStr.split(',').map(item => item.trim());
        }
        
        console.log('Array after splitting:', focusAreasArray);
      }
    }

    // Test the API endpoint format
    console.log('\nTesting API endpoint format...');
    const apiResult = await client.query(`
      SELECT * FROM development_plans WHERE id = 2
    `);
    
    if (apiResult.rows.length > 0) {
      const plan = apiResult.rows[0];
      console.log('Plan data for API format:', {
        id: plan.id,
        title: plan.title,
        focus_areas: plan.focus_areas
      });
      
      // Simulate the API response format
      let focusAreasArray = [];
      if (plan.focus_areas) {
        const arrayStr = plan.focus_areas.toString().replace(/^\{|\}$/g, '');
        
        if (arrayStr.includes('"')) {
          focusAreasArray = arrayStr
            .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
            .map(item => item.trim().replace(/^"|"$/g, ''));
        } else {
          focusAreasArray = arrayStr.split(',').map(item => item.trim());
        }
      }
      
      const response = {
        success: true,
        focusAreas: focusAreasArray,
        plan_id: plan.id,
        plan_title: plan.title
      };
      
      console.log('Simulated API response:', response);
    }

  } catch (error) {
    console.error('Error testing focus areas:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the function
testFocusAreas().catch(console.error);