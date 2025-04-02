/**
 * Script to push schema changes to the database
 * This adds status and error fields to the course_content table
 */

import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log('📊 Applying schema changes to the database...');
console.log('🔄 Running drizzle-kit push...');

try {
  // Run drizzle-kit push command
  const stdout = execSync('npx drizzle-kit push:pg', { encoding: 'utf8' });
  console.log(`✅ Schema changes applied successfully!\n${stdout}`);
  console.log('\n✨ The course_content table now has status and error fields for better tracking of document processing.');
} catch (error) {
  console.error(`❌ Error executing drizzle-kit: ${error.message}`);
  console.error(error.stderr);
}