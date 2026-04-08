# A3CEND Learner Portal — Full Documentation

> **Scope:** This document covers the Learner Portal only (user type: `learner`).  
> Coach, Company Admin, and Super Admin portals are excluded.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Authentication & Access](#2-authentication--access)
3. [Portal Pages & Routes](#3-portal-pages--routes)
4. [Feature Details](#4-feature-details)
   - 4.1 Dashboard (Home)
   - 4.2 Learning
   - 4.3 Assessments
   - 4.4 Coaching
   - 4.5 Development Plan & Goals
   - 4.6 Skills
   - 4.7 AI Assistant
   - 4.8 Avatar Simulator
   - 4.9 Reports & Activities
5. [API Reference — Learner Endpoints](#5-api-reference--learner-endpoints)
   - 5.1 Authentication
   - 5.2 Dashboard
   - 5.3 Courses & E-Learning
   - 5.4 Webinars
   - 5.5 Learning Paths
   - 5.6 Assessments (360 & Micro)
   - 5.7 Coaching & Sessions
   - 5.8 Development Plans
   - 5.9 Goals
   - 5.10 Skills & Competencies
   - 5.11 AI Assistant
   - 5.12 Personalized Learning
   - 5.13 Notes & Action Items
   - 5.14 Activities
   - 5.15 User Profile
   - 5.16 Calendar & Meetings
6. [Data Models](#6-data-models)
7. [Third-Party Integrations](#7-third-party-integrations)
8. [Tech Stack Summary](#8-tech-stack-summary)

---

## 1. Overview

The **A3CEND Learner Portal** is the individual-facing module of the A3CEND Learning Management System. It is designed to deliver a personalized, AI-powered development journey for employees, students, or professionals.

Core pillars:
- **Adaptive Learning** — Courses, webinars, and learning paths tailored to the learner.
- **Assessment** — 360-degree feedback (Lominger model), micro/SkillPulse assessments, and external assessments.
- **Coaching** — Discover, book, and track sessions with assigned or self-selected coaches.
- **Development Planning** — SMART goal-setting linked to skills, plans, and learning paths.
- **AI Intelligence** — OpenAI-powered nudges, session summaries, reflective questions, weekly snapshots, and personalized recommendations.
- **Avatar Simulator** — AI roleplay practice for real-world conversations.

---

## 2. Authentication & Access

| Route | Description |
|---|---|
| `GET /auth` | Login / Registration page |
| `GET /forgot-password` | Initiate password reset |
| `GET /reset-password` | Complete password reset via token |

### Session
- Session-based authentication via **Passport.js** + **Express Session**.
- All learner routes are protected by `ProtectedRoute` on the frontend and `requireAuth` middleware on the backend.
- On login, learners (`userType: "learner"`) are redirected to `/dashboard`.

### Learner Invite
| Route | Description |
|---|---|
| `GET /learner/invite/:inviteId` | Accepts a learner invite (token-based onboarding) |

---

## 3. Portal Pages & Routes

All routes below require an authenticated learner session.

### 3.1 Core Navigation

| URL Path | Page | Description |
|---|---|---|
| `/dashboard` | Learner Home | Main dashboard — progress, upcoming sessions, nudges |
| `/learning` | Learning Hub | Aggregated view of courses, webinars, learning paths |
| `/development` | Development Hub | Development plans, goals, assessment analysis |
| `/activities` | Activity Log | Full log of all learner activities |
| `/reports` | Reports | Learner-level reports |

### 3.2 Courses & Content

| URL Path | Page | Description |
|---|---|---|
| `/courses` | Course Library | Browse all available courses |
| `/courses/:id` | Course Details | Full detail view with enroll/progress actions |
| `/courses/:id/enrollments` | Enrollments List | Manage course enrollments |
| `/elearning` | E-Learning | SCORM/embedded e-learning module viewer |
| `/content` | Content Library | All content types (documents, videos, etc.) |

### 3.3 Webinars

| URL Path | Page | Description |
|---|---|---|
| `/webinars` | Webinar Library | Browse all webinars |
| `/webinars/:id` | Webinar Details | Details, schedule, enroll action |
| `/webinars/:id/enrollments` | Webinar Enrollments | View/manage enrollment |

### 3.4 Learning Paths

| URL Path | Page | Description |
|---|---|---|
| `/learning-paths` | Learning Paths List | All assigned & available paths |
| `/learning-paths/:id` | Path Details | Components, progress, and objectives |
| `/learning-paths/:pathId/customize` | Customize Path | Personalize path components |
| `/personalized-learning-paths/:id` | AI-Generated Path | AI-recommended learning path details |
| `/learning-path/component/:pathId/:componentIndex` | Component Detail | Individual component (course/webinar) within a path |

### 3.5 Assessments

| URL Path | Page | Description |
|---|---|---|
| `/assessments` or `/my-assessments` | My Assessments | All assessments assigned to the learner |
| `/360-assessments` | 360 Feedback | Multi-rater 360-degree assessments |
| `/micro-assessments` | Micro Assessments | SkillPulse short-form assessments |
| `/external-assessments` | External | Links/redirect to external assessments |
| `/assessments/:id` | Assessment Detail | Specific assessment detail |
| `/assessment-assignments/:id` | Assignment Detail | 360 assignment detail and respond |
| `/micro-assessment-assignments/:id` | Micro Assignment | Micro assessment assignment detail |
| `/micro-assessment/take/:id` | Take Assessment | Live assessment taking experience |
| `/micro-assessment/results/:assessmentId` | Results | Post-assessment AI-powered results |
| `/assessments/report/:reportId` | Assessment Report | Full AI-generated assessment report |
| `/assessments/realtime-report/:assignmentId` | Live Report | Real-time 360 report as responses come in |
| `/development/assessment-analysis` | Analysis Repository | All assessment reports and AI analysis |

### 3.6 Coaching

| URL Path | Page | Description |
|---|---|---|
| `/coaching` | Coaching Hub | Overview of coaching engagement |
| `/coaching/coaches` | Browse Coaches | Discover and request coaches |
| `/coaching/profile/:id` | Coach Profile | Detailed coach profile |
| `/coaching/schedule/:id` | Schedule Session | Book a session with a coach |
| `/coaching/sessions` | My Sessions | All upcoming and past coaching sessions |
| `/coaching/sessions/:sessionId` | Session Details | Details, notes, and action items |
| `/coaching/sessions/:sessionId/meeting` | Live Meeting | Jitsi/Teams meeting room |
| `/coaching/notes-and-actions` or `/notes` | Notes & Actions | All coaching notes and assigned actions |
| `/coaching/actions/:id` | Action Details | Individual action item detail |
| `/view/coach/:id` | Public Coach Profile | Publicly viewable coach profile |
| `/feedback` | Session Feedback | Post-session feedback form |

### 3.7 Development Plan & Goals

| URL Path | Page | Description |
|---|---|---|
| `/development-plan` | Development Plans | All development plans |
| `/development-plan/:id` | Plan Details | Goals and progress within a specific plan |
| `/goal/:goalId` | Goal Details | Individual SMART goal detail |
| `/skills` | Skills Overview | Learner skills, gaps, and competency map |
| `/skill-framework` | Skill Framework | Full organizational competency framework |

### 3.8 AI & Automation

| URL Path | Page | Description |
|---|---|---|
| `/ai-assistant` | AI Assistant | Full AI coaching assistant chat and insights |
| `/simple-ai-coach` | Simple AI Coach | Lightweight AI coach interaction |

### 3.9 Avatar Simulator

| URL Path | Page | Description |
|---|---|---|
| `/avatar-simulator` | Simulator Home | Entry point for AI roleplay simulator |
| `/avatar-simulator/dashboard` | Dashboard | Practice history, stats, recommended scenarios |
| `/avatar-simulator/practice` | Practice Hub | Browse practice scenarios |
| `/avatar-simulator/practice/avatar-select` | Select Avatar | Choose AI avatar persona |
| `/avatar-simulator/practice/pre-session` | Pre-Session | Review scenario before starting |
| `/avatar-simulator/practice/session` | Live Session | Real-time roleplay conversation session |
| `/avatar-simulator/results` | Practice Results | AI analysis of roleplay session |
| `/avatar-simulator/session-results` | Session Results | Saved session results |
| `/avatar-simulator/session-analysis` | Session Analysis | Detailed AI communication analysis |
| `/avatar-simulator/roleplay` | Roleplay Scenarios | Browse roleplay scenario library |
| `/avatar-simulator/assessment-session` | Assessment Roleplay | Roleplay tied to a micro-assessment |

### 3.10 Profile

| URL Path | Page | Description |
|---|---|---|
| `/user-profile` | My Profile | Edit learner profile, preferences, and settings |
| `/profile/:id` | User Profile | View another user's profile |

---

## 4. Feature Details

### 4.1 Dashboard (Home)

The learner dashboard (`/dashboard`) provides:
- **Progress Summary** — Overall learning completion rate across courses, paths, and assessments.
- **Upcoming Coaching Sessions** — Next scheduled sessions with coach name and meeting link.
- **Enrolled Courses** — In-progress courses with completion status.
- **Assigned Learning Paths** — Active paths with real-time progress calculation.
- **Assessment Status** — Pending/completed assessments.
- **Upcoming Webinars** — Enrolled webinars with date and status.
- **AI Nudges** — Smart motivational prompts and goal reminders generated by the AI assistant.
- **Onboarding Guide** — First-time learner onboarding checklist.

Data comes from combined sources: direct enrollments + learning path assignments, deduplicated.

---

### 4.2 Learning

#### Courses
- Browse all available courses by category, difficulty, and format.
- Enroll directly from the course details page.
- Track completion and progress per module.
- SCORM-compliant content support.

#### Webinars
- Browse upcoming live and recorded webinars.
- Enroll and receive calendar invites (iCal, Google, Outlook).
- Sessions can be embedded or linked to Jitsi/Teams.

#### Learning Paths
- Sequential paths of courses, webinars, and documents.
- Assigned by admin or recommended by AI.
- Progress computed from component-level completion records (`learning_path_component_progress`).
- Learner can customize path components when permitted.
- AI-generated personalized learning paths based on skill gaps.

---

### 4.3 Assessments

#### 360-Degree Feedback
- Based on the **Lominger Competency Model** (38 standard competencies).
- Multi-rater: self, peers, supervisors, and subordinates.
- Assigned by admins; learner can also request feedback.
- AI-generated reports with strengths, blind spots, and development recommendations.
- Real-time reports available as responses come in.

#### Micro Assessments (SkillPulse)
- Short, focused assessments built on configurable **psychological frameworks**.
- Uses questionnaire templates, dimensions, and AI-scored results.
- AI analysis generated via OpenAI (GPT-4o).
- Linked to Avatar Simulator roleplay sessions for practice recommendations.

#### External Assessments
- Redirects to third-party assessment tools with tracking.

---

### 4.4 Coaching

- **Discover Coaches** — Browse coach profiles by specialty and availability.
- **Book Sessions** — Schedule coaching sessions based on coach availability slots.
- **Live Meetings** — Join Jitsi/Teams meeting rooms directly from the portal.
- **Session Notes** — Coaches and learners can add notes; learner can view their own.
- **Action Items** — Tasks assigned during sessions; trackable with due dates and status.
- **Notes & Actions Hub** — Consolidated view of all notes and pending actions.
- **Post-Session Feedback** — Rating and qualitative feedback after each session.
- **Engagement Tracking** — Session history and engagement metrics.

---

### 4.5 Development Plan & Goals

#### Development Plans
- A plan is a container for one or more SMART goals.
- Status: `draft`, `in_progress`, `completed`.
- Linked to competency focus areas and learning paths.

#### Goals (SMART Framework)
Goals have structured SMART fields:
| Field | Description |
|---|---|
| `specific` | What exactly will be accomplished |
| `measurable` | How success will be measured |
| `achievable` | Steps to achieve it |
| `relevant` | Why it matters |
| `timeBound` | Deadline / time frame |

Additional fields: `title`, `description`, `status` (`not_started` / `in_progress` / `completed`), `priority` (`low` / `medium` / `high`), `progress` (0–100%), `startDate`, `targetDate`, `learningPathId`, `skillId`, `competencyId`.

All goal creation/update actions are tracked in the activity log and queued for AI processing.

---

### 4.6 Skills

- View current skill profile derived from assessment results and self-reporting.
- Browse the full organizational **Skill Framework** (mapped to Lominger competencies).
- See skill gaps vs. role requirements.
- AI analytics surface skill trends over time.

---

### 4.7 AI Assistant

The AI Assistant (`/ai-assistant`) provides:

| Feature | Description |
|---|---|
| **Session Summaries** | Auto-generated summaries of coaching sessions |
| **Reflective Questions** | AI-generated questions to deepen learning after sessions |
| **Goal Reminder Nudges** | Smart reminders when goals are approaching deadlines |
| **Motivational Nudges** | Encouragement messages based on activity patterns |
| **Weekly Snapshots** | Weekly learning progress digest |
| **Settings** | Learner controls for AI assistant preferences (nudge frequency, etc.) |

All AI features use OpenAI (GPT-4o).

---

### 4.8 Avatar Simulator

An AI-powered roleplay environment for practicing real-world conversations:

| Feature | Description |
|---|---|
| **Persona Selection** | Choose from different AI avatar personalities/tones |
| **Scenario Library** | Pre-built and assessment-linked scenarios |
| **Live Roleplay Session** | Real-time conversation with AI avatar |
| **Session Analysis** | AI analysis of communication style, tone, and effectiveness |
| **Assessment Integration** | Micro-assessment results drive recommended practice scenarios |
| **Results History** | Past session performance and progress tracking |

---

### 4.9 Reports & Activities

- **Activity Log** — Every significant learner action is recorded: course starts, goal creation, session attendance, assessment submissions, etc.
- **Reports Page** — Aggregated learner performance reports.
- Activity events are queued for AI processing to generate insights.

---

## 5. API Reference — Learner Endpoints

All API endpoints require an authenticated session cookie (`requireAuth` middleware).  
Base URL: `/api`

---

### 5.1 Authentication

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Login with email + password |
| `POST` | `/api/auth/register` | Register a new learner account |
| `POST` | `/api/auth/logout` | Logout current session |
| `GET` | `/api/auth/me` | Get current authenticated user |
| `POST` | `/api/auth/forgot-password` | Request password reset email |
| `POST` | `/api/auth/reset-password` | Reset password using token |

---

### 5.2 Dashboard

These endpoints power the learner home dashboard.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/assessments/user` | Assessments assigned to the current learner |
| `GET` | `/api/courses/enrolled` | Courses the learner is enrolled in (direct + learning path) |
| `GET` | `/api/webinars/enrolled` | Webinars the learner is enrolled in (direct + learning path) |
| `GET` | `/api/learning-paths/assigned` | Learning paths assigned to the learner with calculated progress |
| `GET` | `/api/coaching-sessions/user` | Upcoming coaching sessions for the learner |

**Query Params:**
- `GET /api/courses/enrolled?learnerId=<id>` — Admin can pass a specific learner ID.

**Response shape (all endpoints):**
```json
{
  "success": true,
  "data": [...]
}
```

---

### 5.3 Courses & E-Learning

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/courses` | List all courses |
| `GET` | `/api/courses/:id` | Get a specific course |
| `POST` | `/api/courses` | Create a course (admin) |
| `PATCH` | `/api/courses/:id` | Update a course (admin) |
| `DELETE` | `/api/courses/:id` | Delete a course (admin) |
| `GET` | `/api/enrollments` | List enrollments |
| `POST` | `/api/enrollments` | Enroll in a course |
| `PATCH` | `/api/enrollments/:id` | Update enrollment status |
| `GET` | `/api/content-progress` | Get progress records |
| `POST` | `/api/content-progress` | Record content progress |
| `GET` | `/api/elearning` | E-learning module list |
| `GET` | `/api/elearning/:id` | Specific e-learning module |

---

### 5.4 Webinars

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/webinars` | List all webinars |
| `GET` | `/api/webinars/:id` | Get specific webinar |
| `POST` | `/api/webinar-enrollments` | Enroll in a webinar |
| `GET` | `/api/webinar-enrollments` | List webinar enrollments |

---

### 5.5 Learning Paths

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/learning-paths` | All learning paths |
| `GET` | `/api/learning-paths/:id` | Specific learning path with components |
| `GET` | `/api/learning-paths/assigned` | Assigned paths for current learner (with progress) |
| `GET` | `/api/learning-paths-assigned` | Alias for above |
| `POST` | `/api/learning-paths` | Create a learning path (admin) |
| `PATCH` | `/api/learning-paths/:id` | Update a learning path |
| `GET` | `/api/personalized-learning` | AI-generated personalized recommendations |
| `GET` | `/api/personalized-learning?userId=<id>` | Recommendations for a specific user |

**Personalized Learning Response:**
```json
{
  "success": true,
  "recommendations": [
    {
      "id": 1,
      "type": "course | webinar | learning_path | coaching | practice | assessment",
      "title": "...",
      "description": "...",
      "relevanceScore": 0.92,
      "estimatedDuration": "2 hours",
      "difficultyLevel": "intermediate",
      "skills": ["Communication", "Leadership"],
      "aiReason": "Based on your recent 360 assessment, this addresses your development area in..."
    }
  ]
}
```

---

### 5.6 Assessments (360 & Micro)

#### 360 Assessments

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/assessments-360` | All 360 assessments (optionally filter by `?variant=360\|micro\|all`) |
| `GET` | `/api/assessments-360/micro` | Micro assessments only |
| `GET` | `/api/assessments-360/:id` | Specific assessment |
| `GET` | `/api/assessments-360/:id/assignments` | Assignments for an assessment |
| `GET` | `/api/assessments-360/assignments-by-assessment/:assessmentId` | Assignments by assessment ID |
| `GET` | `/api/assessment-report` | All assessment reports |
| `GET` | `/api/assessment-report/:id` | Specific assessment report with AI insights |
| `GET` | `/api/assessment-insights` | Assessment insights for current user |
| `GET` | `/api/user-assessment-insights` | User-specific AI insights |
| `POST` | `/api/assessments-360/:id/respond` | Submit 360 feedback response |
| `GET` | `/api/assessment-report-summaries` | Report summaries |

#### Micro Assessments (SkillPulse)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/micro-assessment/frameworks` | All active psychological frameworks |
| `GET` | `/api/micro-assessment/frameworks/:id` | Specific framework |
| `POST` | `/api/micro-assessment/frameworks` | Create framework (admin) |
| `GET` | `/api/micro-assessment/configs` | Assessment configurations |
| `GET` | `/api/micro-assessment/configs/:id` | Specific config with dimensions and questions |
| `POST` | `/api/micro-assessment/submit` | Submit micro assessment answers |
| `GET` | `/api/micro-assessment/results/:assessmentId` | Results with AI-scored output |
| `GET` | `/api/micro-assessment/results/:id/ai-output` | AI analysis for a result |

---

### 5.7 Coaching & Sessions

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/coaching-sessions` | All coaching sessions for current user |
| `GET` | `/api/coaching-sessions/user` | Upcoming coaching sessions (dashboard view) |
| `GET` | `/api/coaching-sessions/:id` | Specific session details |
| `POST` | `/api/coaching-sessions` | Book a new coaching session |
| `PATCH` | `/api/coaching-sessions/:id` | Update session (reschedule, cancel) |
| `GET` | `/api/coaches` | List all coaches |
| `GET` | `/api/coaches/:id` | Coach profile |
| `GET` | `/api/coaching-routes/coaches` | Available coaches with availability |
| `POST` | `/api/feedback` | Submit post-session feedback |
| `GET` | `/api/coaching-sessions/:id/meeting` | Get meeting link (Jitsi) |
| `GET` | `/api/jitsi/token` | Generate Jitsi meeting token |
| `GET` | `/api/calendar` | Calendar events for current user |
| `GET` | `/api/calendar/ical` | Download iCal file |
| `GET` | `/api/calendar/google` | Redirect to add to Google Calendar |

**Session Status Values:** `scheduled`, `in_progress`, `completed`, `cancelled`

---

### 5.8 Development Plans

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/development-plans` | All development plans for current user |
| `GET` | `/api/development-plans/:id` | Specific plan with goals |
| `POST` | `/api/development-plans` | Create a new development plan |
| `PATCH` | `/api/development-plans/:id` | Update plan (title, status, focus areas) |
| `DELETE` | `/api/development-plans/:id` | Delete a plan |

**Plan Status Values:** `draft`, `in_progress`, `completed`

---

### 5.9 Goals

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/goals` | All goals for current user (from both sources) |
| `GET` | `/api/goals/:id` | Specific goal |
| `POST` | `/api/goals` | Create a new SMART goal |
| `PATCH` | `/api/goals/:id` | Update goal (any fields, partial) |
| `DELETE` | `/api/goals/:id` | Delete a goal |

**Goal Request Body (POST/PATCH):**
```json
{
  "title": "Improve public speaking",
  "planId": 12,
  "description": "Optional longer description",
  "status": "not_started | in_progress | completed",
  "priority": "low | medium | high",
  "startDate": "2025-01-01",
  "targetDate": "2025-06-30",
  "specific": "Deliver 3 presentations per quarter",
  "measurable": "Audience score >= 8/10",
  "achievable": "Join Toastmasters, practice weekly",
  "relevant": "Critical for senior leadership role",
  "timeBound": "6 months",
  "progress": 30,
  "learningPathId": 5,
  "skillId": 14,
  "competencyId": 7
}
```

All goal mutations trigger an activity log entry and queue an AI processing job.

---

### 5.10 Skills & Competencies

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/skills` | All skills |
| `GET` | `/api/skills/:id` | Specific skill |
| `GET` | `/api/skill-framework` | Full skill framework (categories + competencies) |
| `GET` | `/api/lominger` | All Lominger competencies (38 standard) |
| `GET` | `/api/lominger/:id` | Specific Lominger competency |
| `GET` | `/api/skill-analytics` | Skill analytics for current user |

---

### 5.11 AI Assistant

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/ai-assistant/sessions/:sessionId/summary` | Generate AI summary for a coaching session |
| `GET` | `/api/ai-assistant/sessions/summaries` | Get all session summaries for current user |
| `GET` | `/api/ai-assistant/sessions/:sessionId/summary` | Get summary for a specific session |
| `POST` | `/api/ai-assistant/reflective-questions` | Generate reflective questions |
| `GET` | `/api/ai-assistant/reflective-questions` | All reflective questions for current user |
| `POST` | `/api/ai-assistant/nudges/goal-reminder` | Generate a goal reminder nudge |
| `POST` | `/api/ai-assistant/nudges/motivational` | Generate a motivational nudge |
| `GET` | `/api/ai-assistant/nudges` | All nudges for current user |
| `POST` | `/api/ai-assistant/weekly-snapshot` | Generate weekly learning snapshot |
| `GET` | `/api/ai-assistant/weekly-snapshot` | Get latest weekly snapshot |
| `GET` | `/api/ai-assistant/settings` | Get AI assistant settings |
| `PATCH` | `/api/ai-assistant/settings` | Update AI assistant settings |

**AI Settings Fields:**
```json
{
  "nudgeFrequency": "daily | weekly | off",
  "summaryEnabled": true,
  "reflectiveQuestionsEnabled": true,
  "weeklySnapshotEnabled": true
}
```

---

### 5.12 Personalized Learning

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/personalized-learning` | Get AI-curated learning recommendations |

The engine uses:
1. Learner's profile and preferences.
2. Most recent assessment insights (strengths/development areas).
3. Active development plan and goals.
4. Past coaching session topics.
5. Current skill gaps vs. role requirements.

All content types returned: `course`, `webinar`, `learning_path`, `coaching`, `coaching_topic`, `practice`, `assessment`.

---

### 5.13 Notes & Action Items

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/notes` | All notes visible to the learner |
| `GET` | `/api/session-notes/:sessionId` | Notes for a specific coaching session |
| `GET` | `/api/action-items` | All action items for current learner |
| `GET` | `/api/action-items/:id` | Specific action item |
| `PATCH` | `/api/action-items/:id` | Update action item status |
| `GET` | `/api/all-notes` | Consolidated notes across all sessions |

**Action Item Status Values:** `pending`, `in_progress`, `completed`

---

### 5.14 Activities

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/activities` | All activities for current user |
| `GET` | `/api/user-stats` | Aggregated learner statistics |

**Activity Types tracked:**
- `course_start`, `course_complete`
- `goal_create`, `goal_update`, `goal_complete`
- `session_attend`
- `assessment_submit`
- `path_enroll`, `path_complete`
- `webinar_attend`

---

### 5.15 User Profile

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/users/me` | Current user profile |
| `PATCH` | `/api/users/me` | Update profile fields |
| `POST` | `/api/user-profile-image` | Upload profile photo |
| `GET` | `/api/user-preferences` | Get learner preferences |
| `PATCH` | `/api/user-preferences` | Update learning preferences |

**Learner Preferences include:**
- `learningStyle` — e.g. visual, auditory, reading
- `careerGoals` — array of goal strings
- `currentSkillLevel` — beginner / intermediate / advanced
- `preferredPace` — self-paced / structured
- `contentFormat` — video, text, interactive
- `difficultyPreference`

---

### 5.16 Calendar & Meetings

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/calendar` | Upcoming events (sessions + webinars) |
| `GET` | `/api/calendar/ical` | iCal download for all events |
| `GET` | `/api/calendar/google` | Google Calendar add link |
| `GET` | `/api/calendar/outlook` | Outlook Calendar add link |
| `POST` | `/api/jitsi/token` | Generate Jitsi JWT token for a session |
| `GET` | `/api/jitsi/:sessionId` | Get Jitsi meeting info |

---

## 6. Data Models

### User (Learner)
```
id, email, name, userType ("learner"), profileImage,
preferences (JSON), createdAt, updatedAt
```

### Course
```
id, title, description, category, difficulty, estimatedDuration,
thumbnail, contentUrl, contentType ("scorm" | "video" | "document"),
objectives (array), skills (array), createdAt
```

### Learning Path
```
id, title, description, estimatedDuration, difficulty, objectives,
components (JSON: { sequence: [{ type, id, order }] }),
createdAt, updatedAt
```

### Learning Path Assignment
```
id, learningPathId, employeeId, status, progress (0-100),
assignedAt, dueDate
```

### Assessment (360)
```
id, title, description, type ("360" | "micro"), variant,
competencies (array), createdAt
```

### Assessment Assignment
```
id, assessmentId, assignedToUserId, status
("pending" | "in_progress" | "completed"),
completedAt, assignedAt
```

### Development Plan
```
id, userId, title, description, status ("draft" | "in_progress" | "completed"),
focusAreas (array), createdAt, updatedAt
```

### Development Goal
```
id, planId, title, description, status, priority, progress (0-100),
startDate, targetDate, specific, measurable, achievable, relevant,
timeBound, learningPathId, relatedSkill, relatedCompetency,
metrics, notes, createdAt, updatedAt
```

### Coaching Session
```
id, coachId, userId, scheduledAt, duration (minutes), status,
topic, meetingId, meetingUrl, notes, createdAt
```

### AI Session Summary
```
id, sessionId, summary (text), keyThemes (array),
actionItems (array), generatedAt
```

### AI Nudge
```
id, userId, type ("goal_reminder" | "motivational"),
message, isRead, createdAt
```

### AI Weekly Snapshot
```
id, userId, weekStart, weekEnd, summary, highlights (array),
recommendations (array), createdAt
```

---

## 7. Third-Party Integrations

| Service | Purpose |
|---|---|
| **OpenAI (GPT-4o)** | Assessment analysis, session summaries, reflective questions, nudges, weekly snapshots, personalized recommendations, avatar simulator AI |
| **AWS S3** | Document storage, assessment reports, profile images |
| **SendGrid** | Transactional emails: assessment assignments, report sharing, session confirmations |
| **Jitsi Meet** | Embedded video meeting rooms for coaching sessions |
| **Microsoft Teams** | Optional meeting integration for coaching sessions |
| **Google Calendar** | Add coaching sessions and webinars to calendar |
| **Outlook Calendar** | Add coaching sessions and webinars to calendar |
| **iCal** | Universal calendar export |
| **Stripe** | Payment processing (coach engagements) |
| **LinkedIn** | Profile import / OAuth |

---

## 8. Tech Stack Summary

| Layer | Technology |
|---|---|
| **Frontend Framework** | React 18 + TypeScript |
| **Routing** | React Router DOM v6 |
| **UI Components** | shadcn/ui + Tailwind CSS |
| **Icons** | Lucide React, React Icons |
| **State / Data Fetching** | TanStack Query v5 (React Query) |
| **Forms** | React Hook Form + Zod resolver |
| **Backend Framework** | Express.js + TypeScript |
| **Database** | PostgreSQL |
| **ORM** | Drizzle ORM |
| **Validation** | Zod + drizzle-zod |
| **Authentication** | Passport.js + Express Session |
| **AI** | OpenAI Node SDK (GPT-4o) |
| **File Storage** | AWS S3 + Multer |
| **Email** | SendGrid |
| **Video Meetings** | Jitsi Meet SDK |
| **Build Tool** | Vite |

---

*Documentation generated from source code — A3CEND Learner Portal*
