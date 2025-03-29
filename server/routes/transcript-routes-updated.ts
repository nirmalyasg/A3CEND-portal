import { Request, Response } from 'express';
import { sql } from 'drizzle-orm';
import { db } from '../db';
import { 
  coachingSessions, 
  meetingTranscripts, 
  users,
  coaches 
} from '../../shared/schema';
import { 
  parseJitsiTranscript, 
  formatJitsiTranscript, 
  generateSimpleSummary, 
  extractActionItems 
} from '../utils/jitsi-transcript';
import { 
  summarizeTranscript, 
  extractActionItems as extractActionItemsAI,
  analyzeTranscript 
} from '../utils/transcript-ai';
import { 
  transcribeAudioFile, 
  transcribeAudioFromUrl, 
  formatWhisperTranscript as formatWhisperOutput 
} from '../utils/whisper-transcription';

/**
 * Check if a transcript exists for a given session ID
 */
export async function checkTranscriptExists(req: Request, res: Response) {
  try {
    const { sessionId } = req.params;
    
    if (!sessionId || isNaN(parseInt(sessionId))) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid session ID' 
      });
    }

    // Check for any transcript records associated with this session
    const existingTranscripts = await db
      .select({ id: meetingTranscripts.id })
      .from(meetingTranscripts)
      .where(sql`${meetingTranscripts.sessionId} = ${parseInt(sessionId)}`)
      .limit(1);

    const hasTranscript = existingTranscripts.length > 0;

    // If there's a transcript, update the coaching session to reflect that
    if (hasTranscript) {
      await db
        .update(coachingSessions)
        .set({ hasTranscript: true })
        .where(sql`${coachingSessions.id} = ${parseInt(sessionId)}`);
    }

    return res.json({ 
      success: true, 
      hasTranscript 
    });
  } catch (error) {
    console.error('Error checking transcript existence:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Failed to check transcript existence' 
    });
  }
}

/**
 * Save a transcript from Web Speech API
 */
export async function saveWebSpeechTranscript(req: Request, res: Response) {
  try {
    const { sessionId } = req.params;
    const { transcriptText, timestamp } = req.body;
    
    if (!sessionId || isNaN(parseInt(sessionId))) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid session ID' 
      });
    }

    if (!transcriptText) {
      return res.status(400).json({
        success: false,
        error: 'Transcript text is required'
      });
    }

    // Check if the coaching session exists
    const sessionQuery = await db
      .select()
      .from(coachingSessions)
      .where(sql`${coachingSessions.id} = ${parseInt(sessionId)}`);

    if (sessionQuery.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Coaching session not found'
      });
    }

    const session = sessionQuery[0];

    // Get the existing transcript or create a new one
    const existingTranscripts = await db
      .select()
      .from(meetingTranscripts)
      .where(sql`${meetingTranscripts.sessionId} = ${parseInt(sessionId)}`)
      .limit(1);

    if (existingTranscripts.length > 0) {
      // Update the existing transcript
      const existingTranscript = existingTranscripts[0];
      const updatedContent = existingTranscript.formattedTranscript ? 
        `${existingTranscript.formattedTranscript}\n${transcriptText}` : 
        transcriptText;

      await db
        .update(meetingTranscripts)
        .set({ 
          formattedTranscript: updatedContent,
          rawTranscript: JSON.stringify({
            type: "web_speech",
            text: updatedContent,
            timestamp: new Date().toISOString()
          }),
          updatedAt: new Date(),
          transcriptSource: "web_speech" // Use proper field name
        })
        .where(sql`${meetingTranscripts.id} = ${existingTranscript.id}`);

      // Update the session to indicate it has a transcript
      await db
        .update(coachingSessions)
        .set({ hasTranscript: true })
        .where(sql`${coachingSessions.id} = ${parseInt(sessionId)}`);

      return res.json({
        success: true,
        message: 'Transcript updated successfully'
      });
    } else {
      // Create a new transcript
      await db
        .insert(meetingTranscripts)
        .values({
          sessionId: parseInt(sessionId),
          formattedTranscript: transcriptText,
          rawTranscript: JSON.stringify({
            type: "web_speech",
            text: transcriptText,
            timestamp: new Date().toISOString()
          }),
          createdAt: new Date(),
          updatedAt: new Date(),
          transcriptSource: "web_speech", // Use the correct field name
          recordedAt: new Date()
        });

      // Update the session to indicate it has a transcript
      await db
        .update(coachingSessions)
        .set({ hasTranscript: true })
        .where(sql`${coachingSessions.id} = ${parseInt(sessionId)}`);

      return res.json({
        success: true,
        message: 'Transcript created successfully'
      });
    }
  } catch (error) {
    console.error('Error saving web speech transcript:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to save transcript'
    });
  }
}

/**
 * Get transcript for a coaching session
 */
