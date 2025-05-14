/**
 * Database Export Script for A3cend LMS
 * 
 * This script exports the entire database schema and data
 * to a SQL file that can be used to recreate the database
 * in a remix version of the app.
 * 
 * Usage:
 * 1. Make sure the correct DATABASE_URL is set in environment
 * 2. Run with: node export-database.js
 * 3. The export will be saved to a3cend-database-export.sql
 */

import { exec } from 'child_process';
import fs from 'fs';
import path from 'path';

// Database connection info from environment variables
const dbHost = process.env.PGHOST;
const dbPort = process.env.PGPORT;
const dbName = process.env.PGDATABASE;
const dbUser = process.env.PGUSER;
const dbPassword = process.env.PGPASSWORD;

// Output file
const outputFile = 'a3cend-database-export.sql';

console.log('Starting database export...');
console.log(`Database: ${dbName} | Host: ${dbHost} | Port: ${dbPort}`);

// Create pg_dump command
// We use --clean to include DROP statements and --if-exists to avoid errors
// We use --schema-only first to ensure schema is created before data
const schemaExportCommand = `PGPASSWORD=${dbPassword} pg_dump -h ${dbHost} -p ${dbPort} -U ${dbUser} -d ${dbName} --no-owner --no-privileges --schema-only > ${outputFile}`;

// Data export command (excluding schema)
const dataExportCommand = `PGPASSWORD=${dbPassword} pg_dump -h ${dbHost} -p ${dbPort} -U ${dbUser} -d ${dbName} --no-owner --no-privileges --data-only >> ${outputFile}`;

// Alternative method using pg_dump with custom format
// This creates a more portable binary format file
const customFormatCommand = `PGPASSWORD=${dbPassword} pg_dump -h ${dbHost} -p ${dbPort} -U ${dbUser} -d ${dbName} --no-owner --no-privileges --format=custom -f a3cend-database.dump`;

// Execute schema export
console.log('Exporting database schema...');
exec(schemaExportCommand, (error, stdout, stderr) => {
  if (error) {
    console.error(`Error exporting schema: ${error}`);
    console.log('Trying alternative export method...');
    
    // Try alternative format
    tryAlternativeExport();
    return;
  }
  
  if (stderr) {
    console.log(`pg_dump messages: ${stderr}`);
  }
  
  console.log('Schema export complete. Exporting data...');
  
  // Now export data
  exec(dataExportCommand, (error, stdout, stderr) => {
    if (error) {
      console.error(`Error exporting data: ${error}`);
      return;
    }
    
    if (stderr) {
      console.log(`pg_dump messages: ${stderr}`);
    }
    
    console.log('Data export complete.');
    console.log(`Full database export saved to: ${outputFile}`);
    console.log('\nImport instructions:');
    console.log('1. Create a new database in your remix environment');
    console.log('2. Import using: psql -h [host] -p [port] -U [user] -d [dbname] -f a3cend-database-export.sql');
    
    // Add header with instructions to the SQL file
    prependHeader();
  });
});

// Try alternative export method if the first method fails
function tryAlternativeExport() {
  console.log('Using custom format export...');
  exec(customFormatCommand, (error, stdout, stderr) => {
    if (error) {
      console.error(`Error with alternative export: ${error}`);
      
      // Generate JavaScript export as fallback
      generateJsExport();
      return;
    }
    
    if (stderr) {
      console.log(`pg_dump messages: ${stderr}`);
    }
    
    console.log('Alternative export complete.');
    console.log('Database export saved to: a3cend-database.dump');
    console.log('\nImport instructions:');
    console.log('1. Create a new database in your remix environment');
    console.log('2. Import using: pg_restore -h [host] -p [port] -U [user] -d [dbname] -1 a3cend-database.dump');
  });
}

// Last resort - generate JavaScript-based export
function generateJsExport() {
  console.log('Generating JavaScript-based database export...');
  
  // Create a new script that will use Drizzle to export data
  const drizzleExportCode = `
// This script is automatically generated to export database content using Drizzle ORM
const fs = require('fs');
const { drizzle } = require('drizzle-orm/neon-serverless');
const { Pool } = require('@neondatabase/serverless');
const schema = require('./shared/schema');

// Create connection
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });

async function exportDatabase() {
  console.log('Starting Drizzle-based database export...');
  
  // Get list of tables from schema
  const tables = Object.keys(schema)
    .filter(key => typeof schema[key] === 'object' && schema[key].$type === 'table');
  
  const databaseDump = {};
  
  // Export each table's data
  for (const tableName of tables) {
    try {
      console.log(\`Exporting table: \${tableName}\`);
      const tableData = await db.select().from(schema[tableName]);
      databaseDump[tableName] = tableData;
    } catch (error) {
      console.error(\`Error exporting table \${tableName}: \${error.message}\`);
    }
  }
  
  // Save to file
  fs.writeFileSync(
    'a3cend-database-js-export.json', 
    JSON.stringify(databaseDump, null, 2)
  );
  
  console.log('JavaScript-based export complete');
  console.log('Database export saved to: a3cend-database-js-export.json');
  console.log('\nImport instructions:');
  console.log('1. Use the import-database.js script to import this data');
  
  await pool.end();
}

exportDatabase().catch(console.error);
  `;
  
  fs.writeFileSync('export-database-js.js', drizzleExportCode);
  
  // Create the corresponding import script
  const drizzleImportCode = `
// This script is automatically generated to import database content using Drizzle ORM
const fs = require('fs');
const { drizzle } = require('drizzle-orm/neon-serverless');
const { Pool } = require('@neondatabase/serverless');
const schema = require('./shared/schema');

// Create connection
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });

async function importDatabase() {
  console.log('Starting Drizzle-based database import...');
  
  // Read the export file
  const databaseDump = JSON.parse(fs.readFileSync('a3cend-database-js-export.json', 'utf8'));
  
  // Import each table's data
  for (const tableName in databaseDump) {
    try {
      console.log(\`Importing table: \${tableName}\`);
      const tableData = databaseDump[tableName];
      
      if (tableData.length > 0) {
        // Insert data in chunks to avoid hitting statement size limits
        const chunkSize = 50;
        for (let i = 0; i < tableData.length; i += chunkSize) {
          const chunk = tableData.slice(i, i + chunkSize);
          await db.insert(schema[tableName]).values(chunk).onConflictDoNothing();
        }
      }
      
      console.log(\`Imported \${tableData.length} rows into \${tableName}\`);
    } catch (error) {
      console.error(\`Error importing table \${tableName}: \${error.message}\`);
    }
  }
  
  console.log('Database import complete');
  
  await pool.end();
}

importDatabase().catch(console.error);
  `;
  
  fs.writeFileSync('import-database.js', drizzleImportCode);
  
  console.log('Created JavaScript-based export/import scripts:');
  console.log('- export-database-js.js: Run this to generate the JSON export');
  console.log('- import-database.js: Run this in your remix environment to import the data');
}

// Add a header with instructions to the SQL file
function prependHeader() {
  const header = `-- A3cend LMS Database Export
-- Generated: ${new Date().toISOString()}
--
-- Import Instructions:
-- 1. Create a new database: createdb a3cend
-- 2. Import this file: psql -h [host] -p [port] -U [user] -d [dbname] -f a3cend-database-export.sql
--
-- Note: This file contains both schema and data.

`;

  const content = fs.readFileSync(outputFile, 'utf8');
  fs.writeFileSync(outputFile, header + content);
}