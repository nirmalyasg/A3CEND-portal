import { exec } from 'child_process';
import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log('Generating database migrations...');

// Run the drizzle-kit generate command
exec('npx drizzle-kit generate:pg', (error, stdout, stderr) => {
  if (error) {
    console.error(`Error generating migrations: ${error.message}`);
    return;
  }
  
  if (stderr) {
    console.error(`stderr: ${stderr}`);
    return;
  }
  
  console.log(`Migration files generated successfully:\n${stdout}`);
  console.log('You can now run the push-schema.js script to apply these migrations to your database.');
});