import { pgTable, text, serial, integer, boolean, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { relations } from "drizzle-orm";
import { z } from "zod";

// Skills table with detailed information
export const skills = pgTable("skills", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  definition: text("definition").notNull(), // Added for detailed skill definition
  level: integer("level").notNull(),
  parentSkillId: integer("parent_skill_id"), // For skill hierarchies
  prerequisites: integer("prerequisites").array().default([]),
  learningOutcomes: text("learning_outcomes").array().default([]),
  category: text("category").default('General'), // Make category optional with a default value
  assessmentCriteria: jsonb("assessment_criteria").$type<{
    criteria: string[];
    minimumScore: number;
    evaluationMethods: string[];
  }>(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Add after the skills table definition and before assessments
export const detailedSkills = pgTable("detailed_skills", {
  id: serial("id").primaryKey(),
  skillId: integer("skill_id").notNull().references(() => skills.id),
  name: text("name").notNull(),
  description: text("description").notNull(),
  proficiencyLevels: jsonb("proficiency_levels").$type<{
    foundational: string;
    intermediate: string;
    advanced: string;
    transformative: string;
  }>().notNull(),
  assessmentCriteria: jsonb("assessment_criteria").$type<{
    foundational: string[];
    intermediate: string[];
    advanced: string[];
    transformative: string[];
  }>().notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Assessment Management
export const assessments = pgTable("assessments", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  type: text("type").notNull(), // quiz, project, peer-review
  skillIds: integer("skill_ids").array().notNull().default([]), // Make required
  duration: integer("duration"), // in minutes
  passingScore: integer("passing_score").notNull(),
  questions: jsonb("questions").$type<{
    id: number;
    question: string;
    type: 'multiple-choice' | 'open-ended' | 'true-false';
    options?: string[];
    correctAnswer?: string | number;
    points: number;
  }[]>(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Webinars/Events with detailed scheduling
export const webinars = pgTable("webinars", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  skillIds: integer("skill_ids").array().notNull().default([]), // Make required
  presenterId: integer("presenter_id").notNull(), // references users
  scheduledAt: timestamp("scheduled_at").notNull(),
  duration: integer("duration").notNull(), // in minutes
  maxParticipants: integer("max_participants"),
  registrationDeadline: timestamp("registration_deadline"),
  format: text("format").notNull(), // 'live', 'recorded', 'hybrid'
  prerequisites: jsonb("prerequisites").$type<{
    requiredSkills: number[];
    recommendedSkills: number[];
    requiredLevel: number;
  }>(),
  materials: jsonb("materials").$type<{
    type: string;
    url: string;
    name: string;
  }[]>(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Coaching Topics
export const coachingTopics = pgTable("coaching_topics", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  skillIds: integer("skill_ids").array().notNull().default([]), // Make required
  learningObjectives: text("learning_objectives").array(),
  suggestedDuration: integer("suggested_duration"), // in minutes
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Coach-Topic Association
export const coachTopics = pgTable("coach_topics", {
  id: serial("id").primaryKey(),
  coachId: integer("coach_id").notNull(),
  topicId: integer("topic_id").notNull(),
  expertise: text("expertise").notNull(), // 'beginner', 'intermediate', 'expert'
  createdAt: timestamp("created_at").defaultNow(),
});

// Update the learning paths table to include new components
export const learningPaths = pgTable("learning_paths", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  objectives: text("objectives").array(),
  targetAudience: text("target_audience").notNull(),
  components: jsonb("components").$type<{
    sequence: {
      type: 'course' | 'webinar' | 'assessment' | 'coaching_cohort';
      componentId: number;
      componentTitle: string;
      requiredForCompletion: boolean;
      estimatedDuration: number;
    }[];
  }>(),
  completionCriteria: jsonb("completion_criteria").$type<{
    minimumScore: number;
    mandatoryComponents: number[];
    timeLimit?: number;
  }>(),
  estimatedDuration: integer("estimated_duration"),
  status: text("status").notNull().default('draft'),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Base user model with extended profile
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email").notNull().unique(),
  displayName: text("display_name"),
  bio: text("bio"),
  profileImage: text("profile_image"),
  preferences: jsonb("preferences").$type<{
    notifications: boolean;
    emailUpdates: boolean;
    language: string;
    timezone: string;
  }>(),
  isAdmin: boolean("is_admin").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});


// Departments table
export const departments = pgTable("departments", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Roles table with department relationship
export const roles = pgTable("roles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  departmentId: integer("department_id").notNull().references(() => departments.id),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Competency areas
export const competencyAreas = pgTable("competency_areas", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Skill framework to link everything together
export const skillFramework = pgTable("skill_framework", {
  id: serial("id").primaryKey(),
  departmentId: integer("department_id").notNull().references(() => departments.id),
  roleId: integer("role_id").notNull().references(() => roles.id),
  competencyAreaId: integer("competency_area_id").notNull().references(() => competencyAreas.id),
  skillId: integer("skill_id").notNull().references(() => skills.id),
  proficiencyLevel: text("proficiency_level").notNull(), // FIAT levels
  assessmentCriteria: text("assessment_criteria").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Course content with modules and resources
export const courses = pgTable("courses", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  skillIds: integer("skill_ids").array().notNull().default([]), // Make required
  category: text("category").notNull(),
  difficulty: text("difficulty").notNull(),
  format: text("format").notNull(), // 'self-paced', 'instructor-led', 'hybrid'
  prerequisites: jsonb("prerequisites").$type<{
    requiredSkills: number[];
    requiredCourses: number[];
    recommendedSkills: number[];
  }>(),
  learningObjectives: text("learning_objectives").array(),
  estimatedDuration: integer("estimated_duration"), // in hours
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Course modules for structured content
export const courseModules = pgTable("course_modules", {
  id: serial("id").primaryKey(),
  courseId: integer("course_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  order: integer("order").notNull(),
  content: text("content").notNull(),
  duration: integer("duration"), // in minutes
  objectives: text("objectives").array(),
  resources: jsonb("resources").$type<{
    type: string; // 'video', 'document', 'quiz', etc.
    url: string;
    duration?: number;
    required: boolean;
  }[]>(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Add courseContent table definition after the courses table
export const courseContent = pgTable("course_content", {
  id: serial("id").primaryKey(),
  courseId: integer("course_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  contentType: text("content_type").notNull(), // 'video', 'document', 'audio', 'link'
  url: text("url"), // For external content or uploaded file URL
  fileKey: text("file_key"), // For uploaded files
  metadata: jsonb("metadata").$type<{
    fileSize?: number;
    duration?: number;
    mimeType?: string;
    thumbnailUrl?: string;
    order?: number;
  }>(),
  isRequired: boolean("is_required").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Add after the courseContent table definition
export const userDocuments = pgTable("user_documents", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  documentType: text("document_type").notNull(), // 'resume', 'certification', 'link'
  title: text("title").notNull(),
  fileKey: text("file_key"), // S3 file key for uploaded documents
  url: text("url"), // For external links
  metadata: jsonb("metadata").$type<{
    fileSize?: number;
    mimeType?: string;
    uploadedAt: string;
    description?: string;
    expiryDate?: string; // For certifications
    issuer?: string; // For certifications
  }>(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Assignments and submissions
export const assignments = pgTable("assignments", {
  id: serial("id").primaryKey(),
  moduleId: integer("module_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  type: text("type").notNull(), // 'individual', 'group'
  dueDate: timestamp("due_date"),
  points: integer("points").notNull(),
  instructions: text("instructions").notNull(),
  rubric: jsonb("rubric").$type<{
    criteria: {
      name: string;
      points: number;
      description: string;
    }[];
  }>(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Assignment submissions
export const submissions = pgTable("submissions", {
  id: serial("id").primaryKey(),
  assignmentId: integer("assignment_id").notNull(),
  userId: integer("user_id").notNull(),
  content: text("content").notNull(),
  attachments: jsonb("attachments").$type<{
    type: string;
    url: string;
    name: string;
  }[]>(),
  status: text("status").notNull(), // 'draft', 'submitted', 'graded'
  score: integer("score"),
  feedback: text("feedback"),
  submittedAt: timestamp("submitted_at"),
  gradedAt: timestamp("graded_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Discussion forums
export const discussions = pgTable("discussions", {
  id: serial("id").primaryKey(),
  moduleId: integer("module_id"),
  title: text("title").notNull(),
  content: text("content").notNull(),
  userId: integer("user_id").notNull(),
  type: text("type").notNull(), // 'general', 'question', 'announcement'
  tags: text("tags").array(),
  isResolved: boolean("is_resolved").default(false),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Discussion replies
export const discussionReplies = pgTable("discussion_replies", {
  id: serial("id").primaryKey(),
  discussionId: integer("discussion_id").notNull(),
  userId: integer("user_id").notNull(),
  content: text("content").notNull(),
  isAnswer: boolean("is_answer").default(false),
  parentReplyId: integer("parent_reply_id"), // For nested replies
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// User achievements and badges
export const achievements = pgTable("achievements", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  icon: text("icon").notNull(),
  criteria: jsonb("criteria").$type<{
    type: string; // 'course_completion', 'skill_level', 'activity'
    requirements: {
      metric: string;
      value: number;
    }[];
  }>(),
  points: integer("points").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// User achievement progress
export const userAchievements = pgTable("user_achievements", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  achievementId: integer("achievement_id").notNull(),
  progress: integer("progress").notNull().default(0),
  completed: boolean("completed").notNull().default(false),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Learning analytics
export const analytics = pgTable("analytics", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  entityType: text("entity_type").notNull(), // 'course', 'module', 'assessment'
  entityId: integer("entity_id").notNull(),
  metric: text("metric").notNull(), // 'time_spent', 'attempts', 'score'
  value: integer("value").notNull(),
  metadata: jsonb("metadata"),
  timestamp: timestamp("timestamp").notNull(),
});

// Events/Activities
export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  type: text("type").notNull(), // 'workshop', 'assessment', 'coaching', etc.
  startDate: timestamp("start_date").notNull(),
  duration: integer("duration").notNull(), // in minutes
  capacity: integer("capacity"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Coach profiles
export const coaches = pgTable("coaches", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  name: text("name").notNull(),
  bio: text("bio").notNull(),
  expertiseAreas: text("expertise_areas").array(),
  languages: text("languages").array(),
  location: text("location").notNull(),
  hourlyRate: integer("hourly_rate").notNull(),
  currency: text("currency").notNull().default("USD"),
  availabilitySchedule: jsonb("availability_schedule").$type<{
    day: string;
    slots: { start: string; end: string }[];
  }[]>(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Assessment types
export const assessmentTypes = pgTable("assessment_types", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  configuration: jsonb("configuration").$type<{
    timeLimit?: number;
    passingScore?: number;
    allowRetake?: boolean;
    showResults?: boolean;
  }>(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Study topics for AI companion
export const studyTopics = pgTable("study_topics", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  content: text("content").notNull(),
  parentId: integer("parent_id"), // For hierarchical topics
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Course enrollments with expanded tracking
export const enrollments = pgTable("enrollments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  courseId: integer("course_id").notNull(),
  completed: boolean("completed").notNull().default(false),
  progress: integer("progress").notNull().default(0),
  lastAccessedAt: timestamp("last_accessed_at"),
  assessmentResults: jsonb("assessment_results").$type<{
    score: number;
    answers: number[];
    completedAt: string;
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Event registrations
export const eventRegistrations = pgTable("event_registrations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  eventId: integer("event_id").notNull(),
  status: text("status").notNull(), // 'registered', 'attended', 'cancelled'
  createdAt: timestamp("created_at").defaultNow(),
});

// Coaching sessions
export const coachingSessions = pgTable("coaching_sessions", {
  id: serial("id").primaryKey(),
  coachId: integer("coach_id").notNull(),
  userId: integer("user_id").notNull(),
  scheduledAt: timestamp("scheduled_at").notNull(),
  duration: integer("duration").notNull(), // in minutes
  status: text("status").notNull(), // 'scheduled', 'completed', 'cancelled'
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Add new tables for coach cohorts and enhanced coach profiles
export const coachCohorts = pgTable("coach_cohorts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  competencyAreas: integer("competency_areas").array(), // References skill IDs
  locationPreference: text("location_preference"), // "remote", "in-person", "hybrid"
  costRange: jsonb("cost_range").$type<{
    min: number;
    max: number;
    currency: string;
  }>(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Add cohort-coach association table
export const cohortCoaches = pgTable("cohort_coaches", {
  id: serial("id").primaryKey(),
  cohortId: integer("cohort_id").notNull(),
  coachId: integer("coach_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Update the HRMS Profile type and schema
export const hrmsProfiles = pgTable("hrms_profiles", {
  id: serial("id").primaryKey(),
  employeeId: text("employee_id").notNull().unique(), // Making employeeId unique
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email"),
  phone: text("phone"),
  jobTitle: text("job_title"),
  department: text("department"),
  employmentStatus: text("employment_status"),
  hireDate: timestamp("hire_date"),
  userId: integer("user_id").references(() => users.id), // Add user_id reference
  extractedSkills: text("extracted_skills").array(), // Add extracted skills field
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Update the numeric field in tmsProfiles to use decimal type
export const tmsProfiles = pgTable("tms_profiles", {
  id: serial("id").primaryKey(),
  hrmsEmployeeId: text("hrms_employee_id").notNull().references(() => hrmsProfiles.employeeId),
  skills: jsonb("skills").default('[]'),
  careerAspirations: text("career_aspirations"),
  certifications: jsonb("certifications").default('[]'),
  performanceRating: integer("performance_rating"), // Changed from numeric to integer
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Add new table for employee cohorts
export const employeeCohorts = pgTable("employee_cohorts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  locationPreference: text("location_preference").notNull(), // "remote", "in-person", "hybrid"
  employeeIds: integer("employee_ids").array(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Add new tables for learning path assignments
export const learningPathAssignments = pgTable("learning_path_assignments", {
  id: serial("id").primaryKey(),
  learningPathId: integer("learning_path_id").notNull().references(() => learningPaths.id),
  employeeId: text("employee_id").notNull().references(() => hrmsProfiles.employeeId),
  assignedAt: timestamp("assigned_at").defaultNow(),
  dueDate: timestamp("due_date"),
  status: text("status").notNull().default('in_progress'), // in_progress, completed, overdue
  progress: integer("progress").notNull().default(0),
  completedAt: timestamp("completed_at"),
});

export const cohortLearningPathAssignments = pgTable("cohort_learning_path_assignments", {
  id: serial("id").primaryKey(),
  learningPathId: integer("learning_path_id").notNull().references(() => learningPaths.id),
  cohortId: integer("cohort_id").notNull().references(() => employeeCohorts.id),
  assignedAt: timestamp("assigned_at").defaultNow(),
  dueDate: timestamp("due_date"),
});

// Add relations
export const hrmsProfilesRelations = relations(hrmsProfiles, ({ one }) => ({
  tmsProfile: one(tmsProfiles, {
    fields: [hrmsProfiles.employeeId],
    references: [tmsProfiles.hrmsEmployeeId],
  }),
  user: one(users, {
    fields: [hrmsProfiles.userId],
    references: [users.id],
  }),
}));

export const tmsProfilesRelations = relations(tmsProfiles, ({ one }) => ({
  hrmsProfile: one(hrmsProfiles, {
    fields: [tmsProfiles.hrmsEmployeeId],
    references: [hrmsProfiles.employeeId],
  }),
}));

// Single definition of usersRelations that includes all relationships
export const usersRelations = relations(users, ({ many, one }) => ({
  enrollments: many(enrollments),
  coachingSessions: many(coachingSessions),
  eventRegistrations: many(eventRegistrations),
  userAchievements: many(userAchievements),
  hrmsProfile: one(hrmsProfiles, {
    fields: [users.id],
    references: [hrmsProfiles.userId],
  }),
  tmsProfile: one(tmsProfiles, {
    fields: [users.id],
    references: [tmsProfiles.userId],
  }),
  documents: many(userDocuments),
}));

export const coursesRelations = relations(courses, ({ many }) => ({
  enrollments: many(enrollments),
  courseModules: many(courseModules),
  courseContent: many(courseContent), // Add this line
}));

export const eventsRelations = relations(events, ({ many }) => ({
  registrations: many(eventRegistrations),
}));

export const coachesRelations = relations(coaches, ({ one, many }) => ({
  user: one(users, {
    fields: [coaches.userId],
    references: [users.id],
  }),
  sessions: many(coachingSessions),
  coachTopics: many(coachTopics),
  cohortAssignments: many(cohortCoaches),
}));

export const courseModulesRelations = relations(courseModules, ({ one, many }) => ({
  course: one(courses, {
    fields: [courseModules.courseId],
    references: [courses.id],
  }),
  assignments: many(assignments),
  discussions: many(discussions),
}));

export const assignmentsRelations = relations(assignments, ({ one, many }) => ({
  module: one(courseModules, {
    fields: [assignments.moduleId],
    references: [courseModules.id],
  }),
  submissions: many(submissions),
}));

export const submissionsRelations = relations(submissions, ({ one }) => ({
  assignment: one(assignments, {
    fields: [submissions.assignmentId],
    references: [assignments.id],
  }),
  user: one(users, {
    fields: [submissions.userId],
    references: [users.id],
  }),
}));

export const discussionsRelations = relations(discussions, ({ one, many }) => ({
  module: one(courseModules, {
    fields: [discussions.moduleId],
    references: [courseModules.id],
  }),
  user: one(users, {
    fields: [discussions.userId],
    references: [users.id],
  }),
  replies: many(discussionReplies),
}));

export const achievementsRelations = relations(achievements, ({ many }) => ({
  userAchievements: many(userAchievements),
}));

export const userAchievementsRelations = relations(userAchievements, ({ one }) => ({
  user: one(users, { fields: [userAchievements.userId], references: [users.id] }),
  achievement: one(achievements, { fields: [userAchievements.achievementId], references: [achievements.id] }),
}));

export const assessmentsRelations = relations(assessments, ({ many }) => ({
  learningPaths: many(learningPaths),
}));

export const webinarsRelations = relations(webinars, ({ one, many }) => ({
  presenter: one(users, {
    fields: [webinars.presenterId],
    references: [users.id],
  }),
  skills: many(skills, {
    relationName: 'webinarSkills',
    fields: [webinars.id],
    references: [skills.id],
  }),
}));

export const coachingTopicsRelations = relations(coachingTopics, ({ many }) => ({
  coachTopics: many(coachTopics),
  learningPaths: many(learningPaths),
}));

export const coachTopicsRelations = relations(coachTopics, ({ one }) => ({
  coach: one(coaches, {
    fields: [coachTopics.coachId],
    references: [coaches.id],
  }),
  topic: one(coachingTopics, {
    fields: [coachTopics.topicId],
    references: [coachingTopics.id],
  }),
}));

export const coachCohortsRelations = relations(coachCohorts, ({ many }) => ({
  cohortCoaches: many(cohortCoaches),
}));

export const cohortCoachesRelations = relations(cohortCoaches, ({ one }) => ({
  cohort: one(coachCohorts, {
    fields: [cohortCoaches.cohortId],
    references: [coachCohorts.id],
  }),
  coach: one(coaches, {
    fields: [cohortCoaches.coachId],
    references: [coaches.id],
  }),
}));


export const learningPathsRelations = relations(learningPaths, ({ many }) => ({
  assignments: many(learningPathAssignments),
  cohortAssignments: many(cohortLearningPathAssignments),
}));

export const employeeCohortsRelations = relations(employeeCohorts, ({ many }) => ({
  employees: many(hrmsProfiles),
}));

// Add relation for courseContent
export const courseContentRelations = relations(courseContent, ({ one }) => ({
  course: one(courses, {
    fields: [courseContent.courseId],
    references: [courses.id],
  }),
}));

// Add the type definition
export type CourseContent = typeof courseContent.$inferSelect;
export const insertCourseContentSchema = createInsertSchema(courseContent).extend({
  contentType: z.enum(['video', 'document', 'audio', 'link']),
  url: z.string().url().optional(),
  fileKey: z.string().optional(),
  isRequired: z.boolean().default(false),
});

// Add relations for the new tables
export const departmentsRelations = relations(departments, ({ many }) => ({
  roles: many(roles),
  skillFramework: many(skillFramework),
}));

export const rolesRelations = relations(roles, ({ one, many }) => ({
  department: one(departments, {
    fields: [roles.departmentId],
    references: [departments.id],
  }),
  skillFramework: many(skillFramework),
}));

export const competencyAreasRelations = relations(competencyAreas, ({ many }) => ({
  skillFramework: many(skillFramework),
}));

export const skillFrameworkRelations = relations(skillFramework, ({ one }) => ({
  department: one(departments, {
    fields: [skillFramework.departmentId],
    references: [departments.id],
  }),
  role: one(roles, {
    fields: [skillFramework.roleId],
    references: [roles.id],
  }),
  competencyArea: one(competencyAreas, {
    fields: [skillFramework.competencyAreaId],
    references: [competencyAreas.id],
  }),
  skill: one(skills, {
    fields: [skillFramework.skillId],
    references: [skills.id],
  }),
}));

// Add after other export types
export type UserDocument = typeof userDocuments.$inferSelect;
export const insertUserDocumentSchema = createInsertSchema(userDocuments).extend({
  title: z.string().min(1, "Title is required"),
  documentType: z.enum(["resume", "certification", "link"]),
  metadata: z.object({
    fileSize: z.number().optional(),
    mimeType: z.string().optional(),
    uploadedAt: z.string(),
    description: z.string().optional(),
    expiryDate: z.string().optional(),
    issuer: z.string().optional(),
  }),
});

// Add relation to skills table
export const skillsRelations = relations(skills, ({ many }) => ({
  detailedSkills: many(detailedSkills),
  webinars: many(webinars),
  learningPaths: many(learningPaths),
  courses: many(courses),
}));

// Add relation to detailed skills table
export const detailedSkillsRelations = relations(detailedSkills, ({ one }) => ({
  skill: one(skills, {
    fields: [detailedSkills.skillId],
    references: [skills.id],
  }),
}));

// Add insert schema for detailed skills
export const insertDetailedSkillSchema = createInsertSchema(detailedSkills).extend({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  proficiencyLevels: z.object({
    foundational: z.string(),
    intermediate: z.string(),
    advanced: z.string(),
    transformative: z.string(),
  }),
  assessmentCriteria: z.object({
    foundational: z.array(z.string()),
    intermediate: z.array(z.string()),
    advanced: z.array(z.string()),
    transformative: z.array(z.string()),
  }),
});

// Add type for detailed skills
export type DetailedSkill = typeof detailedSkills.$inferSelect;
export type InsertDetailedSkill = z.infer<typeof insertDetailedSkillSchema>;
export type EmployeeCohort = typeof employeeCohorts.$inferSelect;
export const insertEmployeeCohortSchema= createInsertSchema(employeeCohorts).extend({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  locationPreference: z.enum(["remote", "in-person", "hybrid"]),
  employeeIds: z.array(z.number()).optional().nullable(),
});

export const employeeCohortsRelations = relations(employeeCohorts, ({ many }) => ({
  employees: many(hrmsProfiles),
}));

// Add new relation types
export type Assessment = typeof assessments.$inferSelect;
export type Webinar = typeof webinars.$inferSelect;
export type CoachingTopic = typeof coachingTopics.$inferSelect;
export type CoachTopic = typeof coachTopics.$inferSelect;
export type User = typeof users.$inferSelect;
export type LearningPath = typeof learningPaths.$inferSelect;
export type Skill = typeof skills.$inferSelect;
export type Course = typeof courses.$inferSelect;
export type CourseModule = typeof courseModules.$inferSelect;
export type Assignment = typeof assignments.$inferSelect;
export type Submission = typeof submissions.$inferSelect;
export type Discussion = typeof discussions.$inferSelect;
export type DiscussionReply = typeof discussionReplies.$inferSelect;
export type Achievement = typeof achievements.$inferSelect;
export type UserAchievement = typeof userAchievements.$inferSelect;
export type Analytics = typeof analytics.$inferSelect;
export type Event = typeof events.$inferSelect;
export type Coach = typeof coaches.$inferSelect;
export type AssessmentType = typeof assessmentTypes.$inferSelect;
export type StudyTopic = typeof studyTopics.$inferSelect;
export type Enrollment = typeof enrollments.$inferSelect;
export type EventRegistration = typeof eventRegistrations.$inferSelect;
export type CoachingSession = typeof coachingSessions.$inferSelect;
export type CoachCohort = typeof coachCohorts.$inferSelect;
export type CohortCoach = typeof cohortCoaches.$inferSelect;
export type HrmsProfile = typeof hrmsProfiles.$inferSelect;
export type TmsProfile = typeof tmsProfiles.$inferSelect;
export type InsertLearningPath = z.infer<typeof insertLearningPathSchema>;

// Add new insert schemas
export const insertAssessmentSchema = createInsertSchema(assessments).extend({
  skillIds: z.array(z.number()).min(1, "At least one skill must be selected"),
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  type: z.enum(["quiz", "project", "peer-review"]),
  passingScore: z.number().min(0).max(100),
});
export const insertWebinarSchema = createInsertSchema(webinars).extend({
  skillIds: z.array(z.number()).min(1, "At least one skill must be selected"),
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  scheduledAt: z.coerce.date(),
  presenterId: z.number(),
  format: z.enum(["live", "recorded", "hybrid"]),
  duration: z.number().min(1, "Durationmust be greater than 0"),
});
export const insertCoachingTopicSchema = createInsertSchema(coachingTopics).extend({
  skillIds: z.array(z.number()).min(1, "At least one skill must be selected"),
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
});
export const insertCoachTopicSchema = createInsertSchema(coachTopics);
export const insertUserSchema = createInsertSchema(users);

// Update the learning path insert schema
export const insertLearningPathSchema = createInsertSchema(learningPaths).extend({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  objectives: z.array(z.string()).optional().nullable(),
  targetAudience: z.string().min(1, "Target audience is required"),
  components: z.object({
    sequence: z.array(z.object({
      type: z.enum(["course", "webinar", "assessment", "coaching_cohort"]),
      componentId: z.number(),
      componentTitle: z.string(),
      requiredForCompletion: z.boolean(),
      estimatedDuration: z.number()
    }))
  }).optional().nullable(),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
});

export const insertSkillSchema = createInsertSchema(skills).extend({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  definition: z.string().min(1, "Definition is required"),
  level: z.number().min(0, "Level must be a non-negative number"),
  parentSkillId: z.number().optional().nullable(),
  prerequisites: z.array(z.number()).optional().nullable(),
  learningOutcomes: z.array(z.string()).optional().nullable(),
  assessmentCriteria: z.object({
    criteria: z.array(z.string()),
    minimumScore: z.number(),
    evaluationMethods: z.array(z.string()),
  }).optional().nullable(),
});

export const insertCourseSchema = createInsertSchema(courses).extend({
  skillIds: z.array(z.number()).min(1, "At least one skill must be selected"),
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  category: z.string().min(1, "Category is required"),
  difficulty: z.string().min(1, "Difficulty level is required"),
  format: z.enum(["self-paced", "instructor-led", "hybrid"]),
  learningObjectives: z.array(z.string()).optional().nullable(),
  estimatedDuration: z.number().min(1, "Duration must be greater than 0"),
});
export const insertCourseModuleSchema = createInsertSchema(courseModules).extend({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  order: z.number().min(0, "Order must be a non-negative number"),
  content: z.string().min(1, "Content is required"),
  duration: z.number().optional(),
  objectives: z.array(z.string()).optional().nullable(),
});

export const insertAssignmentSchema = createInsertSchema(assignments);
export const insertSubmissionSchema = createInsertSchema(submissions);
export const insertDiscussionSchema = createInsertSchema(discussions);
export const insertDiscussionReplySchema = createInsertSchema(discussionReplies);
export const insertAchievementSchema = createInsertSchema(achievements);
export const insertUserAchievementSchema = createInsertSchema(userAchievements);
export const insertAnalyticsSchema = createInsertSchema(analytics);
export const insertEventSchema = createInsertSchema(events);


// Fix the coach schema extension
export const insertCoachSchema = createInsertSchema(coaches).extend({
  userId: z.number(),
  name: z.string().min(1, "Name is required"),
  bio: z.string().min(1, "Bio is required"),
  expertiseAreas: z.array(z.string()).optional().nullable(),
  languages: z.array(z.string()).optional().nullable(),
  location: z.string().min(1, "Location is required"),
  hourlyRate: z.number().min(0, "Hourly rate must be greater than 0"),
  currency: z.string().default("USD"),
  availabilitySchedule: z.array(
    z.object({
      day: z.string(),
      slots: z.array(
        z.object({
          start: z.string(),
          end: z.string(),
        })
      ),
    })
  ).optional().nullable(),
  isActive: z.boolean().default(true),
});
export const insertAssessmentTypeSchema = createInsertSchema(assessmentTypes);
export const insertStudyTopicSchema = createInsertSchema(studyTopics);
export const insertEnrollmentSchema = createInsertSchema(enrollments);
export const insertEventRegistrationSchema = createInsertSchema(eventRegistrations);
export const insertCoachingSessionSchema = createInsertSchema(coachingSessions);
export const insertCoachCohortSchema = createInsertSchema(coachCohorts).extend({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  competencyAreas: z.array(z.number()).optional().nullable(),
  locationPreference: z.enum(["remote", "in-person", "hybrid"]),
  costRange: z.object({
    min: z.number().min(0),
    max: z.number().min(0),
    currency: z.string().default("USD"),
  }).optional().nullable(),
  isActive: z.boolean().default(true),
});

// Update the cohort coach schema to handle single coach assignment
export const insertCohortCoachSchema = z.object({
  cohortId: z.number(),
  coachId: z.number(), // Changed from coachIds array to single coachId
  createdAt: z.date().optional(),
});

export type InsertCohortCoach = z.infer<typeof insertCohortCoachSchema>;

export const insertHrmsProfileSchema = createInsertSchema(hrmsProfiles);
export const insertTmsProfileSchema = createInsertSchema(tmsProfiles);

// Add types for the new tables
export type LearningPathAssignment = typeof learningPathAssignments.$inferSelect;
export type CohortLearningPathAssignment = typeof cohortLearningPathAssignments.$inferSelect;

// Add insert schemas for the new tables
export const insertLearningPathAssignmentSchema = createInsertSchema(learningPathAssignments).extend({
  learningPathId: z.number(),
  employeeId: z.string(),
  dueDate: z.coerce.date().optional(),
  status: z.enum(['in_progress', 'completed', 'overdue']).default('in_progress'),
});

export const insertCohortLearningPathAssignmentSchema = createInsertSchema(cohortLearningPathAssignments).extend({
  learningPathId: z.number(),
  cohortId: z.number(),
  dueDate: z.coerce.date().optional(),
});

// Add relations for learning path assignments
export const learningPathAssignmentsRelations = relations(learningPathAssignments, ({ one }) => ({
  learningPath: one(learningPaths, {
    fields: [learningPathAssignments.learningPathId],
    references: [learningPaths.id]
  }),
  employee: one(hrmsProfiles, {
    fields: [learningPathAssignments.employeeId],
    references: [hrmsProfiles.employeeId]
  })
}));

export const learningPathsRelations = relations(learningPaths, ({ many }) => ({
  assignments: many(learningPathAssignments),
  cohortAssignments: many(cohortLearningPathAssignments),
}));


export const skillsRelations = relations(skills, ({ many }) => ({
  detailedSkills: many(detailedSkills),
  webinars: many(webinars),
  learningPaths: many(learningPaths),
  courses: many(courses),
}));

// Add relation to detailed skills table
export const detailedSkillsRelations = relations(detailedSkills, ({ one }) => ({
  skill: one(skills, {
    fields: [detailedSkills.skillId],
    references: [skills.id],
  }),
}));

// Add insert schema for detailed skills
export const insertDetailedSkillSchema = createInsertSchema(detailedSkills).extend({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  proficiencyLevels: z.object({
    foundational: z.string(),
    intermediate: z.string(),
    advanced: z.string(),
    transformative: z.string(),
  }),
  assessmentCriteria: z.object({
    foundational: z.array(z.string()),
    intermediate: z.array(z.string()),
    advanced: z.array(z.string()),
    transformative: z.array(z.string()),
  }),
});

// Add type for detailed skills
export type DetailedSkill = typeof detailedSkills.$inferSelect;
export type InsertDetailedSkill = z.infer<typeof insertDetailedSkillSchema>;