import { pgTable, text, serial, integer, boolean, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { relations } from "drizzle-orm";
import { z } from "zod";

// Assessment Management
export const assessments = pgTable("assessments", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  type: text("type").notNull(), // quiz, project, peer-review
  skillIds: integer("skill_ids").array(),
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
  skillIds: integer("skill_ids").array(),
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
  skillIds: integer("skill_ids").array(),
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
  primarySkillId: integer("primary_skill_id").notNull(), // The main skill this path develops
  supportingSkillIds: integer("supporting_skill_ids").array(),
  courseIds: integer("course_ids").array(),
  assessmentIds: integer("assessment_ids").array(),
  webinarIds: integer("webinar_ids").array(),
  coachingTopicIds: integer("coaching_topic_ids").array(),
  schedule: jsonb("schedule").$type<{
    steps: {
      order: number;
      type: 'course' | 'assessment' | 'webinar' | 'coaching';
      itemId: number;
      requiredForCompletion: boolean;
      estimatedDuration: number; // in minutes
    }[];
  }>(),
  prerequisites: jsonb("prerequisites").$type<{
    requiredSkills: number[];
    minimumLevel: number;
  }>(),
  completionCriteria: jsonb("completion_criteria").$type<{
    minimumScore: number;
    mandatorySteps: number[];
    timeLimit?: number; // in days
  }>(),
  estimatedDuration: integer("estimated_duration"), // in hours
  difficulty: text("difficulty").notNull(),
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

// Learning paths with prerequisites and completion criteria
// Skills framework with detailed progression tracking
export const skills = pgTable("skills", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  level: integer("level").notNull(),
  parentSkillId: integer("parent_skill_id"), // For skill hierarchies
  prerequisites: integer("prerequisites").array(),
  learningOutcomes: text("learning_outcomes").array(),
  assessmentCriteria: jsonb("assessment_criteria").$type<{
    criteria: string[];
    minimumScore: number;
    evaluationMethods: string[];
  }>(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Course content with modules and resources
export const courses = pgTable("courses", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  skillIds: integer("skill_ids").array(),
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

// HRMS Profile Table
export const hrmsProfiles = pgTable("hrms_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  firstName: text("first_name").notNull(),
  middleName: text("middle_name"),
  lastName: text("last_name").notNull(),
  dateOfBirth: timestamp("date_of_birth").notNull(),
  gender: text("gender").notNull(),
  nationality: text("nationality").notNull(),
  maritalStatus: text("marital_status").notNull(),
  phoneNumber: text("phone_number").notNull(),
  residentialAddress: text("residential_address").notNull(),
  emergencyContact: jsonb("emergency_contact").$type<{
    name: string;
    relationship: string;
    phoneNumber: string;
    email?: string;
  }>().notNull(),
  employeeId: text("employee_id").notNull().unique(),
  jobTitle: text("job_title").notNull(),
  department: text("department").notNull(),
  employmentType: text("employment_type").notNull(), // Full-time, Part-time, Contractual, Intern
  dateOfHire: timestamp("date_of_hire").notNull(),
  reportingManagerId: integer("reporting_manager_id").references(() => users.id),
  workLocation: text("work_location").notNull(),
  employmentStatus: text("employment_status").notNull().default('active'), // Active, On Leave, Terminated
  workSchedule: jsonb("work_schedule").$type<{
    shift: string;
    startTime: string;
    endTime: string;
    workDays: string[];
  }>(),
  documents: jsonb("documents").$type<{
    type: string; // contract, offer_letter, id_proof, certification, appraisal
    name: string;
    url: string;
    uploadedAt: string;
  }[]>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// TMS Profile Table
export const tmsProfiles = pgTable("tms_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  professionalLinks: jsonb("professional_links").$type<{
    type: string;
    url: string;
  }[]>(),
  jobHistory: jsonb("job_history").$type<{
    role: string;
    employer: string;
    startDate: string;
    endDate?: string;
    responsibilities: string[];
  }[]>(),
  careerAspirations: text("career_aspirations"),
  skills: jsonb("skills").$type<{
    name: string;
    level: string;
    yearsOfExperience: number;
  }[]>(),
  languages: jsonb("languages").$type<{
    name: string;
    proficiency: string;
  }[]>(),
  performanceHistory: jsonb("performance_history").$type<{
    period: string;
    rating: number;
    achievements: string[];
    feedback: string;
    reviewerId: number;
  }[]>(),
  learningActivities: jsonb("learning_activities").$type<{
    type: string;
    name: string;
    completionDate: string;
    status: string;
    score?: number;
  }[]>(),
  certifications: jsonb("certifications").$type<{
    name: string;
    issuingAuthority: string;
    issueDate: string;
    expiryDate?: string;
    credentialUrl?: string;
  }[]>(),
  mentorshipHistory: jsonb("mentorship_history").$type<{
    type: string; // mentor or mentee
    partnerId: number;
    startDate: string;
    endDate?: string;
    goals: string[];
    status: string;
  }[]>(),
  successionPlanning: jsonb("succession_planning").$type<{
    isHighPotential: boolean;
    potentialRoles: string[];
    readinessLevel: string;
    developmentNeeds: string[];
  }>(),
  engagementMetrics: jsonb("engagement_metrics").$type<{
    surveyDate: string;
    scores: {
      category: string;
      score: number;
    }[];
    retentionRiskScore?: number;
  }[]>(),
  competencyAssessments: jsonb("competency_assessments").$type<{
    date: string;
    competencies: {
      name: string;
      currentLevel: number;
      targetLevel: number;
      gaps: string[];
    }[];
    recommendations: string[];
  }[]>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Add types and insert schemas after all table definitions
export type HrmsProfile = typeof hrmsProfiles.$inferSelect;
export type TmsProfile = typeof tmsProfiles.$inferSelect;

// Add insert schemas
export const insertHrmsProfileSchema = createInsertSchema(hrmsProfiles).extend({
  dateOfBirth: z.coerce.date(),
  dateOfHire: z.coerce.date(),
  employmentType: z.enum(['full-time', 'part-time', 'contractual', 'intern']),
  employmentStatus: z.enum(['active', 'on-leave', 'terminated']).default('active'),
});

export const insertTmsProfileSchema = createInsertSchema(tmsProfiles);

// Add relations after all insert schemas
export const hrmsProfilesRelations = relations(hrmsProfiles, ({ one }) => ({
  user: one(users, {
    fields: [hrmsProfiles.userId],
    references: [users.id],
  }),
  reportingManager: one(users, {
    fields: [hrmsProfiles.reportingManagerId],
    references: [users.id],
  }),
}));

export const tmsProfilesRelations = relations(tmsProfiles, ({ one }) => ({
  user: one(users, {
    fields: [tmsProfiles.userId],
    references: [users.id],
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
}));

export const coursesRelations = relations(courses, ({ many }) => ({
  enrollments: many(enrollments),
  courseModules: many(courseModules),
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
  learningPaths: many(learningPaths),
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

// Add new insert schemas
export const insertAssessmentSchema = createInsertSchema(assessments);
export const insertWebinarSchema = createInsertSchema(webinars).extend({
  scheduledAt: z.coerce.date(),
  presenterId: z.number(),
  skillIds: z.array(z.number()).optional().nullable(),
  format: z.enum(["live", "recorded", "hybrid"]),
  prerequisites: z
    .object({
      requiredSkills: z.array(z.number()),
      recommendedSkills: z.array(z.number()),
      requiredLevel: z.number(),
    })
    .optional()
    .nullable(),
  materials: z
    .array(
      z.object({
        type: z.string(),
        url: z.string(),
        name: z.string(),
      })
    )
    .optional()
    .nullable(),
  duration: z.number(),
  maxParticipants: z.number().optional(),
  isActive: z.boolean().optional(),
});
export const insertCoachingTopicSchema = createInsertSchema(coachingTopics);
export const insertCoachTopicSchema = createInsertSchema(coachTopics);
export const insertUserSchema = createInsertSchema(users);
export const insertLearningPathSchema = createInsertSchema(learningPaths);
export const insertSkillSchema = createInsertSchema(skills);
export const insertCourseSchema = createInsertSchema(courses);
export const insertCourseModuleSchema = createInsertSchema(courseModules);
export const insertAssignmentSchema = createInsertSchema(assignments);
export const insertSubmissionSchema = createInsertSchema(submissions);
export const insertDiscussionSchema = createInsertSchema(discussions);
export const insertDiscussionReplySchema = createInsertSchema(discussionReplies);
export const insertAchievementSchema = createInsertSchema(achievements);
export const insertUserAchievementSchema = createInsertSchema(userAchievements);
export const insertAnalyticsSchema = createInsertSchema(analytics);
export const insertEventSchema = createInsertSchema(events);
export const insertCoachSchema = createInsertSchema(coaches).extend({
  userId: z.number(),
  name: z.string().min(1, "Name is required"),
  bio: z.string().min(1, "Bio is required"),
  expertiseAreas: z.array(z.string()).optional().nullable(),
  languages: z.array(z.string()).optional().nullable(),
  location: z.string().min(1, "Location is required"),
  hourlyRate: z.number().min(0, "Hourly rate must be greater than 0"),
  currency: z.string().default("USD"),
  availabilitySchedule: z.array(z.object({
    day: z.string(),
    slots: z.array(z.object({
      start: z.string(),
      end: z.string()
    }))
  })).optional().nullable(),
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