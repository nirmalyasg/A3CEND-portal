/**
 * Database Import Script for A3cend LMS (Drizzle-based)
 * 
 * This script imports the database export created by export-database-drizzle.js
 * 
 * Usage:
 * 1. Make sure the correct DATABASE_URL is set in environment
 * 2. Run with: node import-database-drizzle.js
 */

import fs from 'fs';
import { drizzle } from 'drizzle-orm/neon-serverless';
import { Pool } from '@neondatabase/serverless';
import * as schema from './shared/schema.js';

// Input file
const inputFile = 'a3cend-database-export.json';

// Create connection
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });

async function importDatabase() {
  console.log('Starting Drizzle-based database import...');
  
  // Check if input file exists
  if (!fs.existsSync(inputFile)) {
    console.error(`Error: ${inputFile} not found.`);
    return;
  }
  
  // Read the export file
  const databaseExport = JSON.parse(fs.readFileSync(inputFile, 'utf8'));
  const tableNames = Object.keys(databaseExport.data);
  
  console.log(`Found ${tableNames.length} tables in export file`);
  console.log(`Export date: ${databaseExport.metadata.exportDate}`);
  
  // Import each table's data
  for (const tableName of tableNames) {
    try {
      process.stdout.write(`Importing table: ${tableName}... `);
      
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
      
      console.log(`OK (${tableData.length} rows)`);
    } catch (error) {
      console.error(`\nError importing table ${tableName}: ${error.message}`);
    }
  }
  
  console.log('\nDatabase import complete');
  
  await pool.end();
}

importDatabase().catch(err => {
  console.error('Import failed:', err);
  process.exit(1);
});