# Meeting URL Standardization

## Overview

This document outlines the approach used to standardize meeting URLs across the A3cend platform. The standardization ensures that all meeting links route through the application's interface rather than directing users straight to external meeting platforms.

## Goals

1. **Improved User Experience**: Keep users within the application ecosystem when joining meetings.
2. **Consistent Interface**: Provide a unified meeting interface regardless of the underlying platform (Jitsi, Teams, etc.).
3. **Enhanced Security**: Control access to meetings through the application's authentication system.
4. **Comprehensive Analytics**: Track meeting attendance and usage through the application.
5. **Simplified Meeting Management**: Enable additional features like note-taking, recording, and post-meeting follow-ups.

## Implementation

### URL Standardization Function

The core of the implementation is the `getStandardizedMeetingUrl` function in `server/utils/url-helpers.ts` and mirrored in `client/src/lib/meetingUrl.ts`. This function:

1. Detects the type of meeting URL (Jitsi, Teams, Zoom, Google Meet, etc.)
2. Converts direct platform URLs to application-routed URLs
3. Handles null/undefined values gracefully
4. Maintains already standardized URLs

```typescript
export function getStandardizedMeetingUrl(
  url: string | null | undefined, 
  sessionId?: number, 
  forceAppUrl?: boolean
): string {
  // If URL is null/undefined, generate a default app URL if sessionId is provided
  if (!url && sessionId) {
    return `/coaching/sessions/${sessionId}/meeting`;
  }
  
  // If URL is null/undefined and no sessionId, return an empty string
  if (!url) {
    return '';
  }
  
  // If URL already uses our app format, return it as-is (with domain removed)
  if (url.includes('/coaching/sessions/')) {
    // Extract just the path portion if it's a full URL
    const urlPath = url.includes('http') 
      ? new URL(url).pathname 
      : url;
    return urlPath;
  }
  
  // For platforms like Teams, check if we need to route through the app
  const isPlatformUrl = isDirectPlatformUrl(url);
  if (isPlatformUrl && sessionId && forceAppUrl) {
    return `/coaching/sessions/${sessionId}/meeting`;
  }
  
  // If not a platform URL or if we don't need to force app URL, return the original
  return url;
}
```

### Meeting Platform Detection

The `isDirectPlatformUrl` and `getMeetingPlatformType` functions help identify the source platform for a meeting URL:

```typescript
export function isDirectPlatformUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  
  return (
    url.includes('meet.jit.si') || 
    url.includes('teams.microsoft.com') ||
    url.includes('zoom.us') ||
    url.includes('meet.google.com')
  );
}

export function getMeetingPlatformType(url: string | null | undefined): string {
  if (!url) return 'unknown';
  
  if (url.includes('meet.jit.si')) return 'jitsi';
  if (url.includes('teams.microsoft.com')) return 'teams';
  if (url.includes('zoom.us')) return 'zoom';
  if (url.includes('meet.google.com')) return 'meet';
  
  return 'unknown';
}
```

### Standardized Jitsi Room Names

To ensure consistent room naming across the application, the `getStandardJitsiRoomName` function creates standardized room names:

```typescript
export function getStandardJitsiRoomName(
  sessionId: number, 
  coachId: number, 
  learnerId: number
): string {
  return `coaching-session-${sessionId}-${coachId}-${learnerId}`;
}
```

## Usage in the Application

### Client-side

In React components, the URL standardization functions are used to:

1. Display consistent meeting links to users
2. Route users through the application when joining meetings
3. Handle various meeting types consistently

Example:
```tsx
// In CoachingSessionCard.tsx
import { getStandardizedMeetingUrl } from '@/lib/meetingUrl';

// ...

const meetingUrl = getStandardizedMeetingUrl(session.meetingUrl, session.id, true);
<Link href={meetingUrl}>Join Meeting</Link>
```

### Server-side

In API routes and utility functions, the URL standardization ensures:

1. Calendar invites contain consistent meeting links
2. Email notifications use application-routed URLs
3. Database records store both direct platform URLs and application-routed URLs

Example:
```typescript
// In calendar.ts
import { getStandardizedMeetingUrl } from '../utils/url-helpers';

// ...

const standardizedUrl = getStandardizedMeetingUrl(meetingUrl, sessionId, forceAppUrl);
const calendarEvent = {
  // ...
  location: standardizedUrl,
  url: standardizedUrl,
  // ...
};
```

## Meeting Redirect Flow

1. User clicks on a meeting link in the application, email, or calendar invite
2. Link format: `/coaching/sessions/${sessionId}/meeting`
3. Application fetches the session details from the database
4. Based on the meeting type (Jitsi or Teams):
   - For Jitsi: Loads the JitsiMeeting component with the appropriate room name
   - For Teams: Redirects to the Teams meeting URL or loads the EmbeddedTeamsMeeting component
5. Meeting UI includes the application's header, sidebar, and additional features
6. Post-meeting, users remain in the application environment

## Testing

Two test scripts validate the URL standardization approach:

1. `test-standardized-urls.js`: Tests the URL standardization functions with various input formats
2. `test-meeting-redirect.js`: Tests the full redirect flow from database to client

## Conclusion

This standardized approach to meeting URLs enhances the user experience by keeping users within the application ecosystem while providing access to different meeting platforms. The implementation ensures consistent handling of meeting links across the entire application stack, from database to user interface.