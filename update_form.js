const fs = require('fs');
const path = require('path');

const filePath = path.join('client', 'src', 'pages', 'coaching-sessions.tsx');
const content = fs.readFileSync(filePath, 'utf8');

// Update Duration field
let updatedContent = content.replace(
  /<Input\s+type="number"\s+{\.\.\.field}\s+onChange={\(e\) => field.onChange\(parseInt\(e\.target\.value\)\)}\s*\/>/,
  '<Input type="number" {...field} onChange={(e) => field.onChange(parseInt(e.target.value))} disabled={!selectedCoach} />'
);

// Update Topic field
updatedContent = updatedContent.replace(
  /<Input {\.\.\.field} placeholder="Meeting topic" \/>/,
  '<Input {...field} placeholder="Meeting topic" disabled={!selectedCoach} />'
);

// Update Notes field (Textarea)
updatedContent = updatedContent.replace(
  /<Textarea {\.\.\.field} placeholder="What would you like to discuss\?" \/>/,
  '<Textarea {...field} placeholder="What would you like to discuss?" disabled={!selectedCoach} />'
);

// Update Meeting Type SelectTrigger
updatedContent = updatedContent.replace(
  /<SelectTrigger>/,
  '<SelectTrigger disabled={!selectedCoach}>'
);

// Save the file
fs.writeFileSync(filePath, updatedContent, 'utf8');
console.log('File updated successfully');
