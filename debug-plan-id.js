/**
 * Script to debug which plan ID is being used in the dialog
 */

import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config(); // Load environment variables

// Create a database connection
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

async function debugPlanId() {
  const client = await pool.connect();
  
  try {
    console.log('Debugging development plan access...');

    // Get all plans for user 21
    const plansResult = await client.query(
      'SELECT id, title, user_id, status, focus_areas FROM development_plans WHERE user_id = $1',
      [21]
    );

    console.log(`Found ${plansResult.rows.length} plans for user 21:`);
    plansResult.rows.forEach(plan => {
      console.log(`Plan ID ${plan.id}: ${plan.title} (${plan.status})`);
      console.log(`  Focus areas: ${JSON.stringify(plan.focus_areas || [])}`);
    });
    
    // Check recent API calls to focus-areas endpoint
    console.log('\nChecking server logs for focus areas API calls...');
    console.log('NOTE: The server logs will show which plan IDs were requested recently.');
    console.log('If plan ID 2 is being requested but plan ID 3 is showing in the UI, there might be a mismatch.');

  } catch (error) {
    console.error('Error debugging plan ID:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the function
debugPlanId().catch(console.error);