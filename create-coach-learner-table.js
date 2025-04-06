// Script to create the coach_learner_assignments table
import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';
import 'dotenv/config';

// Configure neon to use websockets
neonConfig.webSocketConstructor = ws;

async function createCoachLearnerAssignmentsTable() {
  try {
    console.log('Creating coach_learner_assignments table...');
    
    // Create database client
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    
    // SQL to create the coach_learner_assignments table
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS coach_learner_assignments (
        id SERIAL PRIMARY KEY,
        coach_id INTEGER NOT NULL,
        learner_id INTEGER NOT NULL,
        assigned_at TIMESTAMP DEFAULT NOW(),
        assigned_by_id INTEGER NOT NULL,
        status TEXT DEFAULT 'active',
        notes TEXT,
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `;
    
    // Execute the query
    await pool.query(createTableSQL);
    
    console.log('Successfully created coach_learner_assignments table!');
    process.exit(0);
  } catch (error) {
    console.error('Error creating coach_learner_assignments table:', error);
    process.exit(1);
  }
}

createCoachLearnerAssignmentsTable();