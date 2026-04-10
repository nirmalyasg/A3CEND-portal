import {
  pgTable,
  text,
  serial,
  integer,
  boolean,
  jsonb,
  timestamp,
  smallint,
  unique,
  on,
  json,
  uniqueIndex,
  index,
  varchar,
  pgGenerated,
  real,
  primaryKey,
  numeric,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { relations, sql } from "drizzle-orm";
import { z } from "zod";

// =====================
// Table Definitions
// =====================

// Skills and Competencies
export const skills = pgTable("skills", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  definition: text("definition").notNull(),
  level: integer("level").notNull(),
  parentSkillId: integer("parent_skill_id"),
  prerequisites: integer("prerequisites").array().default([]),
  learningOutcomes: text("learning_outcomes").array().default([]),
  category: text("category").default("General"),
  assessmentCriteria: jsonb("assessment_criteria").$type<{
    criteria: string[];
    minimumScore: number;
    evaluationMethods: string[];
  }>(),
  isActive: boolean("is_active").notNull().default(true),
  isLomingerCompetency: boolean("is_lominger_competency")
    .notNull()
    .default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const detailedSkills = pgTable("detailed_skills", {
  id: serial("id").primaryKey(),
  skillId: integer("skill_id")
    .notNull()
    .references(() => skills.id),
  name: text("name").notNull(),
  description: text("description").notNull(),
  proficiencyLevels: jsonb("proficiency_levels")
    .$type<{
      foundational: string;
      intermediate: string;
      advanced: string;
      transformative: string;
    }>()
    .notNull(),
  assessmentCriteria: jsonb("assessment_criteria")
    .$type<{
      foundational: string[];
      intermediate: string[];
      advanced: string[];
      transformative: string[];
    }>()
    .notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Users and Authentication
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email").notNull().unique(),
  displayName: text("display_name"),
  bio: text("bio"),
  profileImage: text("profile_image"),
  userType: text("user_type").default("learner"), // 'learner', 'coach', 'admin', 'coaching_company'
  preferences: jsonb("preferences").$type<{
    notifications: boolean;
    emailUpdates: boolean;
    language: string;
    timezone: string;
    // Enhanced learning preferences for AI-powered personalization
    learningStyle?: "visual" | "auditory" | "kinesthetic" | "reading" | "mixed";
    preferredPace?: "self-paced" | "structured" | "intensive" | "mixed";
    careerGoals?: string[];
    learningTime?: "morning" | "afternoon" | "evening" | "flexible";
    contentFormat?: ("video" | "text" | "interactive" | "audio")[];
    difficultyPreference?:
      | "beginner"
      | "intermediate"
      | "advanced"
      | "adaptive";
  }>(),
  isAdmin: boolean("is_admin").notNull().default(false),
  isAIAvatarEnabled: boolean("is_ai_avatar_enabled").default(true),
  isActive: boolean("is_active").notNull().default(true),
  resetToken: text("reset_token"),
  resetTokenExpiry: timestamp("reset_token_expiry"),
  passwordChangeRequired: boolean("password_change_required").default(false),
  lastLoginAt: timestamp("last_login_at"),
  lastSessionReminderSent: timestamp("last_session_reminder_sent"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Organizational Structure
export const departments = pgTable("departments", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const roles = pgTable("roles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  departmentId: integer("department_id")
    .notNull()
    .references(() => departments.id),
  description: text("description"),
  isProjectRole: boolean("is_project_role").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const competencyAreas = pgTable("competency_areas", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Learning Content
export const courses = pgTable("courses", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  summary: text("summary"), // AI-generated summary from transcript or content
  skillIds: integer("skill_ids").array().notNull().default([]),
  category: text("category").notNull(),
  difficulty: text("difficulty").notNull(),
  format: text("format").notNull(),
  contentType: text("content_type").$type<"course" | "video" | "youtube" | "document" | "pdf" | "presentation" | "audio" | "link" | "spreadsheet">().default("course"),
  thumbnailUrl: text("thumbnail_url"),
  videoUrl: text("video_url"),
  prerequisites: jsonb("prerequisites")
    .$type<{
      requiredSkills: number[];
      requiredCourses: number[];
      recommendedSkills: number[];
    }>()
    .default({
      requiredSkills: [],
      requiredCourses: [],
      recommendedSkills: [],
    }),
  learningObjectives: text("learning_objectives").array(),
  estimatedDuration: integer("estimated_duration"),
  knowledge_base: jsonb("knowledge_base")
    .$type<{
      enabled: boolean;
      modelId: string;
      promptTemplate: string;
      contextInstructions: string[];
      maxTokens: number;
      temperature: number;
      knowledgeBaseId?: string; // Add optional knowledgeBaseId field
    }>()
    .default({
      enabled: false,
      modelId: "anthropic.claude-v2",
      promptTemplate: "",
      contextInstructions: [],
      maxTokens: 500,
      temperature: 0.7,
      knowledgeBaseId: undefined,
    })
    .notNull(),
  chatHistory: jsonb("chat_history")
    .$type<{
      messages: Array<{
        role: "user" | "assistant";
        content: string;
        timestamp: string;
      }>;
    }>()
    .default({ messages: [] })
    .notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const elearningCourses = pgTable("elearning_courses", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  skillIds: integer("skill_ids").array().notNull().default([]),
  format: text("format").notNull(), // 'scorm' or 'html5'
  version: text("version"), // SCORM version or HTML5 package version
  packageUrl: text("package_url").notNull(),
  launchUrl: text("launch_url").notNull(), // Entry point for the package
  metadata: jsonb("metadata").$type<{
    duration: number;
    objectives: string[];
    prerequisites: string[];
    technicalRequirements: string[];
    author: string;
    organization: string;
    publishedDate: string;
    thumbnailUrl?: string;
  }>(),
  tracking: jsonb("tracking")
    .$type<{
      completion: {
        type: "percentage" | "steps" | "assessment";
        requiredScore?: number;
        requiredTime?: number;
      };
      allowSkip: boolean;
      bookmarking: boolean;
    }>()
    .notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const courseModules = pgTable("course_modules", {
  id: serial("id").primaryKey(),
  courseId: integer("course_id")
    .notNull()
    .references(() => courses.id),
  title: text("title").notNull(),
  description: text("description").notNull(),
  order: integer("order").notNull(),
  content: text("content").notNull(),
  duration: integer("duration"),
  objectives: text("objectives").array(),
  resources: jsonb("resources").$type<
    {
      type: string;
      url: string;
      duration?: number;
      required: boolean;
    }[]
  >(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Update the courseContent table definition
export const courseContent = pgTable("course_content", {
  id: serial("id").primaryKey(),
  courseId: integer("course_id")
    .notNull()
    .references(() => courses.id),
  title: text("title").notNull(),
  description: text("description"),
  contentType: text("content_type").notNull(),
  category: text("category").notNull(),
  url: text("url"),
  fileKey: text("file_key"),
  summary: text("summary"), // Dedicated column for document summary
  status: text("status")
    .default("pending")
    .$type<"pending" | "processing" | "completed" | "error">(),
  error: text("error"),
  metadata: jsonb("metadata").$type<{
    fileSize?: number;
    duration?: number;
    mimeType?: string;
    thumbnailUrl?: string;
    order?: number;
    summaryGeneratedAt?: string; // ISO timestamp when summary was generated
    textProcessed?: number; // Size of text processed for summary
    lastUpdated?: string; // ISO timestamp of last metadata update
    keyPoints?: string[];
    estimatedReadingTime?: number;
    relevanceScore?: number;
    contentAnalysis?: {
      analysis: string;
      recommendations: string[];
    };
    summaryError?: string; // Error message if summary generation failed
    summaryErrorTime?: string; // Timestamp when summary error occurred
    processingTime?: number; // Time in ms to process the document
    contentLength?: number; // Length of content extracted from document
    hasSummary?: boolean; // Flag indicating if summary was successfully generated
  }>(),
  isRequired: boolean("is_required").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Assessments and Evaluations
export const assessments = pgTable("assessments", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  type: text("type").notNull(),
  skillIds: integer("skill_ids").array().notNull().default([]),
  duration: integer("duration"),
  passingScore: integer("passing_score"),
  questions: jsonb("questions").$type<
    {
      id: number;
      question: string;
      type: "multiple-choice" | "open-ended" | "true-false" | "likert-scale";
      options?: string[];
      correctAnswer?: string | number;
      points: number;
      category?: string;
    }[]
  >(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
  is360Assessment: boolean("is_360_assessment").default(false),
  maxRespondents: integer("max_respondents").default(5),
  responseDeadline: timestamp("response_deadline"),
  learningPathIds: integer("learning_path_ids").array().notNull().default([]),
  externalLink: text("external_link"),
  assessmentVariant: text("assessment_variant").$type<"360" | "micro" | "standard">().default("standard"),
});

// Micro Assessment Tables
export const psychologicalFrameworks = pgTable("psychological_frameworks", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(), // "resilience", "motivation", "stress", etc.
  keyDimensions: text("key_dimensions").array().notNull().default([]), // ["hope", "efficacy", "resilience", "optimism"]
  scoringGuidelines: jsonb("scoring_guidelines").$type<{
    method: string;
    criteria: string[];
    weightings?: Record<string, number>;
  }>(),
  referenceSource: text("reference_source"), // academic source/citation
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const questionnaireTemplates = pgTable("questionnaire_templates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  questionStructure: jsonb("question_structure").$type<{
    questionTypes: string[];
    scaleOptions: string[];
    categories: string[];
  }>(),
  defaultFrameworks: integer("default_frameworks")
    .array()
    .notNull()
    .default([]), // references to psychological_frameworks
  sampleQuestions: jsonb("sample_questions").$type<
    {
      id: number;
      question: string;
      type: string;
      options?: string[];
      category?: string;
    }[]
  >(),
  isSystemTemplate: boolean("is_system_template").notNull().default(false),
  createdByUserId: integer("created_by_user_id").references(() => users.id),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const microAssessmentConfigs = pgTable("micro_assessment_configs", {
  id: serial("id").primaryKey(),
  assessmentId: integer("assessment_id")
    .notNull()
    .references(() => assessments.id),
  title: text("title").notNull(),
  selectedFrameworks: integer("selected_frameworks")
    .array()
    .notNull()
    .default([]), // references to psychological_frameworks
  promptVariables: jsonb("prompt_variables").$type<{
    focusArea?: string;
    context?: string;
    analysisDepth?: string;
    customVariables?: Record<string, string>;
  }>(),
  analysisPromptTemplate: text("analysis_prompt_template").notNull(),
  expectedOutputSchema: jsonb("expected_output_schema").$type<{
    required: string[];
    properties: Record<string, any>;
  }>(),
  autoAnalyze: boolean("auto_analyze").notNull().default(true),
  status: text("status").notNull().default("active"), // 'active', 'draft', 'archived'
  evaluationModel: jsonb("evaluation_model").$type<{
    scoringMode?: "traditional" | "style_preference" | "dimension_mapping";
    frameworkId?: number;
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const microAssessmentAiOutputs = pgTable("micro_assessment_ai_outputs", {
  id: serial("id").primaryKey(),
  assessmentAssignmentId: integer("assessment_assignment_id")
    .notNull()
    .references(() => assessmentAssignments.id),
  microAssessmentConfigId: integer("micro_assessment_config_id")
    .notNull()
    .references(() => microAssessmentConfigs.id),
  frameworksUsed: integer("frameworks_used").array().notNull().default([]), // snapshot of frameworks applied
  promptVariablesUsed: jsonb("prompt_variables_used").$type<
    Record<string, string>
  >(),
  llmModel: text("llm_model").notNull().default("gpt-4"),
  processingStatus: text("processing_status").notNull().default("pending"), // 'pending', 'processing', 'completed', 'failed'
  analysisResult: jsonb("analysis_result").$type<{
    overallProfile: string;
    frameworkAnalysis: Record<string, any>;
    scores: Record<string, number>;
    interpretations: string[];
  }>(),
  insightsSummary: text("insights_summary"),
  strengths: jsonb("strengths").$type<string[]>(),
  growthAreas: jsonb("growth_areas").$type<string[]>(),
  recommendations: jsonb("recommendations").$type<{
    immediate: string[];
    shortTerm: string[];
    longTerm: string[];
  }>(),
  confidenceScore: real("confidence_score"), // AI confidence in analysis (0-1)
  processingTimeMs: integer("processing_time_ms"),
  errorMessage: text("error_message"), // if processing failed
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Enhanced Micro Assessment Tables for Dimension-Based Scoring
export const microAssessmentDimensions = pgTable("micro_assessment_dimensions", {
  id: serial("id").primaryKey(),
  frameworkId: integer("framework_id").references(() => psychologicalFrameworks.id),
  name: text("name").notNull(), // e.g., "Hope", "Resilience", "Optimism"
  description: text("description"),
  shortCode: text("short_code"), // e.g., "HOP", "RES", "OPT" for display
  displayOrder: integer("display_order").default(0),
  minScore: real("min_score").default(1), // minimum possible score
  maxScore: real("max_score").default(5), // maximum possible score
  interpretationGuidelines: jsonb("interpretation_guidelines").$type<{
    low: { range: [number, number]; description: string; recommendations: string[] };
    medium: { range: [number, number]; description: string; recommendations: string[] };
    high: { range: [number, number]; description: string; recommendations: string[] };
  }>(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const microAssessmentQuestions = pgTable("micro_assessment_questions", {
  id: serial("id").primaryKey(),
  configId: integer("config_id").notNull().references(() => microAssessmentConfigs.id),
  questionIndex: integer("question_index").notNull(), // maps to assessment.questions[index]
  dimensionId: integer("dimension_id").references(() => microAssessmentDimensions.id),
  weight: real("weight").default(1.0), // weight for this question in dimension scoring
  isReverseCoded: boolean("is_reverse_coded").default(false), // for negatively worded questions
  scenarioContext: text("scenario_context"), // optional scenario-specific context
  responseOptions: jsonb("response_options").$type<{
    type: "likert" | "multiple-choice" | "ranking";
    options: {
      value: number; // numeric score value
      label: string; // display text
      description?: string; // optional hover description
    }[];
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const microAssessmentResults = pgTable("micro_assessment_results", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  configId: integer("config_id").notNull().references(() => microAssessmentConfigs.id),
  assessmentAssignmentId: integer("assessment_assignment_id").references(() => assessmentAssignments.id),
  aiOutputId: integer("ai_output_id").references(() => microAssessmentAiOutputs.id), // link to AI analysis if exists
  dimensionScores: jsonb("dimension_scores").$type<{
    dimensionId: number;
    dimensionName: string;
    rawScore: number;
    normalizedScore: number; // 0-100 scale
    percentile?: number;
    interpretation: "low" | "medium" | "high";
    questionsAnswered: number;
  }[]>(),
  overallScore: real("overall_score"), // weighted average of all dimensions
  responseData: jsonb("response_data").$type<{
    questionIndex: number;
    response: string | number;
    dimensionId?: number;
    scoreValue?: number;
  }[]>(),
  completedAt: timestamp("completed_at").defaultNow(),
  processingStatus: text("processing_status").default("completed"), // 'pending', 'processing', 'completed', 'failed'
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Learning Paths and Progress
export const learningPaths = pgTable("learning_paths", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  objectives: text("objectives").array(),
  targetAudience: text("target_audience").notNull(),
  skillIds: integer("skill_ids").array().notNull().default([]),
  components: jsonb("components").$type<{
    sequence: {
      type: "course" | "webinar" | "assessment" | "coaching_cohort";
      componentId: number;
      componentTitle: string;
      requiredForCompletion: boolean;
      estimatedDuration: number;
      // Enhanced component properties for plan-like behavior
      phase?: string;
      prerequisites?: number[]; // Component IDs that must be completed first
      scheduledStartDate?: string; // ISO date string
      scheduledEndDate?: string; // ISO date string
      order: number; // Explicit ordering within phase
    }[];
  }>(),
  // Enhanced plan-specific structure
  phases: jsonb("phases")
    .$type<
      {
        id: string;
        title: string;
        description: string;
        order: number;
        estimatedDuration: number; // in days
        color?: string; // hex color for visualization
        goals: string[];
      }[]
    >()
    .default([]),
  milestones: jsonb("milestones")
    .$type<
      {
        id: string;
        title: string;
        description: string;
        targetDate?: string; // ISO date string
        componentIds: number[]; // Components that trigger this milestone
        celebrationMessage?: string;
        rewards?: string[];
      }[]
    >()
    .default([]),
  timeline: jsonb("timeline").$type<{
    startDate?: string; // ISO date string
    endDate?: string; // ISO date string
    estimatedWeeks?: number;
    flexibleSchedule: boolean;
    paceSettings: {
      type: "self_paced" | "instructor_led" | "hybrid";
      hoursPerWeek?: number;
      deadlinesEnforced: boolean;
    };
  }>(),
  prerequisites: jsonb("prerequisites")
    .$type<{
      learningPaths?: number[]; // Other learning paths that should be completed first
      skills?: number[]; // Skills that should be possessed
      assessmentScores?: { assessmentId: number; minimumScore: number }[];
      customRequirements?: string[];
    }>()
    .default({
      learningPaths: [],
      skills: [],
      assessmentScores: [],
      customRequirements: [],
    }),
  adaptiveSettings: jsonb("adaptive_settings")
    .$type<{
      enabled: boolean;
      branchingRules?: {
        condition: string; // e.g., "assessment_score < 80"
        action: "repeat" | "additional_content" | "skip" | "alternate_path";
        targetComponentIds: number[];
      }[];
      personalizationLevel: "none" | "basic" | "advanced";
    }>()
    .default({ enabled: false, personalizationLevel: "none" }),
  completionCriteria: jsonb("completion_criteria").$type<{
    minimumScore: number;
    mandatoryComponents: number[];
    timeLimit?: number;
    phaseCompletionRequired: boolean;
    milestoneRequirements?: {
      milestoneId: string;
      required: boolean;
    }[];
  }>(),
  estimatedDuration: integer("estimated_duration"),
  status: text("status").notNull().default("draft"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Webinars/Events with detailed scheduling
export const webinars = pgTable("webinars", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  slug: text("slug"),
  description: text("description").notNull(),
  categoryId: text("category_id"),
  audience: text("audience"),
  thumbnailUrl: text("thumbnail_url"),
  imageUrl: text("image_url"),
  displayOrder: integer("display_order"),
  skillIds: integer("skill_ids").array().notNull().default([]),
  presenterId: integer("presenter_id").notNull(),
  scheduledAt: timestamp("scheduled_at").notNull(),
  duration: integer("duration").notNull(),
  maxParticipants: integer("max_participants"),
  registrationDeadline: timestamp("registration_deadline"),
  format: text("format").$type<"hybrid" | "live" | "recorded">().notNull(),
  meetingType: text("meeting_type").$type<"teams" | "jitsi">().default("teams"),
  meetingUrl: text("meeting_url").default(""), // URL for joining the meeting/webinar
  meetingId: text("meeting_id").default(""), // Meeting ID if applicable
  meetingPassword: text("meeting_password").default(""), // Meeting password if applicable
  calendarEventId: text("calendar_event_id").default(""), // ID from the calendar service if needed
  attendees: integer("attendees").array().default([]), // Individual attendee user IDs
  cohorts: integer("cohorts").array().default([]), // Cohort IDs for group attendance
  prerequisites: jsonb("prerequisites")
    .$type<{
      requiredSkills: number[];
      recommendedSkills: number[];
      requiredLevel: number;
    }>()
    .default({ requiredSkills: [], recommendedSkills: [], requiredLevel: 0 }),
  materials: jsonb("materials")
    .$type<
      {
        type: string;
        url: string;
        name: string;
      }[]
    >()
    .default([]),
  status: text("status").$type<"scheduled" | "tentative" | "upcoming" | "cancelled" | "completed">().default("scheduled"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Coaching Topics
export const coachingTopics = pgTable("coaching_topics", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  skillIds: integer("skill_ids").array().notNull().default([]),
  learningObjectives: text("learning_objectives").array(),
  suggestedDuration: integer("suggested_duration"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Coach-Topic Association
export const coachTopics = pgTable("coach_topics", {
  id: serial("id").primaryKey(),
  coachId: integer("coach_id").notNull(),
  topicId: integer("topic_id").notNull(),
  expertise: text("expertise").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Update the learning paths table to include new components

// Base user model with extended profile

// Departments table

// Roles table with department relationship

// Competency areas

// Skill framework to link everything together
export const skillFramework = pgTable("skill_framework", {
  id: serial("id").primaryKey(),
  departmentId: integer("department_id")
    .notNull()
    .references(() => departments.id),
  roleId: integer("role_id")
    .notNull()
    .references(() => roles.id),
  competencyAreaId: integer("competency_area_id")
    .notNull()
    .references(() => competencyAreas.id),
  skillId: integer("skill_id")
    .notNull()
    .references(() => skills.id),
  proficiencyLevel: text("proficiency_level").notNull(),
  assessmentCriteria: text("assessment_criteria").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Course content with modules and resources

// Course modules for structured content

// Add courseContent table definition after the courses table
// Add after the courseContent table definition
export const userDocuments = pgTable("user_documents", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  documentType: text("document_type").notNull(),
  title: text("title").notNull(),
  fileKey: text("file_key"),
  url: text("url"),
  metadata: jsonb("metadata").$type<{
    fileSize?: number;
    mimeType?: string;
    uploadedAt: string;
    description?: string;
    expiryDate?: string;
    issuer?: string;
    summary?: string; // Added for assessment report summaries
    aiAnalysis?: {
      skills: string[];
      strengths: string[];
      developmentAreas: string[];
    };
  }>(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
  isShared: boolean("is_shared").default(false),
  assessmentAssignmentId: integer("assessment_assignment_id").references(
    () => assessmentAssignments.id,
  ),
});

// Assignments and submissions
export const assignments = pgTable("assignments", {
  id: serial("id").primaryKey(),
  moduleId: integer("module_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  type: text("type").notNull(),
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
  attachments: jsonb("attachments").$type<
    {
      type: string;
      url: string;
      name: string;
    }[]
  >(),
  status: text("status").notNull(),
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
  type: text("type").notNull(),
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
  parentReplyId: integer("parent_reply_id"),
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
    type: string;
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
  entityType: text("entity_type").notNull(),
  entityId: integer("entity_id").notNull(),
  metric: text("metric").notNull(),
  value: integer("value").notNull(),
  metadata: jsonb("metadata"),
  timestamp: timestamp("timestamp").notNull(),
});

// Events/Activities
export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  type: text("type").notNull(),
  startDate: timestamp("start_date").notNull(),
  duration: integer("duration").notNull(),
  capacity: integer("capacity"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Coach profiles
export const coaches = pgTable("coaches", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  bio: text("bio").notNull(),
  briefProfile: text("brief_profile"), // Brief professional summary
  linkedinProfile: text("linkedin_profile"), // LinkedIn profile URL
  certifications: jsonb("certifications"), // Array of certification names/credentials
  expertiseAreas: text("expertise_areas").array(),
  languages: text("languages").array(),
  education: jsonb("education"), // Array of education details
  specializations: jsonb("specializations"), // Array of specialization areas
  location: text("location").notNull(),
  profileImage: text("profile_image"),
  coverImage: text("cover_image"),
  availability: jsonb("availability").$type<{
    // Calendar-based availability slots
    availabilitySlots: {
      date: string; // ISO date format (YYYY-MM-DD)
      startTime: string; // 24-hour format (HH:MM)
      endTime: string; // 24-hour format (HH:MM)
      status: "available" | "booked" | "tentative";
      sessionId?: number; // Optional reference to a scheduled session
    }[];
    // Recurring availability pattern
    recurringAvailability: {
      day: string; // Monday, Tuesday, etc.
      slots: { startTime: string; endTime: string }[];
      repeatWeekly: boolean;
    }[];
    generalAvailability: string; // Text description of general availability
    timezone: string; // Coach's timezone (e.g., 'UTC', 'America/New_York')
  }>(),
  currency: text("currency").notNull().default("USD"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Coaching Companies
export const coachingCompanies = pgTable("coaching_companies", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  companyName: text("company_name").notNull(),
  email: text("email").notNull(),
  description: text("description"),
  website: text("website"),
  phoneNumber: text("phone_number"),
  address: jsonb("address").$type<{
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  }>(),
  businessDetails: jsonb("business_details").$type<{
    businessRegistrationNumber: string;
    taxId: string;
    industry: string;
    companySize: string;
    foundedYear: number;
  }>(),
  bankingDetails: jsonb("banking_details").$type<{
    bankName: string;
    accountNumber: string;
    routingNumber: string;
    accountType: string;
  }>(),
  profileImage: text("profile_image"),
  coverImage: text("cover_image"),
  isActive: boolean("is_active").notNull().default(true),
  domain: text("domain"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Company-Coach Relationships
export const companyCoaches = pgTable("company_coaches", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id")
    .notNull()
    .references(() => coachingCompanies.id, {
      onDelete: "cascade",
      onUpdate: "cascade",
    }),
  coachId: integer("coach_id")
    .notNull()
    .references(() => coaches.id, {
      onDelete: "cascade",
      onUpdate: "cascade",
    }),
  invitedById: integer("invited_by_id")
    .notNull()
    .references(() => users.id),
  status: text("status").notNull().default("pending"), // 'pending', 'accepted', 'rejected'
  invitedAt: timestamp("invited_at").defaultNow(),
  respondedAt: timestamp("responded_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Company Coach Invitations
export const companyCoachInvites = pgTable(
  "company_coach_invites",
  {
    id: serial("id").primaryKey(),
    companyId: integer("company_id")
      .notNull()
      .references(() => coachingCompanies.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    email: text("email").notNull(),
    name: text("name").notNull(),
    message: text("message"),
    invitedById: integer("invited_by_id")
      .notNull()
      .references(() => users.id),
    inviteToken: text("invite_token").notNull().unique(),
    status: text("status").notNull().default("pending"), // 'pending', 'accepted', 'rejected', 'expired'
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow(),
    acceptedAt: timestamp("accepted_at"),
  },
  (table) => {
    return {
      uniqueEmailCompanyId: uniqueIndex("unique_email_company_id").on(
        table.email,
        table.companyId,
      ),
    };
  },
);

export const featureFlags = pgTable("feature_flags", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  isEnabled: boolean("is_enabled").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const featureFlagControls = pgTable(
  "feature_flag_controls",
  {
    id: serial("id").primaryKey(),
    featureFlagId: integer("feature_flag_id")
      .notNull()
      .references(() => featureFlags.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    role: text("role"),
    companyId: integer("company_id").references(() => coachingCompanies.id, {
      onDelete: "cascade",
    }),
    isEnabled: boolean("is_enabled").notNull(),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => {
    return {
      // Composite unique constraint
      uniqueFeatureTarget: uniqueIndex("unique_feature_target").on(
        table.featureFlagId,
        table.userId,
        table.role,
        table.companyId,
      ),
      uniqueFeatureFlagUser: uniqueIndex("unique_feature_flag_user").on(
        table.featureFlagId,
        table.userId,
      )
    };
  },
);

// Payment Gateway Integrations for Coaches and Coaching Companies
export const paymentGatewayAccounts = pgTable("payment_gateway_accounts", {
  id: serial("id").primaryKey(),
  // Can be linked to either coach or coaching company
  coachId: integer("coach_id").references(() => coaches.id, {
    onDelete: "cascade",
  }),
  coachingCompanyId: integer("coaching_company_id").references(
    () => coachingCompanies.id,
    {
      onDelete: "cascade",
    },
  ),
  provider: text("provider").notNull().$type<"stripe" | "razorpay">(),
  accountStatus: text("account_status")
    .notNull()
    .default("pending")
    .$type<"pending" | "active" | "suspended" | "restricted">(),

  // Stripe-specific fields
  stripeAccountId: text("stripe_account_id"), // Stripe Connect account ID
  stripePublishableKey: text("stripe_publishable_key"),
  stripeWebhookSecret: text("stripe_webhook_secret"),

  // Razorpay-specific fields
  razorpayAccountId: text("razorpay_account_id"),
  razorpayKeyId: text("razorpay_key_id"),
  razorpayKeySecret: text("razorpay_key_secret"),
  razorpayWebhookSecret: text("razorpay_webhook_secret"),

  // Account configuration
  configuration: jsonb("configuration").$type<{
    currency: string;
    country: string;
    businessType: string;
    paymentMethods: string[]; // ['card', 'bank_transfer', 'wallet', etc.]
    webhookEvents: string[];
    autoTransfer: boolean;
    transferSchedule: "daily" | "weekly" | "monthly" | "manual";
    feeStructure: {
      platformFee: number; // percentage
      processingFee: number; // percentage
      fixedFee: number; // in cents
    };
  }>(),

  // Account verification and compliance
  verification: jsonb("verification").$type<{
    status: "unverified" | "pending" | "verified" | "rejected";
    requiresAction: boolean;
    verificationUrl?: string;
    documentsRequired: string[];
    documentsProvided: string[];
    lastVerificationCheck: string;
  }>(),

  // Business details for payment processing
  businessDetails: jsonb("business_details").$type<{
    legalEntityType: string;
    businessName: string;
    businessAddress: {
      line1: string;
      line2?: string;
      city: string;
      state: string;
      postalCode: string;
      country: string;
    };
    taxId?: string;
    website?: string;
    supportEmail: string;
    supportPhone?: string;
  }>(),

  isActive: boolean("is_active").notNull().default(true),
  isPrimary: boolean("is_primary").notNull().default(false), // Primary payment method
  lastSyncAt: timestamp("last_sync_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Payment transactions linked to invoices
export const paymentTransactions = pgTable("payment_transactions", {
  id: serial("id").primaryKey(),
  invoiceId: integer("invoice_id")
    .notNull()
    .references(() => engagementInvoices.id, { onDelete: "cascade" }),
  paymentGatewayAccountId: integer("payment_gateway_account_id")
    .notNull()
    .references(() => paymentGatewayAccounts.id),

  // Transaction identifiers
  transactionId: text("transaction_id").notNull().unique(), // Gateway transaction ID
  paymentIntentId: text("payment_intent_id"), // Stripe Payment Intent or Razorpay Payment ID
  paymentMethodId: text("payment_method_id"), // Payment method used

  // Transaction details
  amount: integer("amount").notNull(), // Amount in smallest currency unit (cents)
  currency: text("currency").notNull().default("USD"),
  status: text("status")
    .notNull()
    .default("pending")
    .$type<
      | "pending"
      | "processing"
      | "succeeded"
      | "failed"
      | "canceled"
      | "refunded"
      | "partially_refunded"
    >(),

  // Payment method details
  paymentMethod: jsonb("payment_method").$type<{
    type: "card" | "bank_transfer" | "wallet" | "upi" | "netbanking";
    details: {
      last4?: string;
      brand?: string;
      bankName?: string;
      walletProvider?: string;
    };
  }>(),

  // Customer information
  customerDetails: jsonb("customer_details").$type<{
    name: string;
    email: string;
    phone?: string;
    address?: {
      line1: string;
      line2?: string;
      city: string;
      state: string;
      postalCode: string;
      country: string;
    };
  }>(),

  // Fees and settlements
  fees: jsonb("fees").$type<{
    platformFee: number;
    processingFee: number;
    gatewayFee: number;
    totalFees: number;
    netAmount: number; // Amount after all fees
  }>(),

  // Transaction timeline
  createdAt: timestamp("created_at").defaultNow(),
  processedAt: timestamp("processed_at"),
  settledAt: timestamp("settled_at"),

  // Failure and dispute information
  failureReason: text("failure_reason"),
  disputeStatus: text("dispute_status").$type<
    | "none"
    | "warning_needs_response"
    | "warning_under_review"
    | "warning_closed"
    | "needs_response"
    | "under_review"
    | "charge_refunded"
    | "won"
    | "lost"
  >(),

  // Metadata and notes
  metadata: jsonb("metadata").$type<{
    engagementId: number;
    coachId?: number;
    coachingCompanyId?: number;
    sessionIds?: number[];
    description?: string;
    internalNotes?: string;
  }>(),

  updatedAt: timestamp("updated_at"),
});

// Payment method configurations for different client types
export const paymentConfigurations = pgTable("payment_configurations", {
  id: serial("id").primaryKey(),
  // Can be configured per engagement or globally per coach/company
  engagementId: integer("engagement_id").references(() => engagements.id, {
    onDelete: "cascade",
  }),
  coachId: integer("coach_id").references(() => coaches.id, {
    onDelete: "cascade",
  }),
  coachingCompanyId: integer("coaching_company_id").references(
    () => coachingCompanies.id,
    {
      onDelete: "cascade",
    },
  ),

  // Payment terms and policies
  paymentTerms: jsonb("payment_terms").$type<{
    dueNetDays: number; // Payment due in X days
    lateFeesEnabled: boolean;
    lateFeePercentage?: number;
    lateFeeGracePeriod?: number; // days
    discountForEarlyPayment?: {
      enabled: boolean;
      percentage: number;
      days: number; // discount if paid within X days
    };
  }>(),

  // Accepted payment methods
  acceptedPaymentMethods: jsonb("accepted_payment_methods").$type<{
    cards: boolean;
    bankTransfer: boolean;
    wallet: boolean;
    upi: boolean; // For Razorpay
    netbanking: boolean; // For Razorpay
    payLater: boolean;
  }>(),

  // Invoice and receipt settings
  invoiceSettings: jsonb("invoice_settings").$type<{
    autoSendInvoices: boolean;
    sendReminders: boolean;
    reminderSchedule: number[]; // days before/after due date
    ccEmails: string[];
    customMessage?: string;
    branding: {
      logoUrl?: string;
      primaryColor?: string;
      companyName: string;
    };
  }>(),

  // Automated workflows
  automation: jsonb("automation").$type<{
    autoCreateInvoices: boolean; // Auto-create invoices after sessions
    autoSendPaymentLinks: boolean;
    autoMarkPaidWhenReceived: boolean;
    autoApplyLateFees: boolean;
    notifyOnPaymentReceived: boolean;
    notifyOnPaymentFailed: boolean;
  }>(),

  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Webhook events from payment gateways
export const paymentWebhookEvents = pgTable("payment_webhook_events", {
  id: serial("id").primaryKey(),
  paymentGatewayAccountId: integer("payment_gateway_account_id")
    .notNull()
    .references(() => paymentGatewayAccounts.id),

  // Webhook details
  eventId: text("event_id").notNull(), // Gateway's event ID
  eventType: text("event_type").notNull(), // payment.succeeded, invoice.paid, etc.
  eventData: jsonb("event_data"), // Full webhook payload

  // Processing status
  processed: boolean("processed").notNull().default(false),
  processedAt: timestamp("processed_at"),

  // Related entities
  transactionId: integer("transaction_id").references(
    () => paymentTransactions.id,
  ),
  invoiceId: integer("invoice_id").references(() => engagementInvoices.id),

  // Error handling
  processingErrors: jsonb("processing_errors").$type<{
    attempts: number;
    lastError?: string;
    nextRetryAt?: string;
  }>(),

  createdAt: timestamp("created_at").defaultNow(),
});

export const coachLeads = pgTable(
  "coach_leads",
  {
    id: serial("id").primaryKey(),
    coachId: integer("coach_id")
      .notNull()
      .references(() => coaches.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    message: text("message"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  // (table) => {
  //   return {
  //     coachEmailUnique: uniqueIndex().on(table.coachId, table.email),
  //   };
  // },
);
export const coachRecommendations = pgTable("coach_recommendations", {
  id: serial("id").primaryKey(),

  coachId: integer("coach_id")
    .notNull()
    .references(() => coaches.id, { onDelete: "cascade" }),
  recommendedBy: integer("recommended_by").references(() => users.id, {
    onDelete: "set null",
  }),

  name: text("name").notNull(),
  email: text("email"),
  title: text("title"),
  company: text("company"),
  relationship: text("relationship"),
  recommendation: text("recommendation"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const coachCalendarSettings = pgTable("coach_calendar_settings", {
  id: serial("id").primaryKey(),
  coachId: integer("coach_id")
    .references(() => coaches.id, { onDelete: "cascade", onUpdate: "cascade" })
    .notNull()
    .unique(),
  slotDuration: integer("slot_duration").default(60),
  autoSyncEnabled: boolean("auto_sync_enabled").default(true),
  syncFrequency: integer("sync_frequency").default(60), // minutes
  bufferBefore: integer("buffer_before").default(0), // minutes
  bufferAfter: integer("buffer_after").default(0), // minutes
  maxBookingAdvance: integer("max_booking_advance").default(30), // days advance we fetch calendar events
  minBookingAdvance: integer("min_booking_advance").default(1), // days(not used)
  startTime: text("start_time").default("09:00"),
  endTime: text("end_time").default("17:00"),
  workingHours: json("working_hours"),
  blackoutDates: json("blackout_dates"),
  availableTopics: json("available_topics"),
  lastSyncAt: timestamp("last_sync_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
export const coachAvailabilitySlots = pgTable(
  "coach_availability_slots",
  {
    id: serial("id").primaryKey(),
    coachId: integer("coach_id")
      .references(() => coaches.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      })
      .notNull(),
    // date: text("date").notNull(),
    startTime: timestamp("start_time").notNull(),
    endTime: timestamp("end_time").notNull(),
    status: text("status").notNull(), // 'available', 'published', 'booked', 'blocked'
    slotType: text("slot_type").notNull(), // 'calendar_free', 'manual', 'recurring'

    timezone: text("timezone").default("UTC"),
    metadata: json("metadata"),
    sessionId: integer("session_id").references(() => coachingSessions.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => {
    return {
      uniqueCoachTimeSlot: uniqueIndex("unique_coach_time_slot").on(
        table.coachId,
        table.startTime,
        table.endTime,
      ),
    };
  },
);
export const calendarCredentials = pgTable(
  "calendar_credentials",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" })
      .notNull(),
    provider: text("provider").notNull(), // 'google', 'microsoft'
    accessToken: text("access_token").notNull(),
    refreshToken: text("refresh_token"),
    tokenExpiry: timestamp("token_expiry"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    email: text("email"),
    displayName: text("display_name"),
    isActive: boolean("is_active").default(true),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => {
    return {
      userProviderUnique: uniqueIndex("unique_user_provider").on(
        table.userId,
        table.provider,
      ),
    };
  },
);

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
  parentId: integer("parent_id"),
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
  status: text("status").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Coaching sessions
export const coachingSessions = pgTable("coaching_sessions", {
  id: serial("id").primaryKey(),
  coachId: integer("coach_id").notNull(),
  userId: integer("user_id").notNull(),
  // Link to engagement for better organization
  engagementId: integer("engagement_id").references(() => engagements.id, {
    onDelete: "cascade",
  }),
  // Link to specific coachee within engagement
  coacheeId: integer("coachee_id").references(() => engagementCoachees.id, {
    onDelete: "cascade",
  }),
  scheduledAt: timestamp("scheduled_at").notNull(),
  duration: integer("duration").notNull(),
  status: text("status").notNull(),
  notes: text("notes"),
  topic: text("topic"),
  meetingType: text("meeting_type").$type<"teams" | "jitsi">().default("jitsi"),
  meetingUrl: text("meeting_url").default(""), // URL for joining the meeting
  meetingId: text("meeting_id").default(""), // Meeting ID if applicable
  meetingPassword: text("meeting_password").default(""), // Meeting password if applicable
  calendarEventId: text("calendar_event_id").default(""), // ID from the calendar service if needed
  calendarInviteSent: boolean("calendar_invite_sent").default(false),
  meetingNeedsUpdate: boolean("meeting_needs_update").default(false), // Flag to indicate calendar needs regeneration
  embeddedView: boolean("embedded_view").default(true), // Flag to indicate if this session should use embedded view (Teams or Jitsi)
  transcriptionEnabled: boolean("transcription_enabled").default(true), // Flag to enable meeting transcription
  transcriptionMethod: text("transcription_method")
    .$type<"teams" | "whisper" | "web_speech" | "manual">()
    .default("web_speech"),
  hasTranscript: boolean("has_transcript").default(false), // Flag to indicate a transcript is available
  lastTranscriptCheck: timestamp("last_transcript_check"),
  //Flag to indicate if a reminder was sent for this session
  reminderSent: boolean("reminder_sent").default(false),
  // sent feedback email on session ends
  feedbackEmailSent: boolean("feedback_email_sent").default(false),
  // Enhanced billing and engagement tracking
  billableHours: integer("billable_hours"), // Billable hours for this session (in minutes)
  billingStatus: text("billing_status").default("pending"), // 'pending', 'billed', 'paid', 'disputed', 'not_billable'
  sessionRate: integer("session_rate"), // Rate for this specific session (in cents)
  billingCategory: text("billing_category").default("session_delivery"), // 'session_prep', 'session_delivery', 'follow_up', 'admin'
  // Session type within engagement context
  sessionType: text("session_type").default("individual"), // 'individual', 'group', 'workshop', 'assessment', 'review'
  // Last time transcript availability was checked
  createdBy: integer("created_by"), // User ID who created the session (admin or learner)
  createdAt: timestamp("created_at").defaultNow(),
});

export const sessionFeedback = pgTable(
  "session_feedback",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => coachingSessions.id, {
        onDelete: "cascade", // or 'RESTRICT', 'SET NULL', 'NO ACTION'
        onUpdate: "cascade", // same options as onDelete
      }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade", // or 'RESTRICT', 'SET NULL', 'NO ACTION'
        onUpdate: "cascade", // same options as onDelete
      }),
    // Rating fields
    overallRating: smallint("overall_rating").notNull(), // 1 to 5

    // Optional structured fields (optional but useful)
    clarityRating: smallint("clarity_rating"), // e.g. 1–5
    helpfulnessRating: smallint("helpfulness_rating"), // e.g. 1–5
    punctualityRating: smallint("punctuality_rating"), // e.g. 1–5

    // Free text feedback
    comment: text("comment"),

    // Metadata
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    isAnonymous: boolean("is_anonymous").default(false),
  },
  (table) => {
    return {
      sessionUserUnique: uniqueIndex("unique_session_user").on(
        table.sessionId,
        table.userId,
      ),
    };
  },
);
// Session Notes table for real-time meeting notes
export const sessionNotes = pgTable("session_notes", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").references(() => coachingSessions.id),
  authorId: integer("author_id")
    .notNull()
    .references(() => users.id),
  learnerId: integer("learner_id").references(() => users.id),
  goalId: integer("goal_id").references(() => developmentGoals.id),
  // Enhanced engagement linkage
  engagementId: integer("engagement_id").references(() => engagements.id, {
    onDelete: "cascade",
  }),
  coacheeId: integer("coachee_id").references(() => engagementCoachees.id, {
    onDelete: "cascade",
  }),
  content: text("content").notNull(),
  noteType: text("note_type").default("note"), // 'note', 'key_point', 'action_item', 'feedback', 'goal', 'progress', 'action_plan', 'review'
  progressStage: integer("progress_stage").default(1), // Tracks which stage of the coaching process this note belongs to (1-5)
  timestamp: timestamp("timestamp").defaultNow(),
  isPrivate: boolean("is_private").default(false), // Whether the note is private to the author
  // isAction: boolean("is_action").default(false), // Whether the note is an action item
  actionDueDate: timestamp("action_due_date"), // Due date for action items
  actionAssignee: text("action_assignee"), // Assignee for action items
  actionCompleted: boolean("action_completed").default(false), // Whether the action item is completed
  resourceLink: text("resource_link"), // Link to related course content or resource
  // Enhanced billing and categorization
  billingCategory: text("billing_category").default("session_delivery"), // 'session_prep', 'session_delivery', 'follow_up', 'admin'
  billableTime: integer("billable_time"), // Time spent on this note in minutes
  priority: text("priority").default("medium"), // 'low', 'medium', 'high', 'urgent'
  tags: text("tags").array().default([]), // Tags for better organization

  // Template metadata fields
  templateId: integer("template_id").references(() => noteTemplates.id),
  templateData: jsonb("template_data").$type<{
    // For structured templates
    sections?: Array<{
      id: string;
      title: string;
      value: string;
    }>;
    // For checklist templates
    checklistItems?: Array<{
      id: string;
      text: string;
      checked: boolean;
    }>;
    // For freeform templates
    freeformContent?: string;
    // Original template information
    templateTitle?: string;
    templateType?: string;
    templateCategory?: string;
  }>(),

  sessionStructure: jsonb("session_structure").$type<{
    // Stage 1: Feedback & Goals finalized
    feedback?: string;
    goals?: string;

    // Stage 2: Goal addressed and Action plan finalized
    // Plus Stages 3-5: Progress tracking
    previousGoalProgress?: string;
    newGoal?: string;
    actionPlan?: string;

    // Stage 5 only: Project progress review
    projectReview?: string;

    // Metadata for tracking
    stageLabel?: string; // Human-readable label for this stage
    stageNumber?: number; // Numeric identifier (1-5)
    sessionCount?: number; // Which session number is this

    // Action item date ranges and resources
    actionStartDate?: string; // ISO date string for action start
    actionEndDate?: string; // ISO date string for action end
    resourceLink?: string; // URL to related course content or document

    // Any custom fields
    customFields?: Record<string, any>;
  }>(), // Structured information for coaching session progress
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Notes templates for standardized note formats
export const noteTemplates = pgTable("note_templates", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category").notNull(), // 'coaching_summary', 'feedback_report', 'action_plan', 'progress_review', 'custom'
  templateType: text("template_type").notNull(), // 'structured', 'freeform', 'checklist'
  content: jsonb("content")
    .$type<{
      // For structured templates
      sections?: {
        id: string;
        title: string;
        placeholder: string;
        required: boolean;
        type: "text" | "textarea" | "checkbox" | "select" | "date";
        options?: string[]; // for select type
      }[];

      // For freeform templates
      freeformContent?: string;

      // For checklist templates
      checklistItems?: {
        id: string;
        text: string;
        checked: boolean;
      }[];

      // Metadata
      variables?: Record<string, any>; // Variables that can be replaced in template
    }>()
    .notNull(),
  isActive: boolean("is_active").default(true),
  isDefault: boolean("is_default").default(false), // Whether this is a default system template
  createdBy: integer("created_by").references(() => users.id),
  organizationId: integer("organization_id"), // For multi-tenant support
  usageCount: integer("usage_count").default(0), // Track how often template is used
  tags: text("tags").array().default([]), // Tags for better organization
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});
export const aiSessions = pgTable("ai_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  sessionType: text("session_type").notNull(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onUpdate: "cascade", onDelete: "cascade" }),
  avatarId: varchar("avatar_id"),
  knowledgeId: varchar("knowledge_id"),
  startTime: timestamp("start_time").defaultNow().notNull(),
  endTime: timestamp("end_time"),
  duration: integer("duration"),
  audioUrl: text("audio_url"),
  createdAt: timestamp("created_at", { withTimezone: false })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: false })
    .defaultNow()
    .notNull(),
});

export const transcripts = pgTable("transcripts", {
  id: varchar("id").primaryKey(),
  avatarId: varchar("avatar_id").notNull(),
  knowledgeId: varchar("knowledge_id"),
  context: text("context"),
  instructions: text("instructions"),
  scenario: text("scenario"),
  skill: text("skill"),
  duration: integer("duration"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, {
      onUpdate: "cascade",
      onDelete: "cascade",
    }),
  sessionId: varchar("session_id")
    .notNull()
    .references(() => roleplaySession.id, { onDelete: "cascade" }),
  aiSessionId: uuid("ai_session_id").references(() => aiSessions.id, {
    onUpdate: "cascade",
    onDelete: "cascade",
  }),
  skillId: integer("skill_id"),
  scenarioId: integer("scenario_id").references(() => scenarios.id, {
    onDelete: "set null",
  }),
  sessionType: varchar("session_type").default("streaming_avatar"),
});
export const transcriptMessages = pgTable("transcript_messages", {
  id: text("id").primaryKey(),
  transcriptId: text("transcript_id")
    .references(() => transcripts.id)
    .notNull(),
  messages: jsonb("messages").notNull(), //{speaker:'User',text:'Hello',timestamp:'12:33:12'}[]}
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const aiSessionAnalysis = pgTable("ai_session_analysis", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id")
    .references(() => roleplaySession.id)
    .notNull(),
  sessionType: text("session_type").default("audio_roleplay").notNull(),
  transcriptId: varchar("transcript_id").references(() => transcripts.id),
  //audio_roleplay or streaming_avatar
  overallScore: integer("overall_score").notNull(),

  // Talk Time
  userTalkTime: real("user_talk_time").notNull(),
  otherTalkTime: real("other_talk_time").notNull(),
  userTalkPercentage: real("user_talk_percentage").notNull(),

  // Word Choice
  fillerWords: jsonb("filler_words").notNull(),
  weakWords: jsonb("weak_words").notNull(),
  sentenceOpeners: jsonb("sentence_openers").notNull(),

  // Listening
  activeListening: boolean("active_listening").notNull(),
  engagementLevel: integer("engagement_level").notNull(),
  questionsAsked: integer("questions_asked").notNull(),
  acknowledgments: integer("acknowledgments").notNull(),
  interruptions: integer("interruptions").notNull(),

  // Delivery
  averagePacing: real("average_pacing").notNull(),
  pacingVariation: jsonb("pacing_variation").notNull(),
  tone: jsonb("tone").notNull(),
  pauseCount: integer("pause_count").notNull(),
  averagePauseLength: real("average_pause_length").notNull(),

  // Feedback
  strengths: jsonb("strengths").notNull(),
  growthAreas: jsonb("growth_areas").notNull(),
  followUpQuestions: jsonb("follow_up_questions").notNull(),
  summary: text("summary").notNull(),
  pronunciationIssues: jsonb("pronunciation_issues").notNull(),
  pronunciationSuggestions: jsonb("pronunciation_suggestions").notNull(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const roleplaySession = pgTable("roleplay_session", {
  id: serial("id").primaryKey(),

  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),

  avatarId: varchar("avatar_id")
    .notNull()
    .references(() => avatars.id), // default NO ACTION if you don’t specify

  knowledgeId: varchar("knowledge_id"),
  transcriptId: varchar("transcript_id"),

  startTime: timestamp("start_time").defaultNow().notNull(),
  endTime: timestamp("end_time").defaultNow(),
  duration: integer("duration"),

  audioUrl: varchar("audio_url"),

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
// Meeting transcripts from any source (Teams, Jitsi, etc.)
export const meetingTranscripts = pgTable("meeting_transcripts", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id")
    .notNull()
    .references(() => coachingSessions.id),
  transcriptSourceId: text("transcript_source_id"), // ID of the transcript in external system (if applicable)
  transcriptSource: text("transcript_source")
    .$type<"teams" | "jitsi" | "whisper" | "web_speech" | "manual">()
    .default("jitsi"),
  rawTranscript: text("raw_transcript"), // The original transcript content
  formattedTranscript: text("formatted_transcript"), // Human-readable formatted transcript
  summary: text("summary"), // AI-generated summary of the transcript
  actionItems: jsonb("action_items")
    .$type<
      {
        description: string;
        assignee: string;
        dueDate?: string;
      }[]
    >()
    .default([]),
  keyPoints: text("key_points").array().default([]),
  decisions: text("decisions").array().default([]),
  recordedAt: timestamp("recorded_at"), // When the transcript was recorded
  processedAt: timestamp("processed_at"), // When the transcript was processed
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const coachingSessionsRelations = relations(
  coachingSessions,
  ({ one, many }) => ({
    coach: one(coaches, {
      fields: [coachingSessions.coachId],
      references: [coaches.id],
    }),
    user: one(users, {
      fields: [coachingSessions.userId],
      references: [users.id],
    }),
    creator: one(users, {
      fields: [coachingSessions.createdBy],
      references: [users.id],
    }),
    // Enhanced engagement linkages
    engagement: one(engagements, {
      fields: [coachingSessions.engagementId],
      references: [engagements.id],
    }),
    coachee: one(engagementCoachees, {
      fields: [coachingSessions.coacheeId],
      references: [engagementCoachees.id],
    }),
    notes: many(sessionNotes),
    transcripts: many(meetingTranscripts),
  }),
);

export const sessionNotesRelations = relations(sessionNotes, ({ one }) => ({
  session: one(coachingSessions, {
    fields: [sessionNotes.sessionId],
    references: [coachingSessions.id],
  }),
  author: one(users, {
    fields: [sessionNotes.authorId],
    references: [users.id],
  }),
  learner: one(users, {
    fields: [sessionNotes.learnerId],
    references: [users.id],
  }),
  goal: one(developmentGoals, {
    fields: [sessionNotes.goalId],
    references: [developmentGoals.id],
  }),
  // Enhanced engagement linkages
  engagement: one(engagements, {
    fields: [sessionNotes.engagementId],
    references: [engagements.id],
  }),
  coachee: one(engagementCoachees, {
    fields: [sessionNotes.coacheeId],
    references: [engagementCoachees.id],
  }),
}));

export const meetingTranscriptsRelations = relations(
  meetingTranscripts,
  ({ one }) => ({
    session: one(coachingSessions, {
      fields: [meetingTranscripts.sessionId],
      references: [coachingSessions.id],
    }),
  }),
);

// Add new tables for coach cohorts and enhanced coach profiles
export const coachCohorts = pgTable("coach_cohorts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  competencyAreas: integer("competency_areas").array(),
  locationPreference: text("location_preference"),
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

// Table to track coach assignments to individual learners
export const coachLearnerAssignments = pgTable(
  "coach_learner_assignments",
  {
    id: serial("id").primaryKey(),
    coachId: integer("coach_id").notNull(), // References the coach
    learnerId: integer("learner_id").notNull(), // References the user (learner)
    assignedAt: timestamp("assigned_at").defaultNow(),
    assignedById: integer("assigned_by_id").notNull(), // Admin who made the assignment
    status: text("status").default("active").$type<"active" | "inactive">(),
    notes: text("notes"),
    updatedAt: timestamp("updated_at"),
  },
  (table) => {
    return {
      uniqueCoachLearner: uniqueIndex("unique_coach_learner").on(
        table.coachId,
        table.learnerId,
      ),
    };
  },
);
export const coachLearnerReports = pgTable(
  "coach_learner_reports",
  {
    id: serial("id").primaryKey(),
    coachId: integer("coach_id")
      .notNull()
      .references(() => coaches.id, { onDelete: "cascade" }),
    learnerId: integer("learner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reportId: integer("report_id").references(() => assessmentReports.id, {
      onDelete: "set null",
      onUpdate: "set null",
    }),
    documentId: integer("document_id").references(() => userDocuments.id, {
      onDelete: "cascade",
    }),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => {
    return {
      uniqueCoachLearnerDoc: uniqueIndex("unique_coach_learner_document").on(
        table.coachId,
        table.learnerId,
        table.documentId,
      ),
    };
  },
);
// Client Companies for engagement management
export const clientCompanies = pgTable("client_companies", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  industry: text("industry"),
  website: text("website"),
  logo: text("logo"),
  address: jsonb("address").$type<{
    street: string;
    city: string;
    state: string;
    country: string;
    zipCode: string;
  }>(),
  contactInfo: jsonb("contact_info").$type<{
    primaryContact: {
      name: string;
      email: string;
      phone: string;
      title: string;
    };
    billingContact?: {
      name: string;
      email: string;
      phone: string;
      title: string;
    };
  }>(),
  status: text("status").default("active"), // 'active', 'inactive', 'suspended'
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Engagements - Coach-Client relationships
export const engagements = pgTable("engagements", {
  id: serial("id").primaryKey(),
  coachId: integer("coach_id")
    .notNull()
    .references(() => coaches.id, { onDelete: "cascade" }),
  clientType: text("client_type").notNull().$type<"company" | "individual">(), // 'company' or 'individual'
  clientCompanyId: integer("client_company_id").references(
    () => clientCompanies.id,
    { onDelete: "cascade" },
  ),
  clientUserId: integer("client_user_id").references(() => users.id, {
    onDelete: "cascade",
  }),
  title: text("title").notNull(),
  description: text("description"),
  type: text("type").notNull(), // 'individual', 'group', 'corporate_training', 'consulting'
  status: text("status").default("active"), // 'active', 'completed', 'paused', 'cancelled'
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date"),
  // Enhanced offering details
  offeringType: text("offering_type").default("coaching"), // 'coaching', 'mentoring', 'consulting', 'workshop', 'training'
  billingCycle: text("billing_cycle").default("monthly"), // 'hourly', 'per_session', 'monthly', 'quarterly', 'annually', 'project_based'
  invoiceFrequency: text("invoice_frequency")
    .default("monthly")
    .$type<"per_session" | "monthly" | "quarterly" | "on_completion">(),
  rateStructure: jsonb("rate_structure").$type<{
    hourlyRate?: number;
    sessionRate?: number;
    packageRate?: number;
    customPricing?: {
      description: string;
      amount: number;
    }[];
  }>(),
  autoRenewal: boolean("auto_renewal").default(false),
  contractTerms: jsonb("contract_terms").$type<{
    cancellationPolicy?: string;
    paymentTerms?: string;
    renewalTerms?: string;
    terminationClause?: string;
    confidentialityClause?: string;
    ipOwnership?: string;
  }>(),
  contractDetails: jsonb("contract_details").$type<{
    totalSessions: number;
    sessionDuration: number; // in minutes
    sessionFrequency: string; // 'weekly', 'biweekly', 'monthly', 'custom'
    totalAmount: number;
    currency: string;
    paymentTerms: string;
    deliverables: string[];
    milestones: {
      name: string;
      description: string;
      dueDate: string;
      amount: number;
      status: "pending" | "completed" | "overdue";
    }[];
  }>(),
  financialInfo: jsonb("financial_info").$type<{
    totalRevenue: number;
    totalExpenses: number;
    invoicesSent: number;
    invoicesPaid: number;
    outstandingAmount: number;
    profitMargin: number;
  }>(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Engagement Coaches - Multiple coaches can be assigned to an engagement
export const engagementCoaches = pgTable(
  "engagement_coaches",
  {
    id: serial("id").primaryKey(),
    engagementId: integer("engagement_id")
      .notNull()
      .references(() => engagements.id, { onDelete: "cascade" }),
    coachId: integer("coach_id")
      .notNull()
      .references(() => coaches.id, { onDelete: "cascade" }),
    role: text("role").default("coach"), // 'lead_coach', 'coach', 'mentor', 'consultant'
    isLead: boolean("is_lead").default(false),
    status: text("status").default("active"), // 'active', 'inactive', 'completed'
    assignedAt: timestamp("assigned_at").defaultNow(),
    removedAt: timestamp("removed_at"),
    notes: text("notes"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at"),
  },
  (table) => {
    return {
      uniqueEngagementCoach: uniqueIndex("unique_engagement_coach").on(
        table.engagementId,
        table.coachId,
      ),
    };
  },
);

// Engagement Coachees - Individual learners within an engagement
export const engagementCoachees = pgTable(
  "engagement_coachees",
  {
    id: serial("id").primaryKey(),
    engagementId: integer("engagement_id")
      .notNull()
      .references(() => engagements.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role"), // 'participant', 'lead', 'sponsor'
    status: text("status").default("active"), // 'active', 'inactive', 'completed'
    joinedAt: timestamp("joined_at").defaultNow(),
    completedAt: timestamp("completed_at"),
    notes: text("notes"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at"),
  },
  (table) => {
    return {
      uniqueEngagementUser: uniqueIndex("unique_engagement_user").on(
        table.engagementId,
        table.userId,
      ),
    };
  },
);

// Engagement Invitations - For inviting participants who aren't platform users yet
export const engagementInvitations = pgTable(
  "engagement_invitations",
  {
    id: serial("id").primaryKey(),
    engagementId: integer("engagement_id")
      .notNull()
      .references(() => engagements.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    name: text("name").notNull(),
    role: text("role").default("participant"), // 'participant', 'observer', 'stakeholder'
    status: text("status").default("pending"), // 'pending', 'accepted', 'declined', 'expired'
    invitationToken: text("invitation_token").notNull().unique(),
    invitedBy: integer("invited_by")
      .notNull()
      .references(() => users.id),
    invitedAt: timestamp("invited_at").defaultNow(),
    acceptedAt: timestamp("accepted_at"),
    expiresAt: timestamp("expires_at").notNull(),
    message: text("message"), // Optional personal message
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at"),
  },
  (table) => {
    return {
      uniqueEngagementEmail: uniqueIndex("unique_engagement_email").on(
        table.engagementId,
        table.email,
      ),
    };
  },
);

// Engagement Invoices and Financial Tracking
export const engagementInvoices = pgTable("engagement_invoices", {
  id: serial("id").primaryKey(),
  engagementId: integer("engagement_id")
    .notNull()
    .references(() => engagements.id, { onDelete: "cascade" }),
  invoiceNumber: text("invoice_number").notNull().unique(),
  description: text("description"),
  amount: integer("amount").notNull(), // in cents
  currency: text("currency").notNull().default("USD"),
  status: text("status").default("draft"), // 'draft', 'sent', 'paid', 'overdue', 'cancelled'
  issueDate: timestamp("issue_date").notNull(),
  dueDate: timestamp("due_date").notNull(),
  paidDate: timestamp("paid_date"),
  periodStart: timestamp("period_start"),
  periodEnd: timestamp("period_end"),

  // Client Information
  recipientEmail: text("recipient_email").notNull(),
  recipientName: text("recipient_name").notNull(),
  recipientType: text("recipient_type")
    .notNull()
    .$type<"company_contact" | "individual_client">(),

  // Business Details
  businessName: text("business_name").notNull(),
  businessAddress: jsonb("business_address").$type<{
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  }>(),
  businessPhone: text("business_phone"),
  businessEmail: text("business_email"),
  businessWebsite: text("business_website"),

  // Service Provider Details (A3cend)
  providerName: text("provider_name")
    .notNull()
    .default("A3cend Learning Management"),
  providerAddress: jsonb("provider_address")
    .$type<{
      street: string;
      city: string;
      state: string;
      zipCode: string;
      country: string;
    }>()
    .notNull(),
  providerPhone: text("provider_phone"),
  providerEmail: text("provider_email").notNull(),
  providerWebsite: text("provider_website"),

  // Payment Details
  paymentAccountNumber: text("payment_account_number"),
  paymentAccountName: text("payment_account_name"),
  paymentBankName: text("payment_bank_name"),
  paymentBankCode: text("payment_bank_code"),
  paymentInstructions: text("payment_instructions"),

  // Tax Information
  taxRate: integer("tax_rate").default(0), // in percentage (e.g., 10 for 10%)
  taxAmount: integer("tax_amount").default(0), // in cents
  gstNumber: text("gst_number"),
  taxNumber: text("tax_number"),

  // Engagement and Service Details
  engagementTitle: text("engagement_title").notNull(),
  engagementType: text("engagement_type").notNull(),
  serviceDescription: text("service_description"),

  // Line Items and Totals
  lineItems: jsonb("line_items").$type<
    {
      description: string;
      quantity: number;
      rate: number;
      amount: number;
      taxable: boolean;
    }[]
  >(),
  subtotalAmount: integer("subtotal_amount").notNull(), // in cents
  totalAmount: integer("total_amount").notNull(), // in cents

  notes: text("notes"),
  termsAndConditions: text("terms_and_conditions"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});
import {
  pgTable,
  serial,
  uuid,
  text,
  integer,
  timestamp,
} from "drizzle-orm/pg-core";

export const coachLearnerInvites = pgTable(
  "coach_learner_invites",
  {
    id: serial("id").primaryKey(),
    inviteId: uuid("invite_id").notNull().unique().defaultRandom(),
    coachId: integer("coach_id")
      .notNull()
      .references(() => coaches.id, {
        onDelete: "cascade",
      }),
    learnerId: integer("learner_id").references(() => users.id, {
      onDelete: "set null",
    }),
    email: text("email").notNull(),
    name: text("name"),
    status: text("status")
      .notNull()
      .default("pending")
      .$type<"pending" | "accepted" | "rejected" | "expired" | "cancelled">(),
    message: text("message"),
    invitedAt: timestamp("invited_at").defaultNow(),
    respondedAt: timestamp("responded_at"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => {
    return {
      coachEmailUnique: uniqueIndex("coach_email_unique").on(
        table.coachId,
        table.email,
      ),
    };
  },
);

// Update the HRMS Profile type and schema
export const hrmsProfiles = pgTable("hrms_profiles", {
  id: serial("id").primaryKey(),
  employeeId: text("employee_id").notNull().unique(),
  companyId: integer("company_id").references(() => coachingCompanies.id, {
    onUpdate: "set null",
    onDelete: "set null",
  }),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email"),
  phone: text("phone"),
  jobTitle: text("job_title"),
  department: text("department"),
  companyName: text("company_name"),
  employmentStatus: text("employment_status"),
  hireDate: timestamp("hire_date"),
  userId: integer("user_id").references(() => users.id, {
    onUpdate: "cascade",
    onDelete: "cascade",
  }),
  extractedSkills: text("extracted_skills").array(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Update the numeric field in tmsProfiles to use decimal type
export const tmsProfiles = pgTable("tms_profiles", {
  id: serial("id").primaryKey(),
  hrmsEmployeeId: text("hrms_employee_id")
    .notNull()
    .references(() => hrmsProfiles.employeeId, {
      onUpdate: "cascade",
      onDelete: "cascade",
    }),
  skills: jsonb("skills").default("[]"),
  careerAspirations: text("career_aspirations"),
  certifications: jsonb("certifications").default("[]"),
  performanceRating: integer("performance_rating"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Add new table for employee cohorts
export const employeeCohorts = pgTable("employee_cohorts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  locationPreference: text("location_preference").notNull(),
  employeeIds: integer("employee_ids").array(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Add new tables for learning path assignments
export const learningPathAssignments = pgTable("learning_path_assignments", {
  id: serial("id").primaryKey(),
  learningPathId: integer("learning_path_id")
    .notNull()
    .references(() => learningPaths.id),
  employeeId: text("employee_id")
    .notNull()
    .references(() => hrmsProfiles.employeeId),
  assignedAt: timestamp("assigned_at").defaultNow(),
  dueDate: timestamp("due_date"),
  status: text("status").notNull().default("in_progress"),
  progress: integer("progress").notNull().default(0),
  completedAt: timestamp("completed_at"),
});

export const cohortLearningPathAssignments = pgTable(
  "cohort_learning_path_assignments",
  {
    id: serial("id").primaryKey(),
    learningPathId: integer("learning_path_id")
      .notNull()
      .references(() => learningPaths.id),
    cohortId: integer("cohort_id")
      .notNull()
      .references(() => employeeCohorts.id),
    assignedAt: timestamp("assigned_at").defaultNow(),
    dueDate: timestamp("due_date"),
  },
);

// Learning Path Component Progress Tracking
export const learningPathComponentProgress = pgTable(
  "learning_path_component_progress",
  {
    id: serial("id").primaryKey(),
    learningPathId: integer("learning_path_id")
      .notNull()
      .references(() => learningPaths.id),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id),
    componentType: text("component_type").notNull(), // 'course', 'webinar', 'assessment', 'coaching_cohort'
    componentId: integer("component_id").notNull(),
    completionStatus: text("completion_status")
      .notNull()
      .default("not_started"), // 'not_started', 'in_progress', 'completed'
    completedAt: timestamp("completed_at"),
    score: integer("score"), // Optional score for assessments or graded components
    notes: text("notes"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at"),
  },
);

// User development plans and goals
export const developmentPlans = pgTable("development_plans", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  title: text("title").notNull(),
  description: text("description"),
  // Add connection to learning paths
  learningPathIds: integer("learning_path_ids").array().default([]),
  status: text("status")
    .$type<"draft" | "in_progress" | "completed">()
    .notNull()
    .default("draft"),
  progressPercent: integer("progress_percent").notNull().default(0), // 0-100 calculated from goal progress
  startDate: timestamp("start_date"),
  targetCompletionDate: timestamp("target_completion_date"),
  completedDate: timestamp("completed_date"), // When plan was completed
  duration: integer("duration"), // Duration in days
  focusAreas: text("focus_areas").array().default([]), // Primary skill/competency focus areas
  // AI-powered personalization fields
  aiRecommendations: jsonb("ai_recommendations").$type<{
    recommendedLearningPaths?: number[];
    suggestedSkills?: string[];
    personalizationReason?: string;
    confidenceScore?: number;
    generatedAt?: string;
  }>(),
  personalizedContent: jsonb("personalized_content").$type<{
    courses?: number[];
    webinars?: number[];
    assessments?: number[];
    coachingTopics?: string[];
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const developmentGoals = pgTable("development_goals", {
  id: serial("id").primaryKey(),
  planId: integer("plan_id")
    .notNull()
    .references(() => developmentPlans.id),
  title: text("title").notNull(),
  description: text("description"),
  // Using existing text columns in the database
  relatedSkill: text("related_skill"),
  relatedCompetency: text("related_competency"),
  // SMART objectives fields
  specific: text("specific"), // What exactly will be accomplished
  measurable: text("measurable"), // How progress will be measured
  achievable: text("achievable"), // Necessary resources and constraints
  relevant: text("relevant"), // How this aligns with career goals
  timeBound: text("time_bound"), // Specific timeframe details
  learningPathId: integer("learning_path_id").references(
    () => learningPaths.id,
  ),
  status: text("status")
    .$type<"not_started" | "in_progress" | "completed">()
    .notNull()
    .default("not_started"),
  priority: text("priority")
    .$type<"low" | "medium" | "high">()
    .notNull()
    .default("medium"),
  progress: integer("progress").notNull().default(0),
  startDate: timestamp("start_date"),
  targetCompletionDate: timestamp("target_completion_date"),
  completedDate: timestamp("completed_date"),
  isLinkedToCoachingSessions: boolean("is_linked_to_coaching_sessions").default(
    false,
  ),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const developmentPlansRelations = relations(
  developmentPlans,
  ({ one, many }) => ({
    user: one(users, {
      fields: [developmentPlans.userId],
      references: [users.id],
    }),
    goals: many(developmentGoals),
  }),
);

export const developmentGoalsRelations = relations(
  developmentGoals,
  ({ one }) => ({
    plan: one(developmentPlans, {
      fields: [developmentGoals.planId],
      references: [developmentPlans.id],
    }),
    learningPath: one(learningPaths, {
      fields: [developmentGoals.learningPathId],
      references: [learningPaths.id],
    }),
  }),
);

// Activity Tracking System
export const userActivities = pgTable("user_activities", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  activityType: text("activity_type").notNull(), // 'course_start', 'course_complete', 'assessment_take', 'session_attend', 'login', 'goal_create', 'plan_update', etc.
  activitySubtype: text("activity_subtype"), // Additional categorization for activity types
  description: text("description").notNull(), // Human-readable description of the activity
  entityType: text("entity_type"), // 'course', 'assessment', 'session', 'goal', 'plan', etc.
  entityId: integer("entity_id"), // ID of the related entity (course_id, session_id, etc.)
  metadata: jsonb("metadata").$type<{
    score?: number;
    completionPercentage?: number;
    duration?: number; // in minutes
    skillsInvolved?: string[];
    competenciesInvolved?: string[];
    source?: string; // where this activity was triggered from
    userAgent?: string;
    ipAddress?: string;
    sessionId?: string;
    [key: string]: any; // Allow for flexible metadata
  }>(),
  context: jsonb("context").$type<{
    learningPathId?: number;
    cohortId?: number;
    engagementId?: number;
    coachId?: number;
    sessionType?: string;
    location?: string;
    device?: string;
  }>(),
  // AI processing fields
  isProcessedByAI: boolean("is_processed_by_ai").default(false),
  aiProcessedAt: timestamp("ai_processed_at"),
  mappedToGoals: integer("mapped_to_goals").array().default([]), // Array of goal IDs this activity contributes to
  aiInsights: jsonb("ai_insights").$type<{
    relevanceScore?: number; // 0-100 score of how relevant this activity is to user's development
    suggestedGoalMappings?: Array<{
      goalId: number;
      contributionScore: number; // How much this activity contributes to the goal (0-100)
      reasoning: string;
    }>;
    skillsDetected?: string[];
    competenciesImproved?: string[];
    nextRecommendedActions?: string[];
    learningPatterns?: string[];
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Goal-Activity Mappings (many-to-many relationship)
export const goalActivityMappings = pgTable(
  "goal_activity_mappings",
  {
    id: serial("id").primaryKey(),
    goalId: integer("goal_id")
      .notNull()
      .references(() => developmentGoals.id),
    activityId: integer("activity_id")
      .notNull()
      .references(() => userActivities.id),
    contributionScore: integer("contribution_score").notNull().default(0), // 0-100 how much this activity contributes to goal progress
    confidenceScore: integer("confidence_score").notNull().default(0), // 0-100 confidence in the mapping
    relevanceScore: integer("relevance_score").notNull().default(0), // 0-100 how relevant this activity is to the goal
    progressContribution: integer("progress_contribution").notNull().default(0), // 0-100 progress this activity represents
    relevanceReason: text("relevance_reason"), // AI-generated reason for the connection
    aiInsights: text("ai_insights"), // AI-generated insights about the connection
    suggestedMilestone: text("suggested_milestone"), // AI-suggested milestone
    approvedBy: integer("approved_by").references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => ({
    // Unique constraint to prevent duplicate mappings
    uniqueActivityGoalMapping: unique().on(table.activityId, table.goalId),
  }),
);

// AI Processing Queue for Activities
export const activityAIProcessingQueue = pgTable(
  "activity_ai_processing_queue",
  {
    id: serial("id").primaryKey(),
    activityId: integer("activity_id")
      .notNull()
      .references(() => userActivities.id),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id),
    status: text("status")
      .$type<"pending" | "processing" | "completed" | "failed" | "retrying">()
      .notNull()
      .default("pending"),
    processedAt: timestamp("processed_at"),
    createdAt: timestamp("created_at").defaultNow(),
  },
);

// User development goals (legacy)
// 360 Assessment related tables
export const assessmentAssignments = pgTable(
  "assessment_assignments",
  {
    id: serial("id").primaryKey(),
    assessmentId: integer("assessment_id")
      .notNull()
      .references(() => assessments.id),
    assignedToUserId: integer("assigned_to_user_id")
      .notNull()
      .references(() => users.id),
    assignedByUserId: integer("assigned_by_user_id")
      .notNull()
      .references(() => users.id),
    status: text("status")
      .$type<"pending" | "in_progress" | "completed" | "expired">()
      .default("pending"),
    completedAt: timestamp("completed_at"),
    expiresAt: timestamp("expires_at"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at"),
  },
  (table) => {
    return {
      uniqueAssessmentUser: uniqueIndex("unique_assessment_user").on(
        table.assessmentId,
        table.assignedToUserId,
      ),
    };
  },
);

export const assessmentRespondents = pgTable("assessment_respondents", {
  id: serial("id").primaryKey(),
  assessmentAssignmentId: integer("assessment_assignment_id")
    .notNull()
    .references(() => assessmentAssignments.id),
  respondentEmail: text("respondent_email").notNull(),
  respondentName: text("respondent_name").notNull(),
  relationship: text("relationship").notNull(), // e.g. "manager", "peer", "direct_report"
  invitationToken: text("invitation_token").notNull().unique(),
  status: text("status")
    .$type<"invited" | "reminded" | "in_progress" | "completed" | "expired">()
    .default("invited"),
  invitedAt: timestamp("invited_at").defaultNow(),
  lastReminderSentAt: timestamp("last_reminder_sent_at"),
  reminderCount: integer("reminder_count").default(0), // Track number of reminders sent
  completedAt: timestamp("completed_at"),
  responseData: jsonb("response_data").$type<{
    answers: {
      questionId: number;
      question: string;
      answer: number | string;
      category: string;
    }[];
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const assessmentResponses = pgTable("assessment_responses", {
  id: serial("id").primaryKey(),
  assessmentAssignmentId: integer("assessment_assignment_id")
    .notNull()
    .references(() => assessmentAssignments.id),
  respondentId: integer("respondent_id").references(
    () => assessmentRespondents.id,
  ), // null for self-assessment
  isSelfAssessment: boolean("is_self_assessment").default(false),
  responseData: jsonb("response_data").$type<{
    answers: {
      questionId: number;
      question: string;
      answer: number | string;
      category: string;
      comments?: string; // Optional comments for each answer
    }[];
    comments?: string; // Overall comments
    timestamp: string;
    isDraft?: boolean; // Flag to indicate if this is a draft or final submission
  }>(),
  submittedAt: timestamp("submitted_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const assessmentReports = pgTable("assessment_reports", {
  id: serial("id").primaryKey(),
  assessmentAssignmentId: integer("assessment_assignment_id")
    .notNull()
    .references(() => assessmentAssignments.id),
  isShared: boolean("is_shared").default(false),
  reportData: jsonb("report_data").$type<{
    summary: {
      overallScore: number;
      responseRate: number;
      completedResponses: number;
      pendingResponses: number;
      topStrengths: string[];
      topDevelopmentAreas: string[];
    };
    categoryScores: {
      category: string;
      selfScore: number;
      othersScore: number;
      gap: number;
    }[];
    questionDetails: {
      questionId: number;
      question: string;
      category: string;
      selfRating?: number;
      averageRating: number;
      responseCounts: { [rating: number]: number };
    }[];
    relationshipBreakdown?: {
      relationship: string;
      count: number;
      averageScore: number;
    }[];
    comments?: string[];
  }>(),
  reportUrl: text("report_url"), // URL to PDF version
  generatedAt: timestamp("generated_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const userGoals = pgTable("user_goals", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  title: text("title").notNull(),
  // Simplified schema - removed description, startDate, and targetDate fields
  status: text("status")
    .$type<"not_started" | "in_progress" | "completed" | "deferred">()
    .notNull()
    .default("not_started"),
  priority: text("priority")
    .$type<"low" | "medium" | "high">()
    .notNull()
    .default("medium"),
  completedDate: timestamp("completed_date"),
  learningPathId: integer("learning_path_id").references(
    () => learningPaths.id,
  ),
  skillIds: integer("skill_ids").array().default([]),
  progress: integer("progress").notNull().default(0),
  // SMART goal fields
  specificObjective: text("specific_objective"),
  measurableOutcome: text("measurable_outcome"),
  achievableSteps: text("achievable_steps"),
  relevanceExplanation: text("relevance_explanation"),
  isLinkedToCoachingSessions: boolean("is_linked_to_coaching_sessions").default(
    false,
  ),
  // Keep other fields
  metrics: jsonb("metrics")
    .$type<
      {
        name: string;
        targetValue: number;
        currentValue: number;
        unit: string;
      }[]
    >()
    .default([]),
  relatedDocumentIds: integer("related_document_ids").array().default([]),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Template assignments to engagements (using existing noteTemplates table)
export const engagementNoteTemplates = pgTable("engagement_note_templates", {
  id: serial("id").primaryKey(),
  engagementId: integer("engagement_id")
    .notNull()
    .references(() => engagements.id),
  templateId: integer("template_id")
    .notNull()
    .references(() => noteTemplates.id),
  assignedBy: integer("assigned_by").references(() => users.id),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const userGoalsRelations = relations(userGoals, ({ one }) => ({
  user: one(users, {
    fields: [userGoals.userId],
    references: [users.id],
  }),
  learningPath: one(learningPaths, {
    fields: [userGoals.learningPathId],
    references: [learningPaths.id],
  }),
}));

// =====================
// Relations
// =====================

export const departmentsRelations = relations(departments, ({ many }) => ({
  roles: many(roles),
}));

export const rolesRelations = relations(roles, ({ one }) => ({
  department: one(departments, {
    fields: [roles.departmentId],
    references: [departments.id],
  }),
}));

export const skillsRelations = relations(skills, ({ many }) => ({
  detailedSkills: many(detailedSkills),
  webinars: many(webinars),
  learningPaths: many(learningPaths),
  courses: many(courses),
}));

export const detailedSkillsRelations = relations(detailedSkills, ({ one }) => ({
  skill: one(skills, {
    fields: [detailedSkills.skillId],
    references: [skills.id],
  }),
}));

export const coursesRelations = relations(courses, ({ many }) => ({
  modules: many(courseModules),
  content: many(courseContent),
  enrollments: many(enrollments),
}));

export const elearningCoursesRelations = relations(
  elearningCourses,
  ({ many }) => ({
    enrollments: many(enrollments),
  }),
);

export const courseModulesRelations = relations(
  courseModules,
  ({ one, many }) => ({
    course: one(courses, {
      fields: [courseModules.courseId],
      references: [courses.id],
    }),
    assignments: many(assignments),
    discussions: many(discussions),
  }),
);

export const courseContentRelations = relations(courseContent, ({ one }) => ({
  course: one(courses, {
    fields: [courseContent.courseId],
    references: [courses.id],
  }),
}));

export const usersRelations = relations(users, ({ many, one }) => ({
  enrollments: many(enrollments),
  coachingSessions: many(coachingSessions),
  eventRegistrations: many(eventRegistrations),
  userAchievements: many(userAchievements),
  hrmsProfile: one(hrmsProfiles, {
    fields: [users.id],
    references: [hrmsProfiles.userId],
  }),
  documents: many(userDocuments),
  goals: many(userGoals),
  assignedCoaches: many(coachLearnerAssignments, {
    relationName: "learnerCoachAssignments",
  }),
  assignedLearners: many(coachLearnerAssignments, {
    relationName: "assignedCoachLearnerRelations",
  }),
}));

export const enrollmentsRelations = relations(enrollments, ({ one }) => ({
  course: one(courses, {
    fields: [enrollments.courseId],
    references: [courses.id],
  }),
  elearningCourse: one(elearningCourses, {
    fields: [enrollments.courseId],
    references: [elearningCourses.id],
  }),
}));

export const learningPathsRelations = relations(learningPaths, ({ many }) => ({
  assessments: many(assessments),
  assignments: many(learningPathAssignments),
  cohortAssignments: many(cohortLearningPathAssignments),
  userGoals: many(userGoals),
  componentProgress: many(learningPathComponentProgress),
}));

export const learningPathComponentProgressRelations = relations(
  learningPathComponentProgress,
  ({ one }) => ({
    learningPath: one(learningPaths, {
      fields: [learningPathComponentProgress.learningPathId],
      references: [learningPaths.id],
    }),
    user: one(users, {
      fields: [learningPathComponentProgress.userId],
      references: [users.id],
    }),
  }),
);

export const assessmentsRelations = relations(assessments, ({ many }) => ({
  learningPaths: many(learningPaths),
  assignments: many(assessmentAssignments),
}));

// 360 Assessment Relations
export const assessmentAssignmentsRelations = relations(
  assessmentAssignments,
  ({ one, many }) => ({
    assessment: one(assessments, {
      fields: [assessmentAssignments.assessmentId],
      references: [assessments.id],
    }),
    assignedToUser: one(users, {
      fields: [assessmentAssignments.assignedToUserId],
      references: [users.id],
    }),
    assignedByUser: one(users, {
      fields: [assessmentAssignments.assignedByUserId],
      references: [users.id],
    }),
    respondents: many(assessmentRespondents),
    responses: many(assessmentResponses),
    report: one(assessmentReports, {
      fields: [assessmentAssignments.id],
      references: [assessmentReports.assessmentAssignmentId],
    }),
  }),
);

export const assessmentRespondentsRelations = relations(
  assessmentRespondents,
  ({ one, many }) => ({
    assessmentAssignment: one(assessmentAssignments, {
      fields: [assessmentRespondents.assessmentAssignmentId],
      references: [assessmentAssignments.id],
    }),
    responses: many(assessmentResponses, {
      relationName: "respondentResponses",
    }),
  }),
);

export const assessmentResponsesRelations = relations(
  assessmentResponses,
  ({ one }) => ({
    assessmentAssignment: one(assessmentAssignments, {
      fields: [assessmentResponses.assessmentAssignmentId],
      references: [assessmentAssignments.id],
    }),
    respondent: one(assessmentRespondents, {
      fields: [assessmentResponses.respondentId],
      references: [assessmentRespondents.id],
      relationName: "respondentResponses",
    }),
  }),
);

export const assessmentReportsRelations = relations(
  assessmentReports,
  ({ one }) => ({
    assessmentAssignment: one(assessmentAssignments, {
      fields: [assessmentReports.assessmentAssignmentId],
      references: [assessmentAssignments.id],
    }),
  }),
);

export const webinarsRelations = relations(webinars, ({ one }) => ({
  presenter: one(users, {
    fields: [webinars.presenterId],
    references: [users.id],
  }),
}));

export const coachingTopicsRelations = relations(
  coachingTopics,
  ({ many }) => ({
    coachTopics: many(coachTopics),
    learningPaths: many(learningPaths),
  }),
);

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

export const employeeCohortsRelations = relations(
  employeeCohorts,
  ({ many }) => ({
    employees: many(hrmsProfiles),
  }),
);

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

export const userAchievementsRelations = relations(
  userAchievements,
  ({ one }) => ({
    user: one(users, {
      fields: [userAchievements.userId],
      references: [users.id],
    }),
    achievement: one(achievements, {
      fields: [userAchievements.achievementId],
      references: [achievements.id],
    }),
  }),
);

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
  learnerAssignments: many(coachLearnerAssignments),
  engagements: many(engagements),
  companyAssignments: many(companyCoaches),
}));

// Coaching Company Relations
export const coachingCompaniesRelations = relations(
  coachingCompanies,
  ({ one, many }) => ({
    user: one(users, {
      fields: [coachingCompanies.userId],
      references: [users.id],
    }),
    companyCoaches: many(companyCoaches),
    coachInvites: many(companyCoachInvites),
  }),
);

export const companyCoachesRelations = relations(companyCoaches, ({ one }) => ({
  company: one(coachingCompanies, {
    fields: [companyCoaches.companyId],
    references: [coachingCompanies.id],
  }),
  coach: one(coaches, {
    fields: [companyCoaches.coachId],
    references: [coaches.id],
  }),
  invitedBy: one(users, {
    fields: [companyCoaches.invitedById],
    references: [users.id],
  }),
}));

export const companyCoachInvitesRelations = relations(
  companyCoachInvites,
  ({ one }) => ({
    company: one(coachingCompanies, {
      fields: [companyCoachInvites.companyId],
      references: [coachingCompanies.id],
    }),
    invitedBy: one(users, {
      fields: [companyCoachInvites.invitedById],
      references: [users.id],
    }),
  }),
);

// Engagement Relations
export const clientCompaniesRelations = relations(
  clientCompanies,
  ({ many }) => ({
    engagements: many(engagements),
  }),
);

export const engagementsRelations = relations(engagements, ({ one, many }) => ({
  coach: one(coaches, {
    fields: [engagements.coachId],
    references: [coaches.id],
  }),
  clientCompany: one(clientCompanies, {
    fields: [engagements.clientCompanyId],
    references: [clientCompanies.id],
  }),
  engagementCoaches: many(engagementCoaches),
  coachees: many(engagementCoachees),
  invoices: many(engagementInvoices),
  sessions: many(coachingSessions),
  notes: many(sessionNotes),
}));

export const engagementCoachesRelations = relations(
  engagementCoaches,
  ({ one }) => ({
    engagement: one(engagements, {
      fields: [engagementCoaches.engagementId],
      references: [engagements.id],
    }),
    coach: one(coaches, {
      fields: [engagementCoaches.coachId],
      references: [coaches.id],
    }),
  }),
);

export const engagementCoacheesRelations = relations(
  engagementCoachees,
  ({ one, many }) => ({
    engagement: one(engagements, {
      fields: [engagementCoachees.engagementId],
      references: [engagements.id],
    }),
    user: one(users, {
      fields: [engagementCoachees.userId],
      references: [users.id],
    }),
    sessions: many(coachingSessions),
    notes: many(sessionNotes),
  }),
);

export const engagementInvoicesRelations = relations(
  engagementInvoices,
  ({ one, many }) => ({
    engagement: one(engagements, {
      fields: [engagementInvoices.engagementId],
      references: [engagements.id],
    }),
    transactions: many(paymentTransactions),
  }),
);

// Payment Gateway Relations
export const paymentGatewayAccountsRelations = relations(
  paymentGatewayAccounts,
  ({ one, many }) => ({
    coach: one(coaches, {
      fields: [paymentGatewayAccounts.coachId],
      references: [coaches.id],
    }),
    coachingCompany: one(coachingCompanies, {
      fields: [paymentGatewayAccounts.coachingCompanyId],
      references: [coachingCompanies.id],
    }),
    transactions: many(paymentTransactions),
    webhookEvents: many(paymentWebhookEvents),
  }),
);

export const paymentTransactionsRelations = relations(
  paymentTransactions,
  ({ one }) => ({
    invoice: one(engagementInvoices, {
      fields: [paymentTransactions.invoiceId],
      references: [engagementInvoices.id],
    }),
    paymentGatewayAccount: one(paymentGatewayAccounts, {
      fields: [paymentTransactions.paymentGatewayAccountId],
      references: [paymentGatewayAccounts.id],
    }),
  }),
);

export const paymentConfigurationsRelations = relations(
  paymentConfigurations,
  ({ one }) => ({
    engagement: one(engagements, {
      fields: [paymentConfigurations.engagementId],
      references: [engagements.id],
    }),
    coach: one(coaches, {
      fields: [paymentConfigurations.coachId],
      references: [coaches.id],
    }),
    coachingCompany: one(coachingCompanies, {
      fields: [paymentConfigurations.coachingCompanyId],
      references: [coachingCompanies.id],
    }),
  }),
);

// Currency Preferences Table
export const currencyPreferences = pgTable(
  "currency_preferences",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id),
    userType: text("user_type")
      .$type<"coach" | "coaching_company" | "admin" | "learner">()
      .notNull(),
    preferredCurrency: text("preferred_currency")
      .$type<"USD" | "EUR" | "GBP" | "INR" | "JPY" | "CAD" | "AUD" | "SGD">()
      .notNull()
      .default("USD"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at"),
  },
  (table) => {
    return {
      uniqueUserCurrency: uniqueIndex("unique_user_currency").on(
        table.userId,
        table.userType,
      ),
    };
  },
);

export const currencyPreferencesRelations = relations(
  currencyPreferences,
  ({ one }) => ({
    user: one(users, {
      fields: [currencyPreferences.userId],
      references: [users.id],
    }),
  }),
);

export const paymentWebhookEventsRelations = relations(
  paymentWebhookEvents,
  ({ one }) => ({
    paymentGatewayAccount: one(paymentGatewayAccounts, {
      fields: [paymentWebhookEvents.paymentGatewayAccountId],
      references: [paymentGatewayAccounts.id],
    }),
    transaction: one(paymentTransactions, {
      fields: [paymentWebhookEvents.transactionId],
      references: [paymentTransactions.id],
    }),
    invoice: one(engagementInvoices, {
      fields: [paymentWebhookEvents.invoiceId],
      references: [engagementInvoices.id],
    }),
  }),
);

export const coachLearnerAssignmentsRelations = relations(
  coachLearnerAssignments,
  ({ one }) => ({
    coach: one(coaches, {
      fields: [coachLearnerAssignments.coachId],
      references: [coaches.id],
    }),
    learner: one(users, {
      fields: [coachLearnerAssignments.learnerId],
      references: [users.id],
    }),
    assignedBy: one(users, {
      fields: [coachLearnerAssignments.assignedById],
      references: [users.id],
      relationName: "assignedCoachLearnerRelations",
    }),
  }),
);

export const learningPathAssignmentsRelations = relations(
  learningPathAssignments,
  ({ one }) => ({
    learningPath: one(learningPaths, {
      fields: [learningPathAssignments.learningPathId],
      references: [learningPaths.id],
    }),
    employee: one(hrmsProfiles, {
      fields: [learningPathAssignments.employeeId],
      references: [hrmsProfiles.employeeId],
    }),
  }),
);

// =====================
// Insert Schemas
// =====================
export const insertDevelopmentPlanSchema = createInsertSchema(
  developmentPlans,
).omit({ id: true, createdAt: true, updatedAt: true });
export const insertDevelopmentGoalSchema = createInsertSchema(
  developmentGoals,
).omit({ id: true, createdAt: true, updatedAt: true });

// =====================
// Types
// =====================
export type DevelopmentPlan = typeof developmentPlans.$inferSelect;
export type DevelopmentPlanInsert = z.infer<typeof insertDevelopmentPlanSchema>;
export type DevelopmentGoal = typeof developmentGoals.$inferSelect;
export type DevelopmentGoalInsert = z.infer<typeof insertDevelopmentGoalSchema>;

export type User = typeof users.$inferSelect;
export type Department = typeof departments.$inferSelect;
export type Role = typeof roles.$inferSelect;
export type CompetencyArea = typeof competencyAreas.$inferSelect;
export type Skill = typeof skills.$inferSelect;
export type DetailedSkill = typeof detailedSkills.$inferSelect;
export type Course = typeof courses.$inferSelect;
export type CourseModule = typeof courseModules.$inferSelect;
export type CourseContent = typeof courseContent.$inferSelect;
export type Assessment = typeof assessments.$inferSelect;
export type PsychologicalFramework =
  typeof psychologicalFrameworks.$inferSelect;
export type QuestionnaireTemplate = typeof questionnaireTemplates.$inferSelect;
export type MicroAssessmentConfig = typeof microAssessmentConfigs.$inferSelect;
export type MicroAssessmentAiOutput =
  typeof microAssessmentAiOutputs.$inferSelect;
export type MicroAssessmentDimension = typeof microAssessmentDimensions.$inferSelect;
export type MicroAssessmentQuestion = typeof microAssessmentQuestions.$inferSelect;
export type MicroAssessmentResult = typeof microAssessmentResults.$inferSelect;
export type LearningPath = typeof learningPaths.$inferSelect;
export type Webinar = typeof webinars.$inferSelect;
export type CoachingTopic = typeof coachingTopics.$inferSelect;
export type CoachTopic = typeof coachTopics.$inferSelect;
export type Achievement = typeof achievements.$inferSelect;
export type UserAchievement = typeof userAchievements.$inferSelect;
export type Analytics = typeof analytics.$inferSelect;
export type Event = typeof events.$inferSelect;
export type Coach = typeof coaches.$inferSelect;
export type CoachingCompany = typeof coachingCompanies.$inferSelect;
export type CompanyCoach = typeof companyCoaches.$inferSelect;
export type CompanyCoachInvite = typeof companyCoachInvites.$inferSelect;
export type AssessmentType = typeof assessmentTypes.$inferSelect;
export type StudyTopic = typeof studyTopics.$inferSelect;
export type Enrollment = typeof enrollments.$inferSelect;
export type EventRegistration = typeof eventRegistrations.$inferSelect;
export type CoachingSession = typeof coachingSessions.$inferSelect;
export type SessionFeedback = typeof sessionFeedback.$inferSelect;
export type InsertSessionFeedback = z.infer<typeof insertSessionFeedbackSchema>;
export type SessionNote = typeof sessionNotes.$inferSelect;
export type InsertSessionNote = z.infer<typeof insertSessionNoteSchema>;
export type InsertMeetingTranscript = z.infer<
  typeof insertMeetingTranscriptSchema
>;
export type CoachCohort = typeof coachCohorts.$inferSelect;
export type CohortCoach = typeof cohortCoaches.$inferSelect;
export type HrmsProfile = typeof hrmsProfiles.$inferSelect;
export type TmsProfile = typeof tmsProfiles.$inferSelect;
export type LearningPathAssignment =
  typeof learningPathAssignments.$inferSelect;
export type CohortLearningPathAssignment =
  typeof cohortLearningPathAssignments.$inferSelect;
export type UserDocument = typeof userDocuments.$inferSelect;
export type ElearningCourse = typeof elearningCourses.$inferSelect;
export type UserGoal = typeof userGoals.$inferSelect;
export type MeetingTranscript = typeof meetingTranscripts.$inferSelect;
export type CoachCalendarSettings = typeof coachCalendarSettings.$inferSelect;
export type CalendarCredentials = typeof calendarCredentials.$inferSelect;
export type CoachAvailabilitySlots = typeof coachAvailabilitySlots.$inferSelect;

// 360 Assessment types
export type AssessmentAssignment = typeof assessmentAssignments.$inferSelect;
export type AssessmentRespondent = typeof assessmentRespondents.$inferSelect;
export type AssessmentResponse = typeof assessmentResponses.$inferSelect;
export type AssessmentReport = typeof assessmentReports.$inferSelect;
export type CoachLearnerAssignment =
  typeof coachLearnerAssignments.$inferSelect;
export type LearningPathComponentProgress =
  typeof learningPathComponentProgress.$inferSelect;

// Engagement Types
export type ClientCompany = typeof clientCompanies.$inferSelect;
export type Engagement = typeof engagements.$inferSelect;
export type EngagementCoach = typeof engagementCoaches.$inferSelect;
export type EngagementCoachee = typeof engagementCoachees.$inferSelect;
export type EngagementInvitation = typeof engagementInvitations.$inferSelect;
export type EngagementInvoice = typeof engagementInvoices.$inferSelect;

// Payment Types
export type PaymentGatewayAccount = typeof paymentGatewayAccounts.$inferSelect;
export type PaymentTransaction = typeof paymentTransactions.$inferSelect;
export type PaymentConfiguration = typeof paymentConfigurations.$inferSelect;
export type PaymentWebhookEvent = typeof paymentWebhookEvents.$inferSelect;

// Currency Types
export type CurrencyPreference = typeof currencyPreferences.$inferSelect;

// Enhanced Learner Profile Types
export type LearnerProfile = typeof learnerProfiles.$inferSelect;
export type LearnerProfileInsert = z.infer<typeof insertLearnerProfileSchema>;
export type PersonalizedLearningPath =
  typeof personalizedLearningPaths.$inferSelect;
export type PersonalizedLearningPathInsert = z.infer<
  typeof insertPersonalizedLearningPathSchema
>;
export type LearningRecommendation =
  typeof learningRecommendations.$inferSelect;
export type LearningRecommendationInsert = z.infer<
  typeof insertLearningRecommendationSchema
>;
export type LearningJourneyAnalytics =
  typeof learningJourneyAnalytics.$inferSelect;
export type OnboardingProgress = typeof onboardingProgress.$inferSelect;
export type OnboardingProgressInsert = z.infer<
  typeof insertOnboardingProgressSchema
>;

// =====================
// Enhanced Learner Profile and Personalized Learning
// =====================

// Learner Profiles for enhanced onboarding
export const learnerProfiles = pgTable("learner_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id)
    .unique(),

  // Basic Profile Information
  careerStage: text("career_stage").$type<
    "entry_level" | "mid_level" | "senior_level" | "executive" | "career_change"
  >(),
  currentRole: text("current_role"),
  industry: text("industry"),
  yearsOfExperience: integer("years_of_experience"),

  // Learning Preferences
  learningStyle: text("learning_style").$type<
    "visual" | "auditory" | "kinesthetic" | "reading_writing" | "mixed"
  >(),
  preferredPace: text("preferred_pace").$type<
    "self_paced" | "structured" | "intensive" | "mixed"
  >(),
  timeAvailability: text("time_availability").$type<
    "low" | "medium" | "high"
  >(), // Hours per week
  learningGoals: text("learning_goals").array().default([]),

  // Professional Aspirations
  careerGoals: text("career_goals").array().default([]),
  targetRoles: text("target_roles").array().default([]),
  skillGaps: text("skill_gaps").array().default([]),

  // Interests and Motivations
  interests: text("interests").array().default([]),
  motivations: text("motivations").array().default([]),
  challenges: text("challenges").array().default([]),

  // Profile Completion Status
  isComplete: boolean("is_complete").default(false),
  completedSections: text("completed_sections").array().default([]),

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Personalized Learning Paths
export const personalizedLearningPaths = pgTable(
  "personalized_learning_paths",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id),

    // AI-Generated Path Information
    title: text("title").notNull(),
    description: text("description").notNull(),
    generatedBy: text("generated_by").default("ai"), // 'ai', 'admin', 'self'

    // Personalization Metadata
    basedOnAssessment: integer("based_on_assessment").references(
      () => assessmentAssignments.id,
    ),
    basedOnProfile: boolean("based_on_profile").default(true),
    basedOnGoals: boolean("based_on_goals").default(true),

    // Path Structure
    pathData: jsonb("path_data").$type<{
      sequence: {
        type:
          | "course"
          | "webinar"
          | "assessment"
          | "coaching_topic"
          | "practice";
        componentId: number;
        componentTitle: string;
        description: string;
        requiredForCompletion: boolean;
        estimatedDuration: number;
        difficulty: string;
        skills: string[];
        reasoning: string; // AI explanation for why this was recommended
      }[];
      totalDuration: number;
      difficultyProgression: string;
      adaptiveRules: {
        passThreshold: number;
        skipConditions: string[];
        retryConditions: string[];
      };
    }>(),

    // Progress and Status
    status: text("status")
      .$type<"draft" | "active" | "completed" | "paused" | "archived">()
      .default("draft"),
    progress: integer("progress").default(0), // Percentage completion
    currentStep: integer("current_step").default(0),

    // Adaptation and Updates
    lastAdaptation: timestamp("last_adaptation"),
    adaptationReason: text("adaptation_reason"),
    isAdaptive: boolean("is_adaptive").default(true),

    // Recommendations and Insights
    aiInsights: jsonb("ai_insights").$type<{
      strengths: string[];
      improvementAreas: string[];
      recommendedFocus: string[];
      learningTips: string[];
      estimatedCompletion: string;
    }>(),

    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at"),
  },
);

// AI-Powered Learning Recommendations
export const learningRecommendations = pgTable("learning_recommendations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),

  // Recommendation Details
  type: text("type")
    .$type<"content" | "skill" | "assessment" | "coaching" | "practice">()
    .notNull(),
  contentType: text("content_type").$type<
    "course" | "webinar" | "coaching_topic" | "assessment" | "article" | "video"
  >(),
  contentId: integer("content_id"),
  title: text("title").notNull(),
  description: text("description"),

  // AI Reasoning
  reasoning: text("reasoning").notNull(), // AI explanation for the recommendation
  confidence: integer("confidence"), // Confidence score 0-100
  priority: text("priority")
    .$type<"low" | "medium" | "high" | "urgent">()
    .default("medium"),

  // Context and Triggers
  basedOn: jsonb("based_on").$type<{
    assessmentResults?: number[];
    skillGaps?: string[];
    learningProgress?: {
      courseId: number;
      completion: number;
    }[];
    profileData?: string[];
    goals?: string[];
  }>(),

  // Recommendation Metadata
  estimatedBenefit: text("estimated_benefit"),
  estimatedDuration: integer("estimated_duration"), // in minutes
  difficulty: text("difficulty").$type<
    "beginner" | "intermediate" | "advanced"
  >(),
  skills: text("skills").array().default([]),

  // Status and Interaction
  status: text("status")
    .$type<"pending" | "viewed" | "accepted" | "dismissed" | "completed">()
    .default("pending"),
  viewedAt: timestamp("viewed_at"),
  actionTakenAt: timestamp("action_taken_at"),
  feedback: text("feedback"), // User feedback on the recommendation

  // Expiry and Refresh
  expiresAt: timestamp("expires_at"),
  isActive: boolean("is_active").default(true),

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Learning Journey Analytics
export const learningJourneyAnalytics = pgTable("learning_journey_analytics", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),

  // Journey Overview
  journeyStartDate: timestamp("journey_start_date"),
  totalLearningTime: integer("total_learning_time"), // in minutes
  activeLearningDays: integer("active_learning_days"),

  // Progress Metrics
  completedCourses: integer("completed_courses").default(0),
  completedAssessments: integer("completed_assessments").default(0),
  attendedWebinars: integer("attended_webinars").default(0),
  coachingSessions: integer("coaching_sessions").default(0),

  // Skill Development
  skillsAcquired: text("skills_acquired").array().default([]),
  skillsInProgress: text("skills_in_progress").array().default([]),
  competencyScores: jsonb("competency_scores").$type<
    {
      competency: string;
      initialScore: number;
      currentScore: number;
      targetScore: number;
      lastAssessed: string;
    }[]
  >(),

  // Learning Patterns
  preferredLearningTimes: jsonb("preferred_learning_times").$type<{
    dayOfWeek: number[];
    hourOfDay: number[];
  }>(),
  averageSessionDuration: integer("average_session_duration"),
  completionRate: integer("completion_rate"), // Percentage

  // Engagement Metrics
  loginStreak: integer("login_streak").default(0),
  maxLoginStreak: integer("max_login_streak").default(0),
  lastActiveDate: timestamp("last_active_date"),

  // Adaptive Learning Data
  adaptationsMade: integer("adaptations_made").default(0),
  lastAdaptationDate: timestamp("last_adaptation_date"),
  learningVelocity: integer("learning_velocity"), // Content completed per week

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Onboarding Progress Tracking
export const onboardingProgress = pgTable("onboarding_progress", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id)
    .unique(),

  // Step Completion
  currentStep: integer("current_step").default(1),
  totalSteps: integer("total_steps").default(5),

  // Step Details
  stepProgress: jsonb("step_progress").$type<
    {
      stepNumber: number;
      stepName: string;
      isCompleted: boolean;
      completedAt?: string;
      data?: Record<string, any>;
    }[]
  >(),

  // Onboarding Flow Configuration
  flowType: text("flow_type").default("learner"), // 'learner', 'coach', 'admin'
  isCustomFlow: boolean("is_custom_flow").default(false),

  // Completion Status
  isCompleted: boolean("is_completed").default(false),
  completedAt: timestamp("completed_at"),
  skippedSteps: text("skipped_steps").array().default([]),

  // Onboarding Insights
  timeToComplete: integer("time_to_complete"), // in minutes
  dropOffStep: integer("drop_off_step"), // Step where user stopped
  needsAssistance: boolean("needs_assistance").default(false),

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});
export const scenarios = pgTable("scenarios", {
  id: serial("id").primaryKey(),
  skillId: integer("skill_id").references(() => skills.id), // FK to skills
  name: varchar("name").notNull(),
  description: text("description"),
  context: text("context"),
  instructions: text("instructions"),
  avatarName: varchar("avatar_name"),
  avatarRole: varchar("avatar_role"),
  difficulty: text("difficulty"),
  duration: numeric("duration"),
});

export const scenarioSkills = pgTable(
  "scenario_skills",
  {
    scenarioId: integer("scenario_id")
      .references(() => scenarios.id, { onDelete: "cascade" })
      .notNull(),
    skillId: integer("skill_id")
      .references(() => skills.id, { onDelete: "cascade" })
      .notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.scenarioId, t.skillId] }),
  }),
);
export const personas = pgTable("personas", {
  id: serial("id").primaryKey(),
  persona: varchar("persona").notNull(),
  description: text("description"),
});

export const tones = pgTable("tones", {
  id: serial("id").primaryKey(),
  tone: varchar("tone").notNull(),
  description: text("description"),
});
export const assessmentRecommendedScenarios = pgTable(
  "assessment_recommended_scenarios",
  {
    id: serial("id").primaryKey(),
    assessmentAssignmentId: integer("assessment_assignment_id")
      .notNull()
      .references(() => assessmentAssignments.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => assessmentReports.id, { onDelete: "cascade" }),
    sessionId: integer("session_id"),
    scenarioId: integer("scenario_id")
      .notNull()
      .references(() => scenarios.id, { onDelete: "cascade" }),
    sessionTranscriptId: varchar("session_transcript_id").references(
      () => transcripts.id,
    ),
    isScenarioSessionCompleted: boolean(
      "is_scenario_session_completed",
    ).default(false), //if user completed practice for the scenario
    selectedScenarios: jsonb("selected_scenarios").notNull(),

    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => {
    return {
      uniqueAssignmentUser: uniqueIndex("unique_assignment_user_scenario").on(
        table.assessmentAssignmentId,
        table.userId,
        table.scenarioId,
      ),
    };
  },
);
export const avatars = pgTable("avatars", {
  id: varchar("id").primaryKey(), // Avatar ID from Heygen
  name: varchar("name"),
  look: varchar("look"),
  ethnicity: varchar("ethnicity"),
  gender: varchar("gender"),
  role: varchar("role"),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// =====================
// HeyGen Session Management
// =====================

export const heygenSessions = pgTable("heygen_sessions", {
  id: serial("id").primaryKey(),
  
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  
  scenarioId: integer("scenario_id")
    .references(() => scenarios.id, { onDelete: "set null" }),
  
  avatarId: varchar("avatar_id")
    .references(() => avatars.id),
  
  heygenSessionId: varchar("heygen_session_id"), // Session ID from HeyGen API
  
  status: text("status")
    .$type<"active" | "ended" | "stale" | "error" | "expired">()
    .notNull()
    .default("active"),
  
  mode: text("mode")
    .$type<"voice" | "video">()
    .notNull()
    .default("voice"), // Voice-first approach
  
  quality: text("quality")
    .$type<"low" | "medium" | "high">()
    .default("low"),
  
  startedAt: timestamp("started_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at").notNull(), // 5-6 minute limit
  endedAt: timestamp("ended_at"),
  lastSeenAt: timestamp("last_seen_at").defaultNow(),
  
  sessionDurationSec: integer("session_duration_sec").default(360), // 6 minutes default
  actualDurationSec: integer("actual_duration_sec"),
  
  endReason: text("end_reason")
    .$type<"user_ended" | "timeout" | "error" | "stale" | "admin">(),
  
  metadata: jsonb("metadata").$type<{
    knowledgeId?: string;
    knowledgeBase?: string;
    language?: string;
    userAgent?: string;
    ipAddress?: string;
  }>(),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const heygenQueue = pgTable("heygen_queue", {
  id: serial("id").primaryKey(),
  
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  
  scenarioId: integer("scenario_id")
    .references(() => scenarios.id, { onDelete: "set null" }),
  
  avatarId: varchar("avatar_id")
    .references(() => avatars.id),
  
  status: text("status")
    .$type<"queued" | "assigned" | "cancelled" | "expired">()
    .notNull()
    .default("queued"),
  
  mode: text("mode")
    .$type<"voice" | "video">()
    .notNull()
    .default("voice"),
  
  priority: smallint("priority").default(0), // Higher = more priority
  
  queuedAt: timestamp("queued_at").defaultNow().notNull(),
  assignedAt: timestamp("assigned_at"),
  expiresAt: timestamp("expires_at"), // Queue entry expires after X minutes
  
  assignedSessionId: integer("assigned_session_id")
    .references(() => heygenSessions.id, { onDelete: "set null" }),
  
  estimatedWaitSec: integer("estimated_wait_sec"),
  
  metadata: jsonb("metadata").$type<{
    knowledgeId?: string;
    knowledgeBase?: string;
    language?: string;
  }>(),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// HeyGen Session Relations
export const heygenSessionsRelations = relations(heygenSessions, ({ one }) => ({
  user: one(users, {
    fields: [heygenSessions.userId],
    references: [users.id],
  }),
  scenario: one(scenarios, {
    fields: [heygenSessions.scenarioId],
    references: [scenarios.id],
  }),
  avatar: one(avatars, {
    fields: [heygenSessions.avatarId],
    references: [avatars.id],
  }),
}));

export const heygenQueueRelations = relations(heygenQueue, ({ one }) => ({
  user: one(users, {
    fields: [heygenQueue.userId],
    references: [users.id],
  }),
  scenario: one(scenarios, {
    fields: [heygenQueue.scenarioId],
    references: [scenarios.id],
  }),
  avatar: one(avatars, {
    fields: [heygenQueue.avatarId],
    references: [avatars.id],
  }),
  assignedSession: one(heygenSessions, {
    fields: [heygenQueue.assignedSessionId],
    references: [heygenSessions.id],
  }),
}));

// HeyGen Insert Schemas
export const insertHeygenSessionSchema = createInsertSchema(heygenSessions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertHeygenQueueSchema = createInsertSchema(heygenQueue).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// HeyGen Types
export type HeygenSession = typeof heygenSessions.$inferSelect;
export type InsertHeygenSession = z.infer<typeof insertHeygenSessionSchema>;
export type HeygenQueue = typeof heygenQueue.$inferSelect;
export type InsertHeygenQueue = z.infer<typeof insertHeygenQueueSchema>;

// =====================
// Relations for Enhanced Learner Features
// =====================

export const learnerProfilesRelations = relations(
  learnerProfiles,
  ({ one }) => ({
    user: one(users, {
      fields: [learnerProfiles.userId],
      references: [users.id],
    }),
  }),
);

export const personalizedLearningPathsRelations = relations(
  personalizedLearningPaths,
  ({ one }) => ({
    user: one(users, {
      fields: [personalizedLearningPaths.userId],
      references: [users.id],
    }),
    basedOnAssessmentAssignment: one(assessmentAssignments, {
      fields: [personalizedLearningPaths.basedOnAssessment],
      references: [assessmentAssignments.id],
    }),
  }),
);

export const learningRecommendationsRelations = relations(
  learningRecommendations,
  ({ one }) => ({
    user: one(users, {
      fields: [learningRecommendations.userId],
      references: [users.id],
    }),
  }),
);

export const learningJourneyAnalyticsRelations = relations(
  learningJourneyAnalytics,
  ({ one }) => ({
    user: one(users, {
      fields: [learningJourneyAnalytics.userId],
      references: [users.id],
    }),
  }),
);

export const onboardingProgressRelations = relations(
  onboardingProgress,
  ({ one }) => ({
    user: one(users, {
      fields: [onboardingProgress.userId],
      references: [users.id],
    }),
  }),
);

// Update users relations to include new tables
export const usersRelationsUpdate = relations(users, ({ many, one }) => ({
  enrollments: many(enrollments),
  coachingSessions: many(coachingSessions),
  eventRegistrations: many(eventRegistrations),
  userAchievements: many(userAchievements),
  hrmsProfile: one(hrmsProfiles, {
    fields: [users.id],
    references: [hrmsProfiles.userId],
  }),
  documents: many(userDocuments),
  goals: many(userGoals),
  assignedCoaches: many(coachLearnerAssignments, {
    relationName: "learnerCoachAssignments",
  }),
  assignedLearners: many(coachLearnerAssignments, {
    relationName: "assignedCoachLearnerRelations",
  }),
  // Enhanced learner profile relations
  learnerProfile: one(learnerProfiles, {
    fields: [users.id],
    references: [learnerProfiles.userId],
  }),
  personalizedLearningPaths: many(personalizedLearningPaths),
  learningRecommendations: many(learningRecommendations),
  learningJourneyAnalytics: one(learningJourneyAnalytics, {
    fields: [users.id],
    references: [learningJourneyAnalytics.userId],
  }),
  onboardingProgress: one(onboardingProgress, {
    fields: [users.id],
    references: [onboardingProgress.userId],
  }),
}));

// =====================
// Insert Schemas for Enhanced Features
// =====================

export const insertLearnerProfileSchema = createInsertSchema(learnerProfiles)
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    careerStage: z
      .enum([
        "entry_level",
        "mid_level",
        "senior_level",
        "executive",
        "career_change",
      ])
      .optional(),
    learningStyle: z
      .enum(["visual", "auditory", "kinesthetic", "reading_writing", "mixed"])
      .optional(),
    preferredPace: z
      .enum(["self_paced", "structured", "intensive", "mixed"])
      .optional(),
    timeAvailability: z.enum(["low", "medium", "high"]).optional(),
    learningGoals: z.array(z.string()).default([]),
    careerGoals: z.array(z.string()).default([]),
    targetRoles: z.array(z.string()).default([]),
    skillGaps: z.array(z.string()).default([]),
    interests: z.array(z.string()).default([]),
    motivations: z.array(z.string()).default([]),
    challenges: z.array(z.string()).default([]),
    completedSections: z.array(z.string()).default([]),
  });

export const insertPersonalizedLearningPathSchema = createInsertSchema(
  personalizedLearningPaths,
)
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    title: z.string().min(1, "Title is required"),
    description: z.string().min(1, "Description is required"),
    generatedBy: z.enum(["ai", "admin", "self"]).default("ai"),
    status: z
      .enum(["draft", "active", "completed", "paused", "archived"])
      .default("draft"),
  });

export const insertLearningRecommendationSchema = createInsertSchema(
  learningRecommendations,
)
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    type: z.enum(["content", "skill", "assessment", "coaching", "practice"]),
    contentType: z
      .enum([
        "course",
        "webinar",
        "coaching_topic",
        "assessment",
        "article",
        "video",
      ])
      .optional(),
    title: z.string().min(1, "Title is required"),
    reasoning: z.string().min(1, "Reasoning is required"),
    priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
    difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
    status: z
      .enum(["pending", "viewed", "accepted", "dismissed", "completed"])
      .default("pending"),
    skills: z.array(z.string()).default([]),
  });

export const insertOnboardingProgressSchema = createInsertSchema(
  onboardingProgress,
)
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    flowType: z.enum(["learner", "coach", "admin"]).default("learner"),
    skippedSteps: z.array(z.string()).default([]),
  });

// =====================
// Insert Schemas
// =====================

export const insertUserSchema = createInsertSchema(users).extend({
  userType: z
    .enum(["learner", "coach", "admin", "coaching_company"])
    .default("learner"),
  email: z.string().email("Please enter a valid email address"),
  passwordChangeRequired: z.boolean().default(true),
  // Add these fields for learner registration
  company: z.string().optional(),
  department: z.string().optional(),
  jobTitle: z.string().optional(),
});

export const insertDepartmentSchema = createInsertSchema(departments);
export const insertRoleSchema = createInsertSchema(roles);
export const insertCompetencyAreaSchema = createInsertSchema(competencyAreas);
export const insertSkillSchema = createInsertSchema(skills).extend({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  definition: z.string().min(1, "Definition is required"),
  level: z.number().min(0, "Level must be a non-negative number"),
  parentSkillId: z.number().optional().nullable(),
  prerequisites: z.array(z.number()).optional().nullable(),
  learningOutcomes: z.array(z.string()).optional().nullable(),
  assessmentCriteria: z
    .object({
      criteria: z.array(z.string()),
      minimumScore: z.number(),
      evaluationMethods: z.array(z.string()),
    })
    .optional()
    .nullable(),
});
export const insertDetailedSkillSchema = createInsertSchema(
  detailedSkills,
).extend({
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

// Update the insert schema for courses
export const insertCourseSchema = createInsertSchema(courses).extend({
  skillIds: z.array(z.number()).min(1, "At least one skill must be selected"),
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  summary: z.string().optional().nullable(),
  category: z.string().min(1, "Category is required"),
  difficulty: z.string().min(1, "Difficulty level is required"),
  format: z.enum(["self-paced", "instructor-led", "hybrid"]),
  contentType: z.enum(["course", "video", "youtube", "document", "pdf", "presentation", "audio", "link", "spreadsheet"]).default("course"),
  thumbnailUrl: z.string().optional().nullable(),
  videoUrl: z.string().optional().nullable(),
  prerequisites: z
    .object({
      requiredSkills: z.array(z.number()),
      requiredCourses: z.array(z.number()),
      recommendedSkills: z.array(z.number()),
    })
    .default({
      requiredSkills: [],
      requiredCourses: [],
      recommendedSkills: [],
    }),
  learningObjectives: z.array(z.string()).optional(),
  estimatedDuration: z.number().min(1, "Duration must be greater than 0"),
  knowledge_base: z
    .object({
      enabled: z.boolean(),
      modelId: z.string(),
      promptTemplate: z.string(),
      contextInstructions: z.array(z.string()),
      maxTokens: z.number().int().min(1).max(4096),
      temperature: z.number().min(0).max(1),
      knowledgeBaseId: z.string().optional(),
    })
    .default({
      enabled: false,
      modelId: "anthropic.claude-v2",
      promptTemplate: "",
      contextInstructions: [],
      maxTokens: 500,
      temperature: 0.7,
      knowledgeBaseId: undefined,
    }),
  chatHistory: z
    .object({
      messages: z.array(
        z.object({
          role: z.enum(["user", "assistant"]),
          content: z.string(),
          timestamp: z.string(),
        }),
      ),
    })
    .default({ messages: [] }),
});
export const insertCourseModuleSchema = createInsertSchema(
  courseModules,
).extend({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  order: z.number().min(0, "Order must be a non-negative number"),
  content: z.string().min(1, "Content is required"),
  duration: z.number().optional(),
  objectives: z.array(z.string()).optional().nullable(),
});

// Update the insert schema for course content
export const insertCourseContentSchema = createInsertSchema(
  courseContent,
).extend({
  contentType: z.enum([
    "document",
    "video",
    "audio",
    "link",
    "pdf",
    "presentation",
    "spreadsheet",
  ]),
  category: z.string().min(1, "Category is required"),
  url: z.string().url().optional().nullable(),
  fileKey: z.string().optional().nullable(),
  isRequired: z.boolean().default(false),
  metadata: z
    .object({
      fileSize: z.number().optional(),
      duration: z.number().optional(),
      mimeType: z.string().optional(),
      thumbnailUrl: z.string().optional(),
      order: z.number().optional(),
      summary: z.string().optional(),
      keyPoints: z.array(z.string()).optional(),
      estimatedReadingTime: z.number().optional(),
      relevanceScore: z.number().optional(),
      contentAnalysis: z
        .object({
          analysis: z.string(),
          recommendations: z.array(z.string()),
        })
        .optional(),
    })
    .optional(),
});

export const insertAssessmentSchema = createInsertSchema(assessments).extend({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  type: z.enum([
    "quiz",
    "project",
    "peer-review",
    "360-assessment",
    "360-feedback",
    "external",
    "micro-assessment",
  ]),
  skillIds: z.array(z.number()),
  questions: z.array(
    z.object({
      id: z.number(),
      question: z.string(),
      type: z.enum([
        "multiple-choice",
        "open-ended",
        "true-false",
        "likert-scale",
      ]),
      options: z.array(z.string()).optional(),
      correctAnswer: z.union([z.string(), z.number()]).optional(),
      points: z.number(),
      category: z.string().optional(),
    }),
  ),
  is360Assessment: z.boolean().default(false),
  maxRespondents: z.number().default(5),
  responseDeadline: z.coerce.date().optional(),
});

// Micro Assessment Insert Schemas
export const insertPsychologicalFrameworkSchema = createInsertSchema(
  psychologicalFrameworks,
).extend({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  category: z.string().min(1, "Category is required"),
  keyDimensions: z.array(z.string()).default([]),
  scoringGuidelines: z
    .object({
      method: z.string(),
      criteria: z.array(z.string()),
      weightings: z.record(z.number()).optional(),
    })
    .optional(),
  referenceSource: z.string().optional(),
  isActive: z.boolean().default(true),
});

export const insertQuestionnaireTemplateSchema = createInsertSchema(
  questionnaireTemplates,
).extend({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  category: z.string().min(1, "Category is required"),
  questionStructure: z
    .object({
      questionTypes: z.array(z.string()),
      scaleOptions: z.array(z.string()),
      categories: z.array(z.string()),
    })
    .optional(),
  defaultFrameworks: z.array(z.number()).default([]),
  sampleQuestions: z
    .array(
      z.object({
        id: z.number(),
        question: z.string(),
        type: z.string(),
        options: z.array(z.string()).optional(),
        category: z.string().optional(),
      }),
    )
    .optional(),
  isSystemTemplate: z.boolean().default(false),
  createdByUserId: z.number().optional(),
  isActive: z.boolean().default(true),
});

export const insertMicroAssessmentConfigSchema = createInsertSchema(
  microAssessmentConfigs,
).extend({
  assessmentId: z.number(),
  title: z.string().min(1, "Title is required"),
  selectedFrameworks: z.array(z.number()).default([]),
  promptVariables: z
    .object({
      focusArea: z.string().optional(),
      context: z.string().optional(),
      analysisDepth: z.string().optional(),
      customVariables: z.record(z.string()).optional(),
    })
    .optional(),
  analysisPromptTemplate: z.string().min(1, "Prompt template is required"),
  expectedOutputSchema: z
    .object({
      required: z.array(z.string()),
      properties: z.record(z.any()),
    })
    .optional(),
  autoAnalyze: z.boolean().default(true),
  status: z.enum(["active", "draft", "archived"]).default("active"),
});

export const insertMicroAssessmentAiOutputSchema = createInsertSchema(
  microAssessmentAiOutputs,
).extend({
  assessmentAssignmentId: z.number(),
  microAssessmentConfigId: z.number(),
  frameworksUsed: z.array(z.number()).default([]),
  promptVariablesUsed: z.record(z.string()).optional(),
  llmModel: z.string().default("gpt-4"),
  processingStatus: z
    .enum(["pending", "processing", "completed", "failed"])
    .default("pending"),
  analysisResult: z
    .object({
      overallProfile: z.string(),
      frameworkAnalysis: z.record(z.any()),
      scores: z.record(z.number()),
      interpretations: z.array(z.string()),
    })
    .optional(),
  insightsSummary: z.string().optional(),
  strengths: z.array(z.string()).optional(),
  growthAreas: z.array(z.string()).optional(),
  recommendations: z
    .object({
      immediate: z.array(z.string()),
      shortTerm: z.array(z.string()),
      longTerm: z.array(z.string()),
    })
    .optional(),
  confidenceScore: z.number().optional(),
  processingTimeMs: z.number().optional(),
  errorMessage: z.string().optional(),
});

export const insertMicroAssessmentDimensionSchema = createInsertSchema(
  microAssessmentDimensions,
).extend({
  frameworkId: z.number().optional(),
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  shortCode: z.string().optional(),
  displayOrder: z.number().default(0),
  minScore: z.number().default(1),
  maxScore: z.number().default(5),
  interpretationGuidelines: z.object({
    low: z.object({
      range: z.tuple([z.number(), z.number()]),
      description: z.string(),
      recommendations: z.array(z.string()),
    }),
    medium: z.object({
      range: z.tuple([z.number(), z.number()]),
      description: z.string(),
      recommendations: z.array(z.string()),
    }),
    high: z.object({
      range: z.tuple([z.number(), z.number()]),
      description: z.string(),
      recommendations: z.array(z.string()),
    }),
  }).optional(),
  isActive: z.boolean().default(true),
});

export const insertMicroAssessmentQuestionSchema = createInsertSchema(
  microAssessmentQuestions,
).extend({
  configId: z.number(),
  questionIndex: z.number(),
  dimensionId: z.number().optional(),
  weight: z.number().default(1.0),
  isReverseCoded: z.boolean().default(false),
  scenarioContext: z.string().optional(),
  responseOptions: z.object({
    type: z.enum(["likert", "multiple-choice", "ranking"]),
    options: z.array(z.object({
      value: z.number(),
      label: z.string(),
      description: z.string().optional(),
    })),
  }).optional(),
});

export const insertMicroAssessmentResultSchema = createInsertSchema(
  microAssessmentResults,
).extend({
  userId: z.number(),
  configId: z.number(),
  assessmentAssignmentId: z.number().optional(),
  aiOutputId: z.number().optional(),
  dimensionScores: z.array(z.object({
    dimensionId: z.number(),
    dimensionName: z.string(),
    rawScore: z.number(),
    normalizedScore: z.number(),
    percentile: z.number().optional(),
    interpretation: z.enum(["low", "medium", "high"]),
    questionsAnswered: z.number(),
  })).optional(),
  overallScore: z.number().optional(),
  responseData: z.array(z.object({
    questionIndex: z.number(),
    response: z.union([z.string(), z.number()]),
    dimensionId: z.number().optional(),
    scoreValue: z.number().optional(),
  })).optional(),
  processingStatus: z.enum(["pending", "processing", "completed", "failed"]).default("completed"),
});

export type InsertMicroAssessmentDimension = z.infer<typeof insertMicroAssessmentDimensionSchema>;
export type InsertMicroAssessmentQuestion = z.infer<typeof insertMicroAssessmentQuestionSchema>;
export type InsertMicroAssessmentResult = z.infer<typeof insertMicroAssessmentResultSchema>;

export const insertLearningPathSchema = createInsertSchema(
  learningPaths,
).extend({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  objectives: z.array(z.string()).optional().nullable(),
  targetAudience: z.string().min(1, "Target audience is required"),
  skillIds: z.array(z.number()).optional().default([]),
  components: z
    .object({
      sequence: z.array(
        z.object({
          type: z.enum(["course", "webinar", "assessment", "coaching_cohort"]),
          componentId: z.number(),
          componentTitle: z.string(),
          requiredForCompletion: z.boolean(),
          estimatedDuration: z.number(),
          // Enhanced component validation
          phase: z.string().optional(),
          prerequisites: z.array(z.number()).optional(),
          scheduledStartDate: z.string().optional(),
          scheduledEndDate: z.string().optional(),
          order: z.number(),
        }),
      ),
    })
    .optional()
    .nullable(),
  // Enhanced plan-specific validation
  phases: z
    .array(
      z.object({
        id: z.string(),
        title: z.string().min(1, "Phase title is required"),
        description: z.string(),
        order: z.number(),
        estimatedDuration: z
          .number()
          .min(1, "Phase duration must be at least 1 day"),
        color: z.string().optional(),
        goals: z.array(z.string()),
      }),
    )
    .optional()
    .default([]),
  milestones: z
    .array(
      z.object({
        id: z.string(),
        title: z.string().min(1, "Milestone title is required"),
        description: z.string(),
        targetDate: z.string().optional(),
        componentIds: z.array(z.number()),
        celebrationMessage: z.string().optional(),
        rewards: z.array(z.string()).optional(),
      }),
    )
    .optional()
    .default([]),
  timeline: z
    .object({
      startDate: z.string().optional(),
      endDate: z.string().optional(),
      estimatedWeeks: z.number().optional(),
      flexibleSchedule: z.boolean(),
      paceSettings: z.object({
        type: z.enum(["self_paced", "instructor_led", "hybrid"]),
        hoursPerWeek: z.number().optional(),
        deadlinesEnforced: z.boolean(),
      }),
    })
    .optional(),
  prerequisites: z
    .object({
      learningPaths: z.array(z.number()).optional().default([]),
      skills: z.array(z.number()).optional().default([]),
      assessmentScores: z
        .array(
          z.object({
            assessmentId: z.number(),
            minimumScore: z.number(),
          }),
        )
        .optional()
        .default([]),
      customRequirements: z.array(z.string()).optional().default([]),
    })
    .optional(),
  adaptiveSettings: z
    .object({
      enabled: z.boolean(),
      branchingRules: z
        .array(
          z.object({
            condition: z.string(),
            action: z.enum([
              "repeat",
              "additional_content",
              "skip",
              "alternate_path",
            ]),
            targetComponentIds: z.array(z.number()),
          }),
        )
        .optional(),
      personalizationLevel: z.enum(["none", "basic", "advanced"]),
    })
    .optional()
    .default({ enabled: false, personalizationLevel: "none" }),
  completionCriteria: z
    .object({
      minimumScore: z.number(),
      mandatoryComponents: z.array(z.number()),
      timeLimit: z.number().optional(),
      phaseCompletionRequired: z.boolean().optional().default(false),
      milestoneRequirements: z
        .array(
          z.object({
            milestoneId: z.string(),
            required: z.boolean(),
          }),
        )
        .optional(),
    })
    .optional(),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
});

export const insertWebinarSchema = createInsertSchema(webinars).extend({
  skillIds: z.array(z.number()).min(1, "At least one skill must be selected"),
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  format: z.enum(["live", "recorded", "hybrid"]),
  maxParticipants: z.number().optional(),
  scheduledAt: z.coerce.date(),
  duration: z.number().min(15, "Duration must be at least 15 minutes"),
  meetingType: z.enum(["teams"]).default("teams"),
  meetingUrl: z.string().url("Must be a valid URL").nullable(),
  meetingId: z.string().nullable(),
  meetingPassword: z.string().nullable(),
  calendarEventId: z.string().nullable(),
  attendees: z.array(z.string()).default([]),
  cohorts: z.array(z.string()).default([]),
  prerequisites: z
    .object({
      requiredSkills: z.array(z.number()),
      recommendedSkills: z.array(z.number()),
      requiredLevel: z.number(),
    })
    .default({ requiredSkills: [], recommendedSkills: [], requiredLevel: 0 }),
  materials: z
    .array(
      z.object({
        type: z.string(),
        url: z.string(),
        name: z.string(),
      }),
    )
    .default([]),
});

export const insertCoachingTopicSchema = createInsertSchema(
  coachingTopics,
).extend({
  skillIds: z.array(z.number()).min(1, "At least one skill must be selected"),
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
});

export const insertCoachTopicSchema = createInsertSchema(coachTopics);
export const insertAchievementSchema = createInsertSchema(achievements);
export const insertUserAchievementSchema = createInsertSchema(userAchievements);
export const insertAnalyticsSchema = createInsertSchema(analytics);
export const insertEventSchema = createInsertSchema(events);
export const insertCoachSchema = createInsertSchema(coaches).extend({
  userId: z.number(),
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Valid email is required"),
  bio: z.string().min(1, "Bio is required"),
  briefProfile: z.string().optional().nullable(),
  linkedinProfile: z
    .string()
    .url("Must be a valid LinkedIn URL")
    .optional()
    .nullable(),
  certifications: z.array(z.string()).optional().nullable(),
  expertiseAreas: z.array(z.string()).optional().nullable(),
  languages: z.array(z.string()).optional().nullable(),
  education: z.array(z.string()).optional().nullable(),
  specializations: z.array(z.string()).optional().nullable(),
  location: z.string().min(1, "Location is required"),
  profileImage: z.string().optional(),
  availability: z
    .object({
      // Calendar-based availability slots
      availabilitySlots: z
        .array(
          z.object({
            date: z.string(), // ISO date format (YYYY-MM-DD)
            startTime: z.string(), // 24-hour format (HH:MM)
            endTime: z.string(), // 24-hour format (HH:MM)
            status: z.enum(["available", "booked", "tentative"]),
            sessionId: z.number().optional(), // Optional reference to a scheduled session
          }),
        )
        .optional(),
      // Recurring availability pattern
      recurringAvailability: z
        .array(
          z.object({
            day: z.string(), // Monday, Tuesday, etc.
            slots: z.array(
              z.object({
                startTime: z.string(), // 24-hour format (HH:MM)
                endTime: z.string(), // 24-hour format (HH:MM)
              }),
            ),
            repeatWeekly: z.boolean().default(true),
          }),
        )
        .optional(),
      generalAvailability: z.string().optional(),
      timezone: z.string().default("UTC"),
    })
    .optional()
    .nullable(),
  currency: z.string().default("USD"),
  isActive: z.boolean().default(true),
});

export const insertCoachingCompanySchema = createInsertSchema(
  coachingCompanies,
).extend({
  userId: z.number(),
  companyName: z.string().min(1, "Company name is required"),
  email: z.string().email("Valid email is required"),
  description: z.string().optional(),
  website: z.string().url("Must be a valid URL").optional(),
  phoneNumber: z.string().optional(),
  address: z
    .object({
      street: z.string().min(1, "Street address is required"),
      city: z.string().min(1, "City is required"),
      state: z.string().min(1, "State is required"),
      zipCode: z.string().min(1, "ZIP code is required"),
      country: z.string().min(1, "Country is required"),
    })
    .optional(),
  businessDetails: z
    .object({
      businessRegistrationNumber: z.string().optional(),
      taxId: z.string().optional(),
      industry: z.string().optional(),
      companySize: z.string().optional(),
      foundedYear: z.number().optional(),
    })
    .optional(),
  bankingDetails: z
    .object({
      bankName: z.string().optional(),
      accountNumber: z.string().optional(),
      routingNumber: z.string().optional(),
      accountType: z.string().optional(),
    })
    .optional(),
  profileImage: z.string().optional(),
  coverImage: z.string().optional(),
  isActive: z.boolean().default(true),
});

export const insertCompanyCoachSchema = createInsertSchema(
  companyCoaches,
).extend({
  companyId: z.number(),
  coachId: z.number(),
  invitedById: z.number(),
  status: z.enum(["pending", "accepted", "rejected"]).default("pending"),
});

export const insertCompanyCoachInviteSchema = createInsertSchema(
  companyCoachInvites,
).extend({
  companyId: z.number(),
  email: z.string().email("Valid email is required"),
  name: z.string().min(1, "Name is required"),
  message: z.string().optional(),
  invitedById: z.number(),
  inviteToken: z.string().min(1, "Invite token is required"),
  expiresAt: z.coerce.date(),
});

export const insertCurrencyPreferenceSchema = createInsertSchema(
  currencyPreferences,
).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAssessmentTypeSchema = createInsertSchema(assessmentTypes);
export const insertStudyTopicSchema = createInsertSchema(studyTopics);
export const insertEnrollmentSchema = createInsertSchema(enrollments);
export const insertEventRegistrationSchema =
  createInsertSchema(eventRegistrations);
export const insertCoachingSessionSchema = createInsertSchema(
  coachingSessions,
).extend({
  coachId: z.number(),
  userId: z.number(),
  engagementId: z.number().optional(),
  coacheeId: z.number().optional(),
  scheduledAt: z.coerce.date(),
  duration: z.number().min(15, "Duration must be at least 15 minutes"),
  status: z.enum(["scheduled", "completed", "cancelled", "rescheduled"]),
  notes: z.string().nullable(),
  topic: z.string().nullable(),
  meetingType: z.enum(["teams", "jitsi"]).default("teams"),
  meetingUrl: z.string().url("Must be a valid URL").nullable(),
  meetingId: z.string().nullable(),
  meetingPassword: z.string().nullable(),
  calendarEventId: z.string().nullable(),
  calendarInviteSent: z.boolean().default(false),
  meetingNeedsUpdate: z.boolean().default(false),
  embeddedView: z.boolean().default(false),
  // Enhanced billing and engagement fields
  billableHours: z.number().optional(),
  billingStatus: z
    .enum(["pending", "billed", "paid", "disputed", "not_billable"])
    .default("pending"),
  sessionRate: z.number().optional(),
  billingCategory: z
    .enum(["session_prep", "session_delivery", "follow_up", "admin"])
    .default("session_delivery"),
  sessionType: z
    .enum(["individual", "group", "workshop", "assessment", "review"])
    .default("individual"),
});
export const insertSessionFeedbackSchema = createInsertSchema(
  sessionFeedback,
).extend({
  sessionId: z.number().int().positive(),
  userId: z.number().int().positive(),
  overallRating: z.number().int().min(1).max(5),
  clarityRating: z.number().int().min(1).max(5).optional(),
  helpfulnessRating: z.number().int().min(1).max(5).optional(),
  punctualityRating: z.number().int().min(1).max(5).optional(),
  comment: z.string().optional(),
  isAnonymous: z.boolean().optional(),
});

export const insertSessionNoteSchema = createInsertSchema(sessionNotes).extend({
  sessionId: z.number().optional(),
  authorId: z.number(),
  learnerId: z.number().optional(),
  goalId: z.number().optional(),
  engagementId: z.number().optional(),
  coacheeId: z.number().optional(),
  content: z.string().min(1, "Note content cannot be empty"),
  noteType: z
    .enum([
      "note",
      "key_point",
      "action_item",
      "feedback",
      "goal",
      "progress",
      "action_plan",
      "review",
    ])
    .default("note"),
  progressStage: z.number().default(1),
  timestamp: z.coerce.date().default(() => new Date()),
  isPrivate: z.boolean().default(false),
  isAction: z.boolean().default(false),
  actionDueDate: z.coerce.date().optional(),
  actionAssignee: z.string().optional(),
  actionCompleted: z.boolean().default(false),
  resourceLink: z
    .union([z.string().url("Must be a valid URL"), z.literal("")])
    .optional(),
  // Enhanced billing and engagement fields
  billingCategory: z
    .enum(["session_prep", "session_delivery", "follow_up", "admin"])
    .default("session_delivery"),
  billableTime: z.number().optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  tags: z.array(z.string()).default([]),
  sessionStructure: z
    .object({
      feedback: z.string().optional(),
      goals: z.string().optional(),
      previousGoalProgress: z.string().optional(),
      newGoal: z.string().optional(),
      actionPlan: z.string().optional(),
      projectReview: z.string().optional(),

      resourceLink: z.string().optional(),
    })
    .nullable()
    .optional(),
  templateId: z.number().optional(),
  templateData: z
    .object({
      sections: z
        .array(
          z.object({
            id: z.string(),
            title: z.string(),
            value: z.string(),
          }),
        )
        .optional(),
      checklistItems: z
        .array(
          z.object({
            id: z.string(),
            text: z.string(),
            checked: z.boolean(),
          }),
        )
        .optional(),
      freeformContent: z.string().optional(),
      templateTitle: z.string().optional(),
      templateType: z.string().optional(),
      templateCategory: z.string().optional(),
    })
    .optional(),
});

// Note Templates schemas
export const insertNoteTemplateSchema = createInsertSchema(
  noteTemplates,
).extend({
  title: z.string().min(1, "Template title is required"),
  description: z.string().optional(),
  category: z.enum([
    "coaching_summary",
    "feedback_report",
    "action_plan",
    "progress_review",
    "custom",
  ]),
  templateType: z.enum(["structured", "freeform", "checklist"]),
  content: z.object({
    sections: z
      .array(
        z.object({
          id: z.string(),
          title: z.string(),
          placeholder: z.string(),
          required: z.boolean(),
          type: z.enum(["text", "textarea", "checkbox", "select", "date"]),
          options: z.array(z.string()).optional(),
        }),
      )
      .optional(),
    freeformContent: z.string().optional(),
    checklistItems: z
      .array(
        z.object({
          id: z.string(),
          text: z.string(),
          checked: z.boolean(),
        }),
      )
      .optional(),
    variables: z.record(z.any()).optional(),
  }),
  isActive: z.boolean().default(true),
  isDefault: z.boolean().default(false),
  createdBy: z.number().optional(),
  organizationId: z.number().optional(),
  usageCount: z.number().default(0),
  tags: z.array(z.string()).default([]),
});

export const updateNoteTemplateSchema = insertNoteTemplateSchema.partial();
export type InsertNoteTemplate = z.infer<typeof insertNoteTemplateSchema>;
export type UpdateNoteTemplate = z.infer<typeof updateNoteTemplateSchema>;
export type NoteTemplate = typeof noteTemplates.$inferSelect;

export const insertMeetingTranscriptSchema = createInsertSchema(
  meetingTranscripts,
).extend({
  sessionId: z.number(),
  transcriptSourceId: z.string().optional(),
  transcriptSource: z
    .enum(["teams", "jitsi", "whisper", "web_speech", "manual"])
    .default("jitsi"),
  rawTranscript: z.string().optional(),
  formattedTranscript: z.string().optional(),
  summary: z.string().optional(),
  actionItems: z
    .array(
      z.object({
        description: z.string(),
        assignee: z.string(),
        dueDate: z.string().optional(),
      }),
    )
    .default([]),
  keyPoints: z.array(z.string()).default([]),
  recordedAt: z.coerce.date().optional(),
  processedAt: z.coerce.date().optional(),
});
export const insertCoachCohortSchema = createInsertSchema(coachCohorts).extend({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  competencyAreas: z.array(z.number()).optional().nullable(),
  locationPreference: z.enum(["remote", "in-person", "hybrid"]),
  costRange: z
    .object({
      min: z.number().min(0),
      max: z.number().min(0),
      currency: z.string().default("USD"),
    })
    .optional()
    .nullable(),
  isActive: z.boolean().default(true),
});

export const insertCoachLearnerAssignmentSchema = createInsertSchema(
  coachLearnerAssignments,
).extend({
  coachId: z.number(),
  learnerId: z.number(),
  assignedById: z.number(),
  status: z.enum(["active", "inactive"]).default("active"),
  notes: z.string().optional(),
  updatedAt: z.date().optional(),
});

// Engagement Insert Schemas
export const insertClientCompanySchema = createInsertSchema(
  clientCompanies,
).extend({
  name: z.string().min(1, "Company name is required"),
  description: z.string().optional(),
  industry: z.string().optional(),
  website: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  address: z
    .object({
      street: z.string(),
      city: z.string(),
      state: z.string(),
      country: z.string(),
      zipCode: z.string(),
    })
    .optional()
    .nullable(),
  contactInfo: z
    .object({
      primaryContact: z.object({
        name: z.string(),
        email: z.string().email(),
        phone: z.string(),
        title: z.string(),
      }),
      billingContact: z
        .object({
          name: z.string(),
          email: z.string().email(),
          phone: z.string(),
          title: z.string(),
        })
        .optional(),
    })
    .optional()
    .nullable(),
  status: z.enum(["active", "inactive", "suspended"]).default("active"),
});

// Simplified schema for basic company creation
export const insertClientCompanyBasicSchema = z.object({
  name: z.string().min(1, "Company name is required"),
  description: z.string().optional(),
  industry: z.string().optional(),
  website: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  status: z.enum(["active", "inactive", "suspended"]).default("active"),
});

export const insertEngagementSchema = createInsertSchema(engagements).extend({
  coachId: z.number().optional(),
  clientType: z.enum(["company", "individual"]),
  clientCompanyId: z.number().optional(),
  clientUserId: z.number().optional(),
  title: z.string().min(1, "Engagement title is required"),
  description: z.string().optional(),
  offeringType: z
    .enum(["coaching", "mentoring", "consulting", "workshop", "training"])
    .default("coaching"),
  billingCycle: z
    .enum([
      "hourly",
      "per_session",
      "monthly",
      "quarterly",
      "annually",
      "project_based",
    ])
    .default("monthly"),
  invoiceFrequency: z
    .enum(["per_session", "monthly", "quarterly", "on_completion"])
    .default("monthly"),
  rateStructure: z
    .object({
      hourlyRate: z.number().optional(),
      sessionRate: z.number().optional(),
      packageRate: z.number().optional(),
      customPricing: z
        .array(
          z.object({
            description: z.string(),
            amount: z.number(),
          }),
        )
        .optional(),
    })
    .optional(),
  autoRenewal: z.boolean().default(false),
  contractTerms: z
    .object({
      cancellationPolicy: z.string().optional(),
      paymentTerms: z.string().optional(),
      renewalTerms: z.string().optional(),
      terminationClause: z.string().optional(),
      confidentialityClause: z.string().optional(),
      ipOwnership: z.string().optional(),
    })
    .optional(),
  type: z
    .enum(["individual", "group", "corporate_training", "consulting"])
    .optional(),
  status: z
    .enum(["active", "completed", "paused", "cancelled"])
    .default("active"),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().optional(),
  contractDetails: z
    .object({
      totalSessions: z.number().min(1),
      sessionDuration: z.number().min(15),
      sessionFrequency: z.enum(["weekly", "biweekly", "monthly", "custom"]),
      totalAmount: z.number().min(0),
      currency: z.string().default("USD"),
      paymentTerms: z.string(),
      deliverables: z.array(z.string()),
      milestones: z.array(
        z.object({
          name: z.string(),
          description: z.string(),
          dueDate: z.string(),
          amount: z.number(),
          status: z
            .enum(["pending", "completed", "overdue"])
            .default("pending"),
        }),
      ),
    })
    .optional(),
  financialInfo: z
    .object({
      totalRevenue: z.number().default(0),
      totalExpenses: z.number().default(0),
      invoicesSent: z.number().default(0),
      invoicesPaid: z.number().default(0),
      outstandingAmount: z.number().default(0),
      profitMargin: z.number().default(0),
    })
    .optional(),
  notes: z.string().optional(),
});

export const insertEngagementCoachSchema = createInsertSchema(
  engagementCoaches,
).extend({
  engagementId: z.number(),
  coachId: z.number(),
  role: z
    .enum(["lead_coach", "coach", "mentor", "consultant"])
    .default("coach"),
  isLead: z.boolean().default(false),
  status: z.enum(["active", "inactive", "completed"]).default("active"),
  assignedAt: z.coerce.date().optional(),
  removedAt: z.coerce.date().optional(),
  notes: z.string().optional(),
});

export const insertEngagementCoacheeSchema = createInsertSchema(
  engagementCoachees,
).extend({
  engagementId: z.number(),
  userId: z.number(),
  role: z.enum(["participant", "lead", "sponsor"]).optional(),
  status: z.enum(["active", "inactive", "completed"]).default("active"),
  notes: z.string().optional(),
});

export const insertEngagementInvoiceSchema = createInsertSchema(
  engagementInvoices,
).extend({
  engagementId: z.number(),
  invoiceNumber: z.string().min(1, "Invoice number is required"),
  description: z.string().optional(),
  amount: z.number().min(0),
  currency: z.string().default("USD"),
  status: z
    .enum(["draft", "sent", "paid", "overdue", "cancelled"])
    .default("draft"),
  issueDate: z.coerce.date(),
  dueDate: z.coerce.date(),
  paidDate: z.coerce.date().optional(),
  periodStart: z.coerce.date().optional(),
  periodEnd: z.coerce.date().optional(),

  // Client Information
  recipientEmail: z.string().email("Valid email is required"),
  recipientName: z.string().min(1, "Recipient name is required"),
  recipientType: z.enum(["company_contact", "individual_client"]),

  // Business Details
  businessName: z.string().min(1, "Business name is required"),
  businessAddress: z
    .object({
      street: z.string(),
      city: z.string(),
      state: z.string(),
      zipCode: z.string(),
      country: z.string(),
    })
    .optional(),
  businessPhone: z.string().optional(),
  businessEmail: z.string().email().optional(),
  businessWebsite: z.string().optional(),

  // Service Provider Details
  providerName: z.string().default("A3cend Learning Management"),
  providerAddress: z.object({
    street: z.string(),
    city: z.string(),
    state: z.string(),
    zipCode: z.string(),
    country: z.string(),
  }),
  providerPhone: z.string().optional(),
  providerEmail: z.string().email("Valid provider email is required"),
  providerWebsite: z.string().optional(),

  // Payment Details
  paymentAccountNumber: z.string().optional(),
  paymentAccountName: z.string().optional(),
  paymentBankName: z.string().optional(),
  paymentBankCode: z.string().optional(),
  paymentInstructions: z.string().optional(),

  // Tax Information
  taxRate: z.number().min(0).max(100).default(0),
  taxAmount: z.number().min(0).default(0),
  gstNumber: z.string().optional(),
  taxNumber: z.string().optional(),

  // Engagement Details
  engagementTitle: z.string().min(1, "Engagement title is required"),
  engagementType: z.string().min(1, "Engagement type is required"),
  serviceDescription: z.string().optional(),

  // Line Items and Totals
  lineItems: z
    .array(
      z.object({
        description: z.string(),
        quantity: z.number(),
        rate: z.number(),
        amount: z.number(),
        taxable: z.boolean().default(true),
      }),
    )
    .optional(),
  subtotalAmount: z.number().min(0),
  totalAmount: z.number().min(0),

  notes: z.string().optional(),
  termsAndConditions: z.string().optional(),
});

// Payment Gateway Insert Schemas
export const insertPaymentGatewayAccountSchema = createInsertSchema(
  paymentGatewayAccounts,
).extend({
  provider: z.enum(["stripe", "razorpay"]),
  accountStatus: z
    .enum(["pending", "active", "suspended", "restricted"])
    .default("pending"),
  stripeAccountId: z.string().optional(),
  stripePublishableKey: z.string().optional(),
  stripeWebhookSecret: z.string().optional(),
  razorpayAccountId: z.string().optional(),
  razorpayKeyId: z.string().optional(),
  razorpayKeySecret: z.string().optional(),
  razorpayWebhookSecret: z.string().optional(),
  configuration: z
    .object({
      currency: z.string(),
      country: z.string(),
      businessType: z.string(),
      paymentMethods: z.array(z.string()),
      webhookEvents: z.array(z.string()),
      autoTransfer: z.boolean(),
      transferSchedule: z.enum(["daily", "weekly", "monthly", "manual"]),
      feeStructure: z.object({
        platformFee: z.number(),
        processingFee: z.number(),
        fixedFee: z.number(),
      }),
    })
    .optional(),
  verification: z
    .object({
      status: z.enum(["unverified", "pending", "verified", "rejected"]),
      requiresAction: z.boolean(),
      verificationUrl: z.string().optional(),
      documentsRequired: z.array(z.string()),
      documentsProvided: z.array(z.string()),
      lastVerificationCheck: z.string(),
    })
    .optional(),
  businessDetails: z
    .object({
      legalEntityType: z.string(),
      businessName: z.string(),
      businessAddress: z.object({
        line1: z.string(),
        line2: z.string().optional(),
        city: z.string(),
        state: z.string(),
        postalCode: z.string(),
        country: z.string(),
      }),
      taxId: z.string().optional(),
      website: z.string().optional(),
      supportEmail: z.string().email(),
      supportPhone: z.string().optional(),
    })
    .optional(),
  isPrimary: z.boolean().default(false),
});

export const insertPaymentTransactionSchema = createInsertSchema(
  paymentTransactions,
).extend({
  invoiceId: z.number(),
  paymentGatewayAccountId: z.number(),
  transactionId: z.string(),
  paymentIntentId: z.string().optional(),
  paymentMethodId: z.string().optional(),
  amount: z.number().min(0),
  currency: z.string().default("USD"),
  status: z
    .enum([
      "pending",
      "processing",
      "succeeded",
      "failed",
      "canceled",
      "refunded",
      "partially_refunded",
    ])
    .default("pending"),
  paymentMethod: z
    .object({
      type: z.enum(["card", "bank_transfer", "wallet", "upi", "netbanking"]),
      details: z.object({
        last4: z.string().optional(),
        brand: z.string().optional(),
        bankName: z.string().optional(),
        walletProvider: z.string().optional(),
      }),
    })
    .optional(),
  customerDetails: z.object({
    name: z.string(),
    email: z.string().email(),
    phone: z.string().optional(),
    address: z
      .object({
        line1: z.string(),
        line2: z.string().optional(),
        city: z.string(),
        state: z.string(),
        postalCode: z.string(),
        country: z.string(),
      })
      .optional(),
  }),
  fees: z
    .object({
      platformFee: z.number(),
      processingFee: z.number(),
      gatewayFee: z.number(),
      totalFees: z.number(),
      netAmount: z.number(),
    })
    .optional(),
  metadata: z
    .object({
      engagementId: z.number(),
      coachId: z.number().optional(),
      coachingCompanyId: z.number().optional(),
      sessionIds: z.array(z.number()).optional(),
      description: z.string().optional(),
      internalNotes: z.string().optional(),
    })
    .optional(),
});

export const insertPaymentConfigurationSchema = createInsertSchema(
  paymentConfigurations,
).extend({
  paymentTerms: z
    .object({
      dueNetDays: z.number(),
      lateFeesEnabled: z.boolean(),
      lateFeePercentage: z.number().optional(),
      lateFeeGracePeriod: z.number().optional(),
      discountForEarlyPayment: z
        .object({
          enabled: z.boolean(),
          percentage: z.number(),
          days: z.number(),
        })
        .optional(),
    })
    .optional(),
  acceptedPaymentMethods: z
    .object({
      cards: z.boolean(),
      bankTransfer: z.boolean(),
      wallet: z.boolean(),
      upi: z.boolean(),
      netbanking: z.boolean(),
      payLater: z.boolean(),
    })
    .optional(),
  invoiceSettings: z
    .object({
      autoSendInvoices: z.boolean(),
      sendReminders: z.boolean(),
      reminderSchedule: z.array(z.number()),
      ccEmails: z.array(z.string().email()),
      customMessage: z.string().optional(),
      branding: z.object({
        logoUrl: z.string().optional(),
        primaryColor: z.string().optional(),
        companyName: z.string(),
      }),
    })
    .optional(),
  automation: z
    .object({
      autoCreateInvoices: z.boolean(),
      autoSendPaymentLinks: z.boolean(),
      autoMarkPaidWhenReceived: z.boolean(),
      autoApplyLateFees: z.boolean(),
      notifyOnPaymentReceived: z.boolean(),
      notifyOnPaymentFailed: z.boolean(),
    })
    .optional(),
});

export const insertPaymentWebhookEventSchema = createInsertSchema(
  paymentWebhookEvents,
).extend({
  paymentGatewayAccountId: z.number(),
  eventId: z.string(),
  eventType: z.string(),
  eventData: z.any().optional(),
  processed: z.boolean().default(false),
  processingErrors: z
    .object({
      attempts: z.number(),
      lastError: z.string().optional(),
      nextRetryAt: z.string().optional(),
    })
    .optional(),
});

export const insertCohortCoachSchema = z.object({
  cohortId: z.number(),
  coachId: z.number(),
  createdAt: z.date().optional(),
});

export type InsertCohortCoach = z.infer<typeof insertCohortCoachSchema>;
export type InsertCoachLearnerAssignment = z.infer<
  typeof insertCoachLearnerAssignmentSchema
>;

// Engagement Insert Types
export type InsertClientCompany = z.infer<typeof insertClientCompanySchema>;
export type InsertEngagement = z.infer<typeof insertEngagementSchema>;
export type InsertEngagementCoach = z.infer<typeof insertEngagementCoachSchema>;
export type InsertEngagementCoachee = z.infer<
  typeof insertEngagementCoacheeSchema
>;
export type InsertEngagementInvoice = z.infer<
  typeof insertEngagementInvoiceSchema
>;

// Payment Insert Types
export type InsertPaymentGatewayAccount = z.infer<
  typeof insertPaymentGatewayAccountSchema
>;
export type InsertPaymentTransaction = z.infer<
  typeof insertPaymentTransactionSchema
>;
export type InsertPaymentConfiguration = z.infer<
  typeof insertPaymentConfigurationSchema
>;
export type InsertPaymentWebhookEvent = z.infer<
  typeof insertPaymentWebhookEventSchema
>;

// Payment Base Schemas (for updates and validation)
export const paymentGatewayAccountSchema = createInsertSchema(
  paymentGatewayAccounts,
);
export const paymentTransactionSchema = createInsertSchema(paymentTransactions);
export const paymentConfigurationSchema = createInsertSchema(
  paymentConfigurations,
);
export const paymentWebhookEventSchema =
  createInsertSchema(paymentWebhookEvents);

// Engagement Invitation Schema
export const insertEngagementInvitationSchema = createInsertSchema(
  engagementInvitations,
)
  .extend({
    engagementId: z.number(),
    email: z.string().email("Valid email is required"),
    name: z.string().min(1, "Name is required"),
    role: z
      .enum(["participant", "observer", "stakeholder"])
      .default("participant"),
    message: z.string().optional(),
  })
  .omit({
    id: true,
    status: true,
    invitationToken: true,
    acceptedAt: true,
    createdAt: true,
    updatedAt: true,
  });

export type InsertEngagementInvitation = z.infer<
  typeof insertEngagementInvitationSchema
>;

export const insertHrmsProfileSchema = createInsertSchema(hrmsProfiles);
export const insertTmsProfileSchema = createInsertSchema(tmsProfiles);

export const insertUserDocumentSchema = createInsertSchema(
  userDocuments,
).extend({
  title: z.string().min(1, "Title is required"),
  documentType: z.enum(["resume", "certification", "link", "assessment"]),
  metadata: z.object({
    fileSize: z.number().optional(),
    mimeType: z.string().optional(),
    uploadedAt: z.string(),
    description: z.string().optional(),
    expiryDate: z.string().optional(),
    issuer: z.string().optional(),
    assessmentInsights: z
      .object({
        summary: z.string(),
        strengths: z.array(z.string()),
        developmentAreas: z.array(z.string()),
        recommendations: z.array(z.string()),
      })
      .optional(),
    analyzedAt: z.string().optional(),
  }),
});

export const insertAssignmentSchema = createInsertSchema(assignments);
export const insertSubmissionSchema = createInsertSchema(submissions);
export const insertDiscussionSchema = createInsertSchema(discussions);
export const insertDiscussionReplySchema =
  createInsertSchema(discussionReplies);

export const insertEmployeeCohortSchema = createInsertSchema(
  employeeCohorts,
).extend({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  locationPreference: z.enum(["remote", "in-person", "hybrid"]),
  employeeIds: z.array(z.number()).optional().nullable(),
});

export const insertLearningPathAssignmentSchema = createInsertSchema(
  learningPathAssignments,
).extend({
  learningPathId: z.number(),
  employeeId: z.string(),
  status: z.enum(["not_started", "in_progress", "completed", "overdue"]),
  progress: z.number().min(0).max(100),
  dueDate: z.coerce.date().optional(),
});

export const insertCohortLearningPathAssignmentSchema = createInsertSchema(
  cohortLearningPathAssignments,
).extend({
  learningPathId: z.number(),
  cohortId: z.number(),
  dueDate: z.coerce.date().optional(),
});

export const insertLearningPathComponentProgressSchema = createInsertSchema(
  learningPathComponentProgress,
).extend({
  learningPathId: z.number(),
  userId: z.number(),
  componentType: z.enum(["course", "webinar", "assessment", "coaching_cohort"]),
  componentId: z.number(),
  completionStatus: z.enum(["not_started", "in_progress", "completed"]),
  score: z.number().optional(),
  notes: z.string().optional(),
});

export const insertElearningCourseSchema = createInsertSchema(
  elearningCourses,
).extend({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  format: z.enum(["scorm", "html5"]),
  version: z.string().min(1, "Version is required"),
  packageUrl: z.string().url("Must be a valid URL"),
  launchUrl: z.string().min(1, "Launch URL is required"),
  metadata: z.object({
    duration: z.number(),
    objectives: z.array(z.string()),
    prerequisites: z.array(z.string()),
    technicalRequirements: z.array(z.string()),
    author: z.string(),
    organization: z.string(),
    publishedDate: z.string(),
    thumbnailUrl: z.string().optional(),
  }),
  tracking: z.object({
    completion: z.object({
      type: z.enum(["percentage", "steps", "assessment"]),
      requiredScore: z.number().optional(),
      requiredTime: z.number().optional(),
    }),
    allowSkip: z.boolean(),
    bookmarking: z.boolean(),
  }),
});

export const insertUserGoalSchema = createInsertSchema(userGoals).extend({
  title: z.string().min(1, "Title is required"),
  // Removed description, startDate, targetDate fields
  status: z
    .enum(["not_started", "in_progress", "completed", "deferred"])
    .default("not_started"),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  completedDate: z.coerce.date().optional(),
  learningPathId: z.number().optional(),
  skillIds: z.array(z.number()).default([]),
  progress: z.number().min(0).max(100).default(0),
  // Add SMART goal fields
  specificObjective: z.string().optional(),
  measurableOutcome: z.string().optional(),
  achievableSteps: z.string().optional(),
  relevanceExplanation: z.string().optional(),
  isLinkedToCoachingSessions: z.boolean().default(false),
  // Keep other fields
  metrics: z
    .array(
      z.object({
        name: z.string(),
        targetValue: z.number(),
        currentValue: z.number(),
        unit: z.string(),
      }),
    )
    .default([]),
  relatedDocumentIds: z.array(z.number()).default([]),
});

// 360 Assessment Insert Schemas
export const insertAssessmentAssignmentSchema = createInsertSchema(
  assessmentAssignments,
).extend({
  assessmentId: z.number(),
  assignedToUserId: z.number(),
  assignedByUserId: z.number(),
  status: z
    .enum(["pending", "in_progress", "completed", "expired"])
    .default("pending"),
  expiresAt: z.coerce.date().optional(),
});

export const insertAssessmentRespondentSchema = createInsertSchema(
  assessmentRespondents,
).extend({
  assessmentAssignmentId: z.number(),
  respondentEmail: z.string().email("Invalid email address"),
  respondentName: z.string().min(1, "Name is required"),
  relationship: z.enum(["manager", "peer", "direct_report", "self", "other"]),
  invitationToken: z.string(),
  status: z
    .enum(["invited", "reminded", "in_progress", "completed", "expired"])
    .default("invited"),
});

export const insertAssessmentResponseSchema = createInsertSchema(
  assessmentResponses,
).extend({
  assessmentAssignmentId: z.number(),
  respondentId: z.number().optional(),
  isSelfAssessment: z.boolean().default(false),
  responseData: z.object({
    answers: z.array(
      z.object({
        questionId: z.number(),
        question: z.string(),
        answer: z.union([z.string(), z.number()]),
        category: z.string(),
      }),
    ),
    comments: z.string().optional(),
    timestamp: z.string(),
    isDraft: z.boolean().optional().default(true),
  }),
});

// Course Enrollments - Track individual employees assigned to courses
export const courseEnrollments = pgTable("course_enrollments", {
  id: serial("id").primaryKey(),
  courseId: integer("course_id")
    .notNull()
    .references(() => courses.id),
  employeeId: text("employee_id").notNull(), // Using employee_id from hrms_profiles
  assignedBy: integer("assigned_by")
    .notNull()
    .references(() => users.id), // Admin who assigned the course
  assignedAt: timestamp("assigned_at").defaultNow(),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  dueDate: timestamp("due_date"),
  status: text("status").notNull().default("assigned"), // assigned, in_progress, completed
  progress: integer("progress").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Webinar Enrollments - Track individual employees assigned to webinars
export const webinarEnrollments = pgTable("webinar_enrollments", {
  id: serial("id").primaryKey(),
  webinarId: integer("webinar_id")
    .notNull()
    .references(() => webinars.id),
  employeeId: text("employee_id").notNull(), // Using employee_id from hrms_profiles
  assignedBy: integer("assigned_by")
    .notNull()
    .references(() => users.id), // Admin who assigned the webinar
  assignedAt: timestamp("assigned_at").defaultNow(),
  attendanceStatus: text("attendance_status").default("pending"), // pending, attended, no_show
  feedback: text("feedback"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const insertCourseEnrollmentSchema = createInsertSchema(
  courseEnrollments,
).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWebinarEnrollmentSchema = createInsertSchema(
  webinarEnrollments,
).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type CourseEnrollment = typeof courseEnrollments.$inferSelect;
export type WebinarEnrollment = typeof webinarEnrollments.$inferSelect;

// Extended types with the type property added for frontend discrimination
export type CourseEnrollmentWithType = CourseEnrollment & { type: "course" };
export type WebinarEnrollmentWithType = WebinarEnrollment & { type: "webinar" };
export type InsertCourseEnrollment = z.infer<
  typeof insertCourseEnrollmentSchema
>;
export type InsertWebinarEnrollment = z.infer<
  typeof insertWebinarEnrollmentSchema
>;

export const insertAssessmentReportSchema = createInsertSchema(
  assessmentReports,
).extend({
  assessmentAssignmentId: z.number(),
  reportData: z.object({
    summary: z.object({
      overallScore: z.number(),
      responseRate: z.number(),
      completedResponses: z.number(),
      pendingResponses: z.number(),
      topStrengths: z.array(z.string()),
      topDevelopmentAreas: z.array(z.string()),
    }),
    categoryScores: z.array(
      z.object({
        category: z.string(),
        selfScore: z.number(),
        othersScore: z.number(),
        gap: z.number(),
      }),
    ),
    questionDetails: z.array(
      z.object({
        questionId: z.number(),
        question: z.string(),
        category: z.string(),
        selfRating: z.number().optional(),
        averageRating: z.number(),
        responseCounts: z.record(z.number()),
        relationshipRatings: z
          .array(
            z.object({
              respondentId: z.number(),
              relationship: z.string(),
              rating: z.number(),
            }),
          )
          .optional(),
      }),
    ),
    relationshipBreakdown: z
      .array(
        z.object({
          relationship: z.string(),
          count: z.number(),
          averageScore: z.number(),
        }),
      )
      .optional(),
    comments: z.array(z.string()).optional(),
  }),
});
export const updateAssessmentReportSchema =
  insertAssessmentReportSchema.partial();

// =====================
// AI-Powered Coaching Assistant Tables
// =====================

// AI Session Summaries
export const aiSessionSummaries = pgTable("ai_session_summaries", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id")
    .notNull()
    .references(() => coachingSessions.id),
  authorId: integer("author_id")
    .notNull()
    .references(() => users.id),
  summaryContent: text("summary_content").notNull(),
  keyHighlights: text("key_highlights").array().default([]),
  actionItems: jsonb("action_items")
    .$type<
      {
        id: string;
        description: string;
        assignee: string;
        dueDate?: string;
        priority: "low" | "medium" | "high";
        status: "pending" | "in_progress" | "completed";
      }[]
    >()
    .default([]),
  sentiment: text("sentiment").$type<"positive" | "neutral" | "negative">(),
  confidence: integer("confidence").default(0), // 0-100
  processingStatus: text("processing_status")
    .$type<"pending" | "processing" | "completed" | "failed">()
    .default("pending"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// AI Reflective Questions
export const aiReflectiveQuestions = pgTable("ai_reflective_questions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  questionText: text("question_text").notNull(),
  questionType: text("question_type")
    .$type<
      "assessment_gap" | "goal_reflection" | "skill_development" | "general"
    >()
    .default("general"),
  relatedSkillId: integer("related_skill_id").references(() => skills.id),
  relatedGoalId: integer("related_goal_id").references(
    () => developmentGoals.id,
  ),
  assessmentAssignmentId: integer("assessment_assignment_id").references(
    () => assessmentAssignments.id,
  ),
  context: jsonb("context").$type<{
    assessmentGaps?: string[];
    competencyLevel?: string;
    goalProgress?: number;
    recentSessions?: number[];
  }>(),
  isApproved: boolean("is_approved").default(false),
  approvedBy: integer("approved_by").references(() => users.id),
  status: text("status")
    .$type<"draft" | "pending_approval" | "approved" | "sent" | "answered">()
    .default("draft"),
  sentAt: timestamp("sent_at"),
  answeredAt: timestamp("answered_at"),
  userResponse: text("user_response"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// AI Nudges and Reminders
export const aiNudges = pgTable("ai_nudges", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  nudgeType: text("nudge_type")
    .$type<
      | "goal_reminder"
      | "action_item"
      | "motivation"
      | "session_prep"
      | "reflection"
    >()
    .notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  relatedGoalId: integer("related_goal_id").references(
    () => developmentGoals.id,
  ),
  relatedSessionId: integer("related_session_id").references(
    () => coachingSessions.id,
  ),
  priority: text("priority")
    .$type<"low" | "medium" | "high">()
    .default("medium"),
  scheduledFor: timestamp("scheduled_for"),
  deliveryMethod: text("delivery_method")
    .$type<"dashboard" | "email" | "both">()
    .default("dashboard"),
  status: text("status")
    .$type<"scheduled" | "sent" | "seen" | "dismissed" | "failed">()
    .default("scheduled"),
  metadata: jsonb("metadata").$type<{
    emailSent?: boolean;
    emailSentAt?: string;
    seenAt?: string;
    dismissedAt?: string;
    retryCount?: number;
    lastRetryAt?: string;
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// AI Weekly Snapshots
export const aiWeeklySnapshots = pgTable("ai_weekly_snapshots", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  weekStartDate: timestamp("week_start_date").notNull(),
  weekEndDate: timestamp("week_end_date").notNull(),
  snapshotData: jsonb("snapshot_data")
    .$type<{
      sessions: {
        count: number;
        totalDuration: number;
        topics: string[];
        completionRate: number;
      };
      goals: {
        totalGoals: number;
        activeGoals: number;
        completedGoals: number;
        averageProgress: number;
      };
      actionItems: {
        total: number;
        completed: number;
        overdue: number;
        completionRate: number;
      };
      engagement: {
        score: number;
        loginDays: number;
        activeDays: number;
      };
      aiTip: string;
      recommendations: string[];
    }>()
    .notNull(),
  generationStatus: text("generation_status")
    .$type<"pending" | "generating" | "completed" | "failed">()
    .default("pending"),
  isShared: boolean("is_shared").default(false),
  sharedWith: integer("shared_with").array().default([]), // User IDs who can view this snapshot
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// AI Assistant Settings per user
export const aiAssistantSettings = pgTable("ai_assistant_settings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id)
    .unique(),
  isEnabled: boolean("is_enabled").default(true),
  nudgePreferences: jsonb("nudge_preferences")
    .$type<{
      goalReminders: boolean;
      actionItemReminders: boolean;
      motivationalMessages: boolean;
      sessionPrep: boolean;
      reflectionPrompts: boolean;
      frequency: "daily" | "weekly" | "bi-weekly";
      preferredTime: string; // HH:MM format
      timezone: string;
    }>()
    .default({
      goalReminders: true,
      actionItemReminders: true,
      motivationalMessages: true,
      sessionPrep: true,
      reflectionPrompts: true,
      frequency: "weekly",
      preferredTime: "09:00",
      timezone: "UTC",
    }),
  summaryPreferences: jsonb("summary_preferences")
    .$type<{
      autoGenerate: boolean;
      includeActionItems: boolean;
      includeSentiment: boolean;
      emailSummary: boolean;
      summaryStyle: "brief" | "detailed" | "bullet_points";
    }>()
    .default({
      autoGenerate: true,
      includeActionItems: true,
      includeSentiment: true,
      emailSummary: false,
      summaryStyle: "detailed",
    }),
  questionPreferences: jsonb("question_preferences")
    .$type<{
      autoGenerate: boolean;
      requireApproval: boolean;
      frequency: "after_session" | "weekly" | "bi-weekly";
      questionTypes: string[];
    }>()
    .default({
      autoGenerate: true,
      requireApproval: true,
      frequency: "weekly",
      questionTypes: ["assessment_gap", "goal_reflection", "skill_development"],
    }),
  snapshotPreferences: jsonb("snapshot_preferences")
    .$type<{
      weeklySnapshots: boolean;
      emailSnapshots: boolean;
      shareWithCoach: boolean;
      includeRecommendations: boolean;
    }>()
    .default({
      weeklySnapshots: true,
      emailSnapshots: false,
      shareWithCoach: false,
      includeRecommendations: true,
    }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Relations for AI Assistant tables
export const aiSessionSummariesRelations = relations(
  aiSessionSummaries,
  ({ one }) => ({
    session: one(coachingSessions, {
      fields: [aiSessionSummaries.sessionId],
      references: [coachingSessions.id],
    }),
    author: one(users, {
      fields: [aiSessionSummaries.authorId],
      references: [users.id],
    }),
  }),
);

export const aiReflectiveQuestionsRelations = relations(
  aiReflectiveQuestions,
  ({ one }) => ({
    user: one(users, {
      fields: [aiReflectiveQuestions.userId],
      references: [users.id],
    }),
    relatedSkill: one(skills, {
      fields: [aiReflectiveQuestions.relatedSkillId],
      references: [skills.id],
    }),
    relatedGoal: one(developmentGoals, {
      fields: [aiReflectiveQuestions.relatedGoalId],
      references: [developmentGoals.id],
    }),
    assessmentAssignment: one(assessmentAssignments, {
      fields: [aiReflectiveQuestions.assessmentAssignmentId],
      references: [assessmentAssignments.id],
    }),
    approvedByUser: one(users, {
      fields: [aiReflectiveQuestions.approvedBy],
      references: [users.id],
    }),
  }),
);

export const aiNudgesRelations = relations(aiNudges, ({ one }) => ({
  user: one(users, {
    fields: [aiNudges.userId],
    references: [users.id],
  }),
  relatedGoal: one(developmentGoals, {
    fields: [aiNudges.relatedGoalId],
    references: [developmentGoals.id],
  }),
  relatedSession: one(coachingSessions, {
    fields: [aiNudges.relatedSessionId],
    references: [coachingSessions.id],
  }),
}));

export const aiWeeklySnapshotsRelations = relations(
  aiWeeklySnapshots,
  ({ one }) => ({
    user: one(users, {
      fields: [aiWeeklySnapshots.userId],
      references: [users.id],
    }),
  }),
);

export const aiAssistantSettingsRelations = relations(
  aiAssistantSettings,
  ({ one }) => ({
    user: one(users, {
      fields: [aiAssistantSettings.userId],
      references: [users.id],
    }),
  }),
);

// Activity tracking relations
export const userActivitiesRelations = relations(
  userActivities,
  ({ one, many }) => ({
    user: one(users, {
      fields: [userActivities.userId],
      references: [users.id],
    }),
    goalMappings: many(goalActivityMappings),
  }),
);

export const goalActivityMappingsRelations = relations(
  goalActivityMappings,
  ({ one }) => ({
    goal: one(developmentGoals, {
      fields: [goalActivityMappings.goalId],
      references: [developmentGoals.id],
    }),
    activity: one(userActivities, {
      fields: [goalActivityMappings.activityId],
      references: [userActivities.id],
    }),
    approver: one(users, {
      fields: [goalActivityMappings.approvedBy],
      references: [users.id],
    }),
  }),
);

export const activityAIProcessingQueueRelations = relations(
  activityAIProcessingQueue,
  ({ one }) => ({
    activity: one(userActivities, {
      fields: [activityAIProcessingQueue.activityId],
      references: [userActivities.id],
    }),
    user: one(users, {
      fields: [activityAIProcessingQueue.userId],
      references: [users.id],
    }),
  }),
);

// Insert and update schemas for AI Assistant
export const insertAiSessionSummarySchema =
  createInsertSchema(aiSessionSummaries);
export const updateAiSessionSummarySchema =
  insertAiSessionSummarySchema.partial();

export const insertAiReflectiveQuestionSchema = createInsertSchema(
  aiReflectiveQuestions,
);
export const updateAiReflectiveQuestionSchema =
  insertAiReflectiveQuestionSchema.partial();

export const insertAiNudgeSchema = createInsertSchema(aiNudges);
export const updateAiNudgeSchema = insertAiNudgeSchema.partial();

export const insertAiWeeklySnapshotSchema =
  createInsertSchema(aiWeeklySnapshots);
export const updateAiWeeklySnapshotSchema =
  insertAiWeeklySnapshotSchema.partial();

export const insertAiAssistantSettingsSchema =
  createInsertSchema(aiAssistantSettings);
export const updateAiAssistantSettingsSchema =
  insertAiAssistantSettingsSchema.partial();

// Type exports for AI Assistant
export type AiSessionSummary = typeof aiSessionSummaries.$inferSelect;
export type InsertAiSessionSummary = z.infer<
  typeof insertAiSessionSummarySchema
>;

export type AiReflectiveQuestion = typeof aiReflectiveQuestions.$inferSelect;
export type InsertAiReflectiveQuestion = z.infer<
  typeof insertAiReflectiveQuestionSchema
>;

export type AiNudge = typeof aiNudges.$inferSelect;
export type InsertAiNudge = z.infer<typeof insertAiNudgeSchema>;

export type AiWeeklySnapshot = typeof aiWeeklySnapshots.$inferSelect;
export type InsertAiWeeklySnapshot = z.infer<
  typeof insertAiWeeklySnapshotSchema
>;

export type AiAssistantSettings = typeof aiAssistantSettings.$inferSelect;
export type InsertAiAssistantSettings = z.infer<
  typeof insertAiAssistantSettingsSchema
>;

// Insert and update schemas for Activity Tracking
export const insertUserActivitySchema = createInsertSchema(userActivities);
export const updateUserActivitySchema = insertUserActivitySchema.partial();

export const insertGoalActivityMappingSchema =
  createInsertSchema(goalActivityMappings);
export const updateGoalActivityMappingSchema =
  insertGoalActivityMappingSchema.partial();

export const insertActivityAIProcessingQueueSchema = createInsertSchema(
  activityAIProcessingQueue,
);
export const updateActivityAIProcessingQueueSchema =
  insertActivityAIProcessingQueueSchema.partial();

// Type exports for Activity Tracking
export type UserActivity = typeof userActivities.$inferSelect;
export type InsertUserActivity = z.infer<typeof insertUserActivitySchema>;

export type GoalActivityMapping = typeof goalActivityMappings.$inferSelect;
export type InsertGoalActivityMapping = z.infer<
  typeof insertGoalActivityMappingSchema
>;

export type ActivityAIProcessingQueue =
  typeof activityAIProcessingQueue.$inferSelect;
export type InsertActivityAIProcessingQueue = z.infer<
  typeof insertActivityAIProcessingQueueSchema
>;

// Micro Assessment Insert Types
export type PsychologicalFrameworkInsert = z.infer<
  typeof insertPsychologicalFrameworkSchema
>;
export type QuestionnaireTemplateInsert = z.infer<
  typeof insertQuestionnaireTemplateSchema
>;
export type MicroAssessmentConfigInsert = z.infer<
  typeof insertMicroAssessmentConfigSchema
>;
export type MicroAssessmentAiOutputInsert = z.infer<
  typeof insertMicroAssessmentAiOutputSchema
>;

// =====================
// RBAC (Role-Based Access Control) Tables
// =====================

// Permissions table - defines granular actions users can perform
export const permissions = pgTable("permissions", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(), // e.g., 'users.create', 'courses.delete', 'analytics.view'
  name: text("name").notNull(),
  description: text("description"),
  category: text("category").notNull(), // 'users', 'courses', 'analytics', 'settings', 'billing', etc.
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// System roles (extends existing roles concept for RBAC)
export const systemRoles = pgTable("system_roles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  scope: text("scope").notNull().$type<"global" | "company">(), // global = super admin roles, company = company-level roles
  isSystemRole: boolean("is_system_role").notNull().default(false), // Can't be deleted if true
  priority: integer("priority").notNull().default(0), // Higher = more privileged for conflict resolution
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Role-Permission mapping
export const rolePermissions = pgTable("role_permissions", {
  id: serial("id").primaryKey(),
  roleId: integer("role_id").notNull().references(() => systemRoles.id, { onDelete: "cascade" }),
  permissionCode: text("permission_code").notNull().references(() => permissions.code, { onDelete: "cascade" }),
  constraints: jsonb("constraints").$type<{
    ownOnly?: boolean; // Can only act on own resources
    companyOnly?: boolean; // Can only act within company scope
    readOnly?: boolean; // Override to read-only
    customRules?: Record<string, any>;
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  uniqueRolePermission: uniqueIndex("unique_role_permission").on(table.roleId, table.permissionCode),
}));

// User-Role assignments
export const userRoles = pgTable("user_roles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  roleId: integer("role_id").notNull().references(() => systemRoles.id, { onDelete: "cascade" }),
  companyId: integer("company_id").references(() => coachingCompanies.id, { onDelete: "cascade" }), // null = global role
  assignedBy: integer("assigned_by").references(() => users.id),
  expiresAt: timestamp("expires_at"), // Optional expiration for temporary roles
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
}, (table) => ({
  uniqueUserRoleCompany: uniqueIndex("unique_user_role_company").on(table.userId, table.roleId, table.companyId),
}));

// Company Admins - quick lookup for company administrators
export const companyAdmins = pgTable("company_admins", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => coachingCompanies.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  isOwner: boolean("is_owner").notNull().default(false), // Primary admin/owner
  adminLevel: text("admin_level").notNull().default("admin").$type<"owner" | "admin" | "manager">(),
  permissions: jsonb("permissions").$type<string[]>(), // Override permissions for this admin
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
}, (table) => ({
  uniqueCompanyAdmin: uniqueIndex("unique_company_admin").on(table.companyId, table.userId),
}));

// =====================
// Enhanced Feature Flags
// =====================

// Feature flag categories for organization
export const featureFlagCategories = pgTable("feature_flag_categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  displayOrder: integer("display_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Feature flag audit trail
export const featureFlagAudit = pgTable("feature_flag_audit", {
  id: serial("id").primaryKey(),
  featureFlagId: integer("feature_flag_id").notNull().references(() => featureFlags.id, { onDelete: "cascade" }),
  actorUserId: integer("actor_user_id").notNull().references(() => users.id),
  scopeType: text("scope_type").notNull().$type<"global" | "company" | "user" | "role">(),
  targetId: integer("target_id"), // companyId, userId, or roleId depending on scopeType
  changeType: text("change_type").notNull().$type<"enabled" | "disabled" | "created" | "deleted" | "modified">(),
  previousValue: jsonb("previous_value"),
  newValue: jsonb("new_value"),
  reason: text("reason"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow(),
});

// =====================
// Session Management Tables
// =====================

// User sessions - tracks active login sessions
export const userSessions = pgTable("user_sessions", {
  id: serial("id").primaryKey(),
  sessionToken: text("session_token").notNull().unique(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  companyId: integer("company_id").references(() => coachingCompanies.id),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  deviceType: text("device_type").$type<"desktop" | "mobile" | "tablet" | "unknown">(),
  browser: text("browser"),
  os: text("os"),
  location: jsonb("location").$type<{
    city?: string;
    region?: string;
    country?: string;
    timezone?: string;
  }>(),
  isActive: boolean("is_active").notNull().default(true),
  lastSeenAt: timestamp("last_seen_at").defaultNow(),
  expiresAt: timestamp("expires_at"),
  revokedAt: timestamp("revoked_at"),
  revokedBy: integer("revoked_by").references(() => users.id),
  revokeReason: text("revoke_reason"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Session events - login, logout, force-logout tracking
export const sessionEvents = pgTable("session_events", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").references(() => userSessions.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  eventType: text("event_type").notNull().$type<"login" | "logout" | "force_logout" | "session_expired" | "token_refresh" | "password_change">(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  metadata: jsonb("metadata").$type<{
    reason?: string;
    performedBy?: number;
    previousSessionId?: number;
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
});

// =====================
// Analytics & Usage Tracking Tables
// =====================

// API usage logs - tracks all API calls
export const apiUsageLogs = pgTable("api_usage_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  companyId: integer("company_id").references(() => coachingCompanies.id),
  sessionId: integer("session_id").references(() => userSessions.id),
  route: text("route").notNull(),
  method: text("method").notNull().$type<"GET" | "POST" | "PUT" | "PATCH" | "DELETE">(),
  statusCode: integer("status_code"),
  latencyMs: integer("latency_ms"),
  requestSize: integer("request_size"),
  responseSize: integer("response_size"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Feature usage tracking
export const featureUsage = pgTable("feature_usage", {
  id: serial("id").primaryKey(),
  featureKey: text("feature_key").notNull(), // e.g., 'ai_assistant', 'assessments', 'coaching_sessions'
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  companyId: integer("company_id").references(() => coachingCompanies.id, { onDelete: "cascade" }),
  usageCount: integer("usage_count").notNull().default(1),
  lastUsedAt: timestamp("last_used_at").defaultNow(),
  metadata: jsonb("metadata").$type<{
    subFeature?: string;
    context?: string;
    duration?: number;
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
}, (table) => ({
  uniqueFeatureUserCompany: uniqueIndex("unique_feature_user_company").on(table.featureKey, table.userId, table.companyId),
}));

// Page views tracking
export const pageViews = pgTable("page_views", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  companyId: integer("company_id").references(() => coachingCompanies.id, { onDelete: "cascade" }),
  sessionId: integer("session_id").references(() => userSessions.id, { onDelete: "cascade" }),
  path: text("path").notNull(),
  referrer: text("referrer"),
  durationMs: integer("duration_ms"),
  scrollDepth: integer("scroll_depth"), // percentage
  metadata: jsonb("metadata").$type<{
    queryParams?: Record<string, string>;
    screenWidth?: number;
    screenHeight?: number;
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Company usage rollup - aggregated metrics per company per period
export const companyUsageRollup = pgTable("company_usage_rollup", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => coachingCompanies.id, { onDelete: "cascade" }),
  period: text("period").notNull(), // 'daily', 'weekly', 'monthly'
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  metrics: jsonb("metrics").notNull().$type<{
    activeUsers: number;
    totalSessions: number;
    totalApiCalls: number;
    totalPageViews: number;
    assessmentsCompleted: number;
    coursesCompleted: number;
    coachingSessionsHeld: number;
    aiAssistantUsage: number;
    storageUsedMb: number;
    uploadsCount: number;
    averageSessionDuration: number;
    newUsers: number;
    churned: number;
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  uniqueCompanyPeriod: uniqueIndex("unique_company_period").on(table.companyId, table.period, table.periodStart),
}));

// Platform-wide analytics rollup
export const platformAnalyticsRollup = pgTable("platform_analytics_rollup", {
  id: serial("id").primaryKey(),
  period: text("period").notNull(), // 'hourly', 'daily', 'weekly', 'monthly'
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  metrics: jsonb("metrics").notNull().$type<{
    totalUsers: number;
    activeUsers: number;
    newUsers: number;
    totalCompanies: number;
    activeCompanies: number;
    totalSessions: number;
    totalApiCalls: number;
    averageLatencyMs: number;
    errorRate: number;
    topFeatures: { feature: string; count: number }[];
    topPages: { path: string; count: number }[];
    usersByType: Record<string, number>;
    sessionsByDevice: Record<string, number>;
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  uniquePlatformPeriod: uniqueIndex("unique_platform_period").on(table.period, table.periodStart),
}));

// =====================
// Company Admin Tables
// =====================

// Company settings - extended configuration for companies
export const companySettings = pgTable("company_settings", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => coachingCompanies.id, { onDelete: "cascade" }).unique(),
  timezone: text("timezone").default("UTC"),
  locale: text("locale").default("en-US"),
  dateFormat: text("date_format").default("MM/DD/YYYY"),
  billingPlan: text("billing_plan").$type<"free" | "starter" | "professional" | "enterprise">().default("free"),
  billingStatus: text("billing_status").$type<"active" | "past_due" | "canceled" | "trial">().default("trial"),
  seatLimit: integer("seat_limit").default(5),
  currentSeats: integer("current_seats").default(0),
  storageLimit: integer("storage_limit").default(1000), // MB
  storageUsed: integer("storage_used").default(0), // MB
  featureOverrides: jsonb("feature_overrides").$type<Record<string, boolean>>(), // Company-specific feature toggles
  branding: jsonb("branding").$type<{
    logoUrl?: string;
    primaryColor?: string;
    secondaryColor?: string;
    customDomain?: string;
    emailFooter?: string;
  }>(),
  notifications: jsonb("notifications").$type<{
    emailDigest: boolean;
    usageAlerts: boolean;
    securityAlerts: boolean;
    billingAlerts: boolean;
  }>(),
  security: jsonb("security").$type<{
    mfaRequired: boolean;
    sessionTimeout: number; // minutes
    passwordPolicy: {
      minLength: number;
      requireNumbers: boolean;
      requireSymbols: boolean;
      requireUppercase: boolean;
    };
    ipWhitelist: string[];
  }>(),
  trialEndsAt: timestamp("trial_ends_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

// Company invitations for new members
export const companyInvitations = pgTable("company_invitations", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => coachingCompanies.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  roleId: integer("role_id").references(() => systemRoles.id),
  invitedBy: integer("invited_by").notNull().references(() => users.id),
  token: text("token").notNull().unique(),
  status: text("status").notNull().$type<"pending" | "accepted" | "expired" | "revoked">().default("pending"),
  expiresAt: timestamp("expires_at").notNull(),
  acceptedAt: timestamp("accepted_at"),
  acceptedByUserId: integer("accepted_by_user_id").references(() => users.id),
  metadata: jsonb("metadata").$type<{
    message?: string;
    department?: string;
    title?: string;
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  uniqueCompanyEmailPending: uniqueIndex("unique_company_email_pending")
    .on(table.companyId, table.email)
    .where(sql`status = 'pending'`),
}));

// Audit logs - tracks all admin actions
export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  actorUserId: integer("actor_user_id").notNull().references(() => users.id),
  companyId: integer("company_id").references(() => coachingCompanies.id), // null for super admin actions
  action: text("action").notNull(), // e.g., 'user.created', 'settings.updated', 'role.assigned'
  entityType: text("entity_type").notNull(), // 'user', 'company', 'course', 'session', etc.
  entityId: integer("entity_id"),
  previousState: jsonb("previous_state"),
  newState: jsonb("new_state"),
  diff: jsonb("diff").$type<{ field: string; from: any; to: any }[]>(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  severity: text("severity").$type<"info" | "warning" | "critical">().default("info"),
  createdAt: timestamp("created_at").defaultNow(),
});

// =====================
// Relations for new tables
// =====================

export const permissionsRelations = relations(permissions, ({ many }) => ({
  rolePermissions: many(rolePermissions),
}));

export const systemRolesRelations = relations(systemRoles, ({ many }) => ({
  rolePermissions: many(rolePermissions),
  userRoles: many(userRoles),
}));

export const rolePermissionsRelations = relations(rolePermissions, ({ one }) => ({
  role: one(systemRoles, {
    fields: [rolePermissions.roleId],
    references: [systemRoles.id],
  }),
  permission: one(permissions, {
    fields: [rolePermissions.permissionCode],
    references: [permissions.code],
  }),
}));

export const userRolesRelations = relations(userRoles, ({ one }) => ({
  user: one(users, {
    fields: [userRoles.userId],
    references: [users.id],
  }),
  role: one(systemRoles, {
    fields: [userRoles.roleId],
    references: [systemRoles.id],
  }),
  company: one(coachingCompanies, {
    fields: [userRoles.companyId],
    references: [coachingCompanies.id],
  }),
  assignedByUser: one(users, {
    fields: [userRoles.assignedBy],
    references: [users.id],
  }),
}));

export const companyAdminsRelations = relations(companyAdmins, ({ one }) => ({
  company: one(coachingCompanies, {
    fields: [companyAdmins.companyId],
    references: [coachingCompanies.id],
  }),
  user: one(users, {
    fields: [companyAdmins.userId],
    references: [users.id],
  }),
}));

export const userSessionsRelations = relations(userSessions, ({ one, many }) => ({
  user: one(users, {
    fields: [userSessions.userId],
    references: [users.id],
  }),
  company: one(coachingCompanies, {
    fields: [userSessions.companyId],
    references: [coachingCompanies.id],
  }),
  events: many(sessionEvents),
  apiUsage: many(apiUsageLogs),
  pageViews: many(pageViews),
}));

export const sessionEventsRelations = relations(sessionEvents, ({ one }) => ({
  session: one(userSessions, {
    fields: [sessionEvents.sessionId],
    references: [userSessions.id],
  }),
  user: one(users, {
    fields: [sessionEvents.userId],
    references: [users.id],
  }),
}));

export const companySettingsRelations = relations(companySettings, ({ one }) => ({
  company: one(coachingCompanies, {
    fields: [companySettings.companyId],
    references: [coachingCompanies.id],
  }),
}));

export const companyInvitationsRelations = relations(companyInvitations, ({ one }) => ({
  company: one(coachingCompanies, {
    fields: [companyInvitations.companyId],
    references: [coachingCompanies.id],
  }),
  inviter: one(users, {
    fields: [companyInvitations.invitedBy],
    references: [users.id],
  }),
  role: one(systemRoles, {
    fields: [companyInvitations.roleId],
    references: [systemRoles.id],
  }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  actor: one(users, {
    fields: [auditLogs.actorUserId],
    references: [users.id],
  }),
  company: one(coachingCompanies, {
    fields: [auditLogs.companyId],
    references: [coachingCompanies.id],
  }),
}));

// =====================
// Insert Schemas for new tables
// =====================

export const insertPermissionSchema = createInsertSchema(permissions).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSystemRoleSchema = createInsertSchema(systemRoles).omit({ id: true, createdAt: true, updatedAt: true });
export const insertRolePermissionSchema = createInsertSchema(rolePermissions).omit({ id: true, createdAt: true });
export const insertUserRoleSchema = createInsertSchema(userRoles).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCompanyAdminSchema = createInsertSchema(companyAdmins).omit({ id: true, createdAt: true, updatedAt: true });
export const insertFeatureFlagAuditSchema = createInsertSchema(featureFlagAudit).omit({ id: true, createdAt: true });
export const insertUserSessionSchema = createInsertSchema(userSessions).omit({ id: true, createdAt: true });
export const insertSessionEventSchema = createInsertSchema(sessionEvents).omit({ id: true, createdAt: true });
export const insertApiUsageLogSchema = createInsertSchema(apiUsageLogs).omit({ id: true, createdAt: true });
export const insertFeatureUsageSchema = createInsertSchema(featureUsage).omit({ id: true, createdAt: true, updatedAt: true });
export const insertPageViewSchema = createInsertSchema(pageViews).omit({ id: true, createdAt: true });
export const insertCompanyUsageRollupSchema = createInsertSchema(companyUsageRollup).omit({ id: true, createdAt: true });
export const insertPlatformAnalyticsRollupSchema = createInsertSchema(platformAnalyticsRollup).omit({ id: true, createdAt: true });
export const insertCompanySettingsSchema = createInsertSchema(companySettings).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCompanyInvitationSchema = createInsertSchema(companyInvitations).omit({ id: true, createdAt: true });
export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({ id: true, createdAt: true });

// =====================
// Type exports for new tables
// =====================

export type Permission = typeof permissions.$inferSelect;
export type InsertPermission = z.infer<typeof insertPermissionSchema>;

export type SystemRole = typeof systemRoles.$inferSelect;
export type InsertSystemRole = z.infer<typeof insertSystemRoleSchema>;

export type RolePermission = typeof rolePermissions.$inferSelect;
export type InsertRolePermission = z.infer<typeof insertRolePermissionSchema>;

export type UserRole = typeof userRoles.$inferSelect;
export type InsertUserRole = z.infer<typeof insertUserRoleSchema>;

export type CompanyAdmin = typeof companyAdmins.$inferSelect;
export type InsertCompanyAdmin = z.infer<typeof insertCompanyAdminSchema>;

export type FeatureFlagAudit = typeof featureFlagAudit.$inferSelect;
export type InsertFeatureFlagAudit = z.infer<typeof insertFeatureFlagAuditSchema>;

export type UserSession = typeof userSessions.$inferSelect;
export type InsertUserSession = z.infer<typeof insertUserSessionSchema>;

export type SessionEvent = typeof sessionEvents.$inferSelect;
export type InsertSessionEvent = z.infer<typeof insertSessionEventSchema>;

export type ApiUsageLog = typeof apiUsageLogs.$inferSelect;
export type InsertApiUsageLog = z.infer<typeof insertApiUsageLogSchema>;

export type FeatureUsageRecord = typeof featureUsage.$inferSelect;
export type InsertFeatureUsage = z.infer<typeof insertFeatureUsageSchema>;

export type PageView = typeof pageViews.$inferSelect;
export type InsertPageView = z.infer<typeof insertPageViewSchema>;

export type CompanyUsageRollup = typeof companyUsageRollup.$inferSelect;
export type InsertCompanyUsageRollup = z.infer<typeof insertCompanyUsageRollupSchema>;

export type PlatformAnalyticsRollup = typeof platformAnalyticsRollup.$inferSelect;
export type InsertPlatformAnalyticsRollup = z.infer<typeof insertPlatformAnalyticsRollupSchema>;

export type CompanySettings = typeof companySettings.$inferSelect;
export type InsertCompanySettings = z.infer<typeof insertCompanySettingsSchema>;

export type CompanyInvitation = typeof companyInvitations.$inferSelect;
export type InsertCompanyInvitation = z.infer<typeof insertCompanyInvitationSchema>;

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;

// =====================
// Skill Framework Core Tables
// =====================

// Unified skill catalog — merges data from Skill Framework, REHEARSE, Lominger, SELLIQ
export const skillCatalog = pgTable("skill_catalog", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").references(() => coachingCompanies.id),
  name: text("name").notNull(),
  domain: text("domain").notNull(), // "Technical", "Sales", "Leadership", "Communication", "Domain", "Compliance", "General"
  category: text("category").notNull(),
  subcategory: text("subcategory"),
  description: text("description"),
  levelGuide: jsonb("level_guide").$type<Record<string, string>>(), // {"1": "Beginner — ...", "2": "Elementary — ...", ...}
  suggestedForRoles: jsonb("suggested_for_roles").$type<string[]>(),
  source: text("source").default("system"), // "system" | "org_custom"
  isPopular: boolean("is_popular").default(false),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Learner skill profile — per-user per-skill ratings from multiple sources
export const learnerSkillProfile = pgTable("learner_skill_profile", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  skillId: integer("skill_id").notNull().references(() => skillCatalog.id),
  companyId: integer("company_id").references(() => coachingCompanies.id),
  selfRating: real("self_rating"),
  managerRating: real("manager_rating"),
  peerRating: real("peer_rating"),
  clientRating: real("client_rating"),
  practiceRating: real("practice_rating"),
  assessmentRating: real("assessment_rating"),
  courseRating: real("course_rating"),
  compositeScore: real("composite_score"),
  totalDataPoints: integer("total_data_points").default(0),
  lastUpdatedBy: text("last_updated_by"),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  userSkillUnique: uniqueIndex("idx_lsp_user_skill").on(table.userId, table.skillId),
  userIdx: index("idx_lsp_user").on(table.userId),
}));

// Skill events — append-only log of all skill score changes
export const skillEvents = pgTable("skill_events", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  skillId: integer("skill_id").notNull().references(() => skillCatalog.id),
  companyId: integer("company_id").references(() => coachingCompanies.id),
  sourceProduct: text("source_product").notNull(), // "self" | "manager" | "peer" | "client" | "rehearse" | "selliq" | "leap_course" | "leap_360" | "leap_micro"
  sourceId: text("source_id"),
  score: real("score").notNull(),
  evidence: jsonb("evidence"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userSkillTimeIdx: index("idx_se_user_skill_time").on(table.userId, table.skillId, table.createdAt),
}));

// Skill requests — user requests for new skills
export const skillRequests = pgTable("skill_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  requestedSkillName: text("requested_skill_name").notNull(),
  suggestedCategory: text("suggested_category"),
  justification: text("justification"),
  status: text("status").default("pending"), // "pending" | "approved" | "rejected"
  createdAt: timestamp("created_at").defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
});

// Skill assessment invitations — token-based assessment invitations
export const skillAssessmentInvitations = pgTable("skill_assessment_invitations", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").notNull().references(() => users.id),
  assessorName: text("assessor_name").notNull(),
  assessorEmail: text("assessor_email").notNull(),
  assessmentType: text("assessment_type").default("manager"), // "manager" | "peer" | "client"
  assessmentToken: text("assessment_token").notNull().unique(),
  skillsToAssess: jsonb("skills_to_assess").$type<number[]>().notNull(), // array of skill_catalog IDs
  message: text("message"),
  status: text("status").default("pending"), // "pending" | "completed" | "expired"
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  expiresAt: timestamp("expires_at").notNull(),
});

// Skill assessment invitation responses — ratings from assessors
export const skillAssessmentInvitationResponses = pgTable("skill_assessment_invitation_responses", {
  id: serial("id").primaryKey(),
  assessmentId: integer("assessment_id").notNull().references(() => skillAssessmentInvitations.id),
  skillId: integer("skill_id").notNull().references(() => skillCatalog.id),
  rating: real("rating").notNull(),
  comments: text("comments"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Role skill requirements — required skills per role with level and priority
export const roleSkillRequirements = pgTable("role_skill_requirements", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").references(() => coachingCompanies.id),
  roleName: text("role_name").notNull(),
  skillId: integer("skill_id").notNull().references(() => skillCatalog.id),
  requiredLevel: real("required_level").notNull(),
  priority: text("priority").default("important"), // "critical" | "important" | "nice_to_have"
}, (table) => ({
  orgRoleSkillUnique: uniqueIndex("idx_rsr_org_role_skill").on(table.companyId, table.roleName, table.skillId),
}));

// Content skill tags — tag courses/content to skills
export const contentSkillTags = pgTable("content_skill_tags", {
  id: serial("id").primaryKey(),
  contentType: text("content_type").notNull(), // "course" | "webinar" | "learning_path" | "micro_cards" | "scenario"
  contentId: integer("content_id").notNull(),
  skillId: integer("skill_id").notNull().references(() => skillCatalog.id),
  relevance: real("relevance"),
  autoTagged: boolean("auto_tagged").default(true),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  contentSkillUnique: uniqueIndex("idx_cst_content_skill").on(table.contentType, table.contentId, table.skillId),
}));

// Product connections — API key auth for external products (REHEARSE, SELLIQ, etc.)
export const productConnections = pgTable("product_connections", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").references(() => coachingCompanies.id),
  product: text("product").notNull(), // "rehearse" | "selliq" | "content_orchestrator"
  apiKey: text("api_key").notNull().unique(),
  endpoint: text("endpoint"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// =====================
// Skill Framework Core Relations
// =====================

export const skillCatalogRelations = relations(skillCatalog, ({ one, many }) => ({
  company: one(coachingCompanies, { fields: [skillCatalog.companyId], references: [coachingCompanies.id] }),
  learnerProfiles: many(learnerSkillProfile),
  events: many(skillEvents),
  assessmentResponses: many(skillAssessmentInvitationResponses),
  roleRequirements: many(roleSkillRequirements),
  contentTags: many(contentSkillTags),
}));

export const learnerSkillProfileRelations = relations(learnerSkillProfile, ({ one }) => ({
  user: one(users, { fields: [learnerSkillProfile.userId], references: [users.id] }),
  skill: one(skillCatalog, { fields: [learnerSkillProfile.skillId], references: [skillCatalog.id] }),
  company: one(coachingCompanies, { fields: [learnerSkillProfile.companyId], references: [coachingCompanies.id] }),
}));

export const skillEventsRelations = relations(skillEvents, ({ one }) => ({
  user: one(users, { fields: [skillEvents.userId], references: [users.id] }),
  skill: one(skillCatalog, { fields: [skillEvents.skillId], references: [skillCatalog.id] }),
}));

export const skillRequestsRelations = relations(skillRequests, ({ one }) => ({
  user: one(users, { fields: [skillRequests.userId], references: [users.id] }),
}));

export const skillAssessmentInvitationsRelations = relations(skillAssessmentInvitations, ({ one, many }) => ({
  employee: one(users, { fields: [skillAssessmentInvitations.employeeId], references: [users.id] }),
  responses: many(skillAssessmentInvitationResponses),
}));

export const skillAssessmentInvitationResponsesRelations = relations(skillAssessmentInvitationResponses, ({ one }) => ({
  assessment: one(skillAssessmentInvitations, { fields: [skillAssessmentInvitationResponses.assessmentId], references: [skillAssessmentInvitations.id] }),
  skill: one(skillCatalog, { fields: [skillAssessmentInvitationResponses.skillId], references: [skillCatalog.id] }),
}));

export const roleSkillRequirementsRelations = relations(roleSkillRequirements, ({ one }) => ({
  skill: one(skillCatalog, { fields: [roleSkillRequirements.skillId], references: [skillCatalog.id] }),
  company: one(coachingCompanies, { fields: [roleSkillRequirements.companyId], references: [coachingCompanies.id] }),
}));

export const contentSkillTagsRelations = relations(contentSkillTags, ({ one }) => ({
  skill: one(skillCatalog, { fields: [contentSkillTags.skillId], references: [skillCatalog.id] }),
}));

export const productConnectionsRelations = relations(productConnections, ({ one }) => ({
  company: one(coachingCompanies, { fields: [productConnections.companyId], references: [coachingCompanies.id] }),
}));

// =====================
// Skill Framework Core Insert Schemas & Types
// =====================

export const insertSkillCatalogSchema = createInsertSchema(skillCatalog);
export const insertLearnerSkillProfileSchema = createInsertSchema(learnerSkillProfile);
export const insertSkillEventSchema = createInsertSchema(skillEvents);
export const insertSkillRequestSchema = createInsertSchema(skillRequests);
export const insertSkillAssessmentInvitationSchema = createInsertSchema(skillAssessmentInvitations);
export const insertSkillAssessmentInvitationResponseSchema = createInsertSchema(skillAssessmentInvitationResponses);
export const insertRoleSkillRequirementSchema = createInsertSchema(roleSkillRequirements);
export const insertContentSkillTagSchema = createInsertSchema(contentSkillTags);
export const insertProductConnectionSchema = createInsertSchema(productConnections);

export type SkillCatalogEntry = typeof skillCatalog.$inferSelect;
export type InsertSkillCatalogEntry = z.infer<typeof insertSkillCatalogSchema>;

export type LearnerSkillProfileEntry = typeof learnerSkillProfile.$inferSelect;
export type InsertLearnerSkillProfile = z.infer<typeof insertLearnerSkillProfileSchema>;

export type SkillEvent = typeof skillEvents.$inferSelect;
export type InsertSkillEvent = z.infer<typeof insertSkillEventSchema>;

export type SkillRequest = typeof skillRequests.$inferSelect;
export type InsertSkillRequest = z.infer<typeof insertSkillRequestSchema>;

export type SkillAssessmentInvitation = typeof skillAssessmentInvitations.$inferSelect;
export type InsertSkillAssessmentInvitation = z.infer<typeof insertSkillAssessmentInvitationSchema>;

export type SkillAssessmentInvitationResponse = typeof skillAssessmentInvitationResponses.$inferSelect;
export type InsertSkillAssessmentInvitationResponse = z.infer<typeof insertSkillAssessmentInvitationResponseSchema>;

export type RoleSkillRequirement = typeof roleSkillRequirements.$inferSelect;
export type InsertRoleSkillRequirement = z.infer<typeof insertRoleSkillRequirementSchema>;

export type ContentSkillTag = typeof contentSkillTags.$inferSelect;
export type InsertContentSkillTag = z.infer<typeof insertContentSkillTagSchema>;

export type ProductConnection = typeof productConnections.$inferSelect;
export type InsertProductConnection = z.infer<typeof insertProductConnectionSchema>;

//auto update updated_at column
// CREATE TRIGGER set_"table_name"_updated_at
// BEFORE UPDATE ON "table_name"
// FOR EACH ROW
// EXECUTE FUNCTION public.update_updated_at_column();
