/**
 * AI-powered Calendar Agent
 * Reads calendar events and generates intelligent preparation nudges
 */
import OpenAI from 'openai';
import { db } from '../db';
import { nudges, users, coachingSessions, developmentPlans } from '@shared/schema';
import { eq, and, gte, lte } from 'drizzle-orm';
// import { NudgeService } from './nudge-service';

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  startTime: Date;
  endTime: Date;
  location?: string;
  attendees: Array<{
    name: string;
    email: string;
    role?: string;
  }>;
  organizer: {
    name: string;
    email: string;
  };
  meetingType?: 'coaching' | 'training' | 'assessment' | 'team' | 'one-on-one' | 'other';
}

export interface PreprationSuggestion {
  skillAreas: string[];
  preparationTasks: string[];
  keyTopics: string[];
  questions: string[];
  resources: string[];
  estimatedPrepTime: number; // minutes
}

export class CalendarAIAgent {
  private static instance: CalendarAIAgent;
  // private nudgeService: NudgeService;

  public static getInstance(): CalendarAIAgent {
    if (!CalendarAIAgent.instance) {
      CalendarAIAgent.instance = new CalendarAIAgent();
    }
    return CalendarAIAgent.instance;
  }

  private constructor() {
    // this.nudgeService = NudgeService.getInstance();
  }

  /**
   * Analyze a calendar event and generate preparation suggestions
   */
  async analyzeCalendarEvent(event: CalendarEvent): Promise<PreprationSuggestion> {
    try {
      console.log(`[Calendar AI] Analyzing event: ${event.title}`);

      const prompt = this.buildAnalysisPrompt(event);
      
      const completion = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: `You are an expert meeting preparation assistant for a corporate learning platform. 
            You analyze calendar events and provide actionable preparation guidance to help participants succeed.
            Focus on skill development, key discussion points, and practical preparation steps.
            Return your response as valid JSON only.`
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1000
      });

      const response = completion.choices[0]?.message?.content;
      if (!response) {
        throw new Error('No response from OpenAI');
      }

      // Parse the JSON response
      const suggestions: PreprationSuggestion = JSON.parse(response);
      
