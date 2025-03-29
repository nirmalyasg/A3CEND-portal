/**
 * Utility functions for handling Jitsi Meet transcripts
 * This handles transcripts captured from Jitsi Meet using Web Speech API
 */

interface TranscriptEntry {
  text: string;
  timestamp: number;
  speaker: string;
}

/**
 * Formats raw transcript data into human-readable format
 * @param rawTranscript The raw transcript data in JSON format
 * @returns Formatted transcript as a string
 */
export function formatJitsiTranscript(rawTranscript: string): string {
  try {
    const transcriptData = JSON.parse(rawTranscript) as TranscriptEntry[];
    
    if (!Array.isArray(transcriptData) || transcriptData.length === 0) {
      return "No transcript content available";
    }

    // Group entries by speaker
    const speakerGroups: { [speaker: string]: TranscriptEntry[] } = {};
    
    // Sort by timestamp first
    transcriptData.sort((a, b) => a.timestamp - b.timestamp);
    
    // Group consecutive entries from the same speaker
    let formattedContent = "";
    let lastSpeaker = "";
    
    for (const entry of transcriptData) {
      const timestamp = new Date(entry.timestamp);
      const timeStr = timestamp.toLocaleTimeString();
      
      if (entry.speaker !== lastSpeaker) {
        // Add a new speaker section
        formattedContent += `\n[${timeStr}] ${entry.speaker}:\n${entry.text}\n`;
        lastSpeaker = entry.speaker;
      } else {
        // Continue with the same speaker
        formattedContent += `${entry.text} `;
      }
    }
    
    return formattedContent.trim();
  } catch (error) {
    console.error("Error formatting Jitsi transcript:", error);
    return "Error formatting transcript";
  }
}

/**
 * Validates that a transcript object is in the correct format
 * @param transcript The transcript object to validate
 * @returns true if valid, false otherwise
 */
export function validateJitsiTranscript(transcript: any): boolean {
  if (!Array.isArray(transcript)) {
    return false;
  }
  
  // Empty array is technically valid
  if (transcript.length === 0) {
    return true;
  }
  
  // Check that each entry has the required fields
  for (const entry of transcript) {
    if (!entry.text || !entry.timestamp || entry.text.trim() === '') {
      return false;
    }
    
    // Timestamp should be a number
    if (typeof entry.timestamp !== 'number') {
      return false;
    }
    
    // Text should be a non-empty string
    if (typeof entry.text !== 'string' || entry.text.trim() === '') {
      return false;
    }
    
    // Speaker should be a string, but can be empty
    if (entry.speaker && typeof entry.speaker !== 'string') {
      return false;
    }
  }
  
  return true;
}