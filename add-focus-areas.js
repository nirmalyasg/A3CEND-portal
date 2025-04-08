/**
 * Script to add focus areas to a development plan
 * This helps ensure the focus area dropdown in the goal creation dialog works correctly
 */

import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config(); // Load environment variables

// Create a database connection
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

async function addFocusAreasToDevPlan() {
  const client = await pool.connect();
  
  try {
    console.log('Starting focus areas update...');

    // First check if plan exists
    const checkResult = await client.query(
      'SELECT id, title, focus_areas FROM development_plans WHERE id = $1',
      [2] // Plan ID to update (New Manager plan for user 21)
    );

    if (checkResult.rows.length === 0) {
      console.log('Error: Development plan not found!');
      return;
    }

    const plan = checkResult.rows[0];
    console.log('Current plan:', plan);
    
    // Add focus areas to the plan - common leadership competencies
    const focusAreas = ['Strategic Thinking', 'Team Leadership', 'Change Management', 'Communication Skills', 'Decision Making'];
    
    // SQL query to update the focus_areas array
    const updateQuery = {
      text: 'UPDATE development_plans SET focus_areas = $1 WHERE id = $2 RETURNING id, title, focus_areas',
      values: [focusAreas, 2]
    };

    // Execute the update
    const result = await client.query(updateQuery);
    
    if (result.rows.length > 0) {
      console.log('✅ Successfully updated focus areas for plan ID 2:');
      console.log(result.rows[0]);
    } else {
      console.log('❌ Failed to update focus areas');
    }

  } catch (error) {
    console.error('Error updating focus areas:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the function
addFocusAreasToDevPlan().catch(console.error);