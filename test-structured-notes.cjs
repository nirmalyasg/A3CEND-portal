/**
 * This script tests the structured notes API
 * It will:
 * 1. Create a coaching session
 * 2. Create structured notes for each stage
 * 3. Retrieve the structured notes
 */

const { Pool } = require('pg');
require('dotenv').config();

// Function to create a test coaching session
async function createTestCoachingSession(pool) {
  console.log('Creating test coaching session...');
  
  // Check if we have a coach and user to work with
  const userCheck = await pool.query('SELECT id FROM users LIMIT 2');
  if (userCheck.rows.length < 2) {
    throw new Error('Need at least 2 users for testing (coach and coachee)');
  }
  
  const coachId = userCheck.rows[0].id;
  const userId = userCheck.rows[1].id;
  
  // Create a coaching session for testing
  const result = await pool.query(`
    INSERT INTO coaching_sessions (
      coach_id, 
      user_id, 
      topic, 
      notes, 
      scheduled_at, 
      duration,
      status,
      created_at
    ) VALUES (
      $1, $2, 'Test Structured Notes Session', 
      'This is a test session for structured notes', 
      NOW(), 60, 'scheduled', NOW()
    ) RETURNING id
  `, [coachId, userId]);
  
  return result.rows[0].id;
}

// Function to create structured notes for a session
async function createStructuredNotes(pool, sessionId, coachId) {
  console.log('Creating structured notes for session', sessionId);
  
  // Stage 1: Feedback & Goals finalized
  const stage1 = await pool.query(`
    INSERT INTO session_notes (
      session_id, 
      author_id, 
      content, 
      note_type,
      progress_stage,
      timestamp,
      session_structure,
      created_at
    ) VALUES (
      $1, $2, 
      'Stage 1: Feedback & Goals finalized', 
      'feedback', 
      1, 
      NOW(), 
      $3,
      NOW()
    ) RETURNING id
  `, [
    sessionId, 
    coachId, 
    JSON.stringify({
      feedback: "Client has shown good progress in leadership skills. Areas to improve include delegation and time management.",
      goals: "Improve delegation skills and time management over the next 4 weeks.",
      stageLabel: "Feedback & Goals finalized",
      stageNumber: 1,
      sessionCount: 1
    })
  ]);
  
  // Stage 2: Goal addressed and Action plan finalized
  const stage2 = await pool.query(`
    INSERT INTO session_notes (
      session_id, 
      author_id, 
      content, 
      note_type,
      progress_stage,
      timestamp,
      session_structure,
      created_at
    ) VALUES (
      $1, $2, 
      'Stage 2: Goal addressed and Action plan finalized', 
      'goal', 
      2, 
      NOW(), 
      $3,
      NOW()
    ) RETURNING id
  `, [
    sessionId, 
    coachId, 
    JSON.stringify({
      newGoal: "Learn and implement structured delegation framework with direct reports.",
      actionPlan: "1. Read 'The Art of Delegation' book\n2. Create delegation framework\n3. Practice with at least 3 team members",
      stageLabel: "Goal addressed and Action plan finalized",
      stageNumber: 2,
      sessionCount: 2
    })
  ]);
  
  // Stage 3: Progress of previous goal, new goal and action plan finalized
  const stage3 = await pool.query(`
    INSERT INTO session_notes (
      session_id, 
      author_id, 
      content, 
      note_type,
      progress_stage,
      timestamp,
      session_structure,
      created_at
    ) VALUES (
      $1, $2, 
      'Stage 3: Progress of previous goal, new goal and action plan finalized', 
      'progress', 
      3, 
      NOW(), 
      $3,
      NOW()
    ) RETURNING id
  `, [
    sessionId, 
    coachId, 
    JSON.stringify({
      previousGoalProgress: "Completed reading book and created initial framework. Started implementation with 2 team members.",
      newGoal: "Refine delegation framework based on feedback and implement time blocking technique.",
      actionPlan: "1. Gather feedback on delegation framework\n2. Research time blocking methods\n3. Schedule focused work blocks",
      stageLabel: "Progress of previous goal, new goal and action plan finalized",
      stageNumber: 3,
      sessionCount: 3
    })
  ]);
  
  // Stage 4: Progress of previous goal, new goal and action plan finalized
  const stage4 = await pool.query(`
    INSERT INTO session_notes (
      session_id, 
      author_id, 
      content, 
      note_type,
      progress_stage,
      timestamp,
      session_structure,
      created_at
    ) VALUES (
      $1, $2, 
      'Stage 4: Progress of previous goal, new goal and action plan finalized', 
      'progress', 
      4, 
      NOW(), 
      $3,
      NOW()
    ) RETURNING id
  `, [
    sessionId, 
    coachId, 
    JSON.stringify({
      previousGoalProgress: "Delegation framework improved and fully implemented. Time blocking partially implemented.",
      newGoal: "Measure productivity impact of new delegation and time management practices.",
      actionPlan: "1. Track time saved through delegation\n2. Measure team productivity\n3. Assess quality of delegated work",
      stageLabel: "Progress of previous goal, new goal and action plan finalized",
      stageNumber: 4,
      sessionCount: 4
    })
  ]);
  
  // Stage 5: Final progress review
  const stage5 = await pool.query(`
    INSERT INTO session_notes (
      session_id, 
      author_id, 
      content, 
      note_type,
      progress_stage,
      timestamp,
      session_structure,
      created_at
    ) VALUES (
      $1, $2, 
      'Stage 5: Progress of previous goal, new goal and action plan finalized with Project progress review', 
      'review', 
      5, 
      NOW(), 
      $3,
      NOW()
    ) RETURNING id
  `, [
    sessionId, 
    coachId, 
    JSON.stringify({
      previousGoalProgress: "Successfully implemented all measures. Time tracking shows 20% more available time for strategic activities.",
      newGoal: "Implement strategic thinking time and mentor two team members in delegation skills.",
      actionPlan: "1. Schedule weekly strategic thinking sessions\n2. Create mentoring plan\n3. Set up regular mentoring sessions",
      projectReview: "Overall progression through coaching program has been excellent. Client demonstrated measurable improvement in delegation skills and time management, resulting in 20% productivity increase.",
      stageLabel: "Progress of previous goal, new goal and action plan finalized with Project progress review",
      stageNumber: 5,
      sessionCount: 5
    })
  ]);
  
  return {
    stage1: stage1.rows[0].id,
    stage2: stage2.rows[0].id,
    stage3: stage3.rows[0].id,
    stage4: stage4.rows[0].id,
    stage5: stage5.rows[0].id
  };
}

