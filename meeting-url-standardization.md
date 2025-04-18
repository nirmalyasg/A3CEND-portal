# Meeting URL Standardization Implementation

## Overview
This document summarizes the changes made to standardize meeting URLs across the Ascend Learning platform. The goal was to ensure that all meeting links route through the application rather than directly to meeting platforms, improving security, tracking, and user experience.

## Changes Made

### 1. Standardized URL Helper Function
Added a `getStandardizedMeetingUrl` helper function in `server/utils/calendar.ts` that:
- Ensures consistency in URL format across the application
- Routes all meeting links through the in-app interface
- Handles both Jitsi and Microsoft Teams meeting platforms
- Preserves direct Teams URLs when needed for calendar applications

```typescript
export function getStandardizedMeetingUrl(url: string, sessionId?: number, forceAppUrl?: boolean): string {
  // If no URL provided, but we have a session ID, use the in-app URL format
  if (!url && sessionId) {
    return `/coaching/sessions/${sessionId}/meeting`;
  }
  
  // If URL is already in the app format, return it as is
  if (url && (url.includes('/coaching/sessions/') || url.includes('coaching-session'))) {
    return url;
  }
  
  // For Teams meetings, unless forceAppUrl is true, return the direct URL
  // Teams meetings need to redirect to teams.microsoft.com
  if (url && url.includes('teams.microsoft.com') && !forceAppUrl) {
    return url;
  }
  
  // For Jitsi or other meeting types, if we have a session ID, use the in-app URL
  if (sessionId) {
    return `/coaching/sessions/${sessionId}/meeting`;
  }
  
  // Default fallback to the original URL
  return url;
}
```

### 2. Updated Calendar Routes
Modified the calendar routes in `server/routes/calendar.ts` to use the standardized URL approach:
- Updated the Jitsi meeting URL handling to use the standardized URL helper
- Updated the Teams meeting URL handling for consistency
- Ensured all calendar invites use the standardized URLs

### 3. Test Files Created
Created test files to validate the URL standardization:
- `test-meeting-redirect.cjs`: Tests that calendar invites correctly use in-app URLs
- `test-standardized-urls.cjs`: Tests the URL standardization function with various inputs

## Implementation Details

### For Jitsi Meetings:
- Jitsi meetings now exclusively use in-app URLs in both calendar invites and email notifications
- The pattern used is `/coaching/sessions/${sessionId}/meeting`
- The client-side Jitsi component is embedded within this route

### For Teams Meetings:
- Teams meetings use in-app URLs in the user interface: `/coaching/sessions/${sessionId}/meeting`
- For technical reasons, calendar entries for Teams meetings may include both the in-app URL and the direct Teams URL
- The client-side meeting page automatically redirects to the Teams URL when needed

## Testing
All URL standardization functionality has been tested:
- URL standardization function passes all test cases
- Calendar generation correctly uses in-app URLs
- Attendee emails are correctly included in all invites

## Manual Testing Instructions
1. Login as admin
2. Create a coaching session between a coach and learner
3. Verify both coach and learner receive email invites with calendar attachments
4. Check that the meeting link in emails and calendar invites is the in-app URL:
   `/coaching/sessions/{sessionId}/meeting`
5. When clicking this link, verify you're directed to the meeting page
6. For Teams meetings, the in-app page should redirect to Teams
7. For Jitsi meetings, the in-app page should show the embedded Jitsi meeting

## Benefits
- Improved security by routing all meeting access through the application
- Better tracking of meeting attendance and participation
- Consistent user experience across different meeting platforms
- More reliable email delivery by avoiding direct platform links that may be flagged