// Create assessment data for key learners to test the system
import { neon } from '@neondatabase/serverless';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL not found');
  process.exit(1);
}

const db = neon(databaseUrl);

async function createSimpleAssessmentData() {
  try {
    console.log('Creating assessment data for key learners...');
    
    const learnerAssessments = [
      {
        userId: 9, // Mary Wilson
        strengths: ["Leadership Presence", "Analytical Skills", "Innovation", "Adaptability"],
        developmentAreas: ["Public Speaking", "Emotional Intelligence", "Networking", "Decision Making"]
      },
      {
        userId: 10, // David Lee
        strengths: ["Communication Skills", "Project Management", "Technical Expertise", "Mentoring"],
        developmentAreas: ["Strategic Planning", "Risk Management", "Change Management", "Cross-functional Collaboration"]
      },
      {
        userId: 22, // Robert Jones
        strengths: ["Creative Problem Solving", "Team Building", "Process Improvement", "Client Relations"],
        developmentAreas: ["Data Analysis", "Financial Acumen", "Delegation", "Performance Management"]
      },
      {
        userId: 51, // Srinika
        strengths: ["Sales Skills", "Relationship Building", "Goal Achievement", "Resilience"],
        developmentAreas: ["Technical Skills", "Presentation Skills", "Time Management", "Strategic Thinking"]
      }
    ];

    const assessmentId = 12; // Use existing assessment

    for (const assessment of learnerAssessments) {
      try {
        console.log(`Processing user ID: ${assessment.userId}`);
        
        // Create assessment assignment
        const assignmentResult = await db`
          INSERT INTO assessment_assignments (assessment_id, assigned_to_user_id, assigned_by_user_id, status, created_at)
          VALUES (${assessmentId}, ${assessment.userId}, 1, 'completed', NOW() - INTERVAL '7 days')
          ON CONFLICT DO NOTHING
          RETURNING id
        `;
        
        if (assignmentResult.length === 0) {
          console.log(`  - Assignment already exists, skipping`);
          continue;
        }

        const assignmentId = assignmentResult[0].id;

        // Create assessment report
        const reportData = {
          insights: {
            strengths: assessment.strengths,
            development_areas: assessment.developmentAreas,
            overall_score: Math.floor(Math.random() * 20) + 70 // Random score 70-90
          }
        };

        await db`
          INSERT INTO assessment_reports (assessment_assignment_id, report_data, generated_at, created_at)
          VALUES (${assignmentId}, ${JSON.stringify(reportData)}, NOW() - INTERVAL '6 days', NOW() - INTERVAL '6 days')
        `;

        console.log(`  ✅ Created assessment with strengths: ${assessment.strengths.join(', ')}`);
        console.log(`     Development areas: ${assessment.developmentAreas.join(', ')}`);
        
      } catch (error) {
        console.error(`  - Error processing user ${assessment.userId}:`, error.message);
      }
    }

    console.log('✅ Assessment data creation completed');

  } catch (error) {
    console.error('Error creating assessment data:', error);
  }
}

createSimpleAssessmentData();