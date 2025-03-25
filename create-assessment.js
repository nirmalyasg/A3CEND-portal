import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Function to read and parse the CSV file
function parseCSV(filePath) {
  try {
    const fileContent = fs.readFileSync(filePath, 'utf8');
    // Simple CSV parser without external dependencies
    const lines = fileContent.split('\n');
    const headers = lines[0].split(',').map(h => h.trim());
    
    const results = [];
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].trim() === '') continue;
      
      const values = lines[i].split(',').map(v => v.trim());
      const row = {};
      
      headers.forEach((header, index) => {
        row[header] = values[index] || '';
      });
      
      results.push(row);
    }
    
    return results;
  } catch (error) {
    console.error(`Error reading or parsing CSV file: ${error.message}`);
    return [];
  }
}

// Function to create a 360 assessment
async function createAssessment() {
  try {
    // Parse the CSV file
    const selfAssessmentQuestions = parseCSV(path.join(__dirname, 'attached_assets/360_Self_Final_50.csv'));
    
    if (!selfAssessmentQuestions.length) {
      console.error('No questions found in CSV file');
      return;
    }
    
    console.log(`Parsed ${selfAssessmentQuestions.length} questions from CSV file`);
    
    // Group questions by competency
    const competencyGroups = {};
    
    selfAssessmentQuestions.forEach(row => {
      if (!competencyGroups[row.Competency]) {
        competencyGroups[row.Competency] = [];
      }
      competencyGroups[row.Competency].push(row.Question);
    });
    
    const uniqueCompetencies = Object.keys(competencyGroups);
    console.log(`Found ${uniqueCompetencies.length} unique competencies`);
    
    // Create assessment data
    const assessmentData = {
      title: "360 Competency Assessment",
      description: "A comprehensive assessment of key leadership competencies",
      type: "360-assessment",
      is360Assessment: true,
      maxRespondents: 5,
      responseDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days from now
      learningPathIds: [1], // You may need to adjust this to a valid learning path ID
      questions: []
    };
    
    // Add questions to the assessment
    uniqueCompetencies.forEach(competency => {
      competencyGroups[competency].forEach(question => {
        assessmentData.questions.push({
          competency,
          question,
          type: "likert-scale",
          options: ["1", "2", "3", "4", "5"],
          points: 5
        });
      });
    });
    
    console.log('Created assessment data with the following structure:');
    console.log(`Title: ${assessmentData.title}`);
    console.log(`Description: ${assessmentData.description}`);
    console.log(`Number of questions: ${assessmentData.questions.length}`);
    
    // Make an API request to create the assessment
    const postData = JSON.stringify(assessmentData);
    
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/api/assessments-360',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };
    
    const req = http.request(options, (res) => {
      console.log(`STATUS: ${res.statusCode}`);
      
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        try {
          const response = JSON.parse(responseData);
          
          if (response.success) {
            console.log('Assessment created successfully!');
            console.log('Assessment ID:', response.data.id);
          } else {
            console.error('Failed to create assessment:', response.message || 'Unknown error');
          }
        } catch (error) {
          console.error('Error parsing response:', error.message);
        }
      });
    });
    
    req.on('error', (error) => {
      console.error('API request failed:', error.message);
    });
    
    // Write data to request body
    req.write(postData);
    req.end();
  } catch (error) {
    console.error('Error creating assessment:', error.message);
  }
}

// Execute the function
createAssessment();