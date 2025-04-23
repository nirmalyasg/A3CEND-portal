/**
 * Test script to verify the dual-source goal system is working
 * Run with: node test-dual-source-goals.js
 */
import { db, pool } from './server/db.js';
import { sql } from 'drizzle-orm';

async function testDualSourceGoals() {
  console.log("Testing dual-source goal system...");
  
  // Get a user ID for testing
  const userResult = await db.execute(sql`
    SELECT id FROM users LIMIT 1
  `);
  
  if (userResult.rows.length === 0) {
    console.error("No users found in the database");
    return;
  }
  
  const userId = userResult.rows[0].id;
  console.log(`Using test user ID: ${userId}`);
  
  try {
    // 1. Test fetching goals from development_goals table
    console.log("\n1. Testing legacy goals from development_goals table:");
    const legacyGoalsResult = await db.execute(sql`
      SELECT dg.* 
      FROM development_goals dg
      JOIN development_plans dp ON dg.plan_id = dp.id
      WHERE dp.user_id = ${userId}
      LIMIT 5
    `);
    
    if (legacyGoalsResult.rows.length > 0) {
      console.log(`Found ${legacyGoalsResult.rows.length} legacy goals:`);
      console.table(legacyGoalsResult.rows.map(row => ({
        id: row.id,
        title: row.title,
        planId: row.plan_id,
        createdAt: row.created_at
      })));
    } else {
      console.log("No legacy goals found");
    }
    
    // 2. Test fetching goals from user_goals table
    console.log("\n2. Testing standalone goals from user_goals table:");
    const standaloneGoalsResult = await db.execute(sql`
      SELECT * FROM user_goals
      WHERE user_id = ${userId}
      LIMIT 5
    `);
    
    if (standaloneGoalsResult.rows.length > 0) {
      console.log(`Found ${standaloneGoalsResult.rows.length} standalone goals:`);
      console.table(standaloneGoalsResult.rows.map(row => ({
        id: row.id,
        title: row.title,
        specificObjective: row.specific_objective,
        measurableOutcome: row.measurable_outcome,
        createdAt: row.created_at
      })));
    } else {
      console.log("No standalone goals found");
      
      // Create a test standalone goal if none exists
      console.log("\nCreating a test standalone goal:");
      const insertResult = await db.execute(sql`
        INSERT INTO user_goals (
          user_id, 
          title, 
          specific_objective, 
          measurable_outcome, 
          achievable_steps, 
          relevance_explanation,
          status,
          priority,
          progress
        ) VALUES (
          ${userId},
          'Test SMART Goal',
          'Specifically learn to use the new user_goals table',
          'Will be measured by successful API calls',
          'Break down learning into manageable steps',
          'Relevant to testing the dual-source system',
          'not_started',
          'medium',
          0
        ) RETURNING *
      `);
      
      if (insertResult.rows.length > 0) {
        console.log("Successfully created test goal:");
        console.table(insertResult.rows.map(row => ({
          id: row.id,
          title: row.title,
          specificObjective: row.specific_objective,
          measurableOutcome: row.measurable_outcome
        })));
      } else {
        console.error("Failed to create test goal");
      }
    }
    
    // 3. Test fetching from both tables
    console.log("\n3. Simulating the combined fetch from both tables:");
    const combinedGoals = [];
    
    // Get legacy goals
    const allLegacyGoalsResult = await db.execute(sql`
      SELECT dg.* 
      FROM development_goals dg
      JOIN development_plans dp ON dg.plan_id = dp.id
      WHERE dp.user_id = ${userId}
    `);
    
    for (const row of allLegacyGoalsResult.rows) {
      combinedGoals.push({
        id: row.id,
        title: row.title,
        source: 'legacy',
        createdAt: row.created_at
      });
    }
    
    // Get standalone goals
    const allStandaloneGoalsResult = await db.execute(sql`
      SELECT * FROM user_goals
      WHERE user_id = ${userId}
    `);
    
    for (const row of allStandaloneGoalsResult.rows) {
      combinedGoals.push({
        id: row.id,
        title: row.title,
        source: 'standalone',
        createdAt: row.created_at
      });
    }
    
    console.log(`Found ${combinedGoals.length} total goals from both sources:`);
    console.table(combinedGoals);
    
  } catch (error) {
    console.error("Error testing dual-source goals:", error);
  } finally {
    // Close the database connection
    await db.end?.();
    process.exit(0);
  }
}

testDualSourceGoals();