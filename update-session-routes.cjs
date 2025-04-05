/**
 * Script to insert the SQL fix for the is_action field
 */
const fs = require('fs');
const path = require('path');

async function updateSessionNotesRoutes() {
  console.log('Starting session notes routes update...');

  const filePath = path.join(__dirname, 'server', 'routes', 'session-notes-routes.ts');
  let content = fs.readFileSync(filePath, 'utf8');

  // Fix the insert returning clause
  content = content.replace(
    /is_action as "isAction",(\s+)action_due_date as "actionDueDate"/g, 
    '(CASE WHEN note_type = \'action_item\' THEN true ELSE false END) as "isAction",$1action_due_date as "actionDueDate"'
  );

  // Fix the update code
  content = content.replace(
    /if \(isAction !== undefined\) {\s+setClauses.push\(`is_action = \$\$\{index\}`\);\s+params.push\(isAction\);\s+index\+\+;/g,
    `if (isAction !== undefined) {
        // Only update note_type to match action status
        setClauses.push(\`note_type = \$\${index}\`);
        params.push(isAction ? 'action_item' : 'note');
        index++;`
  );

  // Write the updated content back to the file
  fs.writeFileSync(filePath, content, 'utf8');
  
  console.log('Session notes routes updated successfully');
}

updateSessionNotesRoutes().catch(err => {
  console.error('Error updating session notes routes:', err);
  process.exit(1);
});