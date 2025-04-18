/**
 * Utility functions for standardizing meeting URLs in the application
 * These ensure that all meeting links route through the application
 * rather than directing users straight to meeting platforms.
 */

/**
 * Standardizes meeting URLs to ensure they route through the application
 * @param url Original meeting URL (can be undefined)
 * @param sessionId Coaching session ID
 * @param forceAppUrl Whether to force app URL for Teams meetings
 * @returns Standardized meeting URL
 */
export function getStandardizedMeetingUrl(url: string | null | undefined, sessionId?: number, forceAppUrl?: boolean): string {
  // If no URL provided, but we have a session ID, use the in-app URL format
  if (!url && sessionId) {
    return `/coaching/sessions/${sessionId}/meeting`;
  }
  
  // If URL is already in the app format, return it as is
  if (url && url.includes('/coaching/sessions/')) {
    return url;
  }
  
  // For Teams meetings, unless forceAppUrl is true, return the direct URL
  // Teams meetings need to redirect to teams.microsoft.com
  if (url && url.includes('teams.microsoft.com') && !forceAppUrl) {
    return url;
  }
  
  // Always convert Jitsi URLs to app URLs if we have a session ID
  if (url && url.includes('meet.jit.si') && sessionId) {
    return `/coaching/sessions/${sessionId}/meeting`;
  }
  
  // For any other meeting type, if we have a session ID and forceAppUrl is true,
  // use the in-app URL format
  if (sessionId && (forceAppUrl || !url)) {
    return `/coaching/sessions/${sessionId}/meeting`;
  }
  
  // Default fallback to the original URL or empty string if undefined/null
  return url ?? '';
}

/**
 * Creates a standard Jitsi room name based on session details
 * This ensures consistent room naming across the application
 * 
 * @param sessionId The coaching session ID
 * @param coachId The coach's user ID
 * @param learnerId The learner's user ID
 * @returns A standardized Jitsi room name
 */
export function getStandardJitsiRoomName(sessionId: number, coachId: number, learnerId: number): string {
  return `coaching-session-${sessionId}-${coachId}-${learnerId}`;
}

/**
 * Determines if a URL is a direct platform URL (not routed through the app)
 * @param url The URL to check (can be undefined)
 * @returns True if the URL is a direct platform URL
 */
export function isDirectPlatformUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  
  // Check for common meeting platform URLs
  return url.includes('meet.jit.si') || 
         url.includes('teams.microsoft.com') ||
         url.includes('zoom.us') ||
         url.includes('meet.google.com');
}

/**
 * Get the meeting platform type from a URL
 * @param url The meeting URL (can be undefined)
 * @returns The platform type: 'jitsi', 'teams', 'zoom', 'meet', or 'unknown'
 */
export function getMeetingPlatformType(url: string | null | undefined): string {
  if (!url) return 'unknown';
  
  if (url.includes('meet.jit.si')) return 'jitsi';
  if (url.includes('teams.microsoft.com')) return 'teams';
  if (url.includes('zoom.us')) return 'zoom';
  if (url.includes('meet.google.com')) return 'meet';
  
  return 'unknown';
}