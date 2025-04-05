/**
 * This script fixes the session-notes-routes.ts file by removing
 * references to missing columns in the database schema to make it compatible
 * with the existing database structure.
 */
const fs = require('fs');
const path = require('path');

// Path to the session-notes-routes.ts file
const routesFilePath = path.join(__dirname, 'server', 'routes', 'session-notes-routes.ts');

async function fixSessionNotesRoutes() {
  try {
    console.log('Reading session-notes-routes.ts file...');
    let content = fs.readFileSync(routesFilePath, 'utf8');
    let updated = false;

    // Fix the session notes API endpoint (action_assignee issue)
    if (content.includes('sn.action_assignee')) {
      console.log('Found reference to sn.action_assignee, removing...');

      // Handle the notes endpoint - line numbers around 350-380
      const notesQueryStartPattern = /app\.get\("\/api\/coaching-sessions\/:sessionId\/notes"/;
      const notesQueryEndPattern = /ORDER BY sn\.timestamp/;
      
      // Extract the relevant section
      const notesSection = content.substring(
        content.search(notesQueryStartPattern),
        content.search(notesQueryEndPattern) + notesQueryEndPattern.toString().length
      );
      
      // Create modified section without action_assignee
      const modifiedNotesSection = notesSection.replace(/\s+sn\.action_assignee as "actionAssignee",/, '');
      
      // Replace the section in the original content
      content = content.replace(notesSection, modifiedNotesSection);
      updated = true;
    }

    // Fix the structured notes API endpoint (is_action issue)
    if (content.includes('sn.is_action')) {
      console.log('Found reference to sn.is_action, fixing...');

      // Handle the structured notes endpoint - line numbers around 210-240
      const structuredQueryStartPattern = /app\.get\("\/api\/coaching-sessions\/:sessionId\/structured-notes"/;
      const structuredQueryEndPattern = /sn\.progress_stage IS NOT NULL/;
      
      // Extract the relevant section
      const structuredSection = content.substring(
        content.search(structuredQueryStartPattern),
        content.search(structuredQueryEndPattern) + structuredQueryEndPattern.toString().length
      );
      
      // Create modified section using the note_type column instead of is_action
      const modifiedStructuredSection = structuredSection.replace(
        /\s+sn\.is_action as "isAction",/, 
        '\n          CASE WHEN sn.note_type = \'action_item\' THEN true ELSE false END as "isAction",'
      );
      
      // Replace the section in the original content
      content = content.replace(structuredSection, modifiedStructuredSection);
      updated = true;
    }

    if (updated) {
      // Write the fixed content back to the file
      fs.writeFileSync(routesFilePath, content, 'utf8');
      console.log('Successfully fixed session-notes-routes.ts file!');
    } else {
      console.log('No changes needed in the file.');
    }
  } catch (error) {
    console.error('Error fixing session-notes-routes.ts file:', error);
  }
}

// Execute the function
fixSessionNotesRoutes();