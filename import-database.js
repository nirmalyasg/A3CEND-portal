/**
 * Database Import Script for A3cend LMS
 * 
 * This script imports a database dump into a new PostgreSQL database.
 * It works with the export created by export-database.js.
 * 
 * Usage:
 * 1. Make sure the correct DATABASE_URL is set in environment
 * 2. Run with: node import-database.js
 * 3. The script will import from a3cend-database-export.sql
 */

const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

// Database connection info from environment variables
const dbHost = process.env.PGHOST;
const dbPort = process.env.PGPORT;
const dbName = process.env.PGDATABASE;
const dbUser = process.env.PGUSER;
const dbPassword = process.env.PGPASSWORD;

// Input files - will try multiple options
const sqlInputFile = 'a3cend-database-export.sql';
const dumpInputFile = 'a3cend-database.dump';
const jsonInputFile = 'a3cend-database-js-export.json';

console.log('Starting database import...');
console.log(`Target Database: ${dbName} | Host: ${dbHost} | Port: ${dbPort}`);

// Check which input file exists
let importMethod = '';
if (fs.existsSync(sqlInputFile)) {
  importMethod = 'sql';
  console.log(`Found SQL export file: ${sqlInputFile}`);
} else if (fs.existsSync(dumpInputFile)) {
  importMethod = 'dump';
  console.log(`Found dump export file: ${dumpInputFile}`);
} else if (fs.existsSync(jsonInputFile)) {
  importMethod = 'json';
  console.log(`Found JSON export file: ${jsonInputFile}`);
} else {
  console.error('Error: No export file found. Please run export-database.js first.');
  process.exit(1);
}

// Run import based on the file type found
if (importMethod === 'sql') {
  // Import using psql
  const importCommand = `PGPASSWORD=${dbPassword} psql -h ${dbHost} -p ${dbPort} -U ${dbUser} -d ${dbName} -f ${sqlInputFile}`;
  
  console.log('Importing SQL file...');
  exec(importCommand, (error, stdout, stderr) => {
    if (error) {
      console.error(`Error importing database: ${error}`);
      return;
    }
    
    if (stdout) {
      console.log(`psql output: ${stdout}`);
    }
    
    if (stderr) {
      console.log(`psql messages: ${stderr}`);
    }
    
    console.log('Database import complete.');
  });
} else if (importMethod === 'dump') {
  // Import using pg_restore
  const restoreCommand = `PGPASSWORD=${dbPassword} pg_restore -h ${dbHost} -p ${dbPort} -U ${dbUser} -d ${dbName} --clean --if-exists ${dumpInputFile}`;
  
  console.log('Restoring from dump file...');
  exec(restoreCommand, (error, stdout, stderr) => {
    if (error) {
      console.error(`Error restoring database: ${error}`);
      return;
    }
    
    if (stdout) {
      console.log(`pg_restore output: ${stdout}`);
    }
    
    if (stderr) {
      console.log(`pg_restore messages: ${stderr}`);
    }
    
    console.log('Database restore complete.');
  });
} else if (importMethod === 'json') {
  console.log('Found JSON export. Please run the Drizzle-based import script:');
  console.log('node import-database-js.js');
}

// Additional helper function to run migrations if needed
function runMigrations() {
  console.log('Running database migrations...');
  exec('npm run db:push', (error, stdout, stderr) => {
    if (error) {
      console.error(`Error running migrations: ${error}`);
      return;
    }
    
    console.log('Migrations complete.');
  });
}