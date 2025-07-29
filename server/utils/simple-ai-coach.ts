import OpenAI from 'openai';

// Initialize OpenAI client - will use the existing configuration
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface CoacheeProgressData {
  coacheeName: string;
  coachName: string;
  recentNotes: Array<{
    id: number;
    content: string;
    noteType: string;
    timestamp: string;
    actionDueDate?: string;
    actionAssignee?: string;
    actionCompleted: boolean;
    sessionTopic?: string;
  }>;
  upcomingSession?: {
    scheduledAt: string;
    topic?: string;
  };
  learningJourney: {
    enrolledCourses: string[];
    completedCourses: string[];
    currentGoals: string[];
  };
  assessmentResults?: Array<{
    strengths: string[];
    developmentAreas: string[];
    reportData?: any;
  }>;
}

interface LearnerProgressData {
  learnerName: string;
  recentNotes: Array<{
    id: number;
    content: string;
    noteType: string;
    timestamp: string;
    actionDueDate?: string;
    actionCompleted: boolean;
    sessionTopic?: string;
  }>;
  assessmentResults: Array<{
    assessmentTitle: string;
    completedAt: string;
    score?: number;
    feedback?: string;
  }>;
  developmentPlans: Array<{
    title: string;
    description: string;
    targetDate?: string;
    progress: number;
    focusAreas: string[];
  }>;
  learningJourney: {
    enrolledCourses: string[];
    completedCourses: string[];
    currentGoals: string[];
  };
  upcomingSession?: {
    scheduledAt: string;
    topic?: string;
  };
}

