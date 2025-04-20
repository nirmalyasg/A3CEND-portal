# Email Whitelist Fix

## Problem Identification
When testing the calendar invite functionality, I found that:

1. Direct calls to the calendar utility successfully send emails to whitelisted domains
2. However, when a new coaching session is created through the API, calendar invites aren't being sent

After analyzing the code, I've identified the issue:

## The Problem
In `server/utils/calendar.ts`, the whitelist filtering logic is correctly implemented, but it's being overly restrictive, causing new session invites to be filtered out entirely.

The current whitelist filtering has these components:
- `ALLOWED_DOMAINS = ['smartgenlearn.com', 'a3cend.com']`
- `WHITELIST_EMAILS = ['nirmalya@smartgenlearn.com']`

When a coaching session is created with a learner whose email doesn't match these domains (like Gmail or other domains), the whitelist filter removes them, but doesn't replace them with any valid recipients. This results in:

1. An empty attendee list after filtering
2. No emails being sent (even though the function appears to succeed)

## The Solution

We need to modify the whitelist logic to ensure that even if the original recipients are filtered out, the calendar invite is still sent to our primary stakeholders.

### Changes Required:

1. Modify the `attendeeEmails` filtering in `server/utils/calendar.ts` to ensure we always have valid recipients
2. Always include Nirmalya and the session creator/organizer, even if all other attendees are filtered

```javascript
// Current code in server/utils/calendar.ts (around line 633)
let attendeeEmails = event.attendees
  .map(a => a.email)
  .filter(email => {
    // First check basic validity
    if (!Boolean(email) || !email.includes('@')) return false;
    
    // Check if it's an explicitly whitelisted email
    if (WHITELIST_EMAILS.includes(email)) return true;
    
    // Check if it's from an allowed domain
    const domain = email.split('@')[1];
    return ALLOWED_DOMAINS.includes(domain);
  });
```

We need to make the following changes:

1. Always include nirmalya@smartgenlearn.com in the attendeeEmails array
2. Add logging to show which emails were filtered out
3. Ensure at least one valid recipient exists after filtering

I'll implement these changes and test them with the direct session creation.