// Function to retrieve structured notes
async function getStructuredNotes(pool, sessionId) {
  console.log('Retrieving structured notes for session', sessionId);
  
  const result = await pool.query(`
    SELECT
      id,
      session_id as "sessionId",
      author_id as "authorId",
      content,
      note_type as "noteType",
      progress_stage as "progressStage",
      timestamp,
      is_private as "isPrivate",
      action_completed as "actionCompleted",
      action_due_date as "actionDueDate",
      session_structure as "sessionStructure",
      created_at as "createdAt",
      updated_at as "updatedAt"
    FROM session_notes
    WHERE session_id = $1 AND progress_stage IS NOT NULL
    ORDER BY progress_stage, timestamp
  `, [sessionId]);
  
  // Group the notes by progress stage
  const groupedNotes = {
    1: [], // Feedback & Goals finalized
    2: [], // Goal addressed and Action plan finalized
    3: [], // Progress stage 3
    4: [], // Progress stage 4
    5: []  // Progress stage 5 with project review
  };
  
  result.rows.forEach(note => {
    const stage = note.progressStage || 1;
    if (stage >= 1 && stage <= 5) {
      groupedNotes[stage].push(note);
    }
  });
  
  return groupedNotes;
}

// Main function
async function main() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });
  
  try {
    // Check if we have a coach to work with
    const coachCheck = await pool.query('SELECT id FROM users WHERE user_type = $1 LIMIT 1', ['coach']);
    let coachId;
    
    if (coachCheck.rows.length === 0) {
      // If no coach, just use the first user
      const anyUser = await pool.query('SELECT id FROM users LIMIT 1');
      if (anyUser.rows.length === 0) {
        throw new Error('No users found in the database');
      }
      coachId = anyUser.rows[0].id;
      console.log('Using user ID as coach:', coachId);
    } else {
      coachId = coachCheck.rows[0].id;
      console.log('Using coach ID:', coachId);
    }
    
    // Create a coaching session
    const sessionId = await createTestCoachingSession(pool);
    console.log('Created coaching session with ID:', sessionId);
    
    // Create structured notes
    const noteIds = await createStructuredNotes(pool, sessionId, coachId);
    console.log('Created structured notes with IDs:', noteIds);
    
    // Retrieve and display the structured notes
    const structuredNotes = await getStructuredNotes(pool, sessionId);
    console.log('Structured Notes by Stage:');
    
    // Display the notes structure for each stage
    for (let stage = 1; stage <= 5; stage++) {
      console.log(`\nStage ${stage} Notes (${structuredNotes[stage].length} notes):`);
      
      structuredNotes[stage].forEach(note => {
        console.log('- Note ID:', note.id);
        console.log('  Type:', note.noteType);
        console.log('  Content:', note.content);
        
        if (note.sessionStructure) {
          console.log('  Structure Fields:');
          Object.entries(note.sessionStructure).forEach(([key, value]) => {
            if (typeof value === 'string' && value.length > 50) {
              // Truncate long text fields
              console.log(`    ${key}: ${value.substring(0, 50)}...`);
            } else {
              console.log(`    ${key}: ${value}`);
            }
          });
        }
        console.log('---------------------------');
      });
    }
    
    console.log('\nTest completed successfully!');
    
  } catch (error) {
    console.error('Error executing test:', error);
  } finally {
    await pool.end();
  }
}

// Run the script
main()
  .then(() => console.log('Done'))
  .catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
  });