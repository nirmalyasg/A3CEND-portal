/**
 * Utility functions for handling Jitsi meeting transcripts
 */

interface JitsiTranscriptEntry {
  timestamp: string;
  name: string;
  message: string;
}

interface JitsiTranscriptData {
  sessionId: number;
  transcript: string;
  entries?: JitsiTranscriptEntry[];
}

/**
 * Parse a raw Jitsi transcript into structured data
 * 
 * @param rawTranscript The raw transcript text
 * @returns Structured transcript data
 */
export function parseJitsiTranscript(rawTranscript: string): JitsiTranscriptEntry[] {
  try {
    // Simple parsing logic - can be customized based on actual format
    const lines = rawTranscript.split('\n').filter(line => line.trim());
    const entries: JitsiTranscriptEntry[] = [];
    const currentTime = new Date();
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      // Check if this line starts with a name followed by a colon
      const colonIndex = line.indexOf(':');
      if (colonIndex > 0) {
        const name = line.substring(0, colonIndex).trim();
        const message = line.substring(colonIndex + 1).trim();
        
        if (name && message) {
          // Create a timestamp with slight offset for each entry
          const entryTime = new Date(currentTime);
          entryTime.setSeconds(currentTime.getSeconds() + i);
          
          entries.push({
            timestamp: entryTime.toISOString(),
            name,
            message
          });
        }
      }
    }
    
    return entries;
  } catch (error) {
    console.error('Error parsing Jitsi transcript:', error);
    return [];
  }
}

/**
 * Format Jitsi transcript entries into a readable string
 * 
 * @param entries Array of transcript entries
 * @returns Formatted transcript text
 */
export function formatJitsiTranscript(entries: JitsiTranscriptEntry[]): string {
  if (!entries || !Array.isArray(entries) || entries.length === 0) {
    return '';
  }
  
  return entries.map(entry => {
    try {
      const time = entry.timestamp 
        ? new Date(entry.timestamp).toLocaleTimeString() 
        : '';
      return `[${time}] ${entry.name}: ${entry.message}`;
    } catch (error) {
      console.error('Error formatting transcript entry:', error);
      return '';
    }
  }).filter(Boolean).join('\n\n');
}

/**
 * Generate a simple summary from transcript entries
 * This is a placeholder - in a real app, you might use AI for this
 * 
 * @param entries Transcript entries
 * @returns Simple meeting summary
 */
export function generateSimpleSummary(entries: JitsiTranscriptEntry[]): string {
  if (!entries || entries.length === 0) {
    return 'No transcript data available to summarize.';
  }
  
  const participantNames = Array.from(new Set(entries.map(e => e.name)));
  const messageCount = entries.length;
  
  let summary = `Meeting with ${participantNames.length} participants: ${participantNames.join(', ')}.\n\n`;
  summary += `The conversation contained ${messageCount} exchanges.\n\n`;
  
  // Extract first and last few messages for context
  const firstMessages = entries.slice(0, 2);
  const lastMessages = entries.slice(-2);
  
  if (firstMessages.length) {
    summary += 'The meeting began with discussions about: \n';
    summary += firstMessages.map(m => `- ${m.message}`).join('\n');
    summary += '\n\n';
  }
  
  if (lastMessages.length) {
    summary += 'The meeting concluded with: \n';
    summary += lastMessages.map(m => `- ${m.message}`).join('\n');
  }
  
  return summary;
}

/**
 * Extract simple action items based on keywords
 * This is a placeholder - in a real app, you might use AI for this
 * 
 * @param entries Transcript entries
 * @returns Extracted action items
 */
export function extractActionItems(entries: JitsiTranscriptEntry[]): any[] {
  if (!entries || entries.length === 0) {
    return [];
  }
  
  const actionItems: any[] = [];
  const actionKeywords = ['action item', 'todo', 'to-do', 'task', 'follow up', 'will do', 'need to'];
  
  entries.forEach(entry => {
    const lowercaseMessage = entry.message.toLowerCase();
    
    for (const keyword of actionKeywords) {
      if (lowercaseMessage.includes(keyword)) {
        actionItems.push({
          description: entry.message,
          assignee: entry.name,
          timestamp: entry.timestamp
        });
        break;
      }
    }
  });
  
  return actionItems;
}