export async function generateCoachingSummary(progressData: CoacheeProgressData) {
  try {
    // Prepare context for AI
    const recentSessionNotes = progressData.recentNotes
      .filter(note => note.noteType === 'note')
      .slice(0, 5)
      .map(note => `- ${note.content} (${new Date(note.timestamp).toLocaleDateString()})`)
      .join('\n');

    const pendingActions = progressData.recentNotes
      .filter(note => note.noteType === 'action' && !note.actionCompleted)
      .map(note => `- ${note.content} ${note.actionDueDate ? `(Due: ${new Date(note.actionDueDate).toLocaleDateString()})` : ''}`)
      .join('\n');

    const learningContext = `
Current Learning: ${progressData.learningJourney.enrolledCourses.join(', ') || 'None'}
Completed Courses: ${progressData.learningJourney.completedCourses.join(', ') || 'None'}
Active Goals: ${progressData.learningJourney.currentGoals.join(', ') || 'None'}
`;

    const upcomingSessionContext = progressData.upcomingSession 
      ? `Upcoming session: ${new Date(progressData.upcomingSession.scheduledAt).toLocaleDateString()} ${progressData.upcomingSession.topic ? `(Topic: ${progressData.upcomingSession.topic})` : ''}`
      : 'No upcoming session scheduled';

    const prompt = `As an AI coaching assistant, analyze the following coaching progress data for ${progressData.coacheeName} and generate a concise pre-session summary for coach ${progressData.coachName}.

RECENT SESSION NOTES:
${recentSessionNotes || 'No recent session notes'}

PENDING ACTION ITEMS:
${pendingActions || 'No pending actions'}

LEARNING CONTEXT:
${learningContext}

UPCOMING SESSION:
${upcomingSessionContext}

Generate a practical pre-session summary with:
1. A brief overview (2-3 sentences)
2. Key points to review (3-5 bullet points)
3. Suggested focus areas (2-4 topics)
4. Action items to review (if any)

Keep it concise and actionable for a busy coach. Focus on real insights from the data provided.`;

    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are a practical AI coaching assistant. Provide concise, actionable insights based on real coaching data. Always focus on what's most relevant for an upcoming coaching session."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: 800,
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content || '';
    
    // Parse the response into structured format
    const lines = content.split('\n').filter(line => line.trim());
    
    // Find different sections
    let summary = '';
    const keyPoints: string[] = [];
    const suggestedFocus: string[] = [];
    const actionItemsReview: string[] = [];
    
    let currentSection = 'summary';
    
    for (const line of lines) {
      const trimmed = line.trim();
      
      if (trimmed.toLowerCase().includes('key points') || trimmed.toLowerCase().includes('key areas')) {
        currentSection = 'keyPoints';
        continue;
      } else if (trimmed.toLowerCase().includes('suggested focus') || trimmed.toLowerCase().includes('focus areas')) {
        currentSection = 'suggestedFocus';
        continue;
      } else if (trimmed.toLowerCase().includes('action items') || trimmed.toLowerCase().includes('actions to review')) {
        currentSection = 'actionItemsReview';
        continue;
      }
      
      if (trimmed.startsWith('•') || trimmed.startsWith('-') || trimmed.startsWith('*')) {
        const cleanedPoint = trimmed.replace(/^[•\-*]\s*/, '');
        if (currentSection === 'keyPoints') {
          keyPoints.push(cleanedPoint);
        } else if (currentSection === 'suggestedFocus') {
          suggestedFocus.push(cleanedPoint);
        } else if (currentSection === 'actionItemsReview') {
          actionItemsReview.push(cleanedPoint);
        }
      } else if (trimmed && currentSection === 'summary') {
        summary += (summary ? ' ' : '') + trimmed;
      }
    }

    return {
      summary: summary || 'Ready for your next session with this coachee.',
      keyPoints,
      suggestedFocus,
      actionItemsReview,
    };

  } catch (error) {
    console.error('Error generating coaching summary:', error);
    
    // Return fallback summary based on actual data
    const pendingActionsCount = progressData.recentNotes.filter(
      note => note.noteType === 'action' && !note.actionCompleted
    ).length;
    
    return {
      summary: `${progressData.coacheeName} has ${progressData.recentNotes.length} recent notes and ${pendingActionsCount} pending actions. ${progressData.upcomingSession ? 'Next session is scheduled.' : 'No upcoming session scheduled.'}`,
      keyPoints: progressData.recentNotes.slice(0, 3).map(note => note.content),
      suggestedFocus: progressData.learningJourney.currentGoals.slice(0, 2),
      actionItemsReview: progressData.recentNotes
        .filter(note => note.noteType === 'action' && !note.actionCompleted)
        .slice(0, 3)
        .map(note => note.content),
    };
  }
}

