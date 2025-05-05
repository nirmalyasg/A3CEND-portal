# A3cend LMS - Test Cases

This document outlines the test cases for the A3cend Learning Management System, providing a comprehensive testing framework for developers and QA engineers working on the platform.

## Table of Contents

1. [Authentication and User Management](#authentication-and-user-management)
2. [Learning Paths](#learning-paths)
3. [Courses and Content](#courses-and-content)
4. [Assessments](#assessments)
5. [Coaching](#coaching)
6. [Development Plans](#development-plans)
7. [Webinars](#webinars)
8. [Skill Framework](#skill-framework)
9. [External Integrations](#external-integrations)
10. [Performance and Security](#performance-and-security)

## Authentication and User Management

### TC-AUTH-001: User Registration
**Description**: Test user registration process  
**Test Steps**:
1. Navigate to the registration page
2. Enter valid registration details (username, email, password, display name)
3. Submit the registration form
4. Verify success message and redirection
5. Verify confirmation email is sent
6. Verify user exists in the database

**Expected Results**:
- User account is created successfully
- User receives confirmation email
- User can log in with new credentials

### TC-AUTH-002: User Login
**Description**: Test user login process  
**Test Steps**:
1. Navigate to the login page
2. Enter valid credentials for an existing user
3. Submit the login form
4. Verify redirection to appropriate dashboard based on user type

**Expected Results**:
- User is successfully authenticated
- User is redirected to the appropriate dashboard
- User session is established
- Last login timestamp is updated

### TC-AUTH-003: Password Reset
**Description**: Test password reset functionality  
**Test Steps**:
1. Navigate to the login page
2. Click "Forgot Password" link
3. Enter a valid email address
4. Submit the form
5. Receive password reset email
6. Click reset link and set new password
7. Log in with new password

**Expected Results**:
- Password reset email is sent
- Link in email allows user to reset password
- User can log in with new password
- Old password no longer works

### TC-AUTH-004: User Profile Update
**Description**: Test user profile update functionality  
**Test Steps**:
1. Log in as an existing user
2. Navigate to the profile page
3. Update profile information (display name, bio, etc.)
4. Upload a new profile image
5. Save changes
6. Verify updates are reflected immediately

**Expected Results**:
- Profile information is updated successfully
- Profile image is uploaded to S3 and displayed correctly
- Updates are reflected across the platform

## Learning Paths

### TC-LP-001: Create Learning Path
**Description**: Test creation of a new learning path  
**Test Steps**:
1. Log in as an administrator or content creator
2. Navigate to Learning Paths section
3. Click "Create New Learning Path"
4. Enter required information (title, description, duration, difficulty)
5. Add components (courses, assessments, webinars, coaching)
6. Configure completion requirements
7. Save and publish the learning path

**Expected Results**:
- Learning path is created successfully
- All components are properly linked
- Learning path appears in the learning paths list

### TC-LP-002: Assign Learning Path
**Description**: Test assignment of a learning path to users  
**Test Steps**:
1. Log in as an administrator
2. Navigate to a published learning path
3. Click "Assign" button
4. Select users or cohorts to assign the path to
5. Set due date (if applicable)
6. Save the assignment
7. Verify assignment appears for selected users

**Expected Results**:
- Learning path is assigned to selected users
- Users receive notification of the assignment
- Learning path appears in users' assigned paths list

### TC-LP-003: Complete Learning Path
**Description**: Test completion of a learning path by a learner  
**Test Steps**:
1. Log in as a learner with an assigned learning path
2. Navigate to the learning path details
3. Complete each component in sequence
4. Verify completion status is updated after each component
5. Complete all required components
6. Verify overall learning path status changes to "Completed"

**Expected Results**:
- Component completion is tracked correctly
- Overall learning path progress is calculated accurately
- Completion achievements and notifications are triggered

## Courses and Content

### TC-CRS-001: Create Course
**Description**: Test creation of a new course  
**Test Steps**:
1. Log in as an administrator or content creator
2. Navigate to Courses section
3. Click "Create New Course"
4. Enter required information (title, description, duration, difficulty)
5. Add modules and content items
6. Save and publish the course

**Expected Results**:
- Course is created successfully
- All modules and content items are saved
- Course appears in the courses list

### TC-CRS-002: Enroll in Course
**Description**: Test enrollment in a course  
**Test Steps**:
1. Log in as a learner
2. Navigate to available courses
3. Select a course and view details
4. Click "Enroll" button
5. Verify enrollment confirmation
6. Navigate to "My Courses" section

**Expected Results**:
- User is enrolled in the course
- Course appears in the user's enrolled courses list
- Course progress is initialized at 0%

### TC-CRS-003: Complete Course
**Description**: Test completion of a course by a learner  
**Test Steps**:
1. Log in as a learner enrolled in a course
2. Navigate to the course content
3. Complete each module and content item
4. Complete any quizzes or assessments
5. Verify module completion status is updated
6. Complete all modules
7. Verify course status changes to "Completed"

**Expected Results**:
- Module completion is tracked correctly
- Course progress percentage is calculated accurately
- Course completion achievements and notifications are triggered

## Assessments

### TC-ASM-001: Create Standard Assessment
**Description**: Test creation of a standard assessment  
**Test Steps**:
1. Log in as an administrator or content creator
2. Navigate to Assessments section
3. Click "Create New Assessment"
4. Select "Standard Assessment"
5. Enter required information (title, description, instructions)
6. Add questions of various types
7. Configure scoring and passing criteria
8. Save and publish the assessment

**Expected Results**:
- Assessment is created successfully
- All questions are saved with correct answers
- Assessment appears in the assessments list

### TC-ASM-002: Create 360-Degree Assessment
**Description**: Test creation of a 360-degree assessment  
**Test Steps**:
1. Log in as an administrator
2. Navigate to Assessments section
3. Click "Create New Assessment"
4. Select "360-Degree Assessment"
5. Enter required information (title, description)
6. Define competencies to be assessed
7. Create questions for each competency
8. Configure self-assessment and peer assessment sections
9. Save and publish the assessment

**Expected Results**:
- 360-degree assessment is created successfully
- All competencies and questions are saved
- Assessment appears in the 360-degree assessments list

### TC-ASM-003: Assign Assessment
**Description**: Test assignment of an assessment to users  
**Test Steps**:
1. Log in as an administrator
2. Navigate to a published assessment
3. Click "Assign" button
4. Select users or cohorts to assign the assessment to
5. Set due date and notification settings
6. Save the assignment
7. Verify assignment appears for selected users

**Expected Results**:
- Assessment is assigned to selected users
- Users receive notification of the assignment
- Assessment appears in users' assigned assessments list

### TC-ASM-004: Complete Standard Assessment
**Description**: Test completion of a standard assessment by a learner  
**Test Steps**:
1. Log in as a learner with an assigned assessment
2. Navigate to the assessment
3. Start the assessment
4. Answer all questions
5. Submit the assessment
6. View results and feedback

**Expected Results**:
- Assessment responses are saved correctly
- Score is calculated accurately
- Feedback is displayed based on performance
- Assessment status changes to "Completed"

### TC-ASM-005: Complete 360-Degree Assessment
**Description**: Test the full cycle of a 360-degree assessment  
**Test Steps**:
1. Log in as a learner assigned a 360-degree assessment
2. Complete the self-assessment portion
3. Nominate peers and managers as respondents
4. Log in as a respondent
5. Complete the assessment for the learner
6. Repeat for multiple respondents
7. Log in as the original learner
8. View the compiled 360-degree feedback

**Expected Results**:
- Self-assessment is completed successfully
- Respondents receive notifications and can complete their assessments
- All responses are collected and compiled
- Learner can view comprehensive feedback and report

### TC-ASM-006: Generate Assessment Report
**Description**: Test generation of an assessment report  
**Test Steps**:
1. Log in as an administrator or coach
2. Navigate to a completed assessment
3. Click "Generate Report" button
4. View the report preview
5. Download the report as PDF

**Expected Results**:
- Report is generated successfully
- Report contains accurate assessment data
- PDF download works correctly
- Report is stored in S3 for future access

## Coaching

### TC-COACH-001: Schedule Coaching Session
**Description**: Test scheduling of a coaching session  
**Test Steps**:
1. Log in as a learner
2. Navigate to Coaching section
3. Select a coach from the available list
4. View coach's availability
5. Select an available time slot
6. Enter session topic and notes
7. Confirm the booking

**Expected Results**:
- Coaching session is scheduled successfully
- Calendar invites are sent to both learner and coach
- Session appears in both users' upcoming sessions

### TC-COACH-002: Conduct Coaching Session
**Description**: Test the coaching session process  
**Test Steps**:
1. Log in as a coach with a scheduled session
2. Navigate to upcoming sessions
3. Join the session at the scheduled time
4. Use the video conferencing tool
5. Take notes during the session
6. Create action items
7. End the session and save notes

**Expected Results**:
- Video conferencing works correctly
- Session notes are saved successfully
- Action items are created and assigned to the learner
- Session status is updated to "Completed"

### TC-COACH-003: Manage Coach Availability
**Description**: Test management of coach availability  
**Test Steps**:
1. Log in as a coach
2. Navigate to availability settings
3. Set regular availability hours
4. Block off specific dates or times
5. Save availability settings
6. Verify changes are reflected in booking calendar

**Expected Results**:
- Availability settings are saved correctly
- Blocked times are not available for booking
- Only available slots are shown to learners

### TC-COACH-004: Track Action Items
**Description**: Test tracking of coaching action items  
**Test Steps**:
1. Log in as a learner with assigned action items
2. Navigate to action items list
3. View details of an action item
4. Mark an action item as in-progress
5. Complete an action item
6. Add comments to an action item
7. Verify status changes are reflected

**Expected Results**:
- Action item status changes are saved correctly
- Coaches can see learner progress on action items
- Notifications are sent for action item updates

## Development Plans

### TC-DEV-001: Create Development Plan
**Description**: Test creation of a development plan  
**Test Steps**:
1. Log in as a learner
2. Navigate to Development section
3. Click "Create Development Plan"
4. Select focus areas based on assessment results
5. Set goals for each focus area
6. Specify timeline and metrics
7. Save the development plan

**Expected Results**:
- Development plan is created successfully
- Focus areas and goals are saved correctly
- Development plan appears in the user's plans list

### TC-DEV-002: Update Development Plan Progress
**Description**: Test updating progress on a development plan  
**Test Steps**:
1. Log in as a learner with an active development plan
2. Navigate to the development plan details
3. Update progress on a specific goal
4. Add comments or reflections
5. Save changes
6. Verify progress updates are reflected

**Expected Results**:
- Goal progress is updated correctly
- Comments and reflections are saved
- Overall plan progress is recalculated

### TC-DEV-003: Link Learning Activities to Development Plan
**Description**: Test linking of learning activities to a development plan  
**Test Steps**:
1. Log in as a learner with an active development plan
2. Navigate to a course, webinar, or assessment
3. Link the activity to a development plan goal
4. Complete the learning activity
5. Verify goal progress is updated automatically

**Expected Results**:
- Learning activity is linked to the development plan goal
- Completion of the activity updates goal progress
- Links are visible in both the activity and development plan views

## Webinars

### TC-WEB-001: Create Webinar
**Description**: Test creation of a webinar  
**Test Steps**:
1. Log in as an administrator or content creator
2. Navigate to Webinars section
3. Click "Create New Webinar"
4. Enter required information (title, description, date, time, duration)
5. Upload related materials
6. Configure registration settings
7. Save and publish the webinar

**Expected Results**:
- Webinar is created successfully
- All materials are uploaded and linked
- Webinar appears in the upcoming webinars list

### TC-WEB-002: Register for Webinar
**Description**: Test registration for a webinar  
**Test Steps**:
1. Log in as a learner
2. Navigate to available webinars
3. Select a webinar and view details
4. Click "Register" button
5. Verify registration confirmation
6. Check email for calendar invite

**Expected Results**:
- User is registered for the webinar
- Calendar invite is sent with correct details
- Webinar appears in the user's registered webinars list

### TC-WEB-003: Conduct Live Webinar
**Description**: Test conducting a live webinar  
**Test Steps**:
1. Log in as a webinar presenter
2. Navigate to upcoming webinars
3. Start the webinar at the scheduled time
4. Use the video conferencing tool
5. Share presentation materials
6. Interact with attendees
7. End the webinar and save recording

**Expected Results**:
- Video conferencing works correctly
- Presentation sharing works correctly
- Attendee interaction features work correctly
- Recording is saved and processed

### TC-WEB-004: Access Webinar Recording
**Description**: Test access to a webinar recording  
**Test Steps**:
1. Log in as a learner
2. Navigate to past webinars
3. Select a webinar with a recording
4. Click "View Recording" button
5. Watch the webinar recording
6. Download related materials

**Expected Results**:
- Webinar recording loads and plays correctly
- Related materials can be downloaded
- Viewing progress is tracked

## Skill Framework

### TC-SKILL-001: Configure Skill Framework
**Description**: Test configuration of the skill framework  
**Test Steps**:
1. Log in as an administrator
2. Navigate to Skill Framework section
3. Add a new skill or competency
4. Define skill levels and criteria
5. Associate the skill with departments and roles
6. Save the skill framework changes

**Expected Results**:
- Skill is added to the framework successfully
- Skill levels and criteria are saved correctly
- Skill associations with departments and roles are established

### TC-SKILL-002: Import Lominger Competencies
**Description**: Test import of Lominger competencies  
**Test Steps**:
1. Log in as an administrator
2. Navigate to the Lominger import page
3. Upload the Lominger competencies file
4. Map competencies to the existing framework
5. Execute the import
6. Verify imported competencies

**Expected Results**:
- Lominger competencies are imported successfully
- Mappings to the existing framework are established
- Competencies are available for use in assessments

### TC-SKILL-003: View Skill Analytics
**Description**: Test viewing of skill analytics  
**Test Steps**:
1. Log in as a learner or coach
2. Navigate to Skill Analytics section
3. View skill proficiency levels
4. Compare skills to role requirements
5. View skill development over time
6. Generate skill analytics report

**Expected Results**:
- Skill proficiency levels are displayed correctly
- Skill gaps are highlighted accurately
- Skill development trends are visualized correctly
- Report generation works properly

## External Integrations

### TC-INT-001: OpenAI Integration
**Description**: Test integration with OpenAI for assessment analysis  
**Test Steps**:
1. Log in as an administrator
2. Configure OpenAI API settings
3. Run a test assessment analysis
4. Verify the analysis results
5. Check error handling with invalid API keys

**Expected Results**:
- OpenAI integration works correctly
- Assessment analysis produces meaningful insights
- Error handling works properly

### TC-INT-002: AWS S3 Integration
**Description**: Test integration with AWS S3 for file storage  
**Test Steps**:
1. Log in as an administrator
2. Configure AWS S3 settings
3. Upload a test file (profile image, course material, etc.)
4. Verify file is stored in S3
5. Access the file through the application
6. Delete the file and verify removal

**Expected Results**:
- S3 integration works correctly
- Files are uploaded and stored properly
- File access works correctly
- File deletion works properly

### TC-INT-003: SendGrid Integration
**Description**: Test integration with SendGrid for email notifications  
**Test Steps**:
1. Log in as an administrator
2. Configure SendGrid API settings
3. Send a test email notification
4. Verify delivery and formatting
5. Test calendar invite email
6. Check error handling with invalid API keys

**Expected Results**:
- SendGrid integration works correctly
- Email notifications are sent properly
- Calendar invites are formatted correctly
- Error handling works properly

### TC-INT-004: Jitsi Integration
**Description**: Test integration with Jitsi for video conferencing  
**Test Steps**:
1. Log in as an administrator
2. Configure Jitsi settings
3. Create a test meeting room
4. Join the room and test video/audio
5. Test screen sharing and chat functions
6. End the meeting and verify recording (if enabled)

**Expected Results**:
- Jitsi integration works correctly
- Video and audio streaming works properly
- Meeting functionality (screen share, chat) works correctly
- Meeting recording works if enabled

## Performance and Security

### TC-PERF-001: Page Load Performance
**Description**: Test page load performance  
**Test Steps**:
1. Measure load time for key pages (dashboard, course list, etc.)
2. Test with various network conditions
3. Verify lazy loading of images and content
4. Check for render-blocking resources

**Expected Results**:
- Pages load within acceptable time limits (< 3 seconds)
- Lazy loading works correctly for images and content
- No significant render-blocking resources

### TC-PERF-002: Database Query Performance
**Description**: Test database query performance  
**Test Steps**:
1. Monitor query execution times
2. Test with larger datasets
3. Verify indexed queries perform well
4. Check for n+1 query problems

**Expected Results**:
- Queries execute within acceptable time limits
- No significant query performance degradation with larger datasets
- No n+1 query problems

### TC-SEC-001: Authentication Security
**Description**: Test authentication security  
**Test Steps**:
1. Test password strength requirements
2. Attempt password brute force attacks
3. Test session timeout and invalidation
4. Verify CSRF protection

**Expected Results**:
- Password strength requirements are enforced
- Brute force protection is active
- Sessions timeout correctly and can be invalidated
- CSRF protection is active

### TC-SEC-002: Authorization Controls
**Description**: Test authorization controls  
**Test Steps**:
1. Log in as different user types
2. Attempt to access unauthorized resources
3. Verify API endpoint permission checks
4. Test direct URL access to restricted pages

**Expected Results**:
- Users cannot access unauthorized resources
- API endpoints properly check permissions
- Direct URL access to restricted pages is blocked

### TC-SEC-003: Data Protection
**Description**: Test data protection measures  
**Test Steps**:
1. Verify sensitive data encryption
2. Test database backup and restore
3. Verify secure storage of API keys and credentials
4. Check for data leakage in API responses

**Expected Results**:
- Sensitive data is properly encrypted
- Database backup and restore works correctly
- API keys and credentials are securely stored
- No sensitive data is leaked in API responses

## Existing Test Scripts

The platform includes several test scripts for automated testing. Here are some of the key scripts:

### Assessment Testing
- `test-assessment-insights-api.js`: Tests the assessment insights API functionality
- `test-user-assessment-analysis.js`: Tests the user assessment analysis functionality
- `simplified-user-insights.js`: Tests a simplified version of the assessment insights

### Calendar Testing
- `test-calendar-invites.js`: Tests the calendar invite functionality
- `test-calendar-direct.js`: Tests direct calendar functionality
- `test-calendar-functionality.js`: Tests overall calendar functionality

### Development Plan Testing
- `debug-focus-areas.js`: Tests focus areas in development plans
- `add-focus-areas.js`: Tests adding focus areas to development plans
- `fix-development-plan-focus-areas.js`: Tests fixes for focus area storage

### Coaching Testing
- `test-calendar-email.js`: Tests email notifications for coaching sessions
- `coaching-session-fix.js`: Tests fixes for coaching session functionality
- `test-coach-to-learners.js`: Tests coach-learner assignments

### Content Testing
- `refresh-course-content-urls.js`: Tests refreshing course content URLs
- `clean-course-content.js`: Tests cleaning up course content

### Integration Testing
- `test-sendgrid.js`: Tests SendGrid email integration
- `test-bedrock.js`: Tests AWS Bedrock integration
- `test-openai.js`: Tests OpenAI integration

## Test Environments

The A3cend LMS can be tested in the following environments:

### Development Environment
- Purpose: For developers to test changes during development
- Data: Sample test data
- URL: Development server or local environment

### Staging Environment
- Purpose: For thorough testing before production deployment
- Data: Clone of production data with sensitive information anonymized
- URL: Staging server

### Production Environment
- Purpose: The live environment used by end users
- Data: Real user data
- URL: Production server

## Test Data Management

### Test User Accounts
The system includes several test user accounts for different roles:

1. **Admin User**
   - Username: admin
   - Password: admin@123
   - Role: Administrator

2. **Coach User**
   - Username: coach
   - Password: coach@123
   - Role: Coach

3. **Learner User**
   - Username: learner
   - Password: learner@123
   - Role: Learner

### Sample Data Creation Scripts
- `create-coach-users.js`: Creates test coach user accounts
- `add-focus-areas-to-current-user.js`: Adds focus areas to a development plan
- `setup-test-dev-paths.js`: Sets up test data for development paths