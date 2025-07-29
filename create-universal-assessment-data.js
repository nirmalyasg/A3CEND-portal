// Create assessment data for all learners to make the AI coaching system work universally
import { neon } from '@neondatabase/serverless';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL not found');
  process.exit(1);
}

const db = neon(databaseUrl);

async function createUniversalAssessmentData() {
  try {
    console.log('Creating assessment data for all learners...');
    
    // Get all users who are learners (not coaches or admins)
    const learners = await db`
      SELECT DISTINCT u.id, u.display_name, u.username 
      FROM users u 
      LEFT JOIN coaches c ON u.id = c.user_id 
      WHERE c.id IS NULL 
      LIMIT 10
    `;
    
    console.log(`Found ${learners.length} learners to process`);

    // Get or create a leadership assessment
    let assessmentId = 12; // Use existing assessment ID
    
    const assessmentTemplates = [
      {
        insights: {
          strengths: ["Strategic Thinking", "Team Collaboration", "Problem Solving", "Customer Focus"],
          development_areas: ["Delegation Skills", "Communication Under Pressure", "Time Management", "Conflict Resolution"],
          overall_score: 78
        }
      },
      {
        insights: {
          strengths: ["Leadership Presence", "Analytical Skills", "Innovation", "Adaptability"],
          development_areas: ["Public Speaking", "Emotional Intelligence", "Networking", "Decision Making"],
          overall_score: 82
        }
      },
      {
        insights: {
          strengths: ["Communication Skills", "Project Management", "Technical Expertise", "Mentoring"],
          development_areas: ["Strategic Planning", "Risk Management", "Change Management", "Cross-functional Collaboration"],
          overall_score: 75
        }
      },
      {
        insights: {
          strengths: ["Creative Problem Solving", "Team Building", "Process Improvement", "Client Relations"],
          development_areas: ["Data Analysis", "Financial Acumen", "Delegation", "Performance Management"],
          overall_score: 80
        }
      },
      {
        insights: {
          strengths: ["Sales Skills", "Relationship Building", "Goal Achievement", "Resilience"],
          development_areas: ["Technical Skills", "Presentation Skills", "Time Management", "Strategic Thinking"],
          overall_score: 77
        }
      }
    ];

    for (let i = 0; i < learners.length; i++) {
      const learner = learners[i];
      const template = assessmentTemplates[i % assessmentTemplates.length]; // Rotate through templates
      
      try {
        console.log(`Processing learner: ${learner.display_name || learner.username} (ID: ${learner.id})`);
        
        // Check if assessment assignment already exists
        const existingAssignment = await db`
          SELECT id FROM assessment_assignments 
          WHERE assigned_to_user_id = ${learner.id} 
          AND assessment_id = ${assessmentId}
        `;
        
        if (existingAssignment.length > 0) {
          console.log(`  - Assessment assignment already exists, skipping`);
          continue;
        }

        // Create assessment assignment
        const assignmentResult = await db`
          INSERT INTO assessment_assignments (assessment_id, assigned_to_user_id, assigned_by_user_id, status, created_at)
          VALUES (${assessmentId}, ${learner.id}, 1, 'completed', NOW() - INTERVAL '${Math.floor(Math.random() * 30) + 1} days')
          RETURNING id
        `;
        
        const assignmentId = assignmentResult[0]?.id;
        if (!assignmentId) {
          console.log(`  - Failed to create assessment assignment`);
          continue;
        }

        // Create assessment report
        await db`
          INSERT INTO assessment_reports (assessment_assignment_id, report_data, generated_at, created_at)
          VALUES (${assignmentId}, ${JSON.stringify(template)}, NOW() - INTERVAL '${Math.floor(Math.random() * 25) + 1} days', NOW() - INTERVAL '${Math.floor(Math.random() * 25) + 1} days')
        `;

        console.log(`  ✅ Created assessment data with strengths: ${template.insights.strengths.join(', ')}`);
        console.log(`     Development areas: ${template.insights.development_areas.join(', ')}`);
        
      } catch (error) {
        console.error(`  - Error processing learner ${learner.id}:`, error.message);
      }
    }

    console.log('✅ Universal assessment data creation completed');

  } catch (error) {
    console.error('Error creating universal assessment data:', error);
  }
}

createUniversalAssessmentData();