export async function generateContextualNudges(progressData: any) {
  try {
    console.log('generateContextualNudges called with progressData:', {
      hasRecentNotes: progressData.hasRecentNotes || !!progressData.recentNotes,
      recentNotesLength: progressData.recentNotesLength || progressData.recentNotes?.length || 0,
      hasAssessmentResults: progressData.hasAssessmentResults || !!progressData.assessmentResults,
      assessmentResultsLength: progressData.assessmentResultsLength || progressData.assessmentResults?.length || 0,
      hasFocusAreas: progressData.hasFocusAreas || false,
      focusAreasLength: progressData.focusAreasLength || 0,
      hasLearningJourney: progressData.hasLearningJourney || !!progressData.learningJourney
    });

    const nudges = [];

    // Extract notes data from different input formats
    const recentNotes = progressData.recentNotes || [];
    const assessmentResults = progressData.assessmentResults || [];
    const learningJourney = progressData.learningJourney || { currentGoals: [] };

    // Action-based nudges (existing logic)
    const overdueActions = recentNotes.filter(
      note => note.noteType === 'action' && 
      !note.actionCompleted && 
      note.actionDueDate && 
      new Date(note.actionDueDate) < new Date()
    );

    const upcomingDueActions = recentNotes.filter(
      note => note.noteType === 'action' && 
      !note.actionCompleted && 
      note.actionDueDate && 
      new Date(note.actionDueDate) <= new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    );

    if (overdueActions.length > 0) {
      nudges.push({
        type: 'reminder' as const,
        title: 'Overdue Action Items',
        content: `You have ${overdueActions.length} overdue action item${overdueActions.length > 1 ? 's' : ''}. Consider reviewing deadlines or breaking down complex tasks.`,
        priority: 'high' as const,
        dueInDays: 0,
      });
    }

    if (upcomingDueActions.length > 0) {
      const daysUntilDue = Math.min(...upcomingDueActions.map(action => {
        const dueDate = new Date(action.actionDueDate!);
        const today = new Date();
        return Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      }));

      nudges.push({
        type: 'reminder' as const,
        title: 'Upcoming Deadlines',
        content: `You have ${upcomingDueActions.length} action item${upcomingDueActions.length > 1 ? 's' : ''} due within the next week. Great time to make progress!`,
        priority: 'medium' as const,
        dueInDays: daysUntilDue,
      });
    }

    // Assessment-based nudges (NEW)
    if (progressData.assessmentResults && progressData.assessmentResults.length > 0) {
      const recentAssessment = progressData.assessmentResults[0];
      
      // Create nudges based on development areas from assessments
      if (recentAssessment.developmentAreas && recentAssessment.developmentAreas.length > 0) {
        const topDevelopmentArea = recentAssessment.developmentAreas[0];
        nudges.push({
          type: 'action' as const,
          title: 'Development Focus',
          content: `Your recent assessment highlighted "${topDevelopmentArea}" as a key development area. Consider discussing specific action steps with your coach.`,
          priority: 'high' as const,
          dueInDays: 3,
        });
      }

      // Motivational nudge based on strengths
      if (recentAssessment.strengths && recentAssessment.strengths.length > 0) {
        const topStrength = recentAssessment.strengths[0];
        nudges.push({
          type: 'motivation' as const,
          title: 'Leverage Your Strength',
          content: `Your assessment shows "${topStrength}" as a key strength. Look for opportunities to apply this strength in new challenges this week.`,
          priority: 'medium' as const,
          dueInDays: 7,
        });
      }

      // Assessment completion nudge
      const daysSinceAssessment = Math.floor((new Date().getTime() - new Date(recentAssessment.completedAt).getTime()) / (1000 * 60 * 60 * 24));
      if (daysSinceAssessment > 90) {
        nudges.push({
          type: 'reflection' as const,
          title: 'Assessment Update',
          content: `It's been ${Math.floor(daysSinceAssessment / 30)} months since your last assessment. Consider taking a new assessment to track your progress.`,
          priority: 'low' as const,
        });
      }
    }

    // Focus area nudges (NEW)
    if (progressData.focusAreas && progressData.focusAreas.length > 0) {
      const highPriorityAreas = progressData.focusAreas.filter(area => area.priority === 'high');
      
      if (highPriorityAreas.length > 0) {
        const area = highPriorityAreas[0];
        nudges.push({
          type: 'action' as const,
          title: 'High Priority Focus',
          content: `"${area.title}" is marked as high priority in your development plan. Schedule dedicated time this week to work on this area.`,
          priority: 'high' as const,
          dueInDays: 2,
        });
      }

      // Active focus areas encouragement
      const activeFocusAreas = progressData.focusAreas.filter(area => area.status === 'active');
      if (activeFocusAreas.length >= 3) {
        nudges.push({
          type: 'reflection' as const,
          title: 'Focus Area Review',
          content: `You have ${activeFocusAreas.length} active focus areas. Consider prioritizing 1-2 key areas for maximum impact this month.`,
          priority: 'medium' as const,
        });
      }
    }

    // Learning journey nudges (enhanced)
    if (progressData.learningJourney && progressData.learningJourney.enrolledCourses && progressData.learningJourney.enrolledCourses.length > 0) {
      nudges.push({
        type: 'motivation' as const,
        title: 'Learning Progress',
        content: `You're enrolled in ${progressData.learningJourney.enrolledCourses.length} learning path${progressData.learningJourney.enrolledCourses.length > 1 ? 's' : ''}. Consider dedicating time this week to continue your development journey.`,
        priority: 'low' as const,
      });
    }

    // Session activity nudges (enhanced)
    if (progressData.recentNotes && progressData.recentNotes.length > 0) {
      const lastNoteDate = new Date(Math.max(...progressData.recentNotes.map(note => new Date(note.timestamp).getTime())));
      const daysSinceLastNote = Math.floor((new Date().getTime() - lastNoteDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysSinceLastNote > 14) {
        nudges.push({
          type: 'reflection' as const,
          title: 'Session Follow-up',
          content: `It's been ${daysSinceLastNote} days since your last documented progress. Consider scheduling a follow-up session to maintain momentum.`,
          priority: 'medium' as const,
        });
      }
    }

    // Upcoming session preparation
    if (progressData.upcomingSession) {
      const sessionDate = new Date(progressData.upcomingSession.scheduledAt);
      const daysUntilSession = Math.ceil((sessionDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysUntilSession <= 3 && daysUntilSession > 0) {
        nudges.push({
          type: 'reminder' as const,
          title: 'Session Preparation',
          content: `Your coaching session is in ${daysUntilSession} day${daysUntilSession > 1 ? 's' : ''}. Review your progress and prepare questions or topics to discuss.`,
          priority: 'medium' as const,
          dueInDays: daysUntilSession,
        });
      }
    }

    // Generate nudges based on assessment strengths and development areas
    if (assessmentResults && assessmentResults.length > 0) {
      const latestAssessment = assessmentResults[0];
      
      // Create nudges for development areas (areas that need improvement)
      if (latestAssessment.developmentAreas && latestAssessment.developmentAreas.length > 0) {
        latestAssessment.developmentAreas.slice(0, 2).forEach(area => {
          const lowerArea = area.toLowerCase();
          
          if (lowerArea.includes('decision') || lowerArea.includes('judgment')) {
            nudges.push({
              type: 'action' as const,
              title: 'Strengthen Decision Making',
              content: `Focus on improving "${area}". For your next decision today, use a structured approach: gather facts, consider alternatives, assess risks, and document your reasoning.`,
              priority: 'high' as const,
              dueInDays: 1,
            });
          } else if (lowerArea.includes('communication') || lowerArea.includes('listening')) {
            nudges.push({
              type: 'reflection' as const,
              title: 'Enhance Communication Skills',
              content: `Work on "${area}". After your next meeting, reflect: Did I speak clearly? Did I listen actively? How did others respond to my communication style?`,
              priority: 'high' as const,
            });
          } else if (lowerArea.includes('leadership') || lowerArea.includes('influence')) {
            nudges.push({
              type: 'action' as const,
              title: 'Build Leadership Presence',
              content: `Develop "${area}". Look for one opportunity today to demonstrate leadership - share a vision, guide a discussion, or help resolve a conflict.`,
              priority: 'high' as const,
              dueInDays: 1,
            });
          } else if (lowerArea.includes('delegation') || lowerArea.includes('empowerment')) {
            nudges.push({
              type: 'action' as const,
              title: 'Practice Delegation',
              content: `Improve "${area}". Identify one task you can delegate today. Provide clear instructions, set expectations, and check progress without micromanaging.`,
              priority: 'medium' as const,
              dueInDays: 2,
            });
          } else {
            // Generic development area nudge
            nudges.push({
              type: 'reflection' as const,
              title: `Focus on ${area}`,
              content: `Your assessment highlighted "${area}" as a development opportunity. Reflect on one specific action you can take today to improve in this area.`,
              priority: 'medium' as const,
            });
          }
        });
      }
      
      // Create nudges to leverage strengths
      if (latestAssessment.strengths && latestAssessment.strengths.length > 0 && nudges.length < 3) {
        const topStrength = latestAssessment.strengths[0];
        nudges.push({
          type: 'motivation' as const,
          title: 'Leverage Your Strength',
          content: `Your assessment shows "${topStrength}" as a key strength. How can you use this strength to help tackle today's challenges or support your team?`,
          priority: 'low' as const,
        });
      }
    }
    
    // Supplement with goal-based nudges if we don't have enough from assessments
    if (nudges.length < 2 && learningJourney && learningJourney.currentGoals && learningJourney.currentGoals.length > 0) {
      const activeGoals = learningJourney.currentGoals.slice(0, 2);
      
      activeGoals.forEach(goal => {
        if (nudges.length >= 4) return; // Limit total nudges
        
        if (goal.toLowerCase().includes('decision')) {
          nudges.push({
            type: 'action' as const,
            title: 'Decision Quality Practice',
            content: 'For your next decision today, take 2 minutes to list pros/cons and consider long-term impact. This builds your decision-making muscle.',
            priority: 'medium' as const,
            dueInDays: 1,
          });
        } else if (goal.toLowerCase().includes('communication')) {
          nudges.push({
            type: 'reflection' as const,
            title: 'Communication Effectiveness',
            content: 'After your next team interaction, reflect: Did I communicate clearly? Did I listen actively? How can I improve next time?',
            priority: 'medium' as const,
          });
        }
      });
    }

    // Add complementary daily development nudges only if we have fewer than 3 nudges
    if (nudges.length < 3) {
      const dailyNudges = [
        {
          type: 'reflection' as const,
          title: 'Strengths Leverage',
          content: 'Identify one strength you used effectively today. How can you apply this strength to a current challenge?',
          priority: 'low' as const,
        },
        {
          type: 'motivation' as const,
          title: 'Growth Mindset',
          content: 'When facing today\'s challenges, ask yourself: "What can I learn from this?" Transform obstacles into learning opportunities.',
          priority: 'low' as const,
        },
        {
          type: 'action' as const,
          title: 'Feedback Seeking',
          content: 'Ask for specific feedback from a colleague on one aspect of your recent work. Growth requires input from others.',
          priority: 'medium' as const,
          dueInDays: 2,
        }
      ];

      const additionalNudges = dailyNudges.slice(0, Math.min(2, 5 - nudges.length));
      nudges.push(...additionalNudges);
    }

    // Sort nudges by priority (high -> medium -> low) and return top 5
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    const sortedNudges = nudges
      .sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority])
      .slice(0, 5);
    
    console.log(`Generated ${sortedNudges.length} nudges:`, sortedNudges.map(n => ({type: n.type, title: n.title})));
    return sortedNudges;

  } catch (error) {
    console.error('Error generating contextual nudges:', error);
    return [];
  }
}

