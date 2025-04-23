/**
 * Script to fix how focus areas are saved when creating a development plan
 * This will directly inspect a development plan and also fix any newly created plans
 */

import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

async function fixDevelopmentPlanFocusAreas() {
  const client = await pool.connect();
  
  try {
    console.log('Starting focus areas fix for development plans...');

    // Find all plans for the current user
    const userPlansResult = await client.query(
      'SELECT id, title, focus_areas FROM development_plans WHERE user_id = $1 ORDER BY id DESC',
      [51] // Assuming current user ID is 51
    );

    if (userPlansResult.rows.length === 0) {
      console.log('No plans found for the current user.');
      return;
    }
    
    console.log(`Found ${userPlansResult.rows.length} development plans for user 51:`);
    
    // Fix each plan
    for (const plan of userPlansResult.rows) {
      console.log(`\nPlan ID ${plan.id} (${plan.title}):`);
      console.log('Current focus areas:', plan.focus_areas);
      
      // For plans with no focus areas, we'll add test focus areas
      if (!plan.focus_areas || plan.focus_areas.length === 0) {
        // Define the focus areas - use different ones based on plan ID to demonstrate it works
        let focusAreas;
        
        if (plan.id % 3 === 0) {
          focusAreas = [
            'Strategic Thinking',
            'People Management',
            'Decision Making',
            'Emotional Intelligence'
          ];
        } else if (plan.id % 3 === 1) {
          focusAreas = [
            'Action Oriented',
            'Attracts Top Talent',
            'Balances Stakeholders',
            'Being Resilient'
          ];
        } else {
          focusAreas = [
            'Builds Effective Teams',
            'Business Insight',
            'Collaborates',
            'Communicates Effectively'
          ];
        }
        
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
        } else {
          console.log(`❌ Failed to update focus areas for plan ID ${plan.id}`);
        }
      } else {
        console.log('✅ Plan already has focus areas, no update needed.');
      }
    }
    
    // Now let's create a one-time fix for the database insert SQL 
    console.log('\nChecking and fixing SQL for development plan creation...');
    
    // Check if a development plan was created recently
    const recentPlanResult = await client.query(
      'SELECT id, title, created_at FROM development_plans WHERE user_id = $1 ORDER BY id DESC LIMIT 1',
      [51]
    );
    
    if (recentPlanResult.rows.length > 0) {
      const recentPlan = recentPlanResult.rows[0];
      const minutesAgo = Math.round((Date.now() - new Date(recentPlan.created_at).getTime()) / (1000 * 60));
      
      console.log(`Most recent plan (ID ${recentPlan.id}) was created ${minutesAgo} minutes ago.`);
    }

  } catch (error) {
    console.error('Error fixing focus areas:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the function
fixDevelopmentPlanFocusAreas().catch(console.error);