/**
 * Script to add focus areas to a development plan for the current user
 * This will create a new development plan with focus areas for user ID 1
 */

import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

async function addFocusAreasToCurrentUser() {
  const client = await pool.connect();
  
  try {
    console.log('Starting focus areas update for current user...');

    // Check if the user already has a development plan
    const userPlansResult = await client.query(
      'SELECT id, title, focus_areas FROM development_plans WHERE user_id = $1',
      [1] // Assuming current user ID is 1
    );

    let planId;
    
    if (userPlansResult.rows.length > 0) {
      // User already has a plan, update it
      planId = userPlansResult.rows[0].id;
      console.log(`User already has a development plan with ID ${planId}: ${userPlansResult.rows[0].title}`);
      console.log('Current focus areas:', userPlansResult.rows[0].focus_areas);
      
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
        values: [focusAreas, planId]
      };

      // Execute the update
      const result = await client.query(updateQuery);
      
      if (result.rows.length > 0) {
        console.log('✅ Successfully updated focus areas for plan ID:', planId);
        console.log(result.rows[0]);
      } else {
        console.log('❌ Failed to update focus areas');
      }
    } else {
      // User doesn't have a plan, create one
      console.log('User does not have a development plan. Creating one...');
      
      // Add common leadership focus areas to the plan
      const focusAreas = [
        'Communication',
        'Strategic Thinking',
        'People Management',
        'Decision Making',
        'Innovation',
        'Emotional Intelligence'
      ];
      
      // Create a new development plan
      const createQuery = {
        text: `
          INSERT INTO development_plans 
          (user_id, title, description, status, focus_areas, start_date, target_completion_date) 
          VALUES 
          ($1, $2, $3, $4, $5, $6, $7)
          RETURNING id, title, focus_areas
        `,
        values: [
          1, // User ID
          'Leadership Development', // Title
          'A comprehensive plan to develop leadership skills', // Description
          'in_progress', // Status
          focusAreas, // Focus areas
          new Date(), // Start date
          new Date(new Date().setMonth(new Date().getMonth() + 6)) // Target completion date (6 months from now)
        ]
      };

      // Execute the insert
      const result = await client.query(createQuery);
      
      if (result.rows.length > 0) {
        planId = result.rows[0].id;
        console.log('✅ Successfully created new development plan with ID:', planId);
        console.log(result.rows[0]);
      } else {
        console.log('❌ Failed to create development plan');
      }
    }

  } catch (error) {
    console.error('Error updating focus areas:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the function
addFocusAreasToCurrentUser().catch(console.error);