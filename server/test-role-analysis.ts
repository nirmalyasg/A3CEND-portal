import { analyzeJobDescription } from './services/openai-service';
import fs from 'fs';
import path from 'path';

async function testAnalysis() {
  try {
    const jobDescription = fs.readFileSync(
      path.join(process.cwd(), 'attached_assets', 'Pasted-The-Data-Scientist-Sr-Data-Scientist-will-play-a-critical-role-in-driving-data-driven-decision-ma-1739959225736.txt'),
      'utf8'
    );

    console.log('Testing job description analysis...');
    const result = await analyzeJobDescription(jobDescription);
    console.log('Analysis result:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('Error testing analysis:', error);
  }
}

testAnalysis();
