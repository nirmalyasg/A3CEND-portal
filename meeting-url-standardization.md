# Meeting URL Standardization Guide

## Overview

This document outlines the approach used in the Learning Management System for standardizing meeting URLs across the application. The system supports multiple meeting platforms (Jitsi, Microsoft Teams, etc.) and needs to ensure consistent URL handling for improved security and user experience.

## Core Principle

Instead of directly linking users to external meeting platforms, we route them through our application first using the format:

```
/coaching/sessions/{sessionId}/meeting
```

This approach provides several benefits:
- Better security by keeping users within our application ecosystem
- Ability to track meeting participation
- Enhanced user experience with a consistent interface
- Support for both embedded meetings (Jitsi) and external redirects (Teams)

## Implementation

The standardization process involves two main components:

### 1. Client-Side Utility (`client/src/lib/meetingUrl.ts`)

This shared utility provides standardized URL handling functions that are used across the application:

```typescript
// Get a standardized meeting URL
function getStandardizedMeetingUrl(url: string, sessionId?: number, forceAppUrl?: boolean): string

// Create a standard Jitsi room name
function getStandardJitsiRoomName(sessionId: number, coachId: number, learnerId: number): string

// Check if a URL is a direct platform URL
function isDirectPlatformUrl(url: string): boolean

// Get the meeting platform type from a URL
function getMeetingPlatformType(url: string): string
```

### 2. Server-Side Handling (`server/utils/calendar.ts`)

The calendar utility ensures that all calendar invites use the standardized URL format:

```typescript
// Ensure meeting URLs route through the app
function getStandardizedMeetingUrl(url: string, sessionId?: number, forceAppUrl?: boolean): string
```

## URL Flow

1. When a coaching session is created, the direct meeting URL (e.g., a Jitsi or Teams URL) is stored in the database.
2. When generating calendar invites or displaying meeting links in the UI, we convert these direct URLs to our standardized app-based format.
3. When a user clicks the standardized URL, they are taken to an app page that either:
   - Embeds the meeting directly (for Jitsi meetings)
   - Redirects to the external platform (for Teams meetings)

## Platform-Specific Handling

Different meeting platforms require different handling approaches:

- **Jitsi**: Meetings are embedded directly in our application via the Jitsi Meet API.
- **Microsoft Teams**: Users are redirected to the Teams platform after clicking the in-app URL.
- **Other platforms**: Standardized to maintain consistency but may redirect to external URLs.

## Testing

Automated tests verify that:
1. Direct platform URLs are correctly converted to app URLs
2. Calendar invites include the standardized URL format
3. Both coach and learner emails are included in calendar invites

Run the test scripts with:
```
node test-standardized-urls.cjs
node test-meeting-redirect.cjs
```

## Implementation Examples

### Client-Side Component

```tsx
// CoachingSessionMeeting.tsx
import { getStandardizedMeetingUrl } from '@/lib/meetingUrl';

// When displaying a meeting link
<a href={getStandardizedMeetingUrl(session.meetingUrl, session.id)}>
  Join Meeting
</a>
```

### Server-Side Calendar Generation

```typescript
// calendar.ts
import { getStandardizedMeetingUrl } from '../utils/url-helpers';

// When creating a calendar event
const event = {
  title: 'Coaching Session',
  location: getStandardizedMeetingUrl(meetingUrl, sessionId),
  // ...other properties
};
```

## Best Practices

1. Always use the shared utility functions rather than constructing URLs manually
2. Maintain consistency between client and server implementations
3. For Teams meetings, respect the forceAppUrl parameter to allow direct linking when needed
4. Use the standardized Jitsi room naming convention for consistency