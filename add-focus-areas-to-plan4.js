/**
 * Script to add focus areas to a specific development plan (ID 4)
 * This will add common leadership focus areas to plan ID 4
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
    console.log('Starting focus areas update for Plan ID 4...');

    // First check if plan exists
    const checkResult = await client.query(
      'SELECT id, title, focus_areas FROM development_plans WHERE id = $1',
      [4] // Plan ID to update
    );

    if (checkResult.rows.length === 0) {
      console.log('Error: Development plan not found!');
      return;
    }

    const plan = checkResult.rows[0];
    console.log('Current plan:', plan);
    
    // Add common leadership focus areas to the plan
    const focusAreas = [
      'Communication',
      'Strategic Thinking',
      'People Management',
      'Decision Making',
      'Innovation',
      'Emotional Intelligence'
    ];
    
    // SQL query to update the focus_areas array
    const updateQuery = {
      text: 'UPDATE development_plans SET focus_areas = $1 WHERE id = $2 RETURNING id, title, focus_areas',
      values: [focusAreas, 4]
    };

    // Execute the update
    const result = await client.query(updateQuery);
    
    if (result.rows.length > 0) {
      console.log('✅ Successfully updated focus areas for plan ID 4:');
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