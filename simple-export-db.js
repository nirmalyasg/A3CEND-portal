/**
 * Simple Database Export for A3cend LMS
 * 
 * This script uses Drizzle ORM directly to export all tables in the database
 * to a single JSON file. It's the simplest approach and doesn't require
 * any external tools like pg_dump.
 * 
 * Usage:
 * 1. node simple-export-db.js
 * 2. Copy the resulting a3cend-db-export.json to your remix project
 */

import { drizzle } from 'drizzle-orm/neon-serverless';
import { Pool, neonConfig } from '@neondatabase/serverless';
import fs from 'fs';
import ws from 'ws'; // Node.js WebSocket library

// Configure Neon to use the WebSocket constructor
neonConfig.webSocketConstructor = ws;

console.log('Starting simple database export...');

// Get the database URL from environment
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL environment variable is required');
  process.exit(1);
}

// Create a connection pool
const pool = new Pool({ connectionString: databaseUrl });
const db = drizzle(pool);

// Output file
const outputFile = 'a3cend-db-export.json';

async function exportDatabase() {
  try {
    // Get a list of all tables in the database
    const tablesResult = await pool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
    `);
    
    const tables = tablesResult.rows.map(row => row.table_name);
    console.log(`Found ${tables.length} tables in the database`);
    
    // Export all data from each table
    const exportData = {
      metadata: {
        exportDate: new Date().toISOString(),
        tableCount: tables.length,
        tables: tables
      },
      data: {}
    };
    
    for (const tableName of tables) {
      try {
        console.log(`Exporting table: ${tableName}`);
        const result = await pool.query(`SELECT * FROM ${tableName}`);
        exportData.data[tableName] = result.rows;
        console.log(`  Exported ${result.rows.length} rows`);
      } catch (error) {
        console.error(`  Error exporting table ${tableName}: ${error.message}`);
      }
    }
    
    // Write the export data to a file
    fs.writeFileSync(outputFile, JSON.stringify(exportData, null, 2));
    console.log(`\nExport complete. Data saved to ${outputFile}`);
    console.log(`Total tables exported: ${tables.length}`);
    
    // Create a simple import script
    createImportScript();
    
    return exportData;
  } catch (error) {
    console.error(`Error during export: ${error.message}`);
    throw error;
  } finally {
    // Close the connection pool
    await pool.end();
  }
}

function createImportScript() {
  const importScript = `
/**
 * Simple Database Import for A3cend LMS
 * 
 * This script imports the database export created by simple-export-db.js
 * It directly executes SQL to recreate the data.
 * 
 * Usage:
 * 1. Ensure a3cend-db-export.json exists in the same directory
 * 2. node simple-import-db.js
 */

import { Pool } from '@neondatabase/serverless';
import fs from 'fs';

console.log('Starting simple database import...');

// Get the database URL from environment
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL environment variable is required');
  process.exit(1);
}

// Create a connection pool
const pool = new Pool({ connectionString: databaseUrl });

// Input file
const inputFile = 'a3cend-db-export.json';

async function importDatabase() {
  try {
    // Check if the input file exists
    if (!fs.existsSync(inputFile)) {
      console.error(\`File not found: \${inputFile}\`);
      process.exit(1);
    }
    
    // Read the export data from the file
    const exportData = JSON.parse(fs.readFileSync(inputFile, 'utf8'));
    const tables = exportData.metadata.tables;
    console.log(\`Found \${tables.length} tables in the export file\`);
    console.log(\`Export date: \${exportData.metadata.exportDate}\`);
    
    // Import data for each table
    for (const tableName of tables) {
      try {
        const rows = exportData.data[tableName] || [];
        if (rows.length === 0) {
          console.log(\`Skipping table \${tableName}: No data\`);
          continue;
        }
        
        console.log(\`Importing table: \${tableName} (\${rows.length} rows)\`);
        
        // Get the column names from the first row
        const columns = Object.keys(rows[0]);
        
        // Import data in chunks to avoid statement size limits
        const chunkSize = 20;
        for (let i = 0; i < rows.length; i += chunkSize) {
          const chunk = rows.slice(i, i + chunkSize);
          
          // Generate INSERT statements for each chunk
          for (const row of chunk) {
            // Create placeholders for the values
            const valuePlaceholders = columns.map((_, idx) => \`$\${idx + 1}\`).join(', ');
            const query = \`
              INSERT INTO \${tableName} (\${columns.join(', ')})
              VALUES (\${valuePlaceholders})
              ON CONFLICT DO NOTHING
            \`;
            
            // Get the values in the correct order
            const values = columns.map(col => row[col]);
            
            // Execute the INSERT statement
            await pool.query(query, values);
          }
          
          // Log progress for larger tables
          if (rows.length > chunkSize && i + chunkSize < rows.length) {
            console.log(\`  Progress: \${i + chunkSize}/\${rows.length} rows\`);
          }
        }
        
        console.log(\`  Imported \${rows.length} rows into \${tableName}\`);
      } catch (error) {
        console.error(\`  Error importing table \${tableName}: \${error.message}\`);
      }
    }
    
    console.log('\\nImport complete');
  } catch (error) {
    console.error(\`Error during import: \${error.message}\`);
  } finally {
    // Close the connection pool
    await pool.end();
  }
}

importDatabase();
  `;
  
  fs.writeFileSync('simple-import-db.js', importScript);
  console.log('Created simple import script: simple-import-db.js');
}

// Run the export
exportDatabase().catch(console.error);