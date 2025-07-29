import { neon } from '@neondatabase/serverless';
import 'dotenv/config';

const sql = neon(process.env.DATABASE_URL);

async function createSampleAiAssistantData() {
  try {
    console.log('Starting AI Assistant sample data creation...');

    // Get a sample user ID (we'll use user ID 1 which should be admin or an existing user)
    const users = await sql`SELECT id, username FROM users LIMIT 5`;
    if (users.length === 0) {
      console.log('No users found. Please create some users first.');
      return;
    }
    
    const sampleUserId = users[0].id;
    console.log(`Using user ID ${sampleUserId} (${users[0].username}) for sample data`);

    // Get or create sample coaching sessions
    let coachingSessions = await sql`SELECT id FROM coaching_sessions WHERE coach_id = ${sampleUserId} OR user_id = ${sampleUserId} OR coachee_id = ${sampleUserId} LIMIT 3`;
    
    if (coachingSessions.length === 0) {
      console.log('Creating sample coaching sessions...');
      coachingSessions = await sql`
        INSERT INTO coaching_sessions (coach_id, user_id, topic, notes, status, scheduled_at, duration)
        VALUES 
          (${sampleUserId}, ${sampleUserId}, 'Goal Setting Session', 'Discussed quarterly objectives and career development plans', 'completed', NOW() - INTERVAL '2 days', 60),
          (${sampleUserId}, ${sampleUserId}, 'Performance Review', 'Reviewed achievements and identified areas for improvement', 'completed', NOW() - INTERVAL '5 days', 45),
          (${sampleUserId}, ${sampleUserId}, 'Leadership Development', 'Focused on communication skills and team management techniques', 'completed', NOW() - INTERVAL '1 week', 90)
        RETURNING id
      `;
    }

    const sessionIds = coachingSessions.map(s => s.id);
    console.log(`Using session IDs: ${sessionIds.join(', ')}`);

    // 1. Create AI Session Summaries
    console.log('Creating AI session summaries...');
    await sql`
      INSERT INTO ai_session_summaries (session_id, author_id, summary_content, key_highlights, sentiment, action_items, processing_status, created_at, updated_at)
      VALUES 
        (${sessionIds[0]}, ${sampleUserId}, 
         'This goal-setting session was highly productive. The participant demonstrated strong self-awareness and articulated clear, achievable objectives for the upcoming quarter. Key discussion points included career advancement opportunities, skill development priorities, and work-life balance strategies.',
         ARRAY['Strong goal articulation', 'Clear career vision', 'Proactive mindset', 'Good self-reflection skills'],
         'positive',
         '["Complete leadership assessment by next week", "Schedule monthly check-ins with manager", "Enroll in public speaking course"]',
         'completed',
         NOW() - INTERVAL '2 days',
         NOW() - INTERVAL '2 days'),
         
        (${sessionIds[1]}, ${sampleUserId}, 
         'Performance review session revealed significant growth in technical capabilities and project management. Areas for continued development include stakeholder communication and strategic thinking. The participant showed openness to feedback and commitment to improvement.',
         ARRAY['Technical skills growth', 'Improved project management', 'Communication development needed', 'Strategic thinking opportunity'],
         'neutral',
         '["Practice presentation skills weekly", "Seek feedback from stakeholders", "Read strategic planning resources"]',
         'completed',
         NOW() - INTERVAL '5 days',
         NOW() - INTERVAL '5 days'),
         
        (${sessionIds[2]}, ${sampleUserId}, 
         'Leadership development session focused on building emotional intelligence and team dynamics. Excellent progress demonstrated in conflict resolution and delegation skills. The participant is ready for increased leadership responsibilities.',
         ARRAY['Strong emotional intelligence', 'Effective conflict resolution', 'Good delegation skills', 'Leadership readiness'],
         'positive',
         '["Lead next team project", "Mentor junior team member", "Attend leadership conference"]',
         'completed',
         NOW() - INTERVAL '1 week',
         NOW() - INTERVAL '1 week')
    `;

    // 2. Create AI Reflective Questions
    console.log('Creating reflective questions...');
    await sql`
      INSERT INTO ai_reflective_questions (user_id, question_text, question_type, context, status, sent_at, created_at, updated_at)
      VALUES 
        (${sampleUserId}, 
         'What specific leadership style do you find most effective when working with diverse team members, and how might you adapt this approach for different personality types?',
         'skill_development',
         '{"session_context": "Based on your recent leadership development session and team management experiences", "priority": "high"}',
         'sent',
         NOW() - INTERVAL '1 day',
         NOW() - INTERVAL '1 day',
         NOW() - INTERVAL '1 day'),
         
        (${sampleUserId},
         'Reflecting on your goal-setting session, which of your quarterly objectives excites you most, and what internal motivations drive this excitement?',
         'goal_reflection',
         '{"session_context": "Following your productive goal-setting discussion and career planning", "priority": "medium"}',
         'sent',
         NOW() - INTERVAL '3 days',
         NOW() - INTERVAL '3 days',
         NOW() - INTERVAL '3 days'),
         
        (${sampleUserId},
         'How do you typically handle feedback that challenges your current approach, and what strategies help you transform critique into actionable improvements?',
         'general',
         '{"session_context": "After your performance review and feedback discussion", "priority": "high"}',
         'sent',
         NOW() - INTERVAL '6 days',
         NOW() - INTERVAL '6 days',
         NOW() - INTERVAL '6 days')
    `;

    // 3. Create AI Nudges
    console.log('Creating AI nudges...');
    await sql`
      INSERT INTO ai_nudges (user_id, title, content, nudge_type, priority, scheduled_for, delivery_method, status, created_at, updated_at)
      VALUES 
        (${sampleUserId},
         'Weekly Goal Check-in',
         'It''s been a week since you set your quarterly objectives. How are you progressing on your first milestone? Consider scheduling 15 minutes today to review your action items.',
         'goal_reminder',
         'medium',
         NOW() + INTERVAL '2 hours',
         'dashboard',
         'scheduled',
         NOW(),
         NOW()),
         
        (${sampleUserId},
         'Leadership Opportunity',
         'Your recent leadership session showed great progress! There''s a team project starting next week that could be perfect for practicing your new delegation skills. Consider volunteering to lead it.',
         'motivation',
         'high',
         NOW() + INTERVAL '1 day',
         'dashboard',
         'scheduled',
         NOW(),
         NOW()),
         
        (${sampleUserId},
         'Reflection Time',
         'You have 2 unanswered reflective questions that could provide valuable insights for your development. Taking 10 minutes to reflect could unlock new perspectives on your growth journey.',
         'reflection',
         'low',
         NOW() + INTERVAL '6 hours',
         'dashboard',
         'scheduled',
         NOW(),
         NOW())
    `;

    // 4. Create AI Weekly Snapshot
    console.log('Creating weekly snapshot...');
    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(endOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    await sql`
      INSERT INTO ai_weekly_snapshots (user_id, week_start_date, week_end_date, snapshot_data, generation_status, is_shared, created_at, updated_at)
      VALUES 
        (${sampleUserId},
         ${startOfWeek.toISOString()},
         ${endOfWeek.toISOString()},
         '{
           "summary": "This week showed exceptional progress in leadership development and goal clarity. You completed 3 coaching sessions with consistently positive outcomes and demonstrated strong self-reflection capabilities. Your engagement with development activities increased by 40% compared to last week.",
           "achievements": ["Completed leadership assessment", "Set clear quarterly goals", "Improved stakeholder communication", "Led successful team meeting"],
           "focus_areas": ["Strategic thinking development", "Public speaking skills", "Advanced delegation techniques"],
           "recommendations": ["Enroll in strategic planning workshop", "Join public speaking group", "Schedule monthly leadership mentoring", "Create personal development dashboard"],
           "growth_metrics": {"session_engagement": 95, "goal_completion": 78, "reflection_depth": 88, "leadership_growth": 82}
         }',
         'completed',
         false,
         NOW(),
         NOW())
    `;

    // 5. Create AI Assistant Settings
    console.log('Creating AI assistant settings...');
    await sql`
      INSERT INTO ai_assistant_settings (user_id, is_enabled, nudge_preferences, summary_preferences, question_preferences, snapshot_preferences, created_at, updated_at)
      VALUES 
        (${sampleUserId},
         true,
         '{"goal_reminders": true, "opportunity_alerts": true, "reflection_prompts": true, "celebration_messages": true}',
         '{"frequency": "after_each_session", "include_sentiment": true, "include_action_items": true}',
         '{"frequency": "weekly", "types": ["leadership_development", "goal_reflection", "feedback_processing"]}',
         '{"frequency": "weekly", "include_metrics": true, "share_with_coach": false}',
         NOW(),
         NOW())
      ON CONFLICT (user_id) 
      DO UPDATE SET
        is_enabled = EXCLUDED.is_enabled,
        nudge_preferences = EXCLUDED.nudge_preferences,
        summary_preferences = EXCLUDED.summary_preferences,
        question_preferences = EXCLUDED.question_preferences,
        snapshot_preferences = EXCLUDED.snapshot_preferences,
        updated_at = NOW()
    `;

    console.log('✅ AI Assistant sample data created successfully!');
    console.log('\n📊 Created data summary:');
    console.log(`- 3 AI session summaries for user ${sampleUserId}`);
    console.log('- 3 reflective questions (2 pending, 1 high priority)');
    console.log('- 3 AI nudges (1 high, 1 medium, 1 low priority)');
    console.log('- 1 current week snapshot with growth metrics');
    console.log('- AI assistant settings configured');
    
    console.log('\n🔗 Testing URLs:');
    console.log('- AI Assistant Dashboard: /ai-assistant');
    console.log('- Direct API test: /api/ai-assistant/dashboard');
    console.log(`- User login: username="${users[0].username}", password="password123"`);

  } catch (error) {
    console.error('Error creating AI Assistant sample data:', error);
    throw error;
  }
}

// Run the script
createSampleAiAssistantData()
  .then(() => {
    console.log('\n🎉 Sample data creation completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Failed to create sample data:', error);
    process.exit(1);
  });