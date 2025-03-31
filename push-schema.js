/**
 * Script to push schema changes to the database
 * This will create the missing course_enrollments and webinar_enrollments tables
 */
import { exec } from 'child_process';
import fs from 'fs';

// Create a temporary .drizzlerc file to avoid interactive prompts
const drizzleRcContent = JSON.stringify({
  "version": "5",
  "autoConfirm": true
});

fs.writeFileSync('.drizzlerc', drizzleRcContent);

console.log('Running db:push to create missing tables...');

// Execute the db:push command
exec('npm run db:push', (error, stdout, stderr) => {
  if (error) {
    console.error(`Error executing db:push: ${error.message}`);
    return;
  }
  
  console.log(`stdout: ${stdout}`);
  console.error(`stderr: ${stderr}`);
  console.log('Schema push completed.');
  
  // Cleanup
  try {
    fs.unlinkSync('.drizzlerc');
  } catch (err) {
    console.error(`Error cleaning up .drizzlerc: ${err.message}`);
  }
});