/**
 * Database Export Script for A3cend LMS (Drizzle-based)
 * 
 * This script uses Drizzle ORM to export the database schema and data
 * to a JSON file that can be used to recreate the database in a remix version.
 * Use this when pg_dump is not available.
 * 
 * Usage:
 * 1. Make sure the correct DATABASE_URL is set in environment
 * 2. Run with: node export-database-drizzle.js
 * 3. The export will be saved to a3cend-database-export.json
 */

import fs from 'fs';
import { drizzle } from 'drizzle-orm/neon-serverless';
import { Pool } from '@neondatabase/serverless';
import * as schema from './shared/schema.js';

// Create connection
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });

// Output file
const outputFile = 'a3cend-database-export.json';

async function exportDatabase() {
  console.log('Starting Drizzle-based database export...');
  
  // Export schema information
  const schemaInfo = {};
  const tableNames = [];
  
  // Extract table information from schema
  for (const key in schema) {
    if (schema[key] && schema[key].$type === 'table') {
      const tableName = schema[key].name;
      tableNames.push(tableName);
      
      // Get column information
      schemaInfo[tableName] = {
        name: tableName,
        columns: {}
      };
      
      for (const colKey in schema[key]) {
        if (!colKey.startsWith('$') && typeof schema[key][colKey] === 'object') {
          schemaInfo[tableName].columns[colKey] = {
            name: schema[key][colKey].name,
            type: schema[key][colKey].dataType?.constructor?.name || 'unknown'
          };
        }
      }
    }
  }
  
  console.log(`Found ${tableNames.length} tables in schema`);
  
  // Prepare result object
  const databaseExport = {
    metadata: {
      exportDate: new Date().toISOString(),
      tableCount: tableNames.length,
    },
    schema: schemaInfo,
    data: {}
  };
  
  // Export each table's data
  for (const tableName of tableNames) {
    try {
      process.stdout.write(`Exporting table: ${tableName}... `);
      
      // Find the schema table object
      const tableObject = Object.values(schema).find(t => 
        t.$type === 'table' && t.name === tableName
      );
      
      if (!tableObject) {
        console.log('SKIPPED (not found in schema)');
        continue;
      }
      
      // Query the table data
      const tableData = await db.select().from(tableObject);
      databaseExport.data[tableName] = tableData;
      
      console.log(`OK (${tableData.length} rows)`);
    } catch (error) {
      console.error(`\nError exporting table ${tableName}: ${error.message}`);
    }
  }
  
  // Save to file
  fs.writeFileSync(
    outputFile, 
    JSON.stringify(databaseExport, null, 2)
  );
  
  // Create corresponding import script if it doesn't exist
  if (!fs.existsSync('import-database-drizzle.js')) {
    createImportScript();
  }
  
  console.log('\nDatabase export complete');
  console.log(`Export saved to: ${outputFile}`);
  console.log('\nImport instructions:');
  console.log('1. Copy the export file to your remix environment');
  console.log('2. Run: node import-database-drizzle.js');
  
  await pool.end();
}

function createImportScript() {
  const importScriptContent = `/**
 * Database Import Script for A3cend LMS (Drizzle-based)
 * 
 * This script imports the database export created by export-database-drizzle.js
 * 
 * Usage:
 * 1. Make sure the correct DATABASE_URL is set in environment
 * 2. Run with: node import-database-drizzle.js
 */

const fs = require('fs');
const { drizzle } = require('drizzle-orm/neon-serverless');
const { Pool } = require('@neondatabase/serverless');
const schema = require('./shared/schema');

// Input file
const inputFile = 'a3cend-database-export.json';

// Create connection
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });

async function importDatabase() {
  console.log('Starting Drizzle-based database import...');
  
  // Check if input file exists
  if (!fs.existsSync(inputFile)) {
    console.error(\`Error: \${inputFile} not found.\`);
    return;
  }
  
  // Read the export file
  const databaseExport = JSON.parse(fs.readFileSync(inputFile, 'utf8'));
  const tableNames = Object.keys(databaseExport.data);
  
  console.log(\`Found \${tableNames.length} tables in export file\`);
  console.log(\`Export date: \${databaseExport.metadata.exportDate}\`);
  
  // Import each table's data
  for (const tableName of tableNames) {
    try {
      process.stdout.write(\`Importing table: \${tableName}... \`);
      
      const tableData = databaseExport.data[tableName];
      
      if (!tableData || tableData.length === 0) {
        console.log('SKIPPED (no data)');
        continue;
      }
      
      // Find the schema table object
      const tableObject = Object.values(schema).find(t => 
        t.$type === 'table' && t.name === tableName
      );
      
      if (!tableObject) {
        console.log('SKIPPED (not found in schema)');
        continue;
      }
      
      // Handle data in chunks to avoid hitting statement size limits
      const chunkSize = 50;
      for (let i = 0; i < tableData.length; i += chunkSize) {
        const chunk = tableData.slice(i, i + chunkSize);
        await db.insert(tableObject).values(chunk).onConflictDoNothing();
      }
      
      console.log(\`OK (\${tableData.length} rows)\`);
    } catch (error) {
      console.error(\`\\nError importing table \${tableName}: \${error.message}\`);
    }
  }
  
  console.log('\\nDatabase import complete');
  
  await pool.end();
}

importDatabase().catch(err => {
  console.error('Import failed:', err);
  process.exit(1);
});
`;

  fs.writeFileSync('import-database-drizzle.js', importScriptContent);
  console.log('Created import script: import-database-drizzle.js');
}

// Run the export
exportDatabase().catch(err => {
  console.error('Export failed:', err);
  process.exit(1);
});