const fs = require('fs');
const path = require('path');

const filePath = 'client/src/pages/coach-dashboard-updated.tsx';
const fileContent = fs.readFileSync(filePath, 'utf8');

// Replace all instances of sessionToLearner[action.session.id].name
const updatedContent = fileContent.replace(
  /sessionToLearner\[action\.session\.id\]\.name/g,
  'sessionToLearner[action.session.id].displayName || sessionToLearner[action.session.id].name'
);

fs.writeFileSync(filePath, updatedContent);
console.log('File updated successfully');
