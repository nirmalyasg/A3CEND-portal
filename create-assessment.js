import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import { fileURLToPath } from 'url';
import fetch from 'node-fetch';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Function to parse CSV file
function parseCSV(filePath) {
  try {
    // Read CSV file
    const fileContent = fs.readFileSync(filePath, 'utf-8');
    
    // Parse CSV content
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true
    });
    
    return records;
  } catch (error) {
    console.error('Error parsing CSV file:', error);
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
          question: question,
          type: "likert-scale",
          options: ["1", "2", "3", "4", "5", "6", "7"],
          competency: competency,
          category: "Leadership",
          points: 7
        });
      });
    });
    
    console.log(`Created assessment with ${assessmentData.questions.length} questions`);
    
    // Post the assessment data to the API
    const response = await fetch('https://a3-cend-learning-management-system-5f75de0aecfb.edgecompute.app/api/assessments-360', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(assessmentData),
      credentials: 'include'
    });
    
    const result = await response.json();
    
    if (result.success) {
      console.log('Successfully created 360 assessment:', result.data);
    } else {
      console.error('Failed to create assessment:', result.error);
    }
    
    return result;
  } catch (error) {
    console.error('Error creating assessment:', error);
  }
}

createAssessment();