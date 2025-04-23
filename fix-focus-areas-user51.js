/**
 * Script to fix focus areas for user ID 51's development plan
 * This directly updates the focus_areas column to ensure it's stored correctly in PostgreSQL
 */

import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

async function fixFocusAreasForUser51() {
  const client = await pool.connect();
  
  try {
    console.log('Starting focus areas fix for user ID 51...');

    // Find the latest plan for user 51
    const userPlansResult = await client.query(
      'SELECT id, title, focus_areas FROM development_plans WHERE user_id = $1 ORDER BY id DESC',
      [51]
    );

    if (userPlansResult.rows.length === 0) {
      console.log('No plans found for user 51.');
      return;
    }
    
    // Get the latest plan
    const plan = userPlansResult.rows[0];
    console.log(`Found plan ID ${plan.id} (${plan.title}) for user 51:`);
    console.log('Current focus areas:', plan.focus_areas);
    
    // Define the focus areas we want to ensure are in the database
    const focusAreas = [
      'Builds Effective Teams',
      'Being Resilient',
      'Balances Stakeholders',
      'Attracts Top Talent'
    ];
    
    // Update the focus_areas with proper PostgreSQL array format
    const updateQuery = {
      text: 'UPDATE development_plans SET focus_areas = $1 WHERE id = $2 RETURNING id, title, focus_areas',
      values: [focusAreas, plan.id]
    };

    // Execute the update
    const result = await client.query(updateQuery);
    
    if (result.rows.length > 0) {
      console.log(`✅ Successfully updated focus areas for plan ID ${plan.id}:`);
      console.log(result.rows[0]);
      
      // Check if the update worked by querying directly
      const checkResult = await client.query(
        'SELECT id, title, focus_areas FROM development_plans WHERE id = $1',
        [plan.id]
      );
      
      if (checkResult.rows.length > 0) {
        console.log('\nVerification: Current database state after update:');
        console.log(checkResult.rows[0]);
      }
    } else {
      console.log('❌ Failed to update focus areas');
    }

  } catch (error) {
    console.error('Error fixing focus areas:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the function
fixFocusAreasForUser51().catch(console.error);