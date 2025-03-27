// Simple script to update assessment report with properly structured data
import OpenAI from 'openai';
import { pool } from './server/db.ts';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

async function fixAssessmentReport() {
  try {
    console.log('Running assessment report fix...');
    
    // Create a complete assessment report data with proper structure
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
        },
        {
          category: "Ensures Accountability",
          selfScore: 5.0,
          othersScore: 4.5,
          gap: 0.5
        }
      ],
      questionDetails: [
        {
          questionId: 1,
          questionText: "I take ownership of my responsibilities and follow through on commitments.",
          competency: "Ensures Accountability",
          category: "Ensures Accountability",
          selfRating: 5,
          othersRating: 4.5,
          gap: 0.5,
          relationshipRatings: [
            {
              respondentId: 1, 
              relationship: "self",
              rating: 5,
              comments: "I believe I always follow through on my commitments"
            },
            {
              respondentId: 2,
              relationship: "peer",
              rating: 4.5,
              comments: "Takes ownership well but occasionally overcommits"
            },
            {
              respondentId: 3,
              relationship: "manager",
              rating: 4.5,
              comments: "Strong sense of accountability and responsibility"
            }
          ]
        },
        {
          questionId: 2,
          questionText: "I communicate clearly and adjust my style for different audiences.",
          competency: "Communicates Effectively",
          category: "Communication",
          selfRating: 4.5,
          othersRating: 4.3,
          gap: 0.2,
          relationshipRatings: [
            {
              respondentId: 1,
              relationship: "self",
              rating: 4.5,
              comments: "I work hard to communicate clearly"
            },
            {
              respondentId: 2,
              relationship: "peer",
              rating: 4.0,
              comments: "Communicates well most of the time"
            },
            {
              respondentId: 3,
              relationship: "manager",
              rating: 4.5,
              comments: "Very effective communicator"
            }
          ]
        }
      ],
      relationshipBreakdown: [
        {
          relationship: "peer",
          count: 1,
          averageScore: 4.3
        },
        {
          relationship: "manager",
          count: 1,
          averageScore: 4.5
        }
      ],
      insights: {
        strengths: ["Leadership", "Communication", "Strategic Thinking"],
        developmentAreas: ["Delegation", "Time Management"],
        blindSpots: ["Delegation"],
        hiddenStrengths: ["Adaptability"]
      },
      recommendations: [
        "Practice delegation by identifying tasks that could be handled by team members",
        "Consider implementing a structured time management system",
        "Continue building on your strong communication skills by seeking specific feedback"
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