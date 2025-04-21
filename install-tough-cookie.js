/**
 * Simple script to install only the tough-cookie package
 */

import { execSync } from 'child_process';

try {
  console.log('Installing tough-cookie package...');
  const output = execSync('npm install tough-cookie', { encoding: 'utf8' });
  console.log(output);
  console.log('Successfully installed tough-cookie');
} catch (error) {
  console.error('Error installing package:', error.message);
  process.exit(1);
}