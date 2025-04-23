/**
 * Script to debug focus areas for a specific development plan
 * This will directly query the database to verify focus areas are stored correctly
 */

import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

async function debugFocusAreas() {
  const client = await pool.connect();
  
  try {
    console.log('Starting focus areas debugging...');

    // Get all plans with focus areas
    console.log('\nAll plans with focus areas:');
    const allPlansResult = await client.query(`
      SELECT id, title, user_id, focus_areas 
      FROM development_plans 
      WHERE focus_areas IS NOT NULL
      ORDER BY id ASC
    `);
    
    if (allPlansResult.rows.length === 0) {
      console.log('No plans with focus areas found.');
    } else {
      allPlansResult.rows.forEach(plan => {
        console.log(`Plan ID ${plan.id} (${plan.title}) for user ${plan.user_id}:`, plan.focus_areas);
      });
    }
    
    // Count all plans
    const countResult = await client.query('SELECT COUNT(*) FROM development_plans');
    console.log(`\nTotal plans in database: ${countResult.rows[0].count}`);
    
    // Test specific plan retrieval
    console.log('\nTesting plan by ID...');
    
    // Get the user's plan ID
    const userPlansResult = await client.query(`
      SELECT id, title, user_id, focus_areas 
      FROM development_plans 
      WHERE user_id = $1
      ORDER BY id ASC
    `, [1]); // User ID 1 - you can change this for the specific user
    
    if (userPlansResult.rows.length === 0) {
      console.log('No plans found for test user.');
    } else {
      console.log(`Found ${userPlansResult.rows.length} plans for test user:`);
      userPlansResult.rows.forEach(plan => {
        console.log(`Plan ID ${plan.id} (${plan.title}):`, plan.focus_areas);
      });
    }

  } catch (error) {
    console.error('Error debugging focus areas:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the function
debugFocusAreas().catch(console.error);