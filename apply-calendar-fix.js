/**
 * Script to update the calendar.ts file with our improved cancellation function
 * This will replace the old sendCalendarCancellation function with the updated version
 */
const fs = require('fs');
const path = require('path');

async function applyCalendarFix() {
  try {
    console.log('Starting calendar cancellation fix application...');
    
    // Source file (our improved implementation)
    const sourceFile = 'improved-calendar-cancellation.ts';
    
    // Target file (the main calendar utility)
    const targetFile = 'server/utils/calendar.ts';
    
    // Check if files exist
    if (!fs.existsSync(sourceFile)) {
      throw new Error(`Source file not found: ${sourceFile}`);
    }
    
    if (!fs.existsSync(targetFile)) {
      throw new Error(`Target file not found: ${targetFile}`);
    }
    
    // Read the source file
    console.log(`Reading source file: ${sourceFile}`);
    const sourceContent = fs.readFileSync(sourceFile, 'utf8');
    
    // Read the target file
    console.log(`Reading target file: ${targetFile}`);
    const targetContent = fs.readFileSync(targetFile, 'utf8');
    
    // Extract improved sendCalendarCancellation function from source
    const functionRegex = /export async function sendCalendarCancellation\([\s\S]*?\n\}/;
    const match = sourceContent.match(functionRegex);
    
    if (!match || !match[0]) {
      throw new Error('Could not find sendCalendarCancellation function in source file');
    }
    
    const improvedFunction = match[0];
    console.log('Found improved function in source file.');
    
    // Replace existing function in target file
    // Be careful with regex to match exactly the function we want to replace
    const targetRegex = /export async function sendCalendarCancellation\([\s\S]*?\n\}/;
    
    // Check if the function exists in target
    if (!targetRegex.test(targetContent)) {
      throw new Error('Could not find sendCalendarCancellation function in target file');
    }
    
    // Replace function
    console.log('Replacing function in target file...');
    const updatedContent = targetContent.replace(targetRegex, improvedFunction);
    
    // Create backup of target file
    const backupFile = `${targetFile}.bak`;
    console.log(`Creating backup of target file: ${backupFile}`);
    fs.writeFileSync(backupFile, targetContent, 'utf8');
    
    // Write updated content to target file
    console.log(`Updating target file: ${targetFile}`);
    fs.writeFileSync(targetFile, updatedContent, 'utf8');
    
    console.log('Calendar cancellation fix applied successfully!');
    
    // Update admin emails
    console.log('Updating ADMIN_EMAIL to ADMIN_EMAILS array...');
    
    // Read the file again to ensure we have the latest content
    const updatedFileContent = fs.readFileSync(targetFile, 'utf8');
    
    // Replace single admin email with array of admin emails
    const adminEmailRegex = /const ADMIN_EMAIL = ['"]nirmalya@smartgenlearn\.com['"];/;
    
    if (adminEmailRegex.test(updatedFileContent)) {
      const adminEmailsArray = `const ADMIN_EMAILS = [
      'nirmalya@smartgenlearn.com',
      'nirmalya.sengupta@a3cend.com',
      'riya.singh@a3cend.com'
    ];`;
      
      const newContent = updatedFileContent.replace(adminEmailRegex, adminEmailsArray);
      
      // Write the updated content back
      fs.writeFileSync(targetFile, newContent, 'utf8');
      console.log('Admin emails updated successfully!');
    } else {
      console.log('Admin email not found or already updated.');
    }
    
    // Update references to ADMIN_EMAIL
    console.log('Updating references to ADMIN_EMAIL...');
    
    // Read the file again to ensure we have the latest content
    const contentWithAdmins = fs.readFileSync(targetFile, 'utf8');
    
    // Replace references to ADMIN_EMAIL
    const adminEmailRefRegex = /if \(!attendeeEmails\.includes\(ADMIN_EMAIL\)\) \{\s+console\.log\(`Adding admin email: \${ADMIN_EMAIL}\`\);\s+attendeeEmails\.push\(ADMIN_EMAIL\);\s+\}/g;
    
    if (adminEmailRefRegex.test(contentWithAdmins)) {
      const adminEmailsRef = `for (const adminEmail of ADMIN_EMAILS) {
      if (!attendeeEmails.includes(adminEmail)) {
        console.log(\`Adding admin email: \${adminEmail}\`);
        attendeeEmails.push(adminEmail);
      }
    }`;
      
      let newContent = contentWithAdmins.replace(adminEmailRefRegex, adminEmailsRef);
      
      // Replace fallback to admin email
      const fallbackRegex = /if \(attendeeEmails\.length === 0\) \{\s+console\.log\("WARNING: No valid recipients after filtering, using admin email as fallback"\);\s+attendeeEmails\.push\(ADMIN_EMAIL\);\s+\}/g;
      
      if (fallbackRegex.test(newContent)) {
        const fallbackRef = `if (attendeeEmails.length === 0) {
      console.log("WARNING: No valid recipients after filtering, using admin emails as fallback");
      attendeeEmails = [...ADMIN_EMAILS];
    }`;
        
        newContent = newContent.replace(fallbackRegex, fallbackRef);
      }
      
      // Write the updated content back
      fs.writeFileSync(targetFile, newContent, 'utf8');
      console.log('Admin email references updated successfully!');
    } else {
      console.log('Admin email references not found or already updated.');
    }
    
    // Update organizer name to ensure it consistently shows as "A1 - Leading at the Frontline"
    console.log('Updating organizer name...');
    
    // Read the file again to ensure we have the latest content
    const contentWithRefs = fs.readFileSync(targetFile, 'utf8');
    
    // Replace default organizer name in SendGrid calls
    const organizerRegex = /name: event\.organizer\.name \|\| ['"]A3CEND Learning Portal['"],/g;
    
    if (organizerRegex.test(contentWithRefs)) {
      const newOrganizerRef = `name: "A1 - Leading at the Frontline",`;
      
      const newContent = contentWithRefs.replace(organizerRegex, newOrganizerRef);
      
      // Write the updated content back
      fs.writeFileSync(targetFile, newContent, 'utf8');
      console.log('Organizer name updated successfully!');
    } else {
      console.log('Organizer name references not found or already updated.');
    }
    
    console.log('All calendar fixes have been applied successfully!');
    
    return true;
  } catch (error) {
    console.error('Error applying calendar fix:', error);
    return false;
  }
}

// Run the script
applyCalendarFix()
  .then(result => {
    if (result) {
      console.log('Calendar fix successfully applied!');
      process.exit(0);
    } else {
      console.error('Failed to apply calendar fix.');
      process.exit(1);
    }
  })
  .catch(error => {
    console.error('Unhandled error:', error);
    process.exit(1);
  });