/**
 * Direct test script to check the focus areas API without using the browser
 */
import 'dotenv/config';
import { db } from './server/storage.js';

async function testFocusAreas() {
  try {
    console.log('Testing direct DB access to get focus areas for plan ID 2...');
    const planId = 2;
    
    // Query the database directly
    const plan = await db.query(
      `SELECT id, title, focus_areas FROM development_plans WHERE id = $1`,
      [planId]
    );
    
    if (!plan.rows || plan.rows.length === 0) {
      console.error(`Plan with ID ${planId} not found`);
      return;
    }
    
    console.log('Plan found:', JSON.stringify(plan.rows[0], null, 2));
    
    // Log the focus_areas specifically
    console.log('Raw focus_areas:', plan.rows[0].focus_areas);
    
    // Check if it's an array
    console.log('Is array?', Array.isArray(plan.rows[0].focus_areas));
    
    // Try to parse if it's a string
    if (typeof plan.rows[0].focus_areas === 'string') {
      try {
        const parsed = JSON.parse(plan.rows[0].focus_areas);
        console.log('Parsed focus_areas:', parsed);
      } catch (e) {
        console.log('Could not parse focus_areas as JSON');
      }
    }
    
    // Format the response in the same way as the API
    const result = {
      success: true,
      plan_id: plan.rows[0].id,
      plan_title: plan.rows[0].title,
      focusAreas: plan.rows[0].focus_areas || [],
      debug: {
        raw_focus_areas: plan.rows[0].focus_areas,
        after_parsing: Array.isArray(plan.rows[0].focus_areas) 
          ? plan.rows[0].focus_areas 
          : []
      }
    };
    
    console.log('Formatted response:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('Error testing focus areas:', error);
  } finally {
    process.exit(0);
  }
}

testFocusAreas();