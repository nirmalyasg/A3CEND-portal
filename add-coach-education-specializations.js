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
    const client = postgres(databaseUrl, { ssl: 'require', max: 1 });
    
    console.log('Adding education and specializations columns to coaches table...');
    
    // First check if columns already exist to avoid errors
    const checkColumns = await client`
      SELECT 
        COUNT(*) as education_exists 
      FROM 
        information_schema.columns 
      WHERE 
        table_name = 'coaches' 
        AND column_name = 'education'
    `;
    
    const educationExists = parseInt(checkColumns[0].education_exists) > 0;
    
    if (!educationExists) {
      await client`
        ALTER TABLE coaches 
        ADD COLUMN IF NOT EXISTS education TEXT[] DEFAULT '{}',
        ADD COLUMN IF NOT EXISTS specializations TEXT[] DEFAULT '{}'
      `;
      console.log('Columns added successfully!');
    } else {
      console.log('Columns already exist, no changes made.');
    }
    
    // Close connection
    await client.end();
    console.log('Database connection closed.');
    process.exit(0);
  } catch (error) {
    console.error('Error during migration:', error);
    process.exit(1);
  }
};

main();