import express, { Router, Request, Response } from 'express';
import { db } from '../db';
import { coachingSessions, meetingTranscripts } from '@shared/schema';
import { eq, desc, and, sql } from 'drizzle-orm';
import { requireAuth } from '../middleware/auth';
import { 
  getMeetingTranscripts, 
  getTranscriptContent, 
  formatTranscriptAsNotes, 
  checkTranscriptAvailability 
} from '../utils/teams-transcript';
import { 
  formatJitsiTranscript,
  validateJitsiTranscript
} from '../utils/jitsi-transcript';
import { 
  summarizeTranscript, 
  extractActionItems 
} from '../utils/transcript-ai';

export const transcriptRouter = Router();

// Check for transcript availability
transcriptRouter.get('/check/:sessionId', requireAuth, async (req: Request, res: Response) => {
  try {
    const sessionId = parseInt(req.params.sessionId);
    if (isNaN(sessionId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid session ID'
      });
    }

    // Get the coaching session to find the Teams meeting ID
    const sessionResults = await db.select()
      .from(coachingSessions)
      .where(eq(coachingSessions.id, sessionId))
      .limit(1);

    if (!sessionResults || sessionResults.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Coaching session not found'
      });
    }

    const session = sessionResults[0];
    
    // If there's no Teams meeting ID, can't check for transcript
    if (!session.meetingId || session.meetingType !== 'teams') {
      return res.status(400).json({
        success: false,
        message: 'Not a Teams meeting or missing meeting ID'
      });
    }

    // Check if transcript feature is enabled for this session
    if (!session.teamsTranscriptEnabled) {
      return res.json({
        success: true,
        hasTranscript: false,
        message: 'Transcript feature is disabled for this session'
      });
    }

    // Check if we already know there's a transcript
    if (session.hasTranscript) {
      // Look up the transcript in our database
      const transcriptResults = await db.select()
        .from(meetingTranscripts)
        .where(eq(meetingTranscripts.sessionId, sessionId))
        .limit(1);

      if (transcriptResults && transcriptResults.length > 0) {
        return res.json({
          success: true,
          hasTranscript: true,
          transcriptId: transcriptResults[0].id,
          message: 'Transcript is available'
        });
      }
    }

    // If we're here, either hasTranscript is false or we don't have the transcript saved yet
    // so check with the Microsoft Graph API
    const isAvailable = await checkTranscriptAvailability(session.meetingId);
    
    // Update the session with the check result
    await db.update(coachingSessions)
      .set({ 
        hasTranscript: isAvailable,
        lastTranscriptCheck: new Date()
      })
      .where(eq(coachingSessions.id, sessionId));

    return res.json({
      success: true,
      hasTranscript: isAvailable,
      message: isAvailable 
        ? 'Transcript is available from Microsoft Teams' 
        : 'No transcript available yet'
    });
  } catch (error) {
    console.error('Error checking transcript availability:', error);
    
    // Check if it's an authentication or permission error
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    // Check for auth errors
    const isAuthError = errorMessage.includes('Authentication') || 
                        errorMessage.includes('client secret') || 
                        errorMessage.includes('credential') ||
                        errorMessage.includes('Azure AD');
    
    // Check for permission errors
    const isPermissionError = errorMessage.includes('permission') || 
                             errorMessage.includes('Forbidden') ||
                             errorMessage.includes('OnlineMeetingTranscript');
    
    let statusCode = 500;
    let message = 'Failed to check transcript availability';
    
    if (isAuthError) {
      statusCode = 401;
      message = 'Authentication failed with Microsoft Teams: Invalid Azure credentials';
    } else if (isPermissionError) {
      statusCode = 403;
      message = 'Missing required permissions for Microsoft Teams transcript access. Your app needs "OnlineMeetingTranscript.Read.All" or "OnlineMeetingTranscript.Read.Chat" permissions.';
    }
    
    return res.status(statusCode).json({
      success: false,
      message,
      isAuthError,
      isPermissionError,
      error: errorMessage
    });
  }
});

// Fetch and process transcript
transcriptRouter.post('/fetch/:sessionId', requireAuth, async (req: Request, res: Response) => {
  try {
    const sessionId = parseInt(req.params.sessionId);
    if (isNaN(sessionId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid session ID'
      });
    }

    // Get the coaching session to find the Teams meeting ID
    const sessionResults = await db.select()
      .from(coachingSessions)
      .where(eq(coachingSessions.id, sessionId))
      .limit(1);

    if (!sessionResults || sessionResults.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Coaching session not found'
      });
    }

    const session = sessionResults[0];
    
    // If there's no Teams meeting ID, can't fetch transcript
    if (!session.meetingId || session.meetingType !== 'teams') {
      return res.status(400).json({
        success: false,
        message: 'Not a Teams meeting or missing meeting ID'
      });
    }

    // Check if transcript feature is enabled for this session
    if (!session.teamsTranscriptEnabled) {
      return res.status(400).json({
        success: false,
        message: 'Transcript feature is disabled for this session'
      });
    }

    // Get all transcripts for the meeting
    const transcripts = await getMeetingTranscripts(session.meetingId);
    
    if (!transcripts || !transcripts.value || transcripts.value.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No transcripts found for this meeting'
      });
    }

    // Get the most recent transcript
    const transcript = transcripts.value[0];
    const transcriptId = transcript.id;

    // Get the transcript content
    const transcriptContent = await getTranscriptContent(transcriptId, session.meetingId);
    
    // Format the transcript into readable notes
    const formattedTranscript = formatTranscriptAsNotes(transcriptContent);
    
    // Use AI to summarize the transcript
    const summary = await summarizeTranscript(formattedTranscript);
    
    // Extract action items
    const actionItems = await extractActionItems(formattedTranscript);

    // Store the transcript in our database
    const [savedTranscript] = await db.insert(meetingTranscripts).values({
      sessionId,
      teamsTranscriptId: transcriptId,
      rawTranscript: JSON.stringify(transcriptContent),
      formattedTranscript,
      summary,
      actionItems: actionItems,
      recordedAt: new Date(transcript.createdDateTime || Date.now()),
      processedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date()
    }).returning();

    // Update the session to mark that it has a transcript
    await db.update(coachingSessions)
      .set({ hasTranscript: true })
      .where(eq(coachingSessions.id, sessionId));

    return res.json({
      success: true,
      data: {
        id: savedTranscript.id,
        formattedTranscript: savedTranscript.formattedTranscript,
        summary: savedTranscript.summary,
        actionItems: savedTranscript.actionItems,
        recordedAt: savedTranscript.recordedAt
      }
    });
  } catch (error) {
    console.error('Error fetching and processing transcript:', error);
    
    // Check if it's an authentication or permission error
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    // Check for auth errors
    const isAuthError = errorMessage.includes('Authentication') || 
                        errorMessage.includes('client secret') || 
                        errorMessage.includes('credential') ||
                        errorMessage.includes('Azure AD');
    
    // Check for permission errors
    const isPermissionError = errorMessage.includes('permission') || 
                             errorMessage.includes('Forbidden') ||
                             errorMessage.includes('OnlineMeetingTranscript');
    
    let statusCode = 500;
    let message = 'Failed to fetch and process transcript';
    
    if (isAuthError) {
      statusCode = 401;
      message = 'Authentication failed with Microsoft Teams: Invalid Azure credentials';
    } else if (isPermissionError) {
      statusCode = 403;
      message = 'Missing required permissions for Microsoft Teams transcript access. Your app needs "OnlineMeetingTranscript.Read.All" or "OnlineMeetingTranscript.Read.Chat" permissions.';
    }
    
    return res.status(statusCode).json({
      success: false,
      message,
      isAuthError,
      isPermissionError,
      error: errorMessage
    });
  }
});

// Get transcript for a session
transcriptRouter.get('/:sessionId', requireAuth, async (req: Request, res: Response) => {
  try {
    const sessionId = parseInt(req.params.sessionId);
    if (isNaN(sessionId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid session ID'
      });
    }

    // Check if session exists and user has access
    const sessionResults = await db.select()
      .from(coachingSessions)
      .where(eq(coachingSessions.id, sessionId))
      .limit(1);

    if (!sessionResults || sessionResults.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Coaching session not found'
      });
    }

    const session = sessionResults[0];
    
    // Security check - only participants and admins can access the transcript
    const userId = req.user?.id;
    const isAdmin = req.user?.isAdmin || false;
    
    if (!isAdmin && session.userId !== userId && session.coachId !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this transcript'
      });
    }

    // Look up the transcript
    const transcriptResults = await db.select()
      .from(meetingTranscripts)
      .where(eq(meetingTranscripts.sessionId, sessionId))
      .orderBy(desc(meetingTranscripts.createdAt))
      .limit(1);

    if (!transcriptResults || transcriptResults.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No transcript found for this session'
      });
    }

    const transcript = transcriptResults[0];

    return res.json({
      success: true,
      data: {
        id: transcript.id,
        formattedTranscript: transcript.formattedTranscript,
        summary: transcript.summary,
        actionItems: transcript.actionItems,
        keyPoints: transcript.keyPoints,
        recordedAt: transcript.recordedAt,
        processedAt: transcript.processedAt
      }
    });
  } catch (error) {
    console.error('Error retrieving transcript:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve transcript',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});