import { analyzeJobDescription } from './services/openai-service';
import fs from 'fs';
import path from 'path';

async function testAnalysis() {
  try {
    // Test with a simple job description first to verify the API integration
    const testDescription = `
    Senior Software Engineer

    We are looking for a Senior Software Engineer to join our team. The ideal candidate will have:
    - 5+ years of experience with Node.js and TypeScript
    - Experience with cloud platforms (AWS/Azure/GCP)
    - Strong understanding of software design patterns
    `;

    console.log('Testing job description analysis with sample data...');
    console.log('\nInput description:', testDescription);

    const result = await analyzeJobDescription(testDescription);
    console.log('\nAnalysis result:', JSON.stringify(result, null, 2));

    // Now test with the file content if the initial test succeeds
    const filePath = path.join(process.cwd(), 'attached_assets', 'Pasted-The-Data-Scientist-Sr-Data-Scientist-will-play-a-critical-role-in-driving-data-driven-decision-ma-1739959225736.txt');

    if (fs.existsSync(filePath)) {
      console.log('\nTesting with file content...');
      const fileContent = fs.readFileSync(filePath, 'utf8');
      const fileResult = await analyzeJobDescription(fileContent);
      console.log('\nFile analysis result:', JSON.stringify(fileResult, null, 2));
    }
  } catch (error) {
    console.error('Error testing analysis:', error);
    if (error instanceof Error) {
      console.error('Error details:', {
        message: error.message,
        stack: error.stack
      });
    }
    process.exit(1);
  }
}

testAnalysis();