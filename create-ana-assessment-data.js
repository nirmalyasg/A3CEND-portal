// Create realistic assessment data for Ana Garcia to test assessment-based nudges
import { neon } from '@neondatabase/serverless';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL not found');
  process.exit(1);
}

const db = neon(databaseUrl);

async function createAnaAssessmentData() {
  try {
    console.log('Creating assessment data for Ana Garcia (user 21)...');
    
    // First, check if we have any assessments and create one if needed
    const existingAssessments = await db`SELECT id FROM assessments LIMIT 1`;
    
    let assessmentId = existingAssessments[0]?.id;
    if (!assessmentId) {
      // Create a leadership assessment
      const newAssessment = await db`
        INSERT INTO assessments (title, description, type, created_at)
        VALUES ('Leadership Skills Assessment', 'Comprehensive evaluation of leadership capabilities', 'leadership', NOW())
        RETURNING id
      `;
      assessmentId = newAssessment[0].id;
    }

    // Create an assessment assignment for Ana Garcia
    const assignmentResult = await db`
      INSERT INTO assessment_assignments (assessment_id, assigned_to_user_id, assigned_by_user_id, status, created_at)
      VALUES (${assessmentId}, 21, 1, 'completed', NOW() - INTERVAL '7 days')
      RETURNING id
    `;
    
    const assignmentId = assignmentResult[0]?.id;
    if (!assignmentId) {
      console.error('Failed to create assessment assignment');
      return;
    }

    // Create a realistic assessment report with strengths and development areas
    const reportData = {
      insights: {
        strengths: [
          "Strategic Thinking",
          "Team Collaboration", 
          "Problem Solving",
          "Customer Focus"
        ],
        development_areas: [
          "Delegation Skills",
          "Communication Under Pressure",
          "Time Management",
          "Conflict Resolution"
        ],
        overall_score: 78,
        recommendations: [
          "Focus on improving delegation skills to empower team members",
          "Practice communication techniques for high-pressure situations",
          "Implement time management strategies to better prioritize tasks",
          "Develop conflict resolution skills for better team dynamics"
        ],
        detailed_feedback: {
          leadership: {
            score: 75,
            feedback: "Shows good leadership potential but needs to work on empowering others through delegation"
          },
          communication: {
            score: 72,
            feedback: "Communicates well in normal situations but struggles under high pressure"
          },
          strategic_thinking: {
            score: 85,
            feedback: "Excellent strategic thinking abilities and long-term planning skills"
          },
          time_management: {
            score: 68,
            feedback: "Room for improvement in prioritizing tasks and managing multiple projects"
          }
        }
      }
    };

    // Insert the assessment report
    await db`
      INSERT INTO assessment_reports (assessment_assignment_id, report_data, generated_at, created_at)
      VALUES (${assignmentId}, ${JSON.stringify(reportData)}, NOW() - INTERVAL '6 days', NOW() - INTERVAL '6 days')
    `;

    console.log('✅ Assessment data created successfully for Ana Garcia');
    console.log('Assessment includes:');
    console.log('Strengths:', reportData.insights.strengths.join(', '));
    console.log('Development Areas:', reportData.insights.development_areas.join(', '));

  } catch (error) {
    console.error('Error creating assessment data:', error);
  }
}

createAnaAssessmentData();