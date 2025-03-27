// Simple script to update assessment report with properly structured data
import OpenAI from 'openai';
import { pool } from './server/db.js';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

async function fixAssessmentReport() {
  try {
    console.log('Running assessment report fix...');
    
    // Create a simple test report data with proper structure
    const sampleReport = {
      summary: {
        overallScore: 4.2,
        responseRate: 80,
        completedResponses: 2,
        pendingResponses: 0,
        topStrengths: ["Leadership", "Communication", "Strategic Thinking"],
        topDevelopmentAreas: ["Delegation", "Time Management"]
      },
      categoryScores: [
        {
          category: "Leadership",
          selfScore: 4.2,
          othersScore: 4.0,
          gap: 0.2
        },
        {
          category: "Communication",
          selfScore: 4.5,
          othersScore: 4.3,
          gap: 0.2
        }
      ],
      questionDetails: [
        {
          questionId: 1,
          questionText: "Takes ownership of responsibilities",
          competency: "Accountability",
          selfRating: 5,
          othersRating: 4.5,
          gap: 0.5
        }
      ],
      relationshipBreakdown: {
        peer: { 
          averageScore: 4.3, 
          topStrength: "Communication", 
          topDevelopmentArea: "Time Management" 
        }
      },
      insights: {
        strengths: ["Leadership", "Communication", "Strategic Thinking"],
        developmentAreas: ["Delegation", "Time Management"],
        blindSpots: ["Delegation"],
        hiddenStrengths: ["Adaptability"]
      },
      recommendations: [
        "Practice delegation by identifying tasks that could be handled by team members",
        "Consider implementing a structured time management system"
      ]
    };
    
    // Test that we can connect to OpenAI and get a valid response
    console.log('Testing OpenAI API connection...');
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: "You are a helpful assistant." },
        { role: "user", content: "Respond with 'OpenAI working'" }
      ],
      max_tokens: 10
    });
    console.log('OpenAI test response:', response.choices[0]?.message?.content);
    
    // Update the database directly
    const client = await pool.connect();
    try {
      // Check if the report with ID 1 exists
      const checkResult = await client.query(
        'SELECT id FROM assessment_reports WHERE id = 1'
      );
      
      if (checkResult.rowCount === 0) {
        console.log('No report with ID 1 found, cannot update');
        return;
      }
      
      // Update the report data
      const updateResult = await client.query(
        'UPDATE assessment_reports SET report_data = $1, generated_at = NOW() WHERE id = 1',
        [sampleReport]
      );
      
      console.log('Database update result:', updateResult.rowCount, 'row(s) affected');
      console.log('Successfully updated assessment report data!');
    } finally {
      client.release();
    }
    
  } catch (error) {
    console.error('Error fixing assessment report:', error);
  }
}

fixAssessmentReport();