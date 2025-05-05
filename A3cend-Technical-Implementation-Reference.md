# A3cend LMS - Technical Implementation Reference

This document provides detailed technical information about the A3cend LMS codebase, including file structure, implementation details, and code references for developers who will be working on the platform.

## Table of Contents

1. [Directory Structure](#directory-structure)
2. [Key Files and Their Purpose](#key-files-and-their-purpose)
3. [Database Schema and Models](#database-schema-and-models)
4. [API Endpoints Implementation](#api-endpoints-implementation)
5. [Frontend Components](#frontend-components)
6. [Authentication Implementation](#authentication-implementation)
7. [External Integrations](#external-integrations)
8. [Testing and Utilities](#testing-and-utilities)
9. [Development Workflow](#development-workflow)
10. [Common Code Patterns](#common-code-patterns)

## Directory Structure

The A3cend LMS follows a standard full-stack JavaScript project structure:

### Root Directory
```
/
├── client/               # Frontend React application
├── server/               # Backend Express application
├── shared/               # Shared code (types, schema)
├── migrations/           # Database migration files
├── public/               # Static files
├── node_modules/         # Dependencies
├── package.json          # Project configuration
├── drizzle.config.ts     # Drizzle ORM configuration
├── tsconfig.json         # TypeScript configuration
└── vite.config.ts        # Vite configuration
```

### Client Directory
```
client/
├── src/
│   ├── components/       # Reusable React components
│   │   ├── ui/           # Shadcn UI components
│   │   ├── layout/       # Layout components
│   │   ├── assessments/  # Assessment-related components
│   │   ├── coaching/     # Coaching-related components
│   │   └── ...
│   ├── contexts/         # React Context providers
│   ├── hooks/            # Custom React hooks
│   ├── lib/              # Utility functions and libraries
│   ├── pages/            # Page components
│   ├── App.tsx           # Main application component
│   ├── index.css         # Global styles
│   └── main.tsx          # Entry point
```

### Server Directory
```
server/
├── routes/               # API route handlers
│   ├── auth.ts           # Authentication routes
│   ├── coaching-sessions.ts # Coaching session routes
│   ├── assessment-360.ts # 360 assessment routes
│   └── ...
├── utils/                # Utility functions
│   ├── openai.ts         # OpenAI integration utilities
│   ├── s3.ts             # AWS S3 utilities
│   ├── mail.ts           # SendGrid email utilities
│   ├── calendar.ts       # Calendar functionality
│   └── ...
├── storage.ts            # Database interface
├── routes.ts             # Main routes configuration
├── vite.ts               # Vite server middleware
└── index.ts              # Server entry point
```

### Shared Directory
```
shared/
├── schema.ts             # Database schema definitions
└── types/                # Shared TypeScript types
```

## Key Files and Their Purpose

### Core Configuration Files
- **`package.json`**: Project configuration including dependencies and scripts
- **`drizzle.config.ts`**: Drizzle ORM configuration for database interactions
- **`tsconfig.json`**: TypeScript compiler configuration
- **`vite.config.ts`**: Vite bundler configuration
- **`shared/schema.ts`**: Database schema definition for Drizzle ORM

### Backend Core Files
- **`server/index.ts`**: Entry point for the Express server
- **`server/routes.ts`**: Main routes configuration that mounts all API endpoints
- **`server/storage.ts`**: Database storage interface that implements CRUD operations for all entities
- **`server/utils/openai.ts`**: OpenAI integration for assessment analysis
- **`server/utils/s3.ts`**: AWS S3 integration for file storage
- **`server/utils/mail.ts`**: SendGrid integration for email notifications
- **`server/utils/calendar.ts`**: Calendar functionality for coaching sessions

### Frontend Core Files
- **`client/src/main.tsx`**: Entry point for the React application
- **`client/src/App.tsx`**: Main application component with route definitions
- **`client/src/hooks/use-auth.tsx`**: Authentication hook and context provider
- **`client/src/lib/queryClient.ts`**: TanStack Query client configuration

## Database Schema and Models

The database schema is defined in `shared/schema.ts` using Drizzle ORM. Here's a reference to key model definitions:

### User-Related Models
```typescript
// User table definition
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  displayName: text("display_name").notNull(),
  userType: text("user_type").default("learner").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// User profile table definition
export const userProfiles = pgTable("user_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  departmentId: integer("department_id"),
  jobTitle: text("job_title"),
  profileImage: text("profile_image"),
  bio: text("bio"),
  location: text("location"),
  skills: jsonb("skills").default({}),
  extractedSkills: text("extracted_skills").array(),
  interests: text("interests").array(),
  experienceLevel: text("experience_level"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});
```

### Learning Content Models
```typescript
// Course table definition
export const courses = pgTable("courses", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  thumbnail: text("thumbnail"),
  durationMinutes: integer("duration_minutes").notNull(),
  difficulty: text("difficulty").notNull(),
  prerequisites: text("prerequisites").array(),
  createdBy: integer("created_by").references(() => users.id),
  isPublished: boolean("is_published").default(false).notNull(),
  publishedAt: timestamp("published_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Learning path table definition
export const learningPaths = pgTable("learning_paths", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  duration: integer("duration").notNull(),
  thumbnail: text("thumbnail"),
  category: text("category").notNull(),
  difficulty: text("difficulty").notNull(),
  createdBy: integer("created_by").references(() => users.id),
  isPublished: boolean("is_published").default(false).notNull(),
  components: jsonb("components").default({}),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});
```

### Assessment Models
```typescript
// Assessment table definition
export const assessments = pgTable("assessments", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  type: text("type").notNull(),
  instructions: text("instructions"),
  timeLimit: integer("time_limit"),
  passingScore: integer("passing_score"),
  questions: jsonb("questions").default([]),
  createdBy: integer("created_by").references(() => users.id),
  isPublished: boolean("is_published").default(false).notNull(),
  is360Assessment: boolean("is_360_assessment").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Assessment assignment table definition
export const assessmentAssignments = pgTable("assessment_assignments", {
  id: serial("id").primaryKey(),
  assessmentId: integer("assessment_id").notNull().references(() => assessments.id),
  assignedToUserId: integer("assigned_to_user_id").notNull().references(() => users.id),
  assignedByUserId: integer("assigned_by_user_id").references(() => users.id),
  status: text("status").notNull().default("pending"),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  expiresAt: timestamp("expires_at"),
  score: integer("score"),
  feedback: text("feedback"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});
```

### Coaching Models
```typescript
// Coach table definition
export const coaches = pgTable("coaches", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  email: text("email").notNull(),
  bio: text("bio").notNull(),
  briefProfile: text("brief_profile"),
  linkedinProfile: text("linkedin_profile"),
  skills: text("skills").array(),
  expertiseAreas: text("expertise_areas").array(),
  profileImage: text("profile_image"),
  availability: jsonb("availability").default({}),
  pricingRate: text("pricing_rate"),
  maxCoachees: integer("max_coachees").default(10),
  educationDegrees: text("education_degrees").array(),
  educationInstitutions: text("education_institutions").array(),
  educationSpecializations: text("education_specializations").array(),
  educationYears: text("education_years").array(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Coaching session table definition
export const coachingSessions = pgTable("coaching_sessions", {
  id: serial("id").primaryKey(),
  coachId: integer("coach_id").notNull().references(() => coaches.id),
  userId: integer("user_id").notNull().references(() => users.id),
  topic: text("topic").notNull(),
  scheduledAt: timestamp("scheduled_at").notNull(),
  durationMinutes: integer("duration_minutes").default(60).notNull(),
  status: text("status").default("scheduled").notNull(),
  notes: text("notes"),
  meetingUrl: text("meeting_url"),
  meetingType: text("meeting_type").default("jitsi"),
  feedbackRating: integer("feedback_rating"),
  feedbackNotes: text("feedback_notes"),
  calendarEventId: text("calendar_event_id"),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});
```

## API Endpoints Implementation

The API endpoints are defined in various files within the `server/routes/` directory. Here are key implementations:

### Authentication Endpoints
File: `server/routes/auth.ts`
```typescript
// Login endpoint
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    // User authentication logic
    // ...
    return res.json({ success: true, user });
  } catch (error) {
    // Error handling
  }
});

// Additional authentication endpoints
// ...
```

### Coaching Session Endpoints
File: `server/routes/coaching-sessions.ts` or `fixed-routes.ts`
```typescript
// Get coaching sessions for current user
router.get("/", async (req, res) => {
  try {
    const userId = req.session.userId;
    // Fetch coaching sessions logic
    // ...
    return res.json({ success: true, data: sessions });
  } catch (error) {
    // Error handling
  }
});

// Create a new coaching session
router.post("/", async (req, res) => {
  try {
    const userId = req.session.userId;
    const { coachId, topic, scheduledDate, durationMinutes } = req.body;
    // Create coaching session logic
    // ...
    return res.status(201).json({ success: true, data: newSession });
  } catch (error) {
    // Error handling
  }
});

// Additional coaching session endpoints
// ...
```

### Assessment Endpoints
File: `server/routes/assessments.ts` and `server/routes/assessment-360.ts`
```typescript
// Get assessments
router.get("/", async (req, res) => {
  try {
    // Fetch assessments logic
    // ...
    return res.json({ success: true, data: assessments });
  } catch (error) {
    // Error handling
  }
});

// Create assessment
router.post("/", async (req, res) => {
  try {
    const { title, description, type, questions } = req.body;
    // Create assessment logic
    // ...
    return res.status(201).json({ success: true, data: newAssessment });
  } catch (error) {
    // Error handling
  }
});

// Additional assessment endpoints
// ...
```

## Frontend Components

The frontend is organized into reusable components. Here are some of the key component implementations:

### Authentication Components
File: `client/src/pages/auth-page.tsx`
```tsx
function AuthPage() {
  // Authentication page logic
  // ...
  return (
    <div>
      {/* Login/Register form components */}
    </div>
  );
}
```

### Coaching Components
File: `client/src/components/coaching/CoachingSessionCard.tsx`
```tsx
interface CoachingSession {
  id: number;
  topic: string;
  scheduledAt: string;
  duration: number;
  status: string;
  // Other properties
}

function CoachingSessionCard({ session }: { session: CoachingSession }) {
  // Card rendering logic
  // ...
  return (
    <Card>
      {/* Card content */}
    </Card>
  );
}
```

### Assessment Components
File: `client/src/pages/assessment-details.tsx`
```tsx
function AssessmentDetailsPage({ params }: RouteComponentProps<{ id: string }>) {
  const id = parseInt(params.id);
  
  // Fetch assessment details
  const { data: assessment, isLoading } = useQuery({
    queryKey: [`/api/assessments/${id}`],
  });
  
  // Component rendering logic
  // ...
  
  return (
    <div>
      {/* Assessment details UI */}
    </div>
  );
}
```

## Authentication Implementation

The authentication system uses secure, session-based authentication:

### Backend Authentication
File: `server/routes/auth.ts`
```typescript
// Authentication middleware
export function isAuthenticated(session: any): boolean {
  return session && session.userId !== undefined;
}

// Register endpoint
router.post("/register", async (req, res) => {
  try {
    const { username, email, password, displayName } = req.body;
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Create user
    const newUser = await storage.createUser({
      username,
      email,
      password: hashedPassword,
      displayName,
      userType: "learner"
    });
    
    // Set session
    req.session.userId = newUser.id;
    
    return res.status(201).json({ success: true, user: newUser });
  } catch (error) {
    // Error handling
  }
});

// Login endpoint
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    
    // Find user
    const user = await storage.getUserByUsername(username);
    
    // Verify password
    const isValid = await bcrypt.compare(password, user.password);
    
    if (!isValid) {
      return res.status(401).json({ success: false, error: "Invalid credentials" });
    }
    
    // Set session
    req.session.userId = user.id;
    
    return res.json({ success: true, user });
  } catch (error) {
    // Error handling
  }
});
```

### Frontend Authentication
File: `client/src/hooks/use-auth.tsx`
```tsx
interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  register: (userData: RegisterFormData) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Check if user is already logged in
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch("/api/auth/me");
        if (response.ok) {
          const data = await response.json();
          setUser(data.user);
        }
      } catch (error) {
        console.error("Auth check failed:", error);
      } finally {
        setIsLoading(false);
      }
    };
    
    checkAuth();
  }, []);
  
  // Login function
  const login = async (username: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || "Login failed");
      }
      
      setUser(data.user);
      setError(null);
    } catch (error: any) {
      setError(error.message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };
  
  // Other auth functions (logout, register)
  // ...
  
  return (
    <AuthContext.Provider value={{ user, login, logout, register, isLoading, error }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
```

## External Integrations

The system integrates with several external services. Here are implementation details:

### OpenAI Integration
File: `server/utils/openai.ts`
```typescript
import { OpenAI } from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function analyzeAssessmentResponses(responses: AssessmentResponse[]) {
  try {
    // Extract assessment data for analysis
    const assessmentData = formatAssessmentData(responses);
    
    // Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        { role: "system", content: "You are an expert coach analyzing assessment responses." },
        { role: "user", content: `Analyze these assessment responses: ${JSON.stringify(assessmentData)}` }
      ],
      // Other parameters
    });
    
    // Parse and return the analysis
    return JSON.parse(completion.choices[0].message.content || "{}");
  } catch (error) {
    console.error("OpenAI analysis error:", error);
    throw error;
  }
}
```

### AWS S3 Integration
File: `server/utils/s3.ts`
```typescript
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  },
});

export async function uploadFile(fileBuffer: Buffer, key: string, contentType: string) {
  try {
    const command = new PutObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: key,
      Body: fileBuffer,
      ContentType: contentType,
    });
    
    await s3Client.send(command);
    
    // Generate a presigned URL for access
    const url = await getSignedUrl(s3Client, new GetObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: key,
    }), { expiresIn: 3600 });
    
    return { key, url };
  } catch (error) {
    console.error("S3 upload error:", error);
    throw error;
  }
}
```

### SendGrid/Calendar Integration
File: `server/utils/calendar.ts`
```typescript
import sgMail from '@sendgrid/mail';
import ical from 'ical-generator';

sgMail.setApiKey(process.env.SENDGRID_API_KEY || '');

export interface CalendarEvent {
  title: string;
  description: string;
  startTime: Date;
  endTime: Date;
  location: string;
  url?: string;
  organizer: {
    name: string;
    email: string;
  };
  attendees: {
    name: string;
    email: string;
  }[];
}

export function generateICalendarEvent(event: CalendarEvent) {
  const calendar = ical({ name: 'A3cend Calendar' });
  
  const calendarEvent = calendar.createEvent({
    start: event.startTime,
    end: event.endTime,
    summary: event.title,
    description: event.description,
    location: event.location,
    url: event.url,
    organizer: {
      name: event.organizer.name,
      email: event.organizer.email,
    },
  });
  
  // Add attendees
  event.attendees.forEach(attendee => {
    calendarEvent.createAttendee({
      name: attendee.name,
      email: attendee.email,
      role: 'REQ-PARTICIPANT',
    });
  });
  
  return calendar.toString();
}

export async function sendCalendarInvite(event: CalendarEvent) {
  try {
    const icalContent = generateICalendarEvent(event);
    
    const msg = {
      to: event.attendees.map(a => a.email),
      from: event.organizer.email,
      subject: event.title,
      text: event.description,
      html: `<p>${event.description}</p><p>Click <a href="${event.url}">here</a> to join the meeting.</p>`,
      attachments: [
        {
          content: Buffer.from(icalContent).toString('base64'),
          filename: 'invite.ics',
          type: 'text/calendar; method=REQUEST',
          disposition: 'attachment',
        },
      ],
    };
    
    await sgMail.send(msg);
    return true;
  } catch (error) {
    console.error("Send calendar invite error:", error);
    throw error;
  }
}
```

## Testing and Utilities

The codebase includes various testing scripts and utility functions:

### Assessment Testing
File: `test-assessment-insights-api.js`
```javascript
async function testUserAssessmentInsights() {
  try {
    // Test user ID
    const userId = 21;
    
    // Make API request to get insights
    const response = await fetch(`/api/user-assessment-insights/${userId}`);
    const data = await response.json();
    
    console.log('Assessment insights response:', data);
    
    // Verify response structure
    if (data.success) {
      console.log('Insights retrieved successfully');
      console.log('Top strengths:', data.data.strengths);
      console.log('Development areas:', data.data.developmentAreas);
    } else {
      console.error('Failed to retrieve insights:', data.error);
    }
  } catch (error) {
    console.error('Test error:', error);
  }
}
```

### Calendar Testing
File: `test-calendar-direct.js`
```javascript
async function testCalendarFunctionality() {
  try {
    // Create test event
    const testEvent = {
      title: 'Test Coaching Session',
      description: 'This is a test coaching session for calendar functionality',
      startTime: new Date(Date.now() + 60 * 60 * 1000), // 1 hour from now
      endTime: new Date(Date.now() + 120 * 60 * 1000),  // 2 hours from now
      location: 'Virtual Meeting',
      url: 'https://meet.jitsi.com/test-session',
      organizer: {
        name: 'Test Coach',
        email: 'coach@example.com',
      },
      attendees: [
        {
          name: 'Test User',
          email: 'user@example.com',
        },
      ],
    };
    
    // Generate iCal content
    const icalContent = generateICalendarEvent(testEvent);
    console.log('Generated iCal content:', icalContent);
    
    // Test sending invite
    const result = await sendCalendarInvite(testEvent);
    console.log('Calendar invite sent:', result);
    
    // Test cancellation
    const cancelResult = await sendCalendarCancellation(testEvent, 'Testing cancellation functionality');
    console.log('Calendar cancellation sent:', cancelResult);
  } catch (error) {
    console.error('Test error:', error);
  }
}
```

## Development Workflow

The development workflow follows these patterns:

### Server Startup
The server is started using `npm run dev`, which runs the following process:
1. Starts the Express server
2. Initializes external service connections (OpenAI, SendGrid, AWS S3)
3. Serves the API endpoints and the Vite development server for the frontend

### Database Migrations
Database schema changes follow this process:
1. Update the schema definition in `shared/schema.ts`
2. Generate migrations with `npm run db:generate`
3. Push changes to the database with `npm run db:push`

### Frontend Development
Frontend development follows these patterns:
1. Create or modify components in `client/src/components/`
2. Create or modify pages in `client/src/pages/`
3. Update routing in `client/src/App.tsx` if needed
4. Use TanStack Query hooks for data fetching

## Common Code Patterns

The codebase follows several common patterns:

### API Request Pattern
```typescript
// Backend API handler
router.get("/endpoint", async (req, res) => {
  try {
    // Authentication check
    if (!req.isAuthenticated?.()) {
      return res.status(401).json({ success: false, error: "Authentication required" });
    }
    
    // Parameter validation
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ success: false, error: "Missing required parameter" });
    }
    
    // Data retrieval
    const data = await storage.getSomeData(id);
    
    // Response
    return res.json({ success: true, data });
  } catch (error) {
    console.error("Error in endpoint:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Frontend data fetching
const { data, isLoading, error } = useQuery({
  queryKey: ['/api/endpoint'],
  enabled: !!user,
});
```

### Form Handling Pattern
```tsx
// Form component with validation
function SomeForm() {
  // Define Zod schema for validation
  const formSchema = z.object({
    field1: z.string().min(3, "Field must be at least 3 characters"),
    field2: z.number().min(0, "Value must be positive"),
  });
  
  // Create form
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      field1: "",
      field2: 0,
    },
  });
  
  // Form submission handler
  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      const response = await fetch('/api/endpoint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || "Submission failed");
      }
      
      // Success handling
    } catch (error) {
      // Error handling
    }
  };
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        {/* Form fields */}
      </form>
    </Form>
  );
}
```

### Protected Routes Pattern
```tsx
// ProtectedRoute component
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const [_, navigate] = useLocation();
  
  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !user) {
      navigate("/auth");
    }
  }, [user, isLoading, navigate]);
  
  // Show loading indicator while checking authentication
  if (isLoading) {
    return <LoadingSpinner />;
  }
  
  // Show children if authenticated
  return user ? <>{children}</> : null;
}

// Usage in routes
<Route 
  path="/protected-page" 
  element={
    <ProtectedRoute>
      <ProtectedPage />
    </ProtectedRoute>
  } 
/>
```