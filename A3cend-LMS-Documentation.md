# A3cend Learning Management System - Comprehensive Documentation

## Table of Contents
1. [Introduction](#introduction)
2. [System Architecture](#system-architecture)
3. [User Types](#user-types)
4. [Database Schema](#database-schema)
5. [Core Features](#core-features)
   - [Authentication and User Management](#authentication-and-user-management)
   - [Learning Paths](#learning-paths)
   - [Skills and Competencies](#skills-and-competencies)
   - [Courses and Content](#courses-and-content)
   - [Assessments](#assessments)
   - [Coaching](#coaching)
   - [Development Plans](#development-plans)
   - [Webinars](#webinars)
   - [Reporting and Analytics](#reporting-and-analytics)
6. [Integration Points](#integration-points)
7. [Technical Implementation Details](#technical-implementation-details)
8. [API Reference](#api-reference)
9. [Testing](#testing)
10. [Troubleshooting](#troubleshooting)

## Introduction

A3cend is an advanced AI-powered Learning Management System designed to transform workforce development through intelligent skill assessment and adaptive learning experiences. The platform provides comprehensive coaching and skill development tools with enhanced AI-driven communication capabilities, focusing on robust learning path management and personalized skill tracking.

### Core Technologies
- **Frontend**: React with TypeScript and Tailwind CSS
- **Backend**: Express.js with TypeScript
- **Database**: PostgreSQL with Neon serverless database
- **Cloud Storage**: AWS S3 for profile images and document storage
- **AI Integration**: OpenAI API for intelligent recommendations and assessments
- **Email Services**: SendGrid for email notifications and calendar invites
- **Calendar Management**: iCal for calendar event management
- **Meeting Integration**: Jitsi for video conferencing

## System Architecture

The A3cend LMS follows a modern full-stack JavaScript architecture:

1. **Frontend Layer**
   - React with TypeScript for type safety
   - Tailwind CSS and shadcn/ui for responsive design
   - TanStack Query for data fetching and state management
   - Wouter for client-side routing
   - React Hook Form with Zod for form validation

2. **Backend Layer**
   - Express.js server with TypeScript
   - RESTful API endpoints for data operations
   - Authentication middleware using Passport.js
   - Centralized routing in server/routes.ts

3. **Database Layer**
   - PostgreSQL database with Neon serverless
   - Drizzle ORM for database operations
   - Migration management with Drizzle-kit

4. **Storage Layer**
   - AWS S3 for file storage (documents, profile images, etc.)
   - Storage interface for consistent data operations

5. **Integration Layer**
   - OpenAI API for AI-driven assessments and recommendations
   - SendGrid for email communications
   - Jitsi API for video conferencing

## User Types

The A3cend LMS supports several user types, each with specific roles and permissions:

### 1. Learners
- Standard users who engage with learning content
- Can take assessments, enroll in courses, and attend webinars
- Have personalized learning paths and development plans
- Can schedule and attend coaching sessions

### 2. Coaches
- Provide guidance and mentorship to learners
- Can schedule and conduct coaching sessions
- Have access to insights about their assigned learners
- Can view and update coaching notes and action items

### 3. Administrators
- Full system access with management capabilities
- Can create and manage courses, assessments, and webinars
- Manage user accounts and permissions
- Configure system settings and integrations
- Access analytics and reporting functions

### 4. Content Creators
- Create and manage learning content
- Design assessments and learning paths
- Upload and organize educational materials

## Database Schema

The system uses a comprehensive database schema with many interconnected tables. Here are the main data entities:

### Core User Data
- **users**: User accounts and authentication details
- **user_profiles**: Extended user information and preferences
- **departments**: Organizational departments
- **roles**: Job roles within departments

### Learning Content
- **courses**: Core course information
- **course_modules**: Modules within courses
- **course_content**: Actual content items within modules
- **webinars**: Live or recorded training sessions
- **learning_paths**: Structured sequences of learning components

### Coaching and Development
- **coaches**: Coach profiles and specializations
- **coaching_sessions**: Scheduled coaching interactions
- **session_notes**: Notes and documentation from coaching sessions
- **action_items**: Follow-up tasks from coaching sessions
- **development_plans**: Personalized development plans
- **user_goals**: Individual learning and development goals

### Assessment and Skills
- **assessments**: Assessment templates and configurations
- **assessment_assignments**: Assignments of assessments to users
- **assessment_responses**: User responses to assessments
- **assessment_reports**: Generated reports from assessments
- **skills**: Skills tracked within the system
- **detailed_skills**: More comprehensive skill descriptions
- **skill_framework**: Skills organized by department and role
- **competency_areas**: Groupings of related skills

### Tracking and Progress
- **enrollments**: Course enrollments
- **event_registrations**: Webinar registrations
- **user_achievements**: Recognition of learning milestones
- **learning_path_progress**: Progress tracking for learning paths
- **user_documents**: Documents associated with users

## Core Features

### Authentication and User Management

The authentication system uses secure, session-based authentication with the following features:

- User registration with email verification
- Secure password handling with bcrypt hashing
- Role-based access control for different user types
- Profile management including profile images stored in S3
- Password reset functionality via email

Code references:
- Authentication routes: `server/routes/auth.ts`
- User management: `server/routes/users.ts`
- Front-end authentication: `client/src/hooks/use-auth.tsx`

### Learning Paths

Learning paths are structured sequences of learning activities designed to develop specific skills or competencies:

- Personalized learning paths assigned to users based on role or skill gaps
- Multiple component types: courses, assessments, webinars, and coaching
- Progress tracking and completion status
- Path recommendations based on assessment results

Key implementations:
- Learning path management: `server/routes/learning-paths.ts`
- Learning path progress: `server/routes/learning-path-progress.ts`
- Front-end components: `client/src/pages/learning-paths-page.tsx`

### Skills and Competencies

The skills framework forms the foundation of the learning system:

- Comprehensive skill taxonomy organized by departments and roles
- Lominger competency framework integration
- Skill levels: foundational, intermediate, advanced, transformative
- Skill gap analysis using AI
- Skill mapping to learning content

Related files:
- Skill framework: `server/utils/skill-framework-import.ts`
- Lominger competencies: `server/utils/lominger-competencies-import.ts`
- Skill analytics: `server/routes/skill-analytics.ts`

### Courses and Content

The course management system includes:

- Structured courses with modules and content items
- Rich content types: text, video, files, external links
- Enrollment and progress tracking
- Discussion forums and interaction tools
- Course recommendation engine

Implementation details:
- Course management: `server/routes/courses.ts`
- Content management: `server/routes/content-routes.ts`
- Enrollment tracking: `server/routes/enrollments.ts`

### Assessments

The assessment system is a key differentiator, featuring:

- Standard assessments for skill verification
- 360-degree feedback assessments based on Lominger competencies
- AI-driven assessment analysis and insights
- PDF report generation with visual comparisons
- Detailed strengths and development areas identification

Key components:
- Assessment management: `server/routes/assessments.ts`
- 360-degree assessments: `server/routes/assessment-360.ts`
- Assessment insights: `server/routes/assessment-insights.ts`
- Assessment reports: `server/routes/assessment-report.ts`

### Coaching

The coaching system provides personalized guidance:

- Coach profile management and expertise areas
- Session scheduling with calendar integration
- Video conferencing integration (Jitsi)
- Session notes and action item tracking
- Calendar invites via SendGrid/iCal
- Coach-learner assignment and management

Implementation:
- Coaching sessions: `server/routes/coaching-sessions.ts`
- Session notes: `server/routes/session-notes-routes.ts`
- Action items: `server/routes/action-item-routes.ts`
- Calendar integration: `server/utils/calendar.ts`

### Development Plans

Development plans offer structured paths for skill improvement:

- AI-recommended development areas based on assessments
- Focus area selection for targeted development
- Goal setting and tracking
- Integration with learning paths and coaching
- Progress tracking and completion status

Key files:
- Development plans: `server/routes/development-plans.ts`
- User goals: `server/routes/user-goals.ts`

### Webinars

The webinar system supports live and recorded training:

- Webinar scheduling and management
- Registration and attendance tracking
- Video integration
- Materials distribution
- Webinar recording access

Implementation:
- Webinar management: `server/routes/webinars.ts`
- Webinar registration: `server/routes/webinar-registrations.ts`

### Reporting and Analytics

Comprehensive analytics and reporting tools:

- User progress dashboards
- Skills gap analysis at individual and organizational levels
- Assessment insights and recommendations
- Learning content effectiveness metrics
- Coaching effectiveness tracking
- PDF report generation

Key implementations:
- Reports generation: `server/routes/reports.ts`
- Analytics: `server/routes/analytics.ts`
- Dashboard data: `server/routes/dashboard-api.ts`

## Integration Points

The system integrates with several external services:

### OpenAI API
- Used for assessment analysis and insights
- Skill gap analysis and recommendations
- Learning path suggestions
- Implementation in `server/utils/openai.ts`

### AWS S3
- Profile image storage
- Assessment report PDFs
- Course materials and resources
- Configuration in `server/utils/s3.ts`

### SendGrid
- Email notifications for various system events
- Calendar invites for coaching sessions
- Password reset links
- Implementation in `server/utils/mail.ts`

### Jitsi
- Video conferencing for coaching sessions
- JWT token generation for secure meetings
- Front-end integration using Jitsi SDK
- Configuration in `server/routes/jitsi.ts`

### Microsoft Teams (Optional)
- Alternative meeting platform
- Configuration in Teams integration pages
- Implementation in `server/routes/teams-integration.ts`

## Technical Implementation Details

### Frontend Architecture

The frontend is built using React with TypeScript and follows these patterns:

1. **Component Structure**
   - UI components in `client/src/components`
   - Page components in `client/src/pages`
   - Hooks in `client/src/hooks`
   - Context providers in `client/src/contexts`

2. **Data Fetching**
   - TanStack Query for data fetching and caching
   - Custom hooks for API interactions
   - Optimistic updates for better user experience

3. **Routing**
   - Wouter for lightweight client-side routing
   - Protected routes for authentication
   - Route parameters for dynamic content

4. **Forms and Validation**
   - React Hook Form for form state management
   - Zod for schema validation
   - Shadcn UI form components

### Backend Architecture

The backend follows RESTful API principles with Express.js:

1. **Route Organization**
   - Central routing configuration in `server/routes.ts`
   - Feature-specific routes in `server/routes/` directory
   - Authentication middleware for protected routes

2. **Database Access**
   - Drizzle ORM for type-safe database operations
   - Storage interface in `server/storage.ts` for consistent data access
   - Transaction support for complex operations

3. **Error Handling**
   - Consistent error response format
   - Detailed error logging
   - Proper HTTP status codes

4. **File Handling**
   - S3 integration for file storage
   - Secure URL generation for file access
   - File type validation and scanning

### Database Migrations

Database schema changes are managed through Drizzle migrations:

1. **Migration Process**
   - Generate migrations with `npm run db:generate`
   - Apply migrations with `npm run db:push`
   - Schema definition in `shared/schema.ts`

2. **Schema Design**
   - Foreign key relationships for data integrity
   - Indexes for query performance
   - JSON columns for flexible data structures

## API Reference

The A3cend LMS exposes a comprehensive RESTful API:

### Authentication Endpoints
- `POST /api/auth/login` - Authenticate user
- `POST /api/auth/logout` - End user session
- `POST /api/auth/register` - Create new user account
- `POST /api/auth/forgot-password` - Initiate password reset
- `POST /api/auth/reset-password` - Complete password reset

### User Management
- `GET /api/users` - List users (admin only)
- `GET /api/users/:id` - Get user details
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user
- `GET /api/profiles` - Get user profiles

### Course Management
- `GET /api/courses` - List courses
- `POST /api/courses` - Create course
- `GET /api/courses/:id` - Get course details
- `PUT /api/courses/:id` - Update course
- `DELETE /api/courses/:id` - Delete course
- `GET /api/courses/enrolled` - Get enrolled courses for current user

### Assessment Management
- `GET /api/assessments` - List assessments
- `POST /api/assessments` - Create assessment
- `GET /api/assessments/:id` - Get assessment details
- `PUT /api/assessments/:id` - Update assessment
- `DELETE /api/assessments/:id` - Delete assessment
- `GET /api/assessments-360` - Get 360-degree assessments
- `GET /api/assessment-insights/:assignmentId` - Get assessment insights
- `GET /api/assessment-report/:assignmentId` - Get assessment report

### Coaching
- `GET /api/coaching-sessions` - List coaching sessions
- `POST /api/coaching-sessions` - Create coaching session
- `GET /api/coaching-sessions/:id` - Get session details
- `PATCH /api/coaching-sessions/:id` - Update session
- `GET /api/coaches` - List coaches
- `GET /api/coaches/:id` - Get coach details
- `GET /api/coach-learner-assignments` - Get coach-learner assignments

### Learning Paths
- `GET /api/learning-paths` - List learning paths
- `POST /api/learning-paths` - Create learning path
- `GET /api/learning-paths/:id` - Get learning path details
- `PUT /api/learning-paths/:id` - Update learning path
- `DELETE /api/learning-paths/:id` - Delete learning path
- `GET /api/learning-paths/assigned` - Get assigned learning paths for current user
- `GET /api/learning-paths/components/:pathId` - Get components of a learning path

### Skills and Competencies
- `GET /api/skills` - List skills
- `GET /api/competencies` - List competencies
- `GET /api/skill-framework` - Get skill framework by department and role
- `GET /api/skill-analytics` - Get skill gap analysis for current user

### Development Plans
- `GET /api/development-plans` - List development plans
- `POST /api/development-plans` - Create development plan
- `GET /api/development-plans/:id` - Get development plan details
- `PUT /api/development-plans/:id` - Update development plan
- `GET /api/user-goals` - Get user goals
- `POST /api/user-goals` - Create user goal

### Reports and Analytics
- `GET /api/reports/assessment/:assignmentId` - Generate assessment report
- `GET /api/reports/user-progress/:userId` - Generate user progress report
- `GET /api/analytics/dashboard` - Get dashboard analytics data
- `GET /api/user-stats` - Get statistics for current user

## Testing

The application includes various test scripts and debugging tools:

### Test Scripts
- `test-assessment-insights-api.js` - Tests assessment insights functionality
- `test-calendar-invites.js` - Tests calendar invite functionality
- `test-user-assessment-analysis.js` - Tests user assessment analysis
- `simplified-user-insights.js` - Simplified version of assessment insights

### Debugging Tools
- `debug-focus-areas.js` - Debugging tool for development plan focus areas
- `debug-assessment-improved` - Improved debugging tools for assessment functionality
- `test-calendar-direct.js` - Direct testing of calendar functionality

### Test Data Scripts
- `create-coach-users.js` - Creates test coach user accounts
- `add-focus-areas.js` - Adds focus areas to development plans
- `setup-test-dev-paths.js` - Sets up test data for development paths

## Troubleshooting

Common issues and their solutions:

### Database Connection Issues
- Check database credentials in environment variables
- Ensure PostgreSQL service is running
- Verify network connectivity to Neon database

### API Errors
- Check authentication status and session cookies
- Verify required parameters in API requests
- Review server logs for detailed error messages

### Calendar Invite Problems
- Ensure SendGrid API key is properly configured
- Check email addresses for validity
- Verify calendar.ts implementation for correct iCal format

### Assessment Report Generation
- Verify OpenAI API key is valid
- Ensure assessment responses exist for the assignment
- Check S3 configuration for report storage

### File Upload Issues
- Confirm AWS S3 credentials are correct
- Check bucket permissions and CORS configuration
- Verify file size and type restrictions

### Meeting Integration Issues
- Check Jitsi configuration and credentials
- Verify meeting URL format
- Ensure proper JWT token generation for secure meetings