export async function generateLearnerSummary(progressData: LearnerProgressData) {
  try {
    // Prepare context for AI analysis of learner's comprehensive data
    const recentSessionNotes = progressData.recentNotes
      .filter(note => note.noteType === 'note')
      .slice(0, 5)
      .map(note => `- ${note.content} (${new Date(note.timestamp).toLocaleDateString()})`)
      .join('\n');

    const pendingActions = progressData.recentNotes
      .filter(note => note.noteType === 'action_item' && !note.actionCompleted)
      .map(note => `- ${note.content} ${note.actionDueDate ? `(Due: ${new Date(note.actionDueDate).toLocaleDateString()})` : ''}`)
      .join('\n');

    const recentAssessments = progressData.assessmentResults
      .slice(0, 3)
      .map(assessment => `- ${assessment.assessmentTitle}: ${assessment.score ? `Score: ${assessment.score}%` : 'Completed'} (${new Date(assessment.completedAt).toLocaleDateString()})`)
      .join('\n');

    const currentPlans = progressData.developmentPlans
      .slice(0, 3)
      .map(plan => `- ${plan.title}: ${plan.progress}% complete (Focus: ${plan.focusAreas.join(', ')})`)
      .join('\n');

    const learningContext = `
Current Learning: ${progressData.learningJourney.enrolledCourses.join(', ') || 'None'}
Completed Courses: ${progressData.learningJourney.completedCourses.join(', ') || 'None'}
Active Goals: ${progressData.learningJourney.currentGoals.join(', ') || 'None'}
`;

    const upcomingSessionContext = progressData.upcomingSession 
      ? `Upcoming session: ${new Date(progressData.upcomingSession.scheduledAt).toLocaleDateString()} ${progressData.upcomingSession.topic ? `(Topic: ${progressData.upcomingSession.topic})` : ''}`
      : 'No upcoming session scheduled';

    const prompt = `As an AI coaching assistant, analyze the following comprehensive development data for ${progressData.learnerName} and generate personalized insights for their growth journey.

RECENT SESSION NOTES:
${recentSessionNotes || 'No recent session notes'}

PENDING ACTION ITEMS:
${pendingActions || 'No pending actions'}

RECENT ASSESSMENT RESULTS:
${recentAssessments || 'No recent assessments'}

DEVELOPMENT PLANS:
${currentPlans || 'No active development plans'}

LEARNING CONTEXT:
${learningContext}

UPCOMING SESSION:
${upcomingSessionContext}

Generate a personalized development summary with:
1. A brief overview of their progress (2-3 sentences)
2. Key achievements to remember (3-5 bullet points)
3. Recommended focus areas for growth (2-4 topics)
4. Action items to prioritize (if any)

Keep the tone encouraging and actionable, focusing on their development journey.`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 800,
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content || '';
    
    // Parse the structured response
    const lines = content.split('\n').map(line => line.trim()).filter(Boolean);
    
    let summary = '';
    let keyPoints: string[] = [];
    let suggestedFocus: string[] = [];
    let actionItemsReview: string[] = [];
    let currentSection = 'summary';

    for (const line of lines) {
      const trimmed = line.trim();
      
      // Detect section headers
      if (trimmed.toLowerCase().includes('overview') || trimmed.toLowerCase().includes('summary')) {
        currentSection = 'summary';
        continue;
      } else if (trimmed.toLowerCase().includes('achievement') || trimmed.toLowerCase().includes('key') || trimmed.toLowerCase().includes('remember')) {
        currentSection = 'keyPoints';
        continue;
      } else if (trimmed.toLowerCase().includes('focus') || trimmed.toLowerCase().includes('recommend')) {
        currentSection = 'suggestedFocus';
        continue;
      } else if (trimmed.toLowerCase().includes('action') || trimmed.toLowerCase().includes('prioritiz')) {
        currentSection = 'actionItemsReview';
        continue;
      }
      
      // Extract bullet points
      if (trimmed.startsWith('•') || trimmed.startsWith('-') || trimmed.match(/^\d+\./)) {
        const cleanedPoint = trimmed.replace(/^[•\-\d\.]\s*/, '').trim();
        if (currentSection === 'keyPoints') {
          keyPoints.push(cleanedPoint);
        } else if (currentSection === 'suggestedFocus') {
          suggestedFocus.push(cleanedPoint);
        } else if (currentSection === 'actionItemsReview') {
          actionItemsReview.push(cleanedPoint);
        }
      } else if (trimmed && currentSection === 'summary') {
        summary += (summary ? ' ' : '') + trimmed;
      }
    }

    return {
      summary: summary || `${progressData.learnerName} is making steady progress on their development journey.`,
      keyPoints,
      suggestedFocus,
      actionItemsReview,
    };

  } catch (error) {
    console.error('Error generating learner summary:', error);
    
    // Return fallback summary based on actual data
    const pendingActionsCount = progressData.recentNotes.filter(
      note => note.noteType === 'action_item' && !note.actionCompleted
    ).length;
    
    return {
      summary: `${progressData.learnerName} has ${progressData.recentNotes.length} recent notes, ${pendingActionsCount} pending actions, and ${progressData.assessmentResults.length} assessment results. ${progressData.upcomingSession ? 'Next session is scheduled.' : 'Continue your development journey!'}`,
      keyPoints: progressData.recentNotes.slice(0, 3).map(note => note.content),
      suggestedFocus: progressData.learningJourney.currentGoals.slice(0, 2),
      actionItemsReview: progressData.recentNotes
        .filter(note => note.noteType === 'action_item' && !note.actionCompleted)
        .slice(0, 3)
        .map(note => note.content),
    };
  }
}