      console.log(`[Calendar AI] Generated ${suggestions.preparationTasks.length} preparation tasks for ${event.title}`);
      return suggestions;

    } catch (error) {
      console.error('[Calendar AI] Error analyzing calendar event:', error);
      
      // Return fallback suggestions
      return this.generateFallbackSuggestions(event);
    }
  }

  /**
   * Process upcoming calendar events and generate preparation nudges
   */
  async processUpcomingEvents(userId: number, hours: number = 24): Promise<void> {
    try {
      console.log(`[Calendar AI] Processing upcoming events for user ${userId} (next ${hours} hours)`);

      // Get user's coaching sessions in the next specified hours
      const now = new Date();
      const futureTime = new Date(now.getTime() + (hours * 60 * 60 * 1000));

      const upcomingSessions = await db
        .select({
          session: coachingSessions,
          learner: users,
        })
        .from(coachingSessions)
        .innerJoin(users, eq(users.id, coachingSessions.userId))
        .where(
          and(
            eq(coachingSessions.userId, userId),
            gte(coachingSessions.scheduledAt, now),
            lte(coachingSessions.scheduledAt, futureTime),
            eq(coachingSessions.status, 'scheduled')
          )
        );

      console.log(`[Calendar AI] Found ${upcomingSessions.length} upcoming sessions`);

      for (const { session, learner } of upcomingSessions) {
        await this.generateSessionPreparationNudge(session, learner);
      }

    } catch (error) {
      console.error('[Calendar AI] Error processing upcoming events:', error);
    }
  }

  /**
   * Generate a preparation nudge for a specific coaching session
   */
  // async generateSessionPreparationNudge(session: any, learner: any): Promise<void> {
  //   try {
  //     // Create a calendar event object from the coaching session
  //     const calendarEvent: CalendarEvent = {
  //       id: session.id.toString(),
  //       title: session.title || `Coaching Session with ${session.coachName || 'Coach'}`,
  //       description: session.description || session.objectives || '',
  //       startTime: new Date(session.scheduledAt),
  //       endTime: new Date(new Date(session.scheduledAt).getTime() + (session.duration || 60) * 60 * 1000),
  //       location: session.meetingUrl || 'Online',
  //       attendees: [
  //         {
  //           name: learner.displayName || learner.username,
  //           email: learner.email,
  //           role: 'learner'
  //         }
  //       ],
  //       organizer: {
  //         name: session.coachName || 'Coach',
  //         email: session.coachEmail || 'coach@a3cend.com'
  //       },
  //       meetingType: 'coaching'
  //     };

  //     // Analyze the event and get preparation suggestions
  //     const suggestions = await this.analyzeCalendarEvent(calendarEvent);

  //     // Generate personalized preparation message
  //     const preparationMessage = await this.generatePreparationMessage(calendarEvent, suggestions, learner);

  //     // Schedule the preparation nudge 2 hours before the meeting
  //     const nudgeTime = new Date(session.scheduledAt.getTime() - (2 * 60 * 60 * 1000));

  //     // Only schedule if the nudge time is in the future
  //     if (nudgeTime > new Date()) {
  //       // Determine the calendar provider from the session ID
  //       const isGoogleEvent = session.id && session.id.toString().includes('google');
  //       const isMicrosoftEvent = session.id && session.id.toString().includes('microsoft');
        
  //       let triggerEventId;
  //       if (isGoogleEvent) {
  //         triggerEventId = `coaching_session_google_${session.id}`;
  //       } else if (isMicrosoftEvent) {
  //         triggerEventId = `coaching_session_microsoft_${session.id}`;
  //       } else {
  //         // For calendar events, try to detect from the title or default to microsoft if from calendar integration
  //         triggerEventId = `coaching_session_microsoft_${session.id}`;
  //       }

  //       await this.nudgeService.scheduleNudge({
  //         userId: learner.id,
  //         nudgeType: 'pre_meeting',
  //         message: preparationMessage,
  //         skillArea: suggestions.skillAreas[0] || 'general',
  //         scheduledFor: nudgeTime,
  //         triggerEvent: triggerEventId,
  //         channelType: 'both'
  //       });

  //       console.log(`[Calendar AI] Scheduled preparation nudge for session ${session.id} at ${nudgeTime}`);
  //     }

  //   } catch (error) {
  //     console.error('[Calendar AI] Error generating session preparation nudge:', error);
  //   }
  // }

  /**
   * Generate a personalized preparation message based on AI analysis
   */
  private async generatePreparationMessage(
    event: CalendarEvent, 
    suggestions: PreprationSuggestion, 
    learner: any
  ): Promise<string> {
    try {
      const prompt = `Create a personalized preparation message for a coaching session.

Event: ${event.title}
Learner: ${learner.displayName || learner.username}
Key Skill Areas: ${suggestions.skillAreas.join(', ')}
Preparation Tasks: ${suggestions.preparationTasks.join(', ')}
Key Topics: ${suggestions.keyTopics.join(', ')}

Create a motivating, actionable preparation message (max 200 words) that:
1. Mentions the specific session
2. Lists 2-3 key preparation items
3. Encourages reflection
4. Is personalized and supportive

Write in a friendly, professional tone.`;

      const completion = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are a supportive learning coach writing preparation messages. Be encouraging and specific.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.8,
        max_tokens: 300
      });

      return completion.choices[0]?.message?.content || this.generateDefaultPreparationMessage(event, suggestions);

    } catch (error) {
      console.error('[Calendar AI] Error generating preparation message:', error);
      return this.generateDefaultPreparationMessage(event, suggestions);
    }
  }

  /**
   * Build the analysis prompt for OpenAI
   */
  private buildAnalysisPrompt(event: CalendarEvent): string {
    return `Analyze this calendar event and provide preparation guidance:

EVENT DETAILS:
Title: ${event.title}
Description: ${event.description || 'No description provided'}
Duration: ${Math.round((event.endTime.getTime() - event.startTime.getTime()) / (1000 * 60))} minutes
Meeting Type: ${event.meetingType || 'Unknown'}
Attendees: ${event.attendees.length} people

Based on this information, provide a JSON response with:
{
  "skillAreas": ["list of 2-3 relevant skill areas"],
  "preparationTasks": ["list of 3-5 specific preparation tasks"],
  "keyTopics": ["list of 3-4 likely discussion topics"],
  "questions": ["list of 2-3 thoughtful questions to prepare"],
  "resources": ["list of 1-2 helpful resource types"],
  "estimatedPrepTime": number_of_minutes_needed
}

Focus on actionable, specific guidance that will help the participant be prepared and engaged.`;
  }

  /**
   * Generate fallback suggestions when AI analysis fails
   */
  private generateFallbackSuggestions(event: CalendarEvent): PreprationSuggestion {
    const isCoaching = event.meetingType === 'coaching' || 
                     event.title.toLowerCase().includes('coaching') ||
                     event.title.toLowerCase().includes('session');

    if (isCoaching) {
      return {
        skillAreas: ['Communication', 'Self-Reflection', 'Goal Setting'],
        preparationTasks: [
          'Review your current goals and progress',
          'Prepare questions about challenges you\'re facing',
          'Reflect on recent successes and learnings'
        ],
        keyTopics: ['Goal Progress', 'Skill Development', 'Action Planning'],
        questions: [
          'What challenges am I currently facing?',
          'What skills do I want to develop further?'
        ],
        resources: ['Development plan', 'Previous session notes'],
        estimatedPrepTime: 15
      };
    }

    return {
      skillAreas: ['Communication', 'Preparation'],
      preparationTasks: [
        'Review the meeting agenda',
        'Prepare relevant questions',
        'Gather necessary materials'
      ],
      keyTopics: ['Meeting objectives', 'Key decisions'],
      questions: [
        'What are the main objectives?',
        'What input is expected from me?'
      ],
      resources: ['Meeting agenda', 'Background materials'],
      estimatedPrepTime: 10
    };
  }

  /**
   * Generate a default preparation message when AI generation fails
   */
  private generateDefaultPreparationMessage(event: CalendarEvent, suggestions: PreprationSuggestion): string {
    return `Hi! Your ${event.title} is coming up soon. 

To make the most of this session, please:
• ${suggestions.preparationTasks[0] || 'Review your goals and progress'}
• ${suggestions.preparationTasks[1] || 'Prepare thoughtful questions'}
• ${suggestions.preparationTasks[2] || 'Reflect on recent experiences'}

This preparation should take about ${suggestions.estimatedPrepTime} minutes. You've got this! 🌟`;
  }

  /**
   * Extract meeting insights from calendar event description
   */
  async extractMeetingInsights(event: CalendarEvent): Promise<{
    meetingType: string;
    keySkills: string[];
    preparationLevel: 'light' | 'moderate' | 'intensive';
  }> {
    try {
      const prompt = `Analyze this meeting and classify it:

Title: ${event.title}
Description: ${event.description || 'No description'}
Duration: ${Math.round((event.endTime.getTime() - event.startTime.getTime()) / (1000 * 60))} minutes

Return JSON with:
{
  "meetingType": "one of: coaching, training, assessment, team-meeting, presentation, workshop, other",
  "keySkills": ["2-3 most relevant skills"],
  "preparationLevel": "light/moderate/intensive based on complexity"
}`;

      const completion = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are a meeting classifier. Return only valid JSON.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 200
      });

      const response = completion.choices[0]?.message?.content;
      if (response) {
        return JSON.parse(response);
      }

    } catch (error) {
      console.error('[Calendar AI] Error extracting meeting insights:', error);
    }

    // Fallback
    return {
      meetingType: 'other',
      keySkills: ['Communication'],
      preparationLevel: 'light'
    };
  }
}

export default CalendarAIAgent;