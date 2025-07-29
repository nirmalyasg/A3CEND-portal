// Create sample assessment data to test assessment-based nudges
import { neon } from '@neondatabase/serverless';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL not found');
  process.exit(1);
}

const db = neon(databaseUrl);

async function createAssessmentData() {
  try {
    console.log('Creating sample assessment data for Ana Garcia (user 21)...');
    
    // Create focus areas for Ana Garcia based on leadership assessment
    const focusAreas = [
      {
        userId: 21,
        title: 'Delegation Skills',
        description: 'Improve ability to delegate tasks effectively while maintaining quality standards',
        priority: 'high',
        status: 'active',
        targetDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString() // 60 days from now
      },
      {
        userId: 21,
        title: 'Strategic Communication',
        description: 'Enhance communication skills for leadership and team management',
        priority: 'high', 
        status: 'active',
        targetDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString() // 45 days from now
      },
      {
        userId: 21,
        title: 'Time Management',
        description: 'Develop better time management and prioritization skills',
        priority: 'medium',
        status: 'active',
        targetDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days from now
      }
    ];

    for (const area of focusAreas) {
      const result = await db`
        INSERT INTO focus_areas (user_id, title, description, priority, status, target_date, created_at)
        VALUES (${area.userId}, ${area.title}, ${area.description}, ${area.priority}, ${area.status}, ${area.targetDate}, ${new Date().toISOString()})
        ON CONFLICT DO NOTHING
      `;
      console.log('Created focus area:', area.title);
    }

    console.log('✅ Sample assessment data created successfully');

  } catch (error) {
    console.error('Error creating assessment data:', error);
  }
}

createAssessmentData();