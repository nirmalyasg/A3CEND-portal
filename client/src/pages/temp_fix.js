import fs from 'fs';

const filePath = 'coaching-sessions.tsx';
let content = fs.readFileSync(filePath, 'utf8');

// Update the Duration input
content = content.replace(
  '<Input\n                  type="number"\n                  {...field}\n                  onChange={(e) => field.onChange(parseInt(e.target.value))}\n                />',
  '<Input\n                  type="number"\n                  {...field}\n                  onChange={(e) => field.onChange(parseInt(e.target.value))}\n                  disabled={!selectedCoach}\n                />'
);

// Update the Topic input
content = content.replace(
  '<Input {...field} placeholder="Meeting topic" />',
  '<Input {...field} placeholder="Meeting topic" disabled={!selectedCoach} />'
);

// Update the Notes textarea
content = content.replace(
  '<Textarea {...field} placeholder="What would you like to discuss?" />',
  '<Textarea {...field} placeholder="What would you like to discuss?" disabled={!selectedCoach} />'
);

// Update the Meeting Type select
content = content.replace(
  '<SelectTrigger>',
  '<SelectTrigger disabled={!selectedCoach}>'
);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Form fields updated successfully');