export async function generateLearnerNudges(progressData: LearnerProgressData) {
  try {
    const overdueActions = progressData.recentNotes.filter(
      note => note.noteType === 'action_item' && 
      !note.actionCompleted && 
      note.actionDueDate && 
      new Date(note.actionDueDate) < new Date()
    );

    const upcomingDueActions = progressData.recentNotes.filter(
      note => note.noteType === 'action_item' && 
      !note.actionCompleted && 
      note.actionDueDate && 
      new Date(note.actionDueDate) <= new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    );

    const nudges = [];

    // Generate nudges based on real learner data
    if (overdueActions.length > 0) {
      nudges.push({
        type: 'reminder' as const,
        title: 'Action Items Need Attention',
        content: `You have ${overdueActions.length} overdue action item${overdueActions.length > 1 ? 's' : ''}. Consider reviewing your goals or breaking tasks into smaller steps.`,
        priority: 'high' as const,
        dueInDays: 0,
      });
    }

    if (upcomingDueActions.length > 0) {
      const daysUntilDue = Math.min(...upcomingDueActions.map(action => {
        const dueDate = new Date(action.actionDueDate!);
        const today = new Date();
        return Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      }));

      nudges.push({
        type: 'reminder' as const,
        title: 'Upcoming Goals',
        content: `You have ${upcomingDueActions.length} goal${upcomingDueActions.length > 1 ? 's' : ''} due within the next week. Great opportunity to make progress!`,
        priority: 'medium' as const,
        dueInDays: daysUntilDue,
      });
    }

    if (progressData.assessmentResults.length > 0) {
      const recentAssessment = progressData.assessmentResults[0];
      const daysSinceAssessment = Math.floor((new Date().getTime() - new Date(recentAssessment.completedAt).getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysSinceAssessment > 30) {
        nudges.push({
          type: 'reflection' as const,
          title: 'Assessment Follow-up',
          content: `It's been ${daysSinceAssessment} days since your last assessment. Consider taking a skills assessment to track your progress.`,
          priority: 'low' as const,
        });
      }
    }

    if (progressData.learningJourney.enrolledCourses.length > 0) {
      nudges.push({
        type: 'motivation' as const,
        title: 'Learning Journey',
        content: `You're enrolled in ${progressData.learningJourney.enrolledCourses.length} learning path${progressData.learningJourney.enrolledCourses.length > 1 ? 's' : ''}. Dedicate some time this week to continue your growth!`,
        priority: 'low' as const,
      });
    }

    if (progressData.developmentPlans.length > 0) {
      const averageProgress = progressData.developmentPlans.reduce((sum, plan) => sum + plan.progress, 0) / progressData.developmentPlans.length;
      
      if (averageProgress < 50) {
        nudges.push({
          type: 'motivation' as const,
          title: 'Development Progress',
          content: `Your development plans are ${Math.round(averageProgress)}% complete on average. Every small step counts toward your goals!`,
          priority: 'medium' as const,
        });
      }
    }

    return nudges;

  } catch (error) {
    console.error('Error generating learner nudges:', error);
    return [];
  }
}