export async function getTranscript(req: Request, res: Response) {
  try {
    const { sessionId } = req.params;
    
    if (!sessionId || isNaN(parseInt(sessionId))) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid session ID' 
      });
    }

    // Get the transcript
    const transcriptData = await db
      .select()
      .from(meetingTranscripts)
      .where(sql`${meetingTranscripts.sessionId} = ${parseInt(sessionId)}`)
      .limit(1);

    if (transcriptData.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Transcript not found'
      });
    }

    const transcript = transcriptData[0];

    // Get coaching session info
    const sessionData = await db
      .select()
      .from(coachingSessions)
      .where(sql`${coachingSessions.id} = ${parseInt(sessionId)}`)
      .limit(1);

    if (sessionData.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Session not found'
      });
    }

    const session = sessionData[0];

    // Format the transcript based on its source
    let formattedText = transcript.formattedTranscript || '';
    let summary = transcript.summary || null;
    let actionItems = transcript.actionItems || [];
    let keyPoints = transcript.keyPoints || [];
    let decisions = [];

    // If the rawTranscript contains JSON with additional formatting, process it
    if (transcript.rawTranscript) {
      try {
        const rawData = JSON.parse(transcript.rawTranscript);
        
        // Handle different transcript sources
        if (transcript.transcriptSource === 'teams') {
          // Format Teams transcripts
          formattedText = formatTeamsTranscript(rawData);
        } else if (transcript.transcriptSource === 'web_speech') {
          // Format Web Speech API transcripts
          formattedText = formatWebSpeechTranscript(rawData);
        } else if (transcript.transcriptSource === 'whisper') {
          // Format Whisper transcripts
          formattedText = formatWhisperTranscript(rawData);
        } else if (transcript.transcriptSource === 'jitsi') {
          // Format Jitsi transcripts
          formattedText = formatJitsiRawTranscript(rawData);
        }

        // Extract summary and action items if they exist
        if (rawData.summary) {
          summary = rawData.summary;
        }

        if (rawData.actionItems) {
          actionItems = rawData.actionItems;
        }
        
        if (rawData.keyPoints) {
          keyPoints = rawData.keyPoints;
        }
        
        if (rawData.decisions) {
          decisions = rawData.decisions;
        }
      } catch (error) {
        console.error('Error parsing raw transcript content:', error);
        // Fall back to the plain content
      }
    }

    return res.json({
      success: true,
      data: {
        transcriptId: transcript.id,
        sessionId: transcript.sessionId,
        formattedTranscript: formattedText,
        summary,
        actionItems,
        keyPoints,
        decisions,
        createdAt: transcript.createdAt,
        updatedAt: transcript.updatedAt,
        transcriptSource: transcript.transcriptSource
      }
    });
  } catch (error) {
    console.error('Error getting transcript:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve transcript'
    });
  }
}

/**
 * Format Teams transcripts
 */
function formatTeamsTranscript(rawData: any): string {
  try {
    const entries = Array.isArray(rawData) ? rawData : [];
    
    return entries.map(entry => {
      const timestamp = entry.timestamp 
        ? new Date(entry.timestamp).toLocaleTimeString() 
        : '';
      const speaker = entry.speakerName || 'Unknown';
      const text = entry.text || '';
      
      return `[${timestamp}] ${speaker}: ${text}`;
    }).join('\n\n');
  } catch (error) {
    console.error('Error formatting Teams transcript:', error);
    return String(rawData || '');
  }
}

/**
 * Format Web Speech API transcripts
 */
function formatWebSpeechTranscript(rawData: any): string {
  // Try to format nicely if it's an object
  if (rawData && typeof rawData === 'object') {
    if (rawData.text) {
      return rawData.text;
    }
  }
  
  // Fallback to whatever was in the raw data
  return String(rawData || '');
}

/**
 * Format Whisper transcripts
 */
function formatWhisperTranscript(rawData: any): string {
  // Implement Whisper-specific formatting
  if (rawData && typeof rawData === 'object') {
    if (rawData.text) {
      return rawData.text;
    }
    
    if (rawData.segments && Array.isArray(rawData.segments)) {
      return rawData.segments.map((segment: any) => {
        const start = formatTimestamp(segment.start);
        const end = formatTimestamp(segment.end);
        return `[${start} - ${end}] ${segment.text}`;
      }).join('\n\n');
    }
  }
  
  // Fallback to whatever was in the raw data
  return String(rawData || '');
}

/**
 * Helper to format Whisper timestamps
 */
function formatTimestamp(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
}

/**
 * Save a transcript from Jitsi meeting
 */
