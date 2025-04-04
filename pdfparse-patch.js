/**
 * This script patches the pdf-parse library to remove the test file dependency
 */

const fs = require('fs');
const path = require('path');

// Path to the pdf-parse module
const pdfParsePath = path.join(process.cwd(), 'node_modules/pdf-parse/index.js');

try {
  // Check if the file exists
  if (fs.existsSync(pdfParsePath)) {
    // Read the current file
    let content = fs.readFileSync(pdfParsePath, 'utf8');
    
    // Replace the problematic code that references test files
    const modifiedContent = content.replace(
      /const pdf = fs\.readFileSync\(.*?\);/,
      '// Test file loading disabled'
    );
    
    // Write back the modified file
    fs.writeFileSync(pdfParsePath, modifiedContent);
    
    console.log('Successfully patched pdf-parse library to remove test file dependency');
  } else {
    console.error('Could not find pdf-parse module at:', pdfParsePath);
  }
} catch (error) {
  console.error('Error patching pdf-parse:', error);
}
