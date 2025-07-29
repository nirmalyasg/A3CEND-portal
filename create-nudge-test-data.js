// Create sample data to test nudge generation
import { neon } from '@neondatabase/serverless';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL not found');
  process.exit(1);
}

const db = neon(databaseUrl);

async function createNudgeTestData() {
  try {
    // Create some sample session notes with action items for Ana Garcia (user 21)
    const sampleNotes = [
      {
        sessionId: 1,
        learnerId: 21,
        content: 'Discussed leadership communication challenges. Ana needs to work on delegation skills.',
        noteType: 'action',
        actionDueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
        actionAssignee: 'coachee',
        actionCompleted: false,
        timestamp: new Date()
      },
      {
        sessionId: 1,
        learnerId: 21,
        content: 'Set up weekly team check-ins to improve communication flow',
        noteType: 'action',
        actionDueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
        actionAssignee: 'coachee',
        actionCompleted: false,
        timestamp: new Date()
      },
      {
        sessionId: 1,
        learnerId: 21,
        content: 'Complete time management assessment by next week',
        noteType: 'action',
        actionDueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days overdue
        actionAssignee: 'coachee',
        actionCompleted: false,
        timestamp: new Date()
      }
    ];

    console.log('Creating sample action items for nudge testing...');
    
    for (const note of sampleNotes) {
      const result = await db`
        INSERT INTO session_notes (session_id, learner_id, content, note_type, action_due_date, action_assignee, action_completed, timestamp, author_id)
        VALUES (${note.sessionId}, ${note.learnerId}, ${note.content}, ${note.noteType}, ${note.actionDueDate.toISOString()}, ${note.actionAssignee}, ${note.actionCompleted}, ${note.timestamp.toISOString()}, 2)
        ON CONFLICT DO NOTHING
      `;
      console.log('Created note:', note.content.substring(0, 50) + '...');
    }

    console.log('✅ Sample nudge test data created successfully');

  } catch (error) {
    console.error('Error creating nudge test data:', error);
  }
}

createNudgeTestData();