export async function saveJitsiTranscript(req: Request, res: Response) {
  try {
    const { sessionId } = req.params;
    const { transcriptText, displayNames } = req.body;
    
    if (!sessionId || isNaN(parseInt(sessionId))) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid session ID' 
      });
    }

    if (!transcriptText) {
      return res.status(400).json({
        success: false,
        error: 'Transcript text is required'
      });
    }

    // Check if the coaching session exists
    const sessionQuery = await db
      .select()
      .from(coachingSessions)
      .where(sql`${coachingSessions.id} = ${parseInt(sessionId)}`)
      .limit(1);

    if (sessionQuery.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Coaching session not found'
      });
    }

    // Process the transcript with our utility functions
    const transcriptEntries = parseJitsiTranscript(transcriptText);
    const formattedTranscript = formatJitsiTranscript(transcriptEntries);
    
    // Use OpenAI for enhanced transcript analysis
    console.log('Analyzing transcript with OpenAI...');
    
    // First try the comprehensive analysis
    let analysis;
    let summary;
    let actionItems;
    let keyPoints: string[] = [];
    let decisions: string[] = [];
    
    try {
      // Get comprehensive analysis with all components
      analysis = await analyzeTranscript(formattedTranscript);
      summary = analysis.summary;
      actionItems = analysis.actionItems;
      keyPoints = analysis.keyPoints;
      decisions = analysis.decisions;
      
      console.log('OpenAI transcript analysis complete');
      console.log(`Summary length: ${summary.length} characters`);
      console.log(`Extracted ${actionItems.length} action items`);
      console.log(`Identified ${keyPoints.length} key points`);
      console.log(`Recorded ${decisions.length} decisions`);
      
    } catch (aiError) {
      // Fall back to simpler processing methods if OpenAI fails
      console.error('Error with OpenAI analysis, falling back to simple processing:', aiError);
      summary = generateSimpleSummary(transcriptEntries);
      actionItems = extractActionItems(transcriptEntries);
    }

    // Get the existing transcript or create a new one
    const existingTranscripts = await db
      .select()
      .from(meetingTranscripts)
      .where(sql`${meetingTranscripts.sessionId} = ${parseInt(sessionId)}`)
      .limit(1);

    const rawTranscriptData = {
      type: "jitsi",
      entries: transcriptEntries,
      timestamp: new Date().toISOString(),
      displayNames: displayNames || []
    };

    if (existingTranscripts.length > 0) {
      // Update the existing transcript
      const existingTranscript = existingTranscripts[0];
      
      // Update raw transcript data with AI analysis results
      const enhancedRawData = {
        ...rawTranscriptData,
        summary,
        actionItems,
        keyPoints,
        decisions
      };
      
      await db
        .update(meetingTranscripts)
        .set({ 
          formattedTranscript,
          rawTranscript: JSON.stringify(enhancedRawData),
          summary,
          actionItems: actionItems,
          keyPoints: keyPoints,
          decisions: decisions,
          updatedAt: new Date(),
          transcriptSource: "jitsi"
        })
        .where(sql`${meetingTranscripts.id} = ${existingTranscript.id}`);

      // Update the session to indicate it has a transcript
      await db
        .update(coachingSessions)
        .set({ hasTranscript: true })
        .where(sql`${coachingSessions.id} = ${parseInt(sessionId)}`);

      return res.json({
        success: true,
        message: 'Jitsi transcript updated successfully'
      });
    } else {
      // Create a new transcript
      // Enhance raw data with AI analysis before storing
      const enhancedRawData = {
        ...rawTranscriptData,
        summary,
        actionItems,
        keyPoints,
        decisions
      };
      
      await db
        .insert(meetingTranscripts)
        .values({
          sessionId: parseInt(sessionId),
          formattedTranscript,
          rawTranscript: JSON.stringify(enhancedRawData),
          summary,
          actionItems,
          keyPoints,
          decisions,
          createdAt: new Date(),
          updatedAt: new Date(),
          transcriptSource: "jitsi",
          recordedAt: new Date()
        });

      // Update the session to indicate it has a transcript
      await db
        .update(coachingSessions)
        .set({ hasTranscript: true })
        .where(sql`${coachingSessions.id} = ${parseInt(sessionId)}`);

      return res.json({
        success: true,
        message: 'Jitsi transcript created successfully'
      });
    }
  } catch (error) {
    console.error('Error saving Jitsi transcript:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to save Jitsi transcript'
    });
  }
}

/**
 * Format Jitsi transcripts when retrieving
 */
function formatJitsiRawTranscript(rawData: any): string {
  try {
    // Use our utility function if there are entries
    if (rawData.entries && Array.isArray(rawData.entries)) {
      return formatJitsiTranscript(rawData.entries);
    }
    
    // Fallback for simple text
    if (rawData.text) {
      return rawData.text;
    }
    
    return String(rawData || '');
  } catch (error) {
    console.error('Error formatting Jitsi raw transcript:', error);
    return String(rawData || '');
  }
}

/**
 * Register all transcript routes
 */
export function registerTranscriptRoutes(app: any) {
  // Check if a transcript exists for a session
  app.get('/api/transcripts/check/:sessionId', checkTranscriptExists);
  
  // Get transcript for a session
  app.get('/api/transcripts/:sessionId', getTranscript);
  
  // Save Web Speech API transcript
  app.post('/api/transcripts/:sessionId/web-speech', saveWebSpeechTranscript);
  
  // Save Jitsi meeting transcript
  app.post('/api/transcripts/:sessionId/jitsi', saveJitsiTranscript);
}