import { config } from 'dotenv';
import postgres from 'postgres';

config();

const main = async () => {
  try {
    // Database connection
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      console.error('DATABASE_URL environment variable is not set');
      process.exit(1);
    }
    
    console.log('Connecting to database...');
    const sql = postgres(databaseUrl, { ssl: 'require' });
    
    // SQL to create the learning_path_component_progress table if it doesn't exist
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS learning_path_component_progress (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        learning_path_id INTEGER NOT NULL,
        component_type TEXT NOT NULL,
        component_id INTEGER NOT NULL,
        completion_status TEXT NOT NULL,
        score INTEGER,
        completed_at TIMESTAMP,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    
    console.log('Creating learning_path_component_progress table...');
    await sql.unsafe(createTableSQL);
    
    console.log('Table creation completed successfully!');
    
    // Close connection
    await sql.end();
    console.log('Database connection closed.');
    process.exit(0);
  } catch (error) {
    console.error('Error creating table:', error);
    process.exit(1);
  }
};

main();