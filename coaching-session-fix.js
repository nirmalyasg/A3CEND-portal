// This script makes all the necessary URL changes in coaching-session.tsx
// to correctly navigate back to the coach dashboard

const fs = require('fs');
const path = require('path');

const filePath = 'client/src/pages/coaching-session.tsx';
let content = fs.readFileSync(filePath, 'utf8');

// Replace all coaching/sessions links with coach-dashboard?tab=sessions
content = content.replace(/to="\/coaching\/sessions"/g, 'to="/coach-dashboard?tab=sessions"');
content = content.replace(/window\.location\.href = "\/coaching\/sessions"/g, 'window.location.href = "/coach-dashboard?tab=sessions"');

fs.writeFileSync(filePath, content, 'utf8');
console.log('Successfully updated coach navigation URLs in coaching-session.tsx');
