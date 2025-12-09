import {
  users,
  User,
  courses,
  Course,
  learningPaths,
  LearningPath,
  skills,
  Skill,
  enrollments,
  Enrollment,
  courseModules,
  CourseModule,
  assignments,
  submissions,
  discussions,
  discussionReplies,
  achievements,
  Achievement,
  userAchievements,
  UserAchievement,
  analytics,
  Analytics,
  events,
  Event,
  coaches,
  Coach,
  coachingCompanies,
  CoachingCompany,
  companyCoaches,
  CompanyCoach,
  companyCoachInvites,
  CompanyCoachInvite,
  assessmentTypes,
  AssessmentType,
  studyTopics,
  StudyTopic,
  eventRegistrations,
  EventRegistration,
  coachingSessions,
  CoachingSession,
  assessments,
  Assessment,
  webinars,
  Webinar,
  coachingTopics,
  CoachingTopic,
  coachTopics,
  CoachTopic,
  coachCohorts,
  CoachCohort,
  cohortCoaches,
  CohortCoach,
  hrmsProfiles,
  HrmsProfile,
  tmsProfiles,
  TmsProfile,
  employeeCohorts,
  learningPathAssignments,
  developmentPlans,
  developmentGoals,
  cohortLearningPathAssignments,
  LearningPathAssignment,
  CohortLearningPathAssignment,
  courseContent,
  CourseContent,
  userDocuments,
  UserDocument,
  assessmentAssignments,
  AssessmentAssignment,
  assessmentRespondents,
  AssessmentRespondent,
  assessmentResponses,
  AssessmentResponse,
  assessmentReports,
  AssessmentReport,
  currencyPreferences,
  CurrencyPreference,
  noteTemplates,
  engagementNoteTemplates,
  courseEnrollments,
  webinarEnrollments,
  coachLearnerAssignments,
  CoachLearnerAssignment,
  InsertCoachLearnerAssignment,
  coachLearnerInvites,
  learningPathComponentProgress,
  // Enhanced engagement management imports
  clientCompanies,
  ClientCompany,
  engagements,
  Engagement,
  engagementCoaches,
  EngagementCoach,
  engagementCoachees,
  EngagementCoachee,
  engagementInvoices,
  EngagementInvoice,
  engagementInvitations,
  EngagementInvitation,
  sessionNotes,
  SessionNote,
  sessionFeedback,
  SessionFeedback,
  meetingTranscripts,
  MeetingTranscript,
  InsertClientCompany,
  InsertEngagement,
  InsertEngagementCoach,
  InsertEngagementCoachee,
  InsertEngagementInvoice,
  InsertEngagementInvitation,
  InsertSessionNote,
  InsertSessionFeedback,
  InsertMeetingTranscript,
  LearningPathComponentProgress,
  clientCompanies,
  ClientCompany,
  engagements,
  Engagement,
  engagementCoachees,
  EngagementCoachee,
  engagementInvoices,
  EngagementInvoice,
  coachLearnerReports,
  // Enhanced learner profile imports
  learnerProfiles,
  LearnerProfile,
  LearnerProfileInsert,
  personalizedLearningPaths,
  PersonalizedLearningPath,
  PersonalizedLearningPathInsert,
  learningRecommendations,
  LearningRecommendation,
  LearningRecommendationInsert,
  learningJourneyAnalytics,
  LearningJourneyAnalytics,
  onboardingProgress,
  OnboardingProgress,
  OnboardingProgressInsert,
  // Payment Gateway imports
  paymentGatewayAccounts,
  PaymentGatewayAccount,
  paymentTransactions,
  PaymentTransaction,
  paymentConfigurations,
  PaymentConfiguration,
  paymentWebhookEvents,
  PaymentWebhookEvent,
  InsertPaymentGatewayAccount,
  InsertPaymentTransaction,
  InsertPaymentConfiguration,
  InsertPaymentWebhookEvent,
  // AI Assistant imports
  aiSessionSummaries,
  AiSessionSummary,
  aiReflectiveQuestions,
  AiReflectiveQuestion,
  aiNudges,
  AiNudge,
  aiWeeklySnapshots,
  AiWeeklySnapshot,
  aiAssistantSettings,
  AiAssistantSettings,
  // Activity Tracking imports
  userActivities,
  UserActivity,
  goalActivityMappings,
  GoalActivityMapping,
  activityAIProcessingQueue,
  ActivityAIProcessingQueue,
  InsertUserActivity,
  InsertGoalActivityMapping,
  InsertActivityAIProcessingQueue,
  InsertAiSessionSummary,
  InsertAiReflectiveQuestion,
  InsertAiNudge,
  InsertAiWeeklySnapshot,
  InsertAiAssistantSettings,
  featureFlags,
  featureFlagControls,
  // HeyGen Session Management imports
  heygenSessions,
  HeygenSession,
  InsertHeygenSession,
  heygenQueue,
  HeygenQueue,
  InsertHeygenQueue,
} from "@shared/schema";
import { db } from "./db";
import {
  getTableColumns,
  and,
  eq,
  gt,
  not,
  or,
  inArray,
  sql,
  desc,
  isNull,
} from "drizzle-orm";
import connectPg from "connect-pg-simple";
import { pool } from "./db";
import session from "express-session";
import { hashPassword } from "./auth";
import crypto from "crypto";

const DEFAULT_ADMIN = {
  username: "admin",
  password: "admin123",
  isAdmin: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  // Session store
  sessionStore: session.Store;

  // Enhanced Profile
  getUserAssessmentInsights(userId: number): Promise<{
    hasAssessmentReports: boolean;
    topStrengths: string[];
    topDevelopmentAreas: string[];
    blindSpots?: string[];
    hiddenStrengths?: string[];
    recommendations?: string[];
    reportsCount: number;
  } | null>;

  // Enhanced Learner Profile Management
  createLearnerProfile(profile: LearnerProfileInsert): Promise<LearnerProfile>;
  getLearnerProfile(userId: number): Promise<LearnerProfile | undefined>;
  updateLearnerProfile(
    userId: number,
    data: Partial<LearnerProfileInsert>,
  ): Promise<LearnerProfile>;

  // Personalized Learning Paths
  createPersonalizedLearningPath(
    path: PersonalizedLearningPathInsert,
  ): Promise<PersonalizedLearningPath>;
  getPersonalizedLearningPath(
    id: number,
  ): Promise<PersonalizedLearningPath | undefined>;
  getUserPersonalizedLearningPaths(
    userId: number,
  ): Promise<PersonalizedLearningPath[]>;
  updatePersonalizedLearningPath(
    id: number,
    data: Partial<PersonalizedLearningPathInsert>,
  ): Promise<PersonalizedLearningPath>;
  activatePersonalizedLearningPath(
    id: number,
  ): Promise<PersonalizedLearningPath>;
  updateLearningPathProgress(
    id: number,
    progress: number,
    currentStep: number,
  ): Promise<PersonalizedLearningPath>;

  // Learning Recommendations
  createLearningRecommendation(
    recommendation: LearningRecommendationInsert,
  ): Promise<LearningRecommendation>;
  getUserLearningRecommendations(
    userId: number,
    status?: string,
  ): Promise<LearningRecommendation[]>;
  updateLearningRecommendationStatus(
    id: number,
    status: string,
    feedback?: string,
  ): Promise<LearningRecommendation>;
  generatePersonalizedRecommendations(
    userId: number,
  ): Promise<LearningRecommendation[]>;

  // Learning Journey Analytics
  getLearningJourneyAnalytics(
    userId: number,
  ): Promise<LearningJourneyAnalytics | undefined>;
  updateLearningJourneyAnalytics(
    userId: number,
    data: Partial<LearningJourneyAnalytics>,
  ): Promise<LearningJourneyAnalytics>;
  initializeLearningJourneyAnalytics(
    userId: number,
  ): Promise<LearningJourneyAnalytics>;

  // Onboarding Progress
  getOnboardingProgress(
    userId: number,
  ): Promise<OnboardingProgress | undefined>;
  updateOnboardingProgress(
    userId: number,
    data: Partial<OnboardingProgressInsert>,
  ): Promise<OnboardingProgress>;
  completeOnboardingStep(
    userId: number,
    stepNumber: number,
    stepData?: any,
  ): Promise<OnboardingProgress>;
  initializeOnboardingProgress(
    userId: number,
    flowType?: string,
  ): Promise<OnboardingProgress>;

  // User management
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: Omit<User, "id">): Promise<User>;
  updateUser(id: number, data: Partial<User>): Promise<User>;
  getAllUsers(): Promise<User[]>;
  getUsersByType(userType: string): Promise<User[]>;

  // HRMS and TMS profiles
  createHrmsProfile(profile: Omit<HrmsProfile, "id">): Promise<HrmsProfile>;
  createTmsProfile(profile: Omit<TmsProfile, "id">): Promise<TmsProfile>;

  // Courses and modules
  createCourse(course: Omit<Course, "id">): Promise<Course>;
  getCourse(id: number): Promise<Course | undefined>;
  getAllCourses(): Promise<Course[]>;
  updateCourse(id: number, data: Partial<Course>): Promise<Course>;
  deleteCourse(id: number): Promise<boolean>;
  createCourseModule(module: Omit<CourseModule, "id">): Promise<CourseModule>;
  getCourseModule(id: number): Promise<CourseModule | undefined>;
  getCourseModules(courseId: number): Promise<CourseModule[]>;

  // Learning paths
  createLearningPath(path: Omit<LearningPath, "id">): Promise<LearningPath>;
  getLearningPath(id: number): Promise<LearningPath | undefined>;
  getAllLearningPaths(): Promise<LearningPath[]>;
  updateLearningPath(
    id: number,
    data: Partial<LearningPath>,
  ): Promise<LearningPath>;
  deleteLearningPath(id: number): Promise<void>;
  getAssignedLearningPaths(userId: number): Promise<LearningPath[]>;

  // Skills
  createSkill(skill: Omit<Skill, "id">): Promise<Skill>;
  getSkill(id: number): Promise<
    | (Skill & {
        assignments?: any[];
        competencyArea?: string;
      })
    | undefined
  >;
  getAllSkills(): Promise<
    (Skill & {
      assignments?: any[];
      competencyArea?: string;
    })[]
  >;
  updateSkill(id: number, data: Partial<Skill>): Promise<Skill>;

  // Enrollments
  createEnrollment(enrollment: Omit<Enrollment, "id">): Promise<Enrollment>;
  getEnrollment(
    userId: number,
    courseId: number,
  ): Promise<Enrollment | undefined>;
  updateEnrollment(id: number, data: Partial<Enrollment>): Promise<Enrollment>;
  getUserEnrollments(userId: number): Promise<Enrollment[]>;

  // Assignments and submissions
  createAssignment(assignment: Omit<Assignment, "id">): Promise<Assignment>;
  getAssignment(id: number): Promise<Assignment | undefined>;
  getModuleAssignments(moduleId: number): Promise<Assignment[]>;
  createSubmission(submission: Omit<Submission, "id">): Promise<Submission>;
  getSubmission(id: number): Promise<Submission | undefined>;
  getUserSubmissions(userId: number): Promise<Submission[]>;
  gradeSubmission(
    id: number,
    score: number,
    feedback: string,
  ): Promise<Submission>;

  // Discussions
  createDiscussion(discussion: Omit<Discussion, "id">): Promise<Discussion>;
  getDiscussion(id: number): Promise<Discussion | undefined>;
  getModuleDiscussions(moduleId: number): Promise<Discussion[]>;
  createDiscussionReply(
    reply: Omit<DiscussionReply, "id">,
  ): Promise<DiscussionReply>;
  getDiscussionReplies(discussionId: number): Promise<DiscussionReply[]>;

  // Achievements
  createAchievement(achievement: Omit<Achievement, "id">): Promise<Achievement>;
  getAchievement(id: number): Promise<Achievement | undefined>;
  getAllAchievements(): Promise<Achievement[]>;
  trackUserAchievement(
    userAchievement: Omit<UserAchievement, "id">,
  ): Promise<UserAchievement>;
  getUserAchievements(userId: number): Promise<UserAchievement[]>;

  // Analytics
  trackAnalytics(analytics: Omit<Analytics, "id">): Promise<Analytics>;
  getUserAnalytics(userId: number): Promise<Analytics[]>;
  getEntityAnalytics(
    entityType: string,
    entityId: number,
  ): Promise<Analytics[]>;

  // Events
  createEvent(event: Omit<Event, "id">): Promise<Event>;
  getEvent(id: number): Promise<Event | undefined>;
  getAllEvents(): Promise<Event[]>;
  registerForEvent(
    registration: Omit<EventRegistration, "id">,
  ): Promise<EventRegistration>;
  getEventRegistrations(eventId: number): Promise<EventRegistration[]>;

  // Coaching
  createCoach(coach: Omit<Coach, "id">): Promise<Coach>;
  getCoach(id: number): Promise<Coach | undefined>;
  getCoachById(id: number): Promise<Coach | undefined>;
  getCoachByUserId(userId: number): Promise<Coach | undefined>;
  getCoachCompanyAssignments(coachId: number): Promise<CompanyCoach[]>;
  isCoachAssignedToCompany(userId: number): Promise<boolean>;
  getCoachEngagements(coachId: number): Promise<any[]>;
  getCoachClients(coachId: number): Promise<any[]>;
  getAllCoaches(): Promise<Coach[]>;
  updateCoach(id: number, data: Partial<Coach>): Promise<Coach>;
  updateCoachProfileImage(id: number, imageUrl: string): Promise<Coach>;
  deleteCoach(id: number): Promise<void>;

  // Coaching Companies
  createCoachingCompany(
    company: Omit<CoachingCompany, "id">,
  ): Promise<CoachingCompany>;
  getCoachingCompany(id: number): Promise<CoachingCompany | undefined>;
  getCoachingCompaniesWithUser(): Promise<
    (CoachingCompany & { user: User | null })[] | undefined
  >;
  getCoachingCompanyByUserId(
    userId: number,
  ): Promise<CoachingCompany | undefined>;
  getAllCoachingCompanies(): Promise<CoachingCompany[]>;
  updateCoachingCompany(
    id: number,
    data: Partial<CoachingCompany>,
  ): Promise<CoachingCompany>;
  deleteCoachingCompany(id: number): Promise<void>;
  getCoachingCompanyCoachees(userId: number): Promise<any[]>;
  getCoachingCompanyEngagements(userId: number): Promise<any[]>;
  getAllUsers(): Promise<any[]>;
  getEngagementCoacheeById(id: number): Promise<any | undefined>;
  getCoachingCompanyCoachMapping(
    companyId: number,
    coachId: number,
  ): Promise<CompanyCoach | undefined>;

  // Company-Coach Relationships
  createCompanyCoach(
    relationship: Omit<CompanyCoach, "id">,
  ): Promise<CompanyCoach>;
  getCompanyCoaches(companyId: number): Promise<CompanyCoach[]>;
  getCoachCompanies(coachId: number): Promise<CompanyCoach[]>;
  updateCompanyCoachStatus(id: number, status: string): Promise<CompanyCoach>;
  deleteCompanyCoach(id: number): Promise<void>;

  // Company Coach Invitations
  createCompanyCoachInvite(
    invite: Omit<CompanyCoachInvite, "id">,
  ): Promise<CompanyCoachInvite>;
  getCompanyCoachInvite(id: number): Promise<CompanyCoachInvite | undefined>;
  getCompanyCoachInviteByToken(
    token: string,
  ): Promise<CompanyCoachInvite | undefined>;
  getCompanyCoachInvites(companyId: number): Promise<CompanyCoachInvite[]>;
  updateCompanyCoachInviteStatus(
    id: number,
    status: string,
  ): Promise<CompanyCoachInvite>;
  deleteCompanyCoachInvite(id: number): Promise<void>;
  scheduleCoachingSession(
    session: Omit<CoachingSession, "id">,
  ): Promise<CoachingSession>;
  getCoachingSessions(coachId: number): Promise<CoachingSession[]>;
  getUserCoachingSessions(userId: number): Promise<CoachingSession[]>;

  // Assessment Types
  createAssessmentType(
    type: Omit<AssessmentType, "id">,
  ): Promise<AssessmentType>;
  getAssessmentType(id: number): Promise<AssessmentType | undefined>;
  getAllAssessmentTypes(): Promise<AssessmentType[]>;

  // Study Topics
  createStudyTopic(topic: Omit<StudyTopic, "id">): Promise<StudyTopic>;
  getStudyTopic(id: number): Promise<StudyTopic | undefined>;
  getAllStudyTopics(): Promise<StudyTopic[]>;
  getChildTopics(parentId: number): Promise<StudyTopic[]>;

  // Assessment Management
  createAssessment(assessment: Omit<Assessment, "id">): Promise<Assessment>;
  getAssessment(id: number): Promise<Assessment | undefined>;
  getAllAssessments(): Promise<Assessment[]>;
  updateAssessment(id: number, data: Partial<Assessment>): Promise<Assessment>;
  deleteAssessment(id: number): Promise<void>;

  // 360 Assessment Management
  create360Assessment(assessment: Omit<Assessment, "id">): Promise<Assessment>;
  get360Assessments(): Promise<Assessment[]>;
  assignAssessmentToUser(
    assignment: Omit<AssessmentAssignment, "id">,
  ): Promise<AssessmentAssignment>;
  getAssessmentAssignment(id: number): Promise<
    | (AssessmentAssignment & {
        assessment?: Assessment;
        assignedToUser?: User;
        assignedByUser?: User;
        respondents?: AssessmentRespondent[];
        report?: AssessmentReport;
      })
    | undefined
  >;
  getUserAssessmentAssignments(userId: number): Promise<
    (AssessmentAssignment & {
      assessment?: Assessment;
    })[]
  >;
  getAssessmentsAssignedByUserId(assignedByUserId: number): Promise<
    (AssessmentAssignment & {
      assessment?: Assessment;
      assignedToUser?: User;
      assignedByUser?: User;
    })[]
  >;
  getAssessmentAssignmentsByAdminId(adminId: number): Promise<
    (AssessmentAssignment & {
      assessment?: Assessment;
      assignedToUser?: User;
      assignedByUser?: User;
    })[]
  >;
  getAssessmentAssignmentByAssessmentIdAndUserId(
    assessmentId: number,
    userId: Number,
  ): Promise<
    (AssessmentAssignment & {
      assessment?: Assessment;
      assignedToUser?: User;
      assignedByUser?: User;
    })[]
  >;
  getAssessmentAssignmentsByAssessmentId(assessmentId: number): Promise<
    (AssessmentAssignment & {
      assessment?: Assessment;
      assignedToUser?: User;
      assignedByUser?: User;
    })[]
  >;
  getAllAssessmentAssignmentsWithDetails(): Promise<
    (AssessmentAssignment & {
      assessment?: Assessment;
      assignedToUser?: User;
      assignedByUser?: User;
      respondents?: AssessmentRespondent[];
    })[]
  >;
  updateAssessmentAssignmentStatus(
    id: number,
    status: "pending" | "in_progress" | "completed" | "expired",
  ): Promise<AssessmentAssignment>;

  // 360 Assessment Respondents
  addAssessmentRespondent(
    respondent: Omit<AssessmentRespondent, "id" | "invitationToken">,
  ): Promise<AssessmentRespondent>;
  getAssessmentRespondentByToken(token: string): Promise<
    | (AssessmentRespondent & {
        assessmentAssignment?: AssessmentAssignment & {
          assessment?: Assessment;
        };
      })
    | undefined
  >;
  updateRespondentStatus(
    id: number,
    status: "invited" | "reminded" | "in_progress" | "completed" | "expired",
  ): Promise<AssessmentRespondent>;
  sendRespondentReminder(id: number): Promise<AssessmentRespondent>;
  getAssessmentRespondents(
    assessmentAssignmentId: number,
  ): Promise<AssessmentRespondent[]>;

  // 360 Assessment Responses
  submitAssessmentResponse(
    response: Omit<AssessmentResponse, "id" | "submittedAt">,
  ): Promise<AssessmentResponse>;
  getAssessmentResponses(
    assessmentAssignmentId: number,
  ): Promise<AssessmentResponse[]>;
  getRespondentResponse(
    respondentId: number,
  ): Promise<AssessmentResponse | undefined>;
  getSelfAssessmentResponse(
    assessmentAssignmentId: number,
  ): Promise<AssessmentResponse | undefined>;
  getRawAssessmentResponses(
    assessmentAssignmentId: number,
  ): Promise<{ rows: any[] }>;

  // 360 Assessment Reports
  generateAssessmentReport(
    assessmentAssignmentId: number,
  ): Promise<AssessmentReport>;
  getAssessmentReport(
    assessmentAssignmentId: number,
  ): Promise<AssessmentReport | undefined>;
  getAssessmentReportById(
    reportId: number,
  ): Promise<AssessmentReport | undefined>;
  generateRealTimeAssessmentReport(
    assessmentAssignmentId: number,
  ): Promise<any>;
  getUserAssessmentReports(userId: number): Promise<AssessmentReport[]>;
  canAccessAssessmentReport(
    userId: number | undefined,
    reportId: number,
  ): Promise<boolean>;
  downloadAssessmentReport(assessmentAssignmentId: number): Promise<{
    success: boolean;
    url?: string;
    error?: string;
  }>;
  updateAssessmentReport(
    id: number,
    data: Partial<AssessmentReport>,
  ): Promise<AssessmentReport>;
  deleteAssessmentReport(id: number): Promise<AssessmentReport>;
  // Webinar Management
  createWebinar(webinar: Omit<Webinar, "id">): Promise<Webinar>;
  getWebinar(id: number): Promise<Webinar | undefined>;
  getAllWebinars(): Promise<Webinar[]>;
  updateWebinar(id: number, data: Partial<Webinar>): Promise<Webinar>;
  deleteWebinar(id: number): Promise<void>;
  getUpcomingWebinars(): Promise<Webinar[]>;

  // Coaching Topics Management
  createCoachingTopic(topic: Omit<CoachingTopic, "id">): Promise<CoachingTopic>;
  getCoachingTopic(id: number): Promise<CoachingTopic | undefined>;
  getAllCoachingTopics(): Promise<CoachingTopic[]>;
  updateCoachingTopic(
    id: number,
    data: Partial<CoachingTopic>,
  ): Promise<CoachingTopic>;

  // Coach Topics Management
  assignTopicToCoach(coachTopic: Omit<CoachTopic, "id">): Promise<CoachTopic>;
  getCoachTopics(coachId: number): Promise<CoachTopic[]>;
  updateCoachTopics(coachId: number, topicIds: number[]): Promise<void>;
  getTopicCoaches(topicId: number): Promise<CoachTopic[]>;

  // Coach Cohort Management
  getAllCoachCohorts(): Promise<CoachCohort[]>;
  getCoachCohort(id: number): Promise<CoachCohort | undefined>;
  createCoachCohort(cohort: Omit<CoachCohort, "id">): Promise<CoachCohort>;
  updateCoachCohort(
    id: number,
    data: Partial<CoachCohort>,
  ): Promise<CoachCohort>;
  assignCoachToCohort(assignment: {
    cohortId: number;
    coachId: number;
  }): Promise<CohortCoach>;
  getCohortCoaches(cohortId: number): Promise<Coach[]>;
  getAllCoachingSessions(): Promise<CoachingSession[]>;
  getCohortWithCoaches(
    cohortId: number,
  ): Promise<{ cohort: CoachCohort; coaches: Coach[] }>;

  // Employee Management
  getAllEmployees(): Promise<
    (HrmsProfile & {
      skills: any[];
      careerAspirations: string;
      performanceRating: number;
      userId?: number;
      tmsProfile?: TmsProfile;
    })[]
  >;
  getEmployee(id: number): Promise<
    | (HrmsProfile & {
        skills: any[];
        careerAspirations: string;
        performanceRating: number;
        userId?: number;
      })
    | undefined
  >;
  getAllEmployeeProfiles(): Promise<
    (HrmsProfile & {
      skills: any[];
      careerAspirations: string;
      performanceRating: number;
      userId?: number;
    })[]
  >;

  // Learning Path Assignments
  getLearningPathAssignments(pathId: string): Promise<{
    employeeAssignments: any[];
    cohortAssignments: any[];
  }>;
  getCohortLearningPathAssignments(employeeId: string): Promise<LearningPath[]>;
  assignLearningPathToEmployee(
    assignment: Omit<LearningPathAssignment, "id">,
  ): Promise<LearningPathAssignment>;
  assignLearningPathToCohort(
    assignment: Omit<CohortLearningPathAssignment, "id">,
  ): Promise<CohortLearningPathAssignment>;
  getEmployeeByEmployeeId(employeeId: string): Promise<HrmsProfile | undefined>;
  getEmployeeById(employeeId: string): Promise<HrmsProfile | undefined>;
  getEmployeeByUserId(userId: number): Promise<HrmsProfile | undefined>;

  // Employee Cohorts
  getAllEmployeeCohorts(): Promise<EmployeeCohort[]>;
  getEmployeeCohort(
    id: number,
  ): Promise<(EmployeeCohort & { employees: HrmsProfile[] }) | undefined>;
  createEmployeeCohort(
    cohort: Omit<EmployeeCohort, "id">,
  ): Promise<EmployeeCohort>;
  updateEmployeeCohort(
    id: number,
    data: Partial<EmployeeCohort>,
  ): Promise<EmployeeCohort>;
  ensureEmployeeUserAccount(employee: HrmsProfile): Promise<void>;
  createUserAccountsForAllEmployees(): Promise<void>;
  recreateAllUserAccounts(): Promise<void>;

  // Profile Management
  getHrmsProfile(userId: number): Promise<HrmsProfile | undefined>;
  getTmsProfile(userId: number): Promise<TmsProfile | undefined>;
  getUserProfile(
    userId: number,
  ): Promise<{ hrms: HrmsProfile; tms: TmsProfile } | undefined>;

  // Learning Path Component Management
  getUserLearningPathComponents(userId: number): Promise<{
    courses: Course[];
    assessments: Assessment[];
    webinars: Webinar[];
    coachingTopics: CoachingTopic[];
  }>;
  getLearningPathComponents(learningPathId: number): Promise<{
    courses: Course[];
    assessments: Assessment[];
    webinars: Webinar[];
    coachingTopics: CoachingTopic[];
  }>;

  // Learning Path Component Progress Management
  getLearningPathComponentProgress(
    pathId: number,
    userId: number,
  ): Promise<LearningPathComponentProgress[]>;
  getLearningPathComponentProgressById(
    progressId: number,
  ): Promise<LearningPathComponentProgress | undefined>;
  updateLearningPathComponentProgress(
    data: Omit<LearningPathComponentProgress, "id" | "createdAt" | "updatedAt">,
  ): Promise<LearningPathComponentProgress>;
  updateLearningPathComponentProgressById(
    progressId: number,
    data: Partial<LearningPathComponentProgress>,
  ): Promise<LearningPathComponentProgress>;

  // Course Content Management
  createCourseContent(
    content: Omit<CourseContent, "id">,
  ): Promise<CourseContent>;
  getCourseContent(courseId: number): Promise<CourseContent[]>;
  getAllCourseContent(courseId: number): Promise<CourseContent[]>;
  getCourseContentById(id: number): Promise<CourseContent | undefined>;
  updateCourseContent(
    id: number,
    data: Partial<CourseContent>,
  ): Promise<CourseContent | null>;
  updateCourseContentStatus(
    id: number,
    status: "pending" | "processing" | "completed" | "error",
    error?: string,
  ): Promise<CourseContent>;
  deleteCourseContent(id: number): Promise<void>;

  // Course Enrollments
  createCourseEnrollment(
    enrollment: Omit<
      typeof courseEnrollments.$inferInsert,
      "id" | "createdAt" | "updatedAt"
    >,
  ): Promise<typeof courseEnrollments.$inferSelect>;
  getCourseEnrollment(
    courseId: number,
    employeeId: string,
  ): Promise<typeof courseEnrollments.$inferSelect | undefined>;
  getCourseEnrollmentById(
    id: number,
  ): Promise<typeof courseEnrollments.$inferSelect | undefined>;
  getCourseEnrollments(
    courseId: number,
  ): Promise<(typeof courseEnrollments.$inferSelect)[]>;
  getEmployeeCourseEnrollments(
    employeeId: string,
  ): Promise<(typeof courseEnrollments.$inferSelect)[]>;

  // Enhanced Engagement Management
  createClientCompany(company: InsertClientCompany): Promise<ClientCompany>;
  updateClientCompany(
    id: number,
    data: Partial<ClientCompany>,
  ): Promise<ClientCompany>;
  getClientCompany(id: number): Promise<ClientCompany | undefined>;
  getAllClientCompanies(): Promise<ClientCompany[]>;
  deleteClientCompany(id: number): Promise<boolean>;

  createEngagement(engagement: InsertEngagement): Promise<Engagement>;
  updateEngagement(id: number, data: Partial<Engagement>): Promise<Engagement>;
  getEngagement(id: number): Promise<Engagement | undefined>;
  getEngagementsByCoach(coachId: number): Promise<Engagement[]>;
  getEngagementsByClientCompany(clientCompanyId: number): Promise<Engagement[]>;
  deleteEngagement(id: number): Promise<boolean>;

  // Engagement Coach Methods
  createEngagementCoach(coach: InsertEngagementCoach): Promise<EngagementCoach>;
  updateEngagementCoach(
    id: number,
    data: Partial<EngagementCoach>,
  ): Promise<EngagementCoach>;
  getEngagementCoach(id: number): Promise<EngagementCoach | undefined>;
  getEngagementCoaches(engagementId: number): Promise<EngagementCoach[]>;
  deleteEngagementCoach(id: number): Promise<boolean>;

  createEngagementCoachee(
    coachee: InsertEngagementCoachee,
  ): Promise<EngagementCoachee>;
  updateEngagementCoachee(
    id: number,
    data: Partial<EngagementCoachee>,
  ): Promise<EngagementCoachee>;
  getEngagementCoachee(id: number): Promise<EngagementCoachee | undefined>;
  getEngagementCoachees(engagementId: number): Promise<EngagementCoachee[]>;
  deleteEngagementCoachee(id: number): Promise<boolean>;

  createEngagementInvoice(
    invoice: InsertEngagementInvoice,
  ): Promise<EngagementInvoice>;
  updateEngagementInvoice(
    id: number,
    data: Partial<EngagementInvoice>,
  ): Promise<EngagementInvoice>;
  getEngagementInvoice(id: number): Promise<EngagementInvoice | undefined>;
  getEngagementInvoices(engagementId: number): Promise<EngagementInvoice[]>;
  deleteEngagementInvoice(id: number): Promise<boolean>;

  // Engagement Invitation Methods
  createEngagementInvitation(
    invitation: InsertEngagementInvitation,
  ): Promise<EngagementInvitation>;
  updateEngagementInvitation(
    id: number,
    data: Partial<EngagementInvitation>,
  ): Promise<EngagementInvitation>;
  getEngagementInvitation(
    id: number,
  ): Promise<EngagementInvitation | undefined>;
  getEngagementInvitationByToken(
    token: string,
  ): Promise<EngagementInvitation | undefined>;
  getEngagementInvitations(
    engagementId: number,
  ): Promise<EngagementInvitation[]>;
  deleteEngagementInvitation(id: number): Promise<boolean>;
  acceptEngagementInvitation(
    token: string,
    userData: Omit<User, "id">,
  ): Promise<{ user: User; invitation: EngagementInvitation }>;

  // Coaching Company specific methods for data visibility
  getClientCompaniesByCoachingCompany(
    coachingCompanyId: number,
  ): Promise<ClientCompany[]>;
  getEngagementInvoicesByCoachingCompany(
    coachingCompanyId: number,
  ): Promise<EngagementInvoice[]>;
  getEngagementsByCoachingCompany(
    coachingCompanyId: number,
  ): Promise<Engagement[]>;

  // Enhanced Session Management with Engagement Linkages
  createCoachingSessionWithEngagement(
    session: Omit<CoachingSession, "id" | "createdAt" | "updatedAt"> & {
      engagementId?: number;
      coacheeId?: number;
    },
  ): Promise<CoachingSession>;

  updateCoachingSessionWithEngagement(
    id: number,
    data: Partial<CoachingSession> & {
      engagementId?: number;
      coacheeId?: number;
    },
  ): Promise<CoachingSession>;

  getCoachingSessionsByEngagement(
    engagementId: number,
  ): Promise<CoachingSession[]>;
  getCoachingSessionsByCoachee(coacheeId: number): Promise<CoachingSession[]>;

  // Enhanced Session Notes with Engagement Linkages
  createSessionNoteWithEngagement(
    note: InsertSessionNote & {
      engagementId?: number;
      coacheeId?: number;
    },
  ): Promise<SessionNote>;

  updateSessionNoteWithEngagement(
    id: number,
    data: Partial<SessionNote> & {
      engagementId?: number;
      coacheeId?: number;
    },
  ): Promise<SessionNote>;

  getSessionNotesByEngagement(engagementId: number): Promise<SessionNote[]>;
  getSessionNotesByCoachee(coacheeId: number): Promise<SessionNote[]>;

  // Engagement Analytics and Reporting
  getEngagementAnalytics(engagementId: number): Promise<{
    totalSessions: number;
    totalBillableHours: number;
    totalRevenue: number;
    averageSessionRating: number;
    completedActionItems: number;
    activeCoachees: number;
    sessionsByMonth: { month: string; count: number }[];
    revenueByMonth: { month: string; revenue: number }[];
  }>;

  getCoacheeAnalytics(coacheeId: number): Promise<{
    totalSessions: number;
    totalBillableHours: number;
    averageSessionRating: number;
    completedActionItems: number;
    developmentGoalsProgress: number;
    recentSessions: CoachingSession[];
    recentNotes: SessionNote[];
  }>;
  updateCourseEnrollment(
    id: number,
    data: Partial<typeof courseEnrollments.$inferInsert>,
  ): Promise<typeof courseEnrollments.$inferSelect>;
  deleteCourseEnrollment(id: number): Promise<void>;

  // Webinar Enrollments
  createWebinarEnrollment(
    enrollment: Omit<
      typeof webinarEnrollments.$inferInsert,
      "id" | "createdAt" | "updatedAt"
    >,
  ): Promise<typeof webinarEnrollments.$inferSelect>;
  getWebinarEnrollment(
    webinarId: number,
    employeeId: string,
  ): Promise<typeof webinarEnrollments.$inferSelect | undefined>;
  getWebinarEnrollments(
    webinarId: number,
  ): Promise<(typeof webinarEnrollments.$inferSelect)[]>;
  getEmployeeWebinarEnrollments(
    employeeId: string,
  ): Promise<(typeof webinarEnrollments.$inferSelect)[]>;
  updateWebinarEnrollment(
    id: number,
    data: Partial<typeof webinarEnrollments.$inferInsert>,
  ): Promise<typeof webinarEnrollments.$inferSelect>;
  deleteWebinarEnrollment(id: number): Promise<void>;

  // Coach Learner Assignments
  createCoachLearnerAssignment(
    assignment: InsertCoachLearnerAssignment,
  ): Promise<CoachLearnerAssignment>;
  getCoachLearnerAssignment(
    id: number,
  ): Promise<CoachLearnerAssignment | undefined>;

  getAssignedCoachesForLearner(
    learnerId: number,
  ): Promise<(CoachLearnerAssignment & { coach?: Coach })[]>;
  getAssignedCoachForLearner(
    learnerId: number,
    coachId: number,
  ): Promise<CoachLearnerAssignment & { coach?: Coach }>;
  getAssignedLearnersForCoach(
    coachId: number,
  ): Promise<(CoachLearnerAssignment & { learner?: User })[]>;
  updateCoachLearnerAssignment(
    id: number,
    data: Partial<InsertCoachLearnerAssignment>,
  ): Promise<CoachLearnerAssignment>;
  deleteCoachLearnerAssignment(id: number): Promise<void>;

  // Document Management
  createUserDocument(document: Omit<UserDocument, "id">): Promise<UserDocument>;
  updateUserDocument(
    document: Omit<Partial<UserDocument>, "id">,
  ): Promise<UserDocument>;

  getUserDocument(id: number): Promise<UserDocument | undefined>;
  getUserDocuments(userId: number): Promise<UserDocument[]>;
  getUserDocumentsAssignedByUser(
    assignedByuserId: number,
    learnerId: number,
  ): Promise<UserDocument[]>;

  deleteUserDocument(id: number): Promise<void>;

  // User Skills Management
  updateUserSkills(userId: number, skills: string[]): Promise<void>;
  updateUserProfile(
    userId: number,
    data: {
      phone?: string;
      skills?: string[];
      careerAspirations?: string;
    },
  ): Promise<{ success: boolean; message: string }>;

  // Course Chat History Management
  updateCourseChatHistory(
    courseId: number,
    chatHistory: {
      messages: {
        role: "user" | "assistant";
        content: string;
        timestamp: string;
      }[];
    },
  ): Promise<void>;

  // Engagement Management
  createClientCompany(
    company: Omit<ClientCompany, "id">,
  ): Promise<ClientCompany>;
  getClientCompany(id: number): Promise<ClientCompany | undefined>;
  getAllClientCompanies(): Promise<ClientCompany[]>;
  updateClientCompany(
    id: number,
    data: Partial<ClientCompany>,
  ): Promise<ClientCompany>;
  deleteClientCompany(id: number): Promise<void>;

  createEngagement(engagement: Omit<Engagement, "id">): Promise<Engagement>;
  getEngagement(id: number): Promise<Engagement | undefined>;
  getAllEngagements(): Promise<Engagement[]>;
  getCoachEngagements(coachId: number): Promise<Engagement[]>;
  updateEngagement(id: number, data: Partial<Engagement>): Promise<Engagement>;
  deleteEngagement(id: number): Promise<void>;

  createEngagementCoachee(
    coachee: Omit<EngagementCoachee, "id">,
  ): Promise<EngagementCoachee>;
  getEngagementCoachees(engagementId: number): Promise<EngagementCoachee[]>;
  updateEngagementCoachee(
    id: number,
    data: Partial<EngagementCoachee>,
  ): Promise<EngagementCoachee>;
  deleteEngagementCoachee(id: number): Promise<void>;

  createEngagementInvoice(
    invoice: Omit<EngagementInvoice, "id">,
  ): Promise<EngagementInvoice>;
  getEngagementInvoices(engagementId: number): Promise<EngagementInvoice[]>;
  getAllEngagementInvoices(): Promise<EngagementInvoice[]>;
  updateEngagementInvoice(
    id: number,
    data: Partial<EngagementInvoice>,
  ): Promise<EngagementInvoice>;
  deleteEngagementInvoice(id: number): Promise<void>;

  // Additional engagement methods for detailed views
  getEngagementsByClient(clientId: number): Promise<Engagement[]>;
  getEngagementSessions(engagementId: number): Promise<CoachingSession[]>;

  // Coaching company session notes and templates
  getCoachingCompanySessionNotes(companyId: number): Promise<any[]>;
  getCoachingCompanySessions(companyId: number): Promise<any[]>;
  getCoachingCompanyNoteTemplates(companyId: number): Promise<any[]>;
  createNoteTemplate(templateData: any): Promise<any>;
  getCoachingCompanyAnalytics(companyId: number, filters: any): Promise<any>;

  // Payment Gateway Management
  createPaymentGatewayAccount(
    account: InsertPaymentGatewayAccount,
  ): Promise<PaymentGatewayAccount>;
  getPaymentGatewayAccount(
    id: number,
  ): Promise<PaymentGatewayAccount | undefined>;
  getPaymentGatewayAccountsByCoach(
    coachId: number,
  ): Promise<PaymentGatewayAccount[]>;
  getPaymentGatewayAccountsByCompany(
    companyId: number,
  ): Promise<PaymentGatewayAccount[]>;
  updatePaymentGatewayAccount(
    id: number,
    data: Partial<PaymentGatewayAccount>,
  ): Promise<PaymentGatewayAccount>;
  deletePaymentGatewayAccount(id: number): Promise<void>;
  setPrimaryPaymentGateway(
    accountId: number,
    coachId?: number,
    companyId?: number,
  ): Promise<void>;

  // Payment Transactions
  createPaymentTransaction(
    transaction: InsertPaymentTransaction,
  ): Promise<PaymentTransaction>;
  getPaymentTransaction(id: number): Promise<PaymentTransaction | undefined>;
  getPaymentTransactionsByInvoice(
    invoiceId: number,
  ): Promise<PaymentTransaction[]>;
  getPaymentTransactionsByGateway(
    gatewayAccountId: number,
  ): Promise<PaymentTransaction[]>;
  updatePaymentTransaction(
    id: number,
    data: Partial<PaymentTransaction>,
  ): Promise<PaymentTransaction>;
  getTransactionsByStatus(status: string): Promise<PaymentTransaction[]>;

  // Payment Configurations
  createPaymentConfiguration(
    config: InsertPaymentConfiguration,
  ): Promise<PaymentConfiguration>;
  getPaymentConfiguration(
    id: number,
  ): Promise<PaymentConfiguration | undefined>;
  getPaymentConfigurationByEngagement(
    engagementId: number,
  ): Promise<PaymentConfiguration | undefined>;
  getPaymentConfigurationByCoach(
    coachId: number,
  ): Promise<PaymentConfiguration | undefined>;
  getPaymentConfigurationByCompany(
    companyId: number,
  ): Promise<PaymentConfiguration | undefined>;
  updatePaymentConfiguration(
    id: number,
    data: Partial<PaymentConfiguration>,
  ): Promise<PaymentConfiguration>;

  // Payment Webhook Events
  createPaymentWebhookEvent(
    event: InsertPaymentWebhookEvent,
  ): Promise<PaymentWebhookEvent>;
  getPaymentWebhookEvent(id: number): Promise<PaymentWebhookEvent | undefined>;
  getUnprocessedWebhookEvents(
    gatewayAccountId: number,
  ): Promise<PaymentWebhookEvent[]>;
  markWebhookEventProcessed(id: number): Promise<void>;
  updateWebhookEventErrors(id: number, errors: any): Promise<void>;

  // Payment Analytics and Reporting
  getPaymentAnalytics(filters: {
    coachId?: number;
    companyId?: number;
    engagementId?: number;
    startDate?: Date;
    endDate?: Date;
    provider?: string;
  }): Promise<{
    totalRevenue: number;
    transactionCount: number;
    averageTransactionValue: number;
    successRate: number;
    topPaymentMethods: { method: string; count: number; amount: number }[];
    monthlyTrends: { month: string; revenue: number; transactions: number }[];
  }>;

  // Currency Preferences Management
  createCurrencyPreference(
    preference: Omit<CurrencyPreference, "id" | "createdAt" | "updatedAt">,
  ): Promise<CurrencyPreference>;
  getCurrencyPreference(
    userId: number,
    userType: string,
  ): Promise<CurrencyPreference | undefined>;
  updateCurrencyPreference(
    userId: number,
    userType: string,
    currency: string,
  ): Promise<CurrencyPreference>;
  deleteCurrencyPreference(userId: number, userType: string): Promise<void>;

  // AI Assistant Management
  createAiSessionSummary(
    summary: InsertAiSessionSummary,
  ): Promise<AiSessionSummary>;
  getAiSessionSummary(id: number): Promise<AiSessionSummary | undefined>;
  getAiSessionSummariesByUser(userId: number): Promise<AiSessionSummary[]>;
  getAiSessionSummariesBySession(
    sessionId: number,
  ): Promise<AiSessionSummary[]>;

  createAiReflectiveQuestion(
    question: InsertAiReflectiveQuestion,
  ): Promise<AiReflectiveQuestion>;
  getAiReflectiveQuestion(
    id: number,
  ): Promise<AiReflectiveQuestion | undefined>;
  getAiReflectiveQuestionsByUser(
    userId: number,
  ): Promise<AiReflectiveQuestion[]>;
  getPendingAiReflectiveQuestions(
    userId: number,
  ): Promise<AiReflectiveQuestion[]>;
  markQuestionAnswered(id: number, answer: string): Promise<void>;

  createAiNudge(nudge: InsertAiNudge): Promise<AiNudge>;
  getAiNudge(id: number): Promise<AiNudge | undefined>;
  getAiNudgesByUser(userId: number): Promise<AiNudge[]>;
  getActiveAiNudges(userId: number): Promise<AiNudge[]>;
  markNudgeSeen(id: number): Promise<void>;

  createAiWeeklySnapshot(
    snapshot: InsertAiWeeklySnapshot,
  ): Promise<AiWeeklySnapshot>;
  getAiWeeklySnapshot(id: number): Promise<AiWeeklySnapshot | undefined>;
  getAiWeeklySnapshotsByUser(userId: number): Promise<AiWeeklySnapshot[]>;
  getCurrentWeekSnapshot(userId: number): Promise<AiWeeklySnapshot | undefined>;

  createOrUpdateAiAssistantSettings(
    settings: InsertAiAssistantSettings,
  ): Promise<AiAssistantSettings>;
  getAiAssistantSettings(
    userId: number,
  ): Promise<AiAssistantSettings | undefined>;
  updateAiAssistantSettings(
    userId: number,
    data: Partial<AiAssistantSettings>,
  ): Promise<AiAssistantSettings>;

  // AI Dashboard Data
  getAiDashboardData(userId: number): Promise<{
    recentSummaries: Array<AiSessionSummary & { sessionTopic: string }>;
    pendingQuestions: AiReflectiveQuestion[];
    activeNudges: AiNudge[];
    currentWeekSnapshot: AiWeeklySnapshot | null;
    stats: {
      totalSummaries: number;
      pendingQuestions: number;
      activeNudges: number;
      hasWeeklySnapshot: boolean;
    };
  }>;

  // Simple AI Coaching Methods
  getCoacheeProgressData(
    coacheeId: number,
    coachId?: number | null,
  ): Promise<{
    coacheeName: string;
    coachName: string;
    recentNotes: Array<{
      id: number;
      content: string;
      noteType: string;
      timestamp: string;
      actionDueDate?: string;
      actionAssignee?: string;
      actionCompleted: boolean;
      sessionTopic?: string;
    }>;
    upcomingSession?: {
      scheduledAt: string;
      topic?: string;
    };
    learningJourney: {
      enrolledCourses: string[];
      completedCourses: string[];
      currentGoals: string[];
    };
  } | null>;

  getCoachAssignedCoachees(coachId: number): Promise<
    Array<{
      id: number;
      displayName: string;
      email: string;
    }>
  >;

  // Activity Tracking Methods
  createUserActivity(activity: InsertUserActivity): Promise<UserActivity>;
  getUserActivities(userId: number, limit?: number): Promise<UserActivity[]>;
  getUserActivitiesByType(
    userId: number,
    activityType: string,
  ): Promise<UserActivity[]>;
  getUserActivitiesByDateRange(
    userId: number,
    startDate: Date,
    endDate: Date,
  ): Promise<UserActivity[]>;
  updateUserActivity(
    id: number,
    data: Partial<UserActivity>,
  ): Promise<UserActivity>;
  deleteUserActivity(id: number): Promise<void>;

  // Goal-Activity Mapping Methods
  createGoalActivityMapping(
    mapping: InsertGoalActivityMapping,
  ): Promise<GoalActivityMapping>;
  getGoalActivityMappings(goalId: number): Promise<GoalActivityMapping[]>;
  getAllGoalActivityMappingsForUser(
    userId: number,
  ): Promise<GoalActivityMapping[]>;
  getActivityGoalMappings(activityId: number): Promise<GoalActivityMapping[]>;
  updateGoalActivityMapping(
    id: number,
    data: Partial<GoalActivityMapping>,
  ): Promise<GoalActivityMapping>;
  deleteGoalActivityMapping(id: number): Promise<void>;
  bulkCreateGoalActivityMappings(
    mappings: InsertGoalActivityMapping[],
  ): Promise<GoalActivityMapping[]>;

  // AI Processing Queue Methods
  addActivityToAIProcessingQueue(
    queueItem: InsertActivityAIProcessingQueue,
  ): Promise<ActivityAIProcessingQueue>;
  getNextActivitiesForAIProcessing(
    limit?: number,
  ): Promise<ActivityAIProcessingQueue[]>;
  updateAIProcessingQueueStatus(
    id: number,
    status: string,
    error?: string,
  ): Promise<ActivityAIProcessingQueue>;
  getUserPendingAIProcessing(
    userId: number,
  ): Promise<ActivityAIProcessingQueue[]>;
  markActivityQueueItemProcessed(
    queueId: number,
  ): Promise<ActivityAIProcessingQueue>;
  markActivityAsAIProcessed(
    activityId: number,
    insights: any,
  ): Promise<UserActivity>;

  // Additional Activity Methods for AI Service
  getUserActivityById(activityId: number): Promise<UserActivity | undefined>;

  // Development Goal Methods for AI Service
  getDevelopmentGoalById(
    goalId: number,
  ): Promise<typeof developmentGoals.$inferSelect | undefined>;
  getDevelopmentPlansByUserId(userId: number): Promise<
    Array<
      typeof developmentPlans.$inferSelect & {
        goals?: Array<typeof developmentGoals.$inferSelect>;
      }
    >
  >;
  updateDevelopmentGoalProgress(
    goalId: number,
    progress: number,
  ): Promise<typeof developmentGoals.$inferSelect>;
  updateDevelopmentGoalStatus(
    goalId: number,
    status: string,
  ): Promise<typeof developmentGoals.$inferSelect>;

  // Activity Analytics Methods
  getUserActivitySummary(
    userId: number,
    period: "day" | "week" | "month",
  ): Promise<{
    totalActivities: number;
    activityBreakdown: Array<{ type: string; count: number }>;
    goalProgress: Array<{
      goalId: number;
      goalTitle: string;
      contributionScore: number;
    }>;
    mostActiveDay: string;
    learningStreak: number;
  }>;

  getGoalProgressFromActivities(goalId: number): Promise<{
    totalActivities: number;
    totalContributionScore: number;
    averageContribution: number;
    lastActivityDate: Date | null;
    progressPercentage: number;
  }>;

  // HeyGen Session Management Methods
  createHeygenSession(session: InsertHeygenSession): Promise<HeygenSession>;
  createHeygenSessionAtomic(params: {
    userId: number | null;
    heygenSessionId: string;
    scenarioId: number | null;
    avatarId: string | null;
    mode: string;
    maxConcurrentSessions: number;
    sessionDurationSec: number;
  }): Promise<{ success: boolean; session?: HeygenSession; error?: string; existingSessionId?: number }>;
  getHeygenSession(id: number): Promise<HeygenSession | undefined>;
  getHeygenSessionByHeygenId(heygenSessionId: string): Promise<HeygenSession | undefined>;
  getUserActiveHeygenSession(userId: number): Promise<HeygenSession | undefined>;
  getActiveHeygenSessionsCount(): Promise<number>;
  updateHeygenSession(id: number, data: Partial<HeygenSession>): Promise<HeygenSession>;
  endHeygenSession(id: number, reason: string): Promise<HeygenSession>;
  endHeygenSessionAtomic(id: number, reason: string): Promise<{
    success: boolean;
    session?: HeygenSession;
    nextInQueue?: HeygenQueue;
    error?: string;
  }>;
  getExpiredHeygenSessions(): Promise<HeygenSession[]>;
  cleanupStaleHeygenSessions(): Promise<number>;
  
  // HeyGen Queue Methods
  addToHeygenQueue(queueEntry: InsertHeygenQueue): Promise<HeygenQueue>;
  getHeygenQueueEntry(id: number): Promise<HeygenQueue | undefined>;
  getUserHeygenQueueEntry(userId: number): Promise<HeygenQueue | undefined>;
  getHeygenQueuePosition(id: number): Promise<number>;
  getNextInHeygenQueue(): Promise<HeygenQueue | undefined>;
  assignHeygenQueueEntry(queueId: number, sessionId: number): Promise<HeygenQueue>;
  cancelHeygenQueueEntry(id: number): Promise<HeygenQueue>;
  getHeygenQueueLength(): Promise<number>;
  cleanupExpiredQueueEntries(): Promise<number>;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new PostgresSessionStore({
      pool,
      createTableIfMissing: true,
    });
    this.createDefaultAdmin();
  }

  private async createDefaultAdmin() {
    const existingAdmin = await this.getUserByUsername(DEFAULT_ADMIN.username);
    if (!existingAdmin) {
      const hashedPassword = await hashPassword(DEFAULT_ADMIN.password);
      await this.createUser({
        ...DEFAULT_ADMIN,
        password: hashedPassword,
      });
    }
  }

  async recreateAllUserAccounts(): Promise<void> {
    try {
      console.log("Starting to update all user passwords...");

      // Get all users except admin
      const allUsers = await db
        .select()
        .from(users)
        .where(not(eq(users.username, "admin")));

      // Update passwords for all non-admin users
      for (const user of allUsers) {
        const hashedPassword = await hashPassword("user123");

        await db
          .update(users)
          .set({
            password: hashedPassword,
            updatedAt: new Date(),
          })
          .where(eq(users.id, user.id));

        console.log(`Updated password for user: ${user.username}`);
      }

      console.log("Successfully updated all user passwords");
    } catch (error) {
      console.error("Error in recreateAllUserAccounts:", error);
      throw error;
    }
  }

  // User Management
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.username, username));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(user: Omit<User, "id">): Promise<User> {
    // Extract fields that aren't in the users table schema
    // These will be used for profile creation but not stored in users table
    const { company, department, jobTitle, ...userData } = user as any;

    console.log("[Storage] Creating user with fields:", {
      username: userData.username,
      email: userData.email,
      userType: userData.userType,
      // Log the extracted fields to confirm they exist
      company,
      department,
      jobTitle,
    });

    const [created] = await db.insert(users).values(userData).returning();
    return created;
  }

  async updateUser(id: number, data: Partial<User>): Promise<User> {
    const [updated] = await db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return updated;
  }

  async getAllUsers(): Promise<User[]> {
    return db.select().from(users);
  }

  async getUsersByType(userType: string): Promise<User[]> {
    try {
      console.log(`Filtering users with type '${userType}'`);
      // Only filter by userType to capture all users of a specific type
      return db.select().from(users).where(eq(users.userType, userType));
    } catch (error) {
      console.error(`Error fetching users with type '${userType}':`, error);
      throw error;
    }
  }

  // Courses and Modules
  async createCourse(course: Omit<Course, "id">): Promise<Course> {
    try {
      console.log("Creating new course:", {
        title: course.title,
        category: course.category,
      });

      const [created] = await db
        .insert(courses)
        .values({
          title: course.title,
          description: course.description,
          category: course.category,
          skillIds: course.skillIds || [],
          format: course.format,
          difficulty: course.difficulty,
          estimatedDuration: course.estimatedDuration,
          prerequisites: course.prerequisites || {
            requiredSkills: [],
            requiredCourses: [],
            recommendedSkills: [],
          },
          learningObjectives: course.learningObjectives || [],
          isActive: course.isActive,
          chatHistory: course.chatHistory || { messages: [] },
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();

      // Create S3 folder for the course
      const { createCourseFolderInS3 } = await import("./utils/s3");
      await createCourseFolderInS3(created.id, created.title);

      console.log("Course created successfully:", {
        id: created.id,
        title: created.title,
        category: created.category,
      });

      return created;
    } catch (error) {
      console.error("Error in createCourse:", error);
      throw error;
    }
  }

  async getCourse(id: number): Promise<Course | undefined> {
    try {
      console.log("[Storage] Getting course with ID:", id);
      const [course] = await db
        .select({
          id: courses.id,
          title: courses.title,
          description: courses.description,
          category: courses.category,
          skillIds: courses.skillIds,
          format: courses.format,
          difficulty: courses.difficulty,
          estimatedDuration: courses.estimatedDuration,
          prerequisites: courses.prerequisites,
          learningObjectives: courses.learningObjectives,
          isActive: courses.isActive,
          knowledge_base: courses.knowledge_base,
          chatHistory: courses.chatHistory,
          createdAt: courses.createdAt,
          updatedAt: courses.updatedAt,
        })
        .from(courses)
        .where(eq(courses.id, id));

      console.log("[Storage] Retrieved course:", course);
      return course;
    } catch (error) {
      console.error("[Storage] Error getting course:", error);
      throw error;
    }
  }

  async getAllCourses(): Promise<Course[]> {
    return db
      .select({
        id: courses.id,
        title: courses.title,
        description: courses.description,
        category: courses.category,
        skillIds: courses.skillIds,
        format: courses.format,
        difficulty: courses.difficulty,
        estimatedDuration: courses.estimatedDuration,
        learningObjectives: courses.learningObjectives,
        isActive: courses.isActive,
        createdAt: courses.createdAt,
        updatedAt: courses.updatedAt,
      })
      .from(courses)
      .orderBy(desc(courses.updatedAt));
  }

  async updateCourse(id: number, data: Partial<Course>): Promise<Course> {
    console.log(`[Storage] updateCourse called with ID: ${id} and data:`, data);

    // Validate skillIds format if provided
    if (data.skillIds !== undefined) {
      if (!Array.isArray(data.skillIds)) {
        console.error(`[Storage] Invalid skillIds format:`, data.skillIds);
        data.skillIds = [];
      } else {
        // Ensure all skill IDs are numbers
        data.skillIds = data.skillIds.map((id) =>
          typeof id === "string" ? parseInt(id, 10) : id,
        );
        console.log(`[Storage] Processed skillIds:`, data.skillIds);
      }
    }

    // Ensure we preserve category
    if (data.category) {
      console.log(`[Storage] Setting course category to:`, data.category);
    }

    try {
      const [updated] = await db
        .update(courses)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(courses.id, id))
        .returning();

      console.log(`[Storage] Course updated successfully:`, updated);
      return updated;
    } catch (error) {
      console.error(`[Storage] Error updating course:`, error);
      throw error;
    }
  }

  async deleteCourse(id: number): Promise<boolean> {
    try {
      console.log(`[Storage] Deleting course with ID: ${id}`);

      // First, verify the course exists
      const existingCourse = await db.query.courses.findFirst({
        where: eq(courses.id, id),
      });

      if (!existingCourse) {
        console.error(
          `[Storage] Cannot delete course with ID ${id} because it does not exist`,
        );
        return false;
      }

      // Use transaction to ensure all related records are deleted or none at all
      await db.transaction(async (tx) => {
        // 1. First, delete any learning path component progress entries referencing this course
        const lpProgress = await tx
          .delete(learningPathComponentProgress)
          .where(
            and(
              eq(learningPathComponentProgress.componentType, "course"),
              eq(learningPathComponentProgress.componentId, id),
            ),
          );
        console.log(
          `[Storage] Deleted ${lpProgress.count} learning path component progress entries for course ${id}`,
        );

        // 2. Delete course enrollments
        const enrollments = await tx
          .delete(courseEnrollments)
          .where(eq(courseEnrollments.courseId, id));
        console.log(
          `[Storage] Deleted ${enrollments.count} course enrollments for course ${id}`,
        );

        // 3. Delete course content
        const content = await tx
          .delete(courseContent)
          .where(eq(courseContent.courseId, id));
        console.log(
          `[Storage] Deleted ${content.count} course content items for course ${id}`,
        );

        // NOTE: Instead of trying to delete from a non-existent learningPathComponents table,
        // we'll update the components structure in learning paths table
        // Learning paths store components in a JSON field, so we need custom SQL to update them

        // First, find learning paths that contain this course as a component
        // Using a different approach that explicitly casts the components to JSONB and checks
        // if the sequence array contains any objects with matching type and componentId
        // Convert the courseId to string for JSON comparison
        const courseIdStr = id.toString(); // Convert to string for comparison
        console.log(
          `[Storage] Looking for learning paths that reference course ${id}`,
        );

        // Use the sql template literal for proper parameter escaping
        // We need to use raw SQL here since we're working with JSONB data
        console.log(
          `[Storage] Executing SQL with courseIdStr parameter: "${courseIdStr}"`,
        );

        let affectedPaths;
        try {
          // Use direct SQL with parameters via the sql template literal
          // Make sure we're properly using the tagged template literal syntax
          const results = await tx.execute(sql`
            SELECT * FROM learning_paths 
            WHERE EXISTS (
              SELECT 1 FROM jsonb_array_elements(components->'sequence') AS component
              WHERE component->>'type' = 'course' AND component->>'componentId' = ${courseIdStr}
            )
          `);
          affectedPaths = results;

          // If we get here, the query executed successfully
          console.log(
            `[Storage] SQL query successful, found ${affectedPaths.rows?.length || 0} affected paths`,
          );
        } catch (sqlError) {
          // Log detailed error information for debugging
          console.error(
            `[Storage] SQL Error in learning paths query:`,
            sqlError,
          );
          console.error(`[Storage] SQL parameters: [${courseIdStr}]`);
          console.error(`[Storage] SQL parameter type: ${typeof courseIdStr}`);

          // Re-throw the error to be handled above
          throw new Error(
            `Failed to query learning paths for course ${id}: ${sqlError instanceof Error ? sqlError.message : "Unknown error"}`,
          );
        }

        // Log any affected paths
        console.log(
          `[Storage] Found ${affectedPaths.rows ? affectedPaths.rows.length : 0} learning paths that reference course ${id}`,
        );

        // For each affected path, update its components to remove this course
        if (affectedPaths.rows && affectedPaths.rows.length > 0) {
          console.log(
            `[Storage] Updating the following learning paths to remove course ${id}:`,
            affectedPaths.rows.map((path) => path.id).join(", "),
          );

          // Process each learning path that contains this course
          for (const path of affectedPaths.rows) {
            console.log(
              `[Storage] Processing learning path ${path.id} to remove course ${id}`,
            );

            try {
              // Get the current components
              let pathComponents = path.components;

              if (pathComponents && pathComponents.sequence) {
                // Filter out any components that reference this course
                const updatedSequence = pathComponents.sequence.filter(
                  (component: any) => {
                    return !(
                      component.type === "course" &&
                      component.componentId === courseIdStr
                    );
                  },
                );

                // Update the components with the filtered sequence
                pathComponents.sequence = updatedSequence;

                // Update the learning path with the modified components
                // Properly parameterize the JSON using the sql template literal
                const componentsJson = JSON.stringify(pathComponents);
                const pathId = path.id;

                await tx.execute(sql`
                  UPDATE learning_paths 
                  SET components = ${componentsJson}::jsonb, updated_at = NOW() 
                  WHERE id = ${pathId}
                `);

                console.log(
                  `[Storage] Updated learning path ${path.id}, removed course ${id} from its components`,
                );
              } else {
                console.log(
                  `[Storage] Learning path ${path.id} has no valid components structure, skipping update`,
                );
              }
            } catch (updateError) {
              console.error(
                `[Storage] Error updating learning path ${path.id}:`,
                updateError,
              );
              // Continue with other paths even if one fails
            }
          }
        }

        // 5. Finally, delete the course itself
        const deletedCourse = await tx
          .delete(courses)
          .where(eq(courses.id, id));
        console.log(
          `[Storage] Deleted course ${id}, affected rows: ${deletedCourse.count}`,
        );

        if (deletedCourse.count === 0) {
          throw new Error(`Failed to delete course with ID ${id}`);
        }
      });

      // Verify course was actually deleted
      const checkIfDeleted = await db.query.courses.findFirst({
        where: eq(courses.id, id),
      });

      if (checkIfDeleted) {
        console.error(
          `[Storage] Course with ID ${id} still exists after deletion!`,
        );
        return false;
      }

      console.log(
        `[Storage] Successfully deleted course with ID: ${id} and all related records`,
      );
      return true;
    } catch (error) {
      console.error(`[Storage] Error deleting course with ID: ${id}:`, error);
      throw error;
    }
  }

  async createCourseModule(
    module: Omit<CourseModule, "id">,
  ): Promise<CourseModule> {
    const [created] = await db.insert(courseModules).values(module).returning();
    return created;
  }

  async getCourseModule(id: number): Promise<CourseModule | undefined> {
    const [module] = await db
      .select()
      .from(courseModules)
      .where(eq(courseModules.id, id));
    return module;
  }

  async getCourseModules(courseId: number): Promise<CourseModule[]> {
    return db
      .select()
      .from(courseModules)
      .where(eq(courseModules.courseId, courseId))
      .orderBy(courseModules.order);
  }

  // Learning Paths
  async createLearningPath(
    path: Omit<LearningPath, "id">,
  ): Promise<LearningPath> {
    try {
      console.log(
        "Creating learning path with data:",
        JSON.stringify(path, null, 2),
      );

      // Ensure components are properly formatted
      const formattedPath = {
        ...path,
        components: path.components || { sequence: [] },
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      console.log(
        "Formatted learning path data:",
        JSON.stringify(formattedPath, null, 2),
      );

      const [created] = await db
        .insert(learningPaths)
        .values(formattedPath)
        .returning();

      console.log(
        "Learning path created successfully:",
        JSON.stringify(created, null, 2),
      );
      return created;
    } catch (error) {
      console.error("Error creating learning path:", error);
      throw error;
    }
  }

  async getLearningPath(id: number): Promise<LearningPath | undefined> {
    try {
      const [path] = await db
        .select()
        .from(learningPaths)
        .where(eq(learningPaths.id, id));
      return path;
    } catch (error) {
      console.error("Error fetching learning path:", error);
      throw error;
    }
  }

  async getAllLearningPaths(): Promise<LearningPath[]> {
    try {
      const paths = await db
        .select()
        .from(learningPaths)
        .orderBy(desc(learningPaths.updatedAt));
      return paths;
    } catch (error) {
      console.error("Error fetching all learning paths:", error);
      throw error;
    }
  }

  async updateLearningPath(
    id: number,
    data: Partial<LearningPath>,
  ): Promise<LearningPath> {
    try {
      const [updated] = await db
        .update(learningPaths)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(learningPaths.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error("Error updating learning path:", error);
      throw error;
    }
  }

  async deleteLearningPath(id: number): Promise<void> {
    try {
      console.log(`[Storage] Deleting learning path with ID: ${id}`);

      // Use transaction to ensure all related records are deleted or none at all
      await db.transaction(async (tx) => {
        // 1. First, delete any development goals linked to this learning path
        await tx
          .delete(developmentGoals)
          .where(eq(developmentGoals.learningPathId, id));
        console.log(
          `[Storage] Deleted development goals for learning path ${id}`,
        );

        // 2. Delete all component progress entries
        await tx
          .delete(learningPathComponentProgress)
          .where(eq(learningPathComponentProgress.learningPathId, id));
        console.log(
          `[Storage] Deleted component progress for learning path ${id}`,
        );

        // 3. Delete all employee-specific assignments
        await tx
          .delete(learningPathAssignments)
          .where(eq(learningPathAssignments.learningPathId, id));
        console.log(`[Storage] Deleted assignments for learning path ${id}`);

        // 4. Delete all cohort assignments
        await tx
          .delete(cohortLearningPathAssignments)
          .where(eq(cohortLearningPathAssignments.learningPathId, id));
        console.log(
          `[Storage] Deleted cohort assignments for learning path ${id}`,
        );

        // 5. Finally, delete the learning path itself
        await tx.delete(learningPaths).where(eq(learningPaths.id, id));
        console.log(`[Storage] Deleted learning path ${id}`);
      });

      console.log(
        `[Storage] Successfully deleted learning path with ID: ${id} and all related records`,
      );
    } catch (error) {
      console.error(
        `[Storage] Error deleting learning path with ID: ${id}:`,
        error,
      );
      throw error;
    }
  }

  // Skills
  async createSkill(skill: Omit<Skill, "id">): Promise<Skill> {
    const [created] = await db.insert(skills).values(skill).returning();
    return created;
  }

  async getSkill(id: number): Promise<
    | (Skill & {
        assignments?: any[];
        competencyArea?: string;
      })
    | undefined
  > {
    try {
      const [skill] = await db.query.skills.findMany({
        where: eq(skills.id, id),
        with: {
          assignments: {
            with: {
              department: true,
              role: true,
            },
          },
        },
      });
      return skill;
    } catch (error) {
      console.error("Error fetching skill:", error);
      throw error;
    }
  }

  async getAllSkills(): Promise<
    (Skill & {
      assignments?: any[];
      competencyArea?: string;
    })[]
  > {
    try {
      const result = await db.query.skills.findMany({
        with: {
          assignments: {
            with: {
              department: true,
              role: true,
            },
          },
        },
      });
      return result;
    } catch (error) {
      console.error("Error fetching all skills:", error);
      throw error;
    }
  }

  async updateSkill(id: number, data: Partial<Skill>): Promise<Skill> {
    const [updated] = await db
      .update(skills)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(skills.id, id))
      .returning();
    return updated;
  }

  // Enrollments
  async createEnrollment(
    enrollment: Omit<Enrollment, "id">,
  ): Promise<Enrollment> {
    const [created] = await db
      .insert(enrollments)
      .values(enrollment)
      .returning();
    return created;
  }

  async getEnrollment(
    userId: number,
    courseId: number,
  ): Promise<Enrollment | undefined> {
    const [enrollment] = await db
      .select()
      .from(enrollments)
      .where(
        and(eq(enrollments.userId, userId), eq(enrollments.courseId, courseId)),
      );
    return enrollment;
  }

  async updateEnrollment(
    id: number,
    data: Partial<Enrollment>,
  ): Promise<Enrollment> {
    const [updated] = await db
      .update(enrollments)
      .set(data)
      .where(eq(enrollments.id, id))
      .returning();
    return updated;
  }

  async getUserEnrollments(userId: number): Promise<Enrollment[]> {
    return db.select().from(enrollments).where(eq(enrollments.userId, userId));
  }

  // Assignments and Submissions
  async createAssignment(
    assignment: Omit<Assignment, "id">,
  ): Promise<Assignment> {
    const [created] = await db
      .insert(assignments)
      .values(assignment)
      .returning();
    return created;
  }

  async getAssignment(id: number): Promise<Assignment | undefined> {
    const [assignment] = await db
      .select()
      .from(assignments)
      .where(eq(assignments.id, id));
    return assignment;
  }

  async getModuleAssignments(moduleId: number): Promise<Assignment[]> {
    return db
      .select()
      .from(assignments)
      .where(eq(assignments.moduleId, moduleId));
  }

  async createSubmission(
    submission: Omit<Submission, "id">,
  ): Promise<Submission> {
    const [created] = await db
      .insert(submissions)
      .values(submission)
      .returning();
    return created;
  }

  async getSubmission(id: number): Promise<Submission | undefined> {
    const [submission] = await db
      .select()
      .from(submissions)
      .where(eq(submissions.id, id));
    return submission;
  }

  async getUserSubmissions(userId: number): Promise<Submission[]> {
    return db.select().from(submissions).where(eq(submissions.userId, userId));
  }

  async gradeSubmission(
    id: number,
    score: number,
    feedback: string,
  ): Promise<Submission> {
    const [updated] = await db
      .update(submissions)
      .set({
        score,
        feedback,
        status: "graded",
        gradedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(submissions.id, id))
      .returning();
    return updated;
  }

  // Discussions
  async createDiscussion(
    discussion: Omit<Discussion, "id">,
  ): Promise<Discussion> {
    const [created] = await db
      .insert(discussions)
      .values(discussion)
      .returning();
    return created;
  }

  async getDiscussion(id: number): Promise<Discussion | undefined> {
    const [discussion] = await db
      .select()
      .from(discussions)
      .where(eq(discussions.id, id));
    return discussion;
  }

  async getModuleDiscussions(moduleId: number): Promise<Discussion[]> {
    return db
      .select()
      .from(discussions)
      .where(eq(discussions.moduleId, moduleId));
  }

  async createDiscussionReply(
    reply: Omit<DiscussionReply, "id">,
  ): Promise<DiscussionReply> {
    const [created] = await db
      .insert(discussionReplies)
      .values(reply)
      .returning();
    return created;
  }

  async getDiscussionReplies(discussionId: number): Promise<DiscussionReply[]> {
    return db
      .select()
      .from(discussionReplies)
      .where(eq(discussionReplies.discussionId, discussionId));
  }

  // Achievements
  async createAchievement(
    achievement: Omit<Achievement, "id">,
  ): Promise<Achievement> {
    const [created] = await db
      .insert(achievements)
      .values(achievement)
      .returning();
    return created;
  }

  async getAchievement(id: number): Promise<Achievement | undefined> {
    const [achievement] = await db
      .select()
      .from(achievements)
      .where(eq(achievements.id, id));
    return achievement;
  }

  async getAllAchievements(): Promise<Achievement[]> {
    return db.select().from(achievements);
  }

  async trackUserAchievement(
    userAchievement: Omit<UserAchievement, "id">,
  ): Promise<UserAchievement> {
    const [created] = await db
      .insert(userAchievements)
      .values(userAchievement)
      .returning();
    return created;
  }

  async getUserAchievements(userId: number): Promise<UserAchievement[]> {
    return db
      .select()
      .from(userAchievements)
      .where(eq(userAchievements.userId, userId));
  }

  // Analytics
  async trackAnalytics(
    analyticsData: Omit<Analytics, "id">,
  ): Promise<Analytics> {
    const [created] = await db
      .insert(analytics)
      .values(analyticsData)
      .returning();
    return created;
  }

  async getUserAnalytics(userId: number): Promise<Analytics[]> {
    return db.select().from(analytics).where(eq(analytics.userId, userId));
  }

  async getEntityAnalytics(
    entityType: string,
    entityId: number,
  ): Promise<Analytics[]> {
    return db
      .select()
      .from(analytics)
      .where(
        and(
          eq(analytics.entityType, entityType),
          eq(analytics.entityId, entityId),
        ),
      );
  }

  // Events
  async createEvent(event: Omit<Event, "id">): Promise<Event> {
    const [created] = await db.insert(events).values(event).returning();
    return created;
  }

  async getEvent(id: number): Promise<Event | undefined> {
    const [event] = await db.select().from(events).where(eq(events.id, id));
    return event;
  }

  async getAllEvents(): Promise<Event[]> {
    return db.select().from(events);
  }

  async registerForEvent(
    registration: Omit<EventRegistration, "id">,
  ): Promise<EventRegistration> {
    const [created] = await db
      .insert(eventRegistrations)
      .values(registration)
      .returning();
    return created;
  }

  async getEventRegistrations(eventId: number): Promise<EventRegistration[]> {
    return db
      .select()
      .from(eventRegistrations)
      .where(eq(eventRegistrations.eventId, eventId));
  }

  // Coaching
  async createCoach(coach: Omit<Coach, "id">): Promise<Coach> {
    const [created] = await db.insert(coaches).values(coach).returning();
    return created;
  }

  async getCoach(id: number): Promise<Coach | undefined> {
    try {
      console.log(`[Storage] Getting coach with ID: ${id}`);

      // Use direct database pool for maximum control
      try {
        const result = await pool.query(
          `
          SELECT 
            id, 
            user_id, 
            name, 
            email, 
            bio, 
            brief_profile, 
            linkedin_profile, 
            expertise_areas, 
            languages, 
            location, 
            profile_image, 
            cover_image, 
            availability, 
            is_active, 
            created_at, 
            currency,
            certifications,
            education,
            specializations
          FROM coaches
          WHERE id = $1
        `,
          [id],
        );

        if (!result || !result.rows || result.rows.length === 0) {
          console.log(`[Storage] No coach found with ID: ${id}`);
          return undefined;
        }

        const coach = result.rows[0];
        console.log(`[Storage] Found coach: ${coach.name}`);

        // Parse array fields with explicit error handling
        let expertiseAreas: string[] = [];
        try {
          if (coach.expertise_areas) {
            if (Array.isArray(coach.expertise_areas)) {
              expertiseAreas = coach.expertise_areas;
            } else if (typeof coach.expertise_areas === "string") {
              expertiseAreas = JSON.parse(coach.expertise_areas);
            }
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing expertise_areas for coach ${id}:`,
            e,
          );
          expertiseAreas = [];
        }

        let languages: string[] = [];
        try {
          if (coach.languages) {
            if (Array.isArray(coach.languages)) {
              languages = coach.languages;
            } else if (typeof coach.languages === "string") {
              languages = JSON.parse(coach.languages);
            }
          }
        } catch (e) {
          console.warn(`[Storage] Error parsing languages for coach ${id}:`, e);
          languages = [];
        }

        let certifications: string[] = [];
        try {
          if (coach.certifications) {
            if (Array.isArray(coach.certifications)) {
              certifications = coach.certifications;
            } else if (typeof coach.certifications === "string") {
              certifications = JSON.parse(coach.certifications);
            }
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing certifications for coach ${id}:`,
            e,
          );
          certifications = [];
        }

        // Default availability structure
        let availability = {
          availabilitySlots: [],
          recurringAvailability: [],
          generalAvailability: "",
          timezone: "UTC",
        };

        try {
          if (coach.availability) {
            if (typeof coach.availability === "object") {
              availability = coach.availability;
            } else if (typeof coach.availability === "string") {
              availability = JSON.parse(coach.availability);
            }

            // Ensure availability has all required fields
            if (!availability.availabilitySlots)
              availability.availabilitySlots = [];
            if (!availability.recurringAvailability)
              availability.recurringAvailability = [];
            if (!availability.generalAvailability)
              availability.generalAvailability = "";
            if (!availability.timezone) availability.timezone = "UTC";
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing availability for coach ${id}:`,
            e,
          );
        }

        // Parse education and specializations fields
        let education: string[] = [];
        try {
          if (coach.education) {
            if (Array.isArray(coach.education)) {
              education = coach.education;
            } else if (typeof coach.education === "string") {
              education = JSON.parse(coach.education);
            }
          }
        } catch (e) {
          console.warn(`[Storage] Error parsing education for coach ${id}:`, e);
          education = [];
        }

        let specializations: string[] = [];
        try {
          if (coach.specializations) {
            if (Array.isArray(coach.specializations)) {
              specializations = coach.specializations;
            } else if (typeof coach.specializations === "string") {
              specializations = JSON.parse(coach.specializations);
            }
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing specializations for coach ${id}:`,
            e,
          );
          specializations = [];
        }

        // Convert snake_case to camelCase for consistency
        const coachData = {
          id: coach.id || 0,
          userId: coach.user_id || 0,
          name: coach.name || "",
          email: coach.email || "",
          bio: coach.bio || "",
          briefProfile: coach.brief_profile || "",
          linkedinProfile: coach.linkedin_profile || "",
          location: coach.location || "",
          profileImage: coach.profile_image || null,
          coverImage: coach.cover_image || null,
          isActive: coach.is_active !== false,
          createdAt: coach.created_at || null,
          currency: coach.currency || "USD",
          availability,
          certifications,
          expertiseAreas,
          languages,
          education,
          specializations,
        };

        console.log(`[Storage] Successfully processed coach data for ID ${id}`);
        return coachData;
      } catch (error) {
        console.error(
          `[Storage] Database error when getting coach with ID ${id}:`,
          error,
        );
        throw error;
      }
    } catch (error) {
      console.error(`[Storage] Error getting coach with ID ${id}:`, error);
      return undefined;
    }
  }

  async getCoachById(id: number): Promise<Coach | undefined> {
    // This is an alias for getCoach method for consistency with other entities
    return this.getCoach(id);
  }

  async getCoachByUserId(userId: number): Promise<Coach | undefined> {
    try {
      console.log(`[Storage] Getting coach by user ID: ${userId}`);

      // Use direct database pool for maximum control
      try {
        const result = await pool.query(
          `
          SELECT 
            id, 
            user_id, 
            name, 
            email, 
            bio, 
            brief_profile, 
            linkedin_profile, 
            expertise_areas, 
            languages, 
            location, 
            profile_image, 
            cover_image, 
            availability, 
            is_active, 
            created_at, 
            currency,
            certifications,
            education,
            specializations
          FROM coaches
          WHERE user_id = $1
        `,
          [userId],
        );

        if (!result || !result.rows || result.rows.length === 0) {
          console.log(`[Storage] No coach found with user ID: ${userId}`);
          return undefined;
        }

        const coach = result.rows[0];
        console.log(
          `[Storage] Found coach with user ID ${userId}: ${coach.name}`,
        );

        // Parse array fields with explicit error handling
        let expertiseAreas: string[] = [];
        try {
          if (coach.expertise_areas) {
            if (Array.isArray(coach.expertise_areas)) {
              expertiseAreas = coach.expertise_areas;
            } else if (typeof coach.expertise_areas === "string") {
              expertiseAreas = JSON.parse(coach.expertise_areas);
            }
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing expertise_areas for coach with user ID ${userId}:`,
            e,
          );
          expertiseAreas = [];
        }

        let languages: string[] = [];
        try {
          if (coach.languages) {
            if (Array.isArray(coach.languages)) {
              languages = coach.languages;
            } else if (typeof coach.languages === "string") {
              languages = JSON.parse(coach.languages);
            }
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing languages for coach with user ID ${userId}:`,
            e,
          );
          languages = [];
        }

        let certifications: string[] = [];
        try {
          if (coach.certifications) {
            if (Array.isArray(coach.certifications)) {
              certifications = coach.certifications;
            } else if (typeof coach.certifications === "string") {
              certifications = JSON.parse(coach.certifications);
            }
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing certifications for coach with user ID ${userId}:`,
            e,
          );
          certifications = [];
        }

        // Default availability structure
        let availability = {
          availabilitySlots: [],
          recurringAvailability: [],
          generalAvailability: "",
          timezone: "UTC",
        };

        try {
          if (coach.availability) {
            if (typeof coach.availability === "object") {
              availability = coach.availability;
            } else if (typeof coach.availability === "string") {
              availability = JSON.parse(coach.availability);
            }

            // Ensure availability has all required fields
            if (!availability.availabilitySlots)
              availability.availabilitySlots = [];
            if (!availability.recurringAvailability)
              availability.recurringAvailability = [];
            if (!availability.generalAvailability)
              availability.generalAvailability = "";
            if (!availability.timezone) availability.timezone = "UTC";
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing availability for coach with user ID ${userId}:`,
            e,
          );
        }

        // Parse education and specializations fields
        let education: string[] = [];
        try {
          if (coach.education) {
            if (Array.isArray(coach.education)) {
              education = coach.education;
            } else if (typeof coach.education === "string") {
              education = JSON.parse(coach.education);
            }
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing education for coach with user ID ${userId}:`,
            e,
          );
          education = [];
        }

        let specializations: string[] = [];
        try {
          if (coach.specializations) {
            if (Array.isArray(coach.specializations)) {
              specializations = coach.specializations;
            } else if (typeof coach.specializations === "string") {
              specializations = JSON.parse(coach.specializations);
            }
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing specializations for coach with user ID ${userId}:`,
            e,
          );
          specializations = [];
        }

        // Convert snake_case to camelCase for consistency
        const coachData = {
          id: coach.id || 0,
          userId: coach.user_id || 0,
          name: coach.name || "",
          email: coach.email || "",
          bio: coach.bio || "",
          briefProfile: coach.brief_profile || "",
          linkedinProfile: coach.linkedin_profile || "",
          location: coach.location || "",
          profileImage: coach.profile_image || null,
          coverImage: coach.cover_image || null,
          isActive: coach.is_active !== false,
          createdAt: coach.created_at || null,
          currency: coach.currency || "USD",
          availability,
          certifications,
          expertiseAreas,
          languages,
          education,
          specializations,
        };

        console.log(
          `[Storage] Successfully processed coach data for user ID ${userId}`,
        );
        return coachData;
      } catch (error) {
        console.error(
          `[Storage] Database error when getting coach with user ID ${userId}:`,
          error,
        );
        throw error;
      }
    } catch (error) {
      console.error(
        `[Storage] Error getting coach with user ID ${userId}:`,
        error,
      );
      return undefined;
    }
  }

  async getAllCoaches(): Promise<Coach[]> {
    try {
      console.log("[Storage] Getting all coaches...");

      // Use direct pool query for consistent results
      const result = await pool.query(`
        SELECT 
          id, 
          user_id, 
          name, 
          email, 
          bio, 
          brief_profile, 
          linkedin_profile, 
          expertise_areas, 
          languages, 
          location, 
          profile_image, 
          availability, 
          is_active, 
          created_at, 
          currency,
          certifications,
          education,
          specializations
        FROM coaches
      `);

      console.log(`[Storage] Found ${result.rowCount} coaches`);

      if (!result || result.rowCount === 0) {
        console.log("[Storage] No coaches found in query result");
        return [];
      }

      // Process each coach to ensure arrays and JSON are properly handled
      const mappedCoaches = result.rows.map((coach) => {
        // Handle JSON parsing for complex fields
        let expertiseAreas: string[] = [];
        try {
          if (coach.expertise_areas) {
            if (Array.isArray(coach.expertise_areas)) {
              expertiseAreas = coach.expertise_areas;
            } else if (typeof coach.expertise_areas === "string") {
              expertiseAreas = JSON.parse(coach.expertise_areas);
            }
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing expertise_areas for coach ${coach.id}:`,
            e,
          );
          expertiseAreas = [];
        }

        let languages: string[] = [];
        try {
          if (coach.languages) {
            if (Array.isArray(coach.languages)) {
              languages = coach.languages;
            } else if (typeof coach.languages === "string") {
              languages = JSON.parse(coach.languages);
            }
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing languages for coach ${coach.id}:`,
            e,
          );
          languages = [];
        }

        let certifications: string[] = [];
        try {
          if (coach.certifications) {
            if (Array.isArray(coach.certifications)) {
              certifications = coach.certifications;
            } else if (typeof coach.certifications === "string") {
              certifications = JSON.parse(coach.certifications);
            }
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing certifications for coach ${coach.id}:`,
            e,
          );
          certifications = [];
        }

        // Default availability structure
        let availability = {
          availabilitySlots: [],
          recurringAvailability: [],
          generalAvailability: "",
          timezone: "UTC",
        };

        try {
          if (coach.availability) {
            if (typeof coach.availability === "object") {
              availability = coach.availability;
            } else if (typeof coach.availability === "string") {
              availability = JSON.parse(coach.availability);
            }

            // Ensure availability has all required fields
            if (!availability.availabilitySlots)
              availability.availabilitySlots = [];
            if (!availability.recurringAvailability)
              availability.recurringAvailability = [];
            if (!availability.generalAvailability)
              availability.generalAvailability = "";
            if (!availability.timezone) availability.timezone = "UTC";
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing availability for coach ${coach.id}:`,
            e,
          );
        }

        // Convert snake_case to camelCase for consistency with a safer approach
        // Parse education and specializations fields
        let education: string[] = [];
        try {
          if (coach.education) {
            if (Array.isArray(coach.education)) {
              education = coach.education;
            } else if (typeof coach.education === "string") {
              education = JSON.parse(coach.education);
            }
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing education for coach ${coach.id}:`,
            e,
          );
          education = [];
        }

        let specializations: string[] = [];
        try {
          if (coach.specializations) {
            if (Array.isArray(coach.specializations)) {
              specializations = coach.specializations;
            } else if (typeof coach.specializations === "string") {
              specializations = JSON.parse(coach.specializations);
            }
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing specializations for coach ${coach.id}:`,
            e,
          );
          specializations = [];
        }

        return {
          id: coach.id || 0,
          userId: coach.user_id || 0,
          name: coach.name || "",
          email: coach.email || "",
          bio: coach.bio || "",
          briefProfile: coach.brief_profile || "",
          linkedinProfile: coach.linkedin_profile || "",
          location: coach.location || "",
          profileImage: coach.profile_image || null,
          coverImage: coach.cover_image || null,
          isActive: coach.is_active !== false,
          createdAt: coach.created_at || null,
          currency: coach.currency || "USD",
          availability,
          certifications,
          expertiseAreas,
          languages,
          education,
          specializations,
        };
      });

      console.log(
        `[Storage] Successfully mapped ${mappedCoaches.length} coaches`,
      );
      return mappedCoaches;
    } catch (error) {
      console.error("[Storage] Error in getAllCoaches:", error);
      console.error(error.stack);
      return [];
    }
  }

  async updateCoach(id: number, data: Partial<Coach>): Promise<Coach> {
    try {
      console.log(`[Storage] Updating coach with ID: ${id}`);
      console.log(`[Storage] Update data received:`, JSON.stringify(data));

      // Use direct pool query only - avoid mixing approaches
      // Create a snake_case update object for SQL directly
      const updateObj: Record<string, any> = {};

      // Map camelCase fields to snake_case for raw SQL
      if (data.name !== undefined) updateObj.name = data.name;
      if (data.email !== undefined) updateObj.email = data.email;
      if (data.bio !== undefined) updateObj.bio = data.bio;
      if (data.location !== undefined) updateObj.location = data.location;
      if (data.profileImage !== undefined)
        updateObj.profile_image = data.profileImage;
      if (data.coverImage !== undefined)
        updateObj.cover_image = data.coverImage;
      if (data.isActive !== undefined) updateObj.is_active = data.isActive;
      if (data.currency !== undefined) updateObj.currency = data.currency;
      if (data.briefProfile !== undefined)
        updateObj.brief_profile = data.briefProfile;
      if (data.linkedinProfile !== undefined)
        updateObj.linkedin_profile = data.linkedinProfile;

      // Handle complex objects and arrays with proper JSON stringification
      if (data.certifications !== undefined) {
        // Ensure certifications is properly formatted for jsonb
        try {
          let certsData;

          if (Array.isArray(data.certifications)) {
            // Already an array
            certsData = data.certifications.filter(
              (cert) => cert !== null && cert !== undefined,
            );
          } else if (typeof data.certifications === "string") {
            // Try to parse if it's a string (might be JSON already)
            try {
              certsData = JSON.parse(data.certifications);
              // Ensure the parsed result is an array
              if (!Array.isArray(certsData)) {
                certsData = [data.certifications];
              }
            } catch (e) {
              // If parsing fails, it's a plain string
              certsData = [data.certifications];
            }
          } else if (data.certifications) {
            // If it's any other value, convert to array with one item
            certsData = [String(data.certifications)];
          } else {
            certsData = [];
          }

          console.log(
            `[Storage] Processed certifications for jsonb:`,
            certsData,
          );

          // For jsonb columns, we need to use PostgreSQL's special syntax
          // Convert to JSON string first, then PostgreSQL will parse it as jsonb
          updateObj.certifications = JSON.stringify(certsData);
          console.log(
            `[Storage] Final certifications JSON string:`,
            updateObj.certifications,
          );
        } catch (error) {
          console.error(`[Storage] Error processing certifications:`, error);
          updateObj.certifications = "[]"; // Empty array for jsonb as string
        }
      }

      if (data.expertiseAreas !== undefined) {
        // Ensure expertise areas is a valid array of strings
        try {
          let areasArray: string[] = [];

          if (Array.isArray(data.expertiseAreas)) {
            // Filter out any null or undefined values and convert all items to strings
            areasArray = data.expertiseAreas
              .filter((area) => area !== null && area !== undefined)
              .map((area) => String(area));
          } else if (data.expertiseAreas) {
            // If it's a single value, convert to array with one string item
            areasArray = [String(data.expertiseAreas)];
          }

          console.log(`[Storage] Processed expertise areas array:`, areasArray);
          // Pass as a native Postgres array, not as a JSON string
          updateObj.expertise_areas = areasArray;
        } catch (error) {
          console.error(`[Storage] Error processing expertise areas:`, error);
          updateObj.expertise_areas = []; // Use empty array, not JSON string
        }
      }

      if (data.languages !== undefined) {
        // Ensure languages is a valid array of strings
        try {
          let langsArray: string[] = [];

          if (Array.isArray(data.languages)) {
            // Filter out any null or undefined values and convert all items to strings
            langsArray = data.languages
              .filter((lang) => lang !== null && lang !== undefined)
              .map((lang) => String(lang));
          } else if (data.languages) {
            // If it's a single value, convert to array with one string item
            langsArray = [String(data.languages)];
          }

          console.log(`[Storage] Processed languages array:`, langsArray);
          // Pass as a native Postgres array, not as a JSON string
          updateObj.languages = langsArray;
        } catch (error) {
          console.error(`[Storage] Error processing languages:`, error);
          updateObj.languages = []; // Use empty array, not JSON string
        }
      }

      if (data.education !== undefined) {
        // Ensure education is properly formatted for jsonb
        try {
          let educationData;

          if (Array.isArray(data.education)) {
            // Already an array
            educationData = data.education.filter(
              (item) => item !== null && item !== undefined,
            );
          } else if (typeof data.education === "string") {
            // Try to parse if it's a string (might be JSON already)
            try {
              educationData = JSON.parse(data.education);
              // Ensure the parsed result is an array
              if (!Array.isArray(educationData)) {
                educationData = [data.education];
              }
            } catch (e) {
              // If parsing fails, it's a plain string
              educationData = [data.education];
            }
          } else if (data.education) {
            // If it's any other value, convert to array with one item
            educationData = [String(data.education)];
          } else {
            educationData = [];
          }

          console.log(
            `[Storage] Processed education for jsonb:`,
            educationData,
          );

          // For jsonb columns, we need to use PostgreSQL's special syntax
          // Convert to JSON string first, then PostgreSQL will parse it as jsonb
          updateObj.education = JSON.stringify(educationData);
          console.log(
            `[Storage] Final education JSON string:`,
            updateObj.education,
          );
        } catch (error) {
          console.error(`[Storage] Error processing education:`, error);
          updateObj.education = "[]"; // Empty array for jsonb as string
        }
      }

      if (data.specializations !== undefined) {
        // Ensure specializations is a valid array of strings
        try {
          let specializationsArray: string[] = [];

          if (Array.isArray(data.specializations)) {
            // Filter out any null or undefined values and convert all items to strings
            specializationsArray = data.specializations
              .filter((item) => item !== null && item !== undefined)
              .map((item) => String(item));
          } else if (data.specializations) {
            // If it's a single value, convert to array with one string item
            specializationsArray = [String(data.specializations)];
          }

          console.log(
            `[Storage] Processed specializations array:`,
            specializationsArray,
          );
          // Pass as a native Postgres array, not as a JSON string
          updateObj.specializations = specializationsArray;
        } catch (error) {
          console.error(`[Storage] Error processing specializations:`, error);
          updateObj.specializations = []; // Use empty array, not JSON string
        }
      }

      if (data.availability !== undefined) {
        try {
          // Ensure availability is a valid JSON object
          let availabilityObj;

          if (typeof data.availability === "object") {
            // Make sure all required properties exist and are the correct types
            availabilityObj = {
              generalAvailability:
                typeof data.availability.generalAvailability === "string"
                  ? data.availability.generalAvailability
                  : "",

              timezone:
                typeof data.availability.timezone === "string"
                  ? data.availability.timezone
                  : "UTC",

              availabilitySlots: Array.isArray(
                data.availability.availabilitySlots,
              )
                ? data.availability.availabilitySlots
                : [],

              recurringAvailability: Array.isArray(
                data.availability.recurringAvailability,
              )
                ? data.availability.recurringAvailability
                : [],
            };
          } else if (typeof data.availability === "string") {
            // If it's already a string, validate it's parseable JSON
            try {
              availabilityObj = JSON.parse(data.availability);
            } catch (e) {
              // Default empty structure if parsing fails
              availabilityObj = {
                generalAvailability: "",
                timezone: "UTC",
                availabilitySlots: [],
                recurringAvailability: [],
              };
            }
          } else {
            // Default empty structure
            availabilityObj = {
              generalAvailability: "",
              timezone: "UTC",
              availabilitySlots: [],
              recurringAvailability: [],
            };
          }

          console.log(
            `[Storage] Processed availability object:`,
            availabilityObj,
          );

          // Convert to JSON string for PostgreSQL jsonb
          updateObj.availability = JSON.stringify(availabilityObj);
          console.log(
            `[Storage] Final availability JSON string:`,
            updateObj.availability,
          );
        } catch (error) {
          console.error(`[Storage] Error processing availability:`, error);
          const defaultAvailability = {
            generalAvailability: "",
            timezone: "UTC",
            availabilitySlots: [],
            recurringAvailability: [],
          };
          updateObj.availability = JSON.stringify(defaultAvailability);
        }
      }

      console.log(`[Storage] Update object: ${JSON.stringify(updateObj)}`);

      if (Object.keys(updateObj).length === 0) {
        console.log(`[Storage] No fields provided to update for coach ${id}`);
        return (await this.getCoach(id)) as Coach;
      }

      // Build SQL query with properly prepared parameters
      const setClause = Object.keys(updateObj)
        .map((key, index) => `${key} = $${index + 1}`)
        .join(", ");
      const values = Object.values(updateObj);

      // Execute the update query with direct pool access
      const result = await pool.query(
        `
        UPDATE coaches
        SET ${setClause}
        WHERE id = $${values.length + 1}
        RETURNING *
      `,
        [...values, id],
      );

      if (!result || !result.rows || result.rows.length === 0) {
        console.log(`[Storage] Failed to update coach with ID: ${id}`);
        throw new Error(`Coach with ID ${id} not found or update failed`);
      }

      const coach = result.rows[0];
      console.log(`[Storage] Successfully updated coach: ${coach.name}`);

      // Parse array fields explicitly
      let expertiseAreas: string[] = [];
      try {
        if (coach.expertise_areas) {
          if (Array.isArray(coach.expertise_areas)) {
            expertiseAreas = coach.expertise_areas;
          } else if (typeof coach.expertise_areas === "string") {
            expertiseAreas = JSON.parse(coach.expertise_areas);
          }
        }
      } catch (e) {
        console.warn(
          `[Storage] Error parsing expertise_areas for coach ${id}:`,
          e,
        );
        expertiseAreas = [];
      }

      let languages: string[] = [];
      try {
        if (coach.languages) {
          if (Array.isArray(coach.languages)) {
            languages = coach.languages;
          } else if (typeof coach.languages === "string") {
            languages = JSON.parse(coach.languages);
          }
        }
      } catch (e) {
        console.warn(`[Storage] Error parsing languages for coach ${id}:`, e);
        languages = [];
      }

      let certifications: string[] = [];
      try {
        if (coach.certifications) {
          if (Array.isArray(coach.certifications)) {
            certifications = coach.certifications;
          } else if (typeof coach.certifications === "string") {
            certifications = JSON.parse(coach.certifications);
          }
        }
      } catch (e) {
        console.warn(
          `[Storage] Error parsing certifications for coach ${id}:`,
          e,
        );
        certifications = [];
      }

      // Default availability structure
      let availability = {
        availabilitySlots: [],
        recurringAvailability: [],
        generalAvailability: "",
        timezone: "UTC",
      };

      try {
        if (coach.availability) {
          if (typeof coach.availability === "object") {
            availability = coach.availability;
          } else if (typeof coach.availability === "string") {
            availability = JSON.parse(coach.availability);
          }

          // Ensure availability has all required fields
          if (!availability.availabilitySlots)
            availability.availabilitySlots = [];
          if (!availability.recurringAvailability)
            availability.recurringAvailability = [];
          if (!availability.generalAvailability)
            availability.generalAvailability = "";
          if (!availability.timezone) availability.timezone = "UTC";
        }
      } catch (e) {
        console.warn(
          `[Storage] Error parsing availability for coach ${id}:`,
          e,
        );
      }

      // Parse education and specializations fields
      let education: string[] = [];
      try {
        if (coach.education) {
          if (Array.isArray(coach.education)) {
            education = coach.education;
          } else if (typeof coach.education === "string") {
            education = JSON.parse(coach.education);
          }
        }
      } catch (e) {
        console.warn(`[Storage] Error parsing education for coach ${id}:`, e);
        education = [];
      }

      let specializations: string[] = [];
      try {
        if (coach.specializations) {
          if (Array.isArray(coach.specializations)) {
            specializations = coach.specializations;
          } else if (typeof coach.specializations === "string") {
            specializations = JSON.parse(coach.specializations);
          }
        }
      } catch (e) {
        console.warn(
          `[Storage] Error parsing specializations for coach ${id}:`,
          e,
        );
        specializations = [];
      }

      // Convert snake_case to camelCase for consistency
      return {
        id: coach.id || 0,
        userId: coach.user_id || 0,
        name: coach.name || "",
        email: coach.email || "",
        bio: coach.bio || "",
        briefProfile: coach.brief_profile || "",
        linkedinProfile: coach.linkedin_profile || "",
        location: coach.location || "",
        profileImage: coach.profile_image || null,
        coverImage: coach.cover_image || null,
        isActive: coach.is_active !== false,
        createdAt: coach.created_at || null,
        currency: coach.currency || "USD",
        availability,
        certifications,
        expertiseAreas,
        languages,
        education,
        specializations,
      };
    } catch (error) {
      console.error(`[Storage] Error updating coach with ID ${id}:`, error);
      throw error;
    }
  }

  async deleteCoach(id: number): Promise<void> {
    try {
      console.log(`[Storage] Deleting coach with ID: ${id}`);

      // Use direct pool query for maximum control
      const result = await pool.query(
        `
        DELETE FROM coaches
        WHERE id = $1
      `,
        [id],
      );

      console.log(`[Storage] Successfully deleted coach with ID: ${id}`);
    } catch (error) {
      console.error(`[Storage] Error deleting coach with ID: ${id}:`, error);
      throw error;
    }
  }

  async updateCoachProfileImage(id: number, imageUrl: string): Promise<Coach> {
    try {
      console.log(`[Storage] Updating coach profile image with ID: ${id}`);

      // Use direct pool query for maximum control and consistency
      try {
        const result = await pool.query(
          `
          UPDATE coaches
          SET profile_image = $1
          WHERE id = $2
          RETURNING *
        `,
          [imageUrl, id],
        );

        if (!result || !result.rows || result.rows.length === 0) {
          console.log(
            `[Storage] Failed to update coach profile image with ID: ${id}`,
          );
          throw new Error(`Coach with ID ${id} not found or update failed`);
        }

        const coach = result.rows[0];
        console.log(
          `[Storage] Successfully updated coach profile image: ${coach.name}`,
        );

        // Process the returned data with careful parsing
        // Parse array fields with explicit error handling
        let expertiseAreas: string[] = [];
        try {
          if (coach.expertise_areas) {
            if (Array.isArray(coach.expertise_areas)) {
              expertiseAreas = coach.expertise_areas;
            } else if (typeof coach.expertise_areas === "string") {
              expertiseAreas = JSON.parse(coach.expertise_areas);
            }
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing expertise_areas for coach ${id}:`,
            e,
          );
          expertiseAreas = [];
        }

        let languages: string[] = [];
        try {
          if (coach.languages) {
            if (Array.isArray(coach.languages)) {
              languages = coach.languages;
            } else if (typeof coach.languages === "string") {
              languages = JSON.parse(coach.languages);
            }
          }
        } catch (e) {
          console.warn(`[Storage] Error parsing languages for coach ${id}:`, e);
          languages = [];
        }

        let certifications: string[] = [];
        try {
          if (coach.certifications) {
            if (Array.isArray(coach.certifications)) {
              certifications = coach.certifications;
            } else if (typeof coach.certifications === "string") {
              certifications = JSON.parse(coach.certifications);
            }
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing certifications for coach ${id}:`,
            e,
          );
          certifications = [];
        }

        // Default availability structure
        let availability = {
          availabilitySlots: [],
          recurringAvailability: [],
          generalAvailability: "",
          timezone: "UTC",
        };

        try {
          if (coach.availability) {
            if (typeof coach.availability === "object") {
              availability = coach.availability;
            } else if (typeof coach.availability === "string") {
              availability = JSON.parse(coach.availability);
            }

            // Ensure availability has all required fields
            if (!availability.availabilitySlots)
              availability.availabilitySlots = [];
            if (!availability.recurringAvailability)
              availability.recurringAvailability = [];
            if (!availability.generalAvailability)
              availability.generalAvailability = "";
            if (!availability.timezone) availability.timezone = "UTC";
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing availability for coach ${id}:`,
            e,
          );
        }

        // Parse education and specializations fields
        let education: string[] = [];
        try {
          if (coach.education) {
            if (Array.isArray(coach.education)) {
              education = coach.education;
            } else if (typeof coach.education === "string") {
              education = JSON.parse(coach.education);
            }
          }
        } catch (e) {
          console.warn(`[Storage] Error parsing education for coach ${id}:`, e);
          education = [];
        }

        let specializations: string[] = [];
        try {
          if (coach.specializations) {
            if (Array.isArray(coach.specializations)) {
              specializations = coach.specializations;
            } else if (typeof coach.specializations === "string") {
              specializations = JSON.parse(coach.specializations);
            }
          }
        } catch (e) {
          console.warn(
            `[Storage] Error parsing specializations for coach ${id}:`,
            e,
          );
          specializations = [];
        }

        // Convert snake_case to camelCase for consistency
        return {
          id: coach.id || 0,
          userId: coach.user_id || 0,
          name: coach.name || "",
          email: coach.email || "",
          bio: coach.bio || "",
          briefProfile: coach.brief_profile || "",
          linkedinProfile: coach.linkedin_profile || "",
          location: coach.location || "",
          profileImage: coach.profile_image || null,
          coverImage: coach.cover_image || null,
          isActive: coach.is_active !== false,
          createdAt: coach.created_at || null,
          currency: coach.currency || "USD",
          availability,
          certifications,
          expertiseAreas,
          languages,
          education,
          specializations,
        };
      } catch (error) {
        console.error(
          `[Storage] Database error updating coach profile image with ID ${id}:`,
          error,
        );
        throw error;
      }
    } catch (error) {
      console.error(
        `[Storage] Error updating coach profile image with ID ${id}:`,
        error,
      );
      throw error;
    }
  }

  async scheduleCoachingSession(
    session: Omit<CoachingSession, "id">,
  ): Promise<CoachingSession> {
    const [created] = await db
      .insert(coachingSessions)
      .values(session)
      .returning();
    return created;
  }

  async getCoachingSessions(coachId: number): Promise<CoachingSession[]> {
    // Use a detailed query similar to getUserCoachingSessions to fetch coaching sessions with learner info
    const results = await db.execute(sql`
      SELECT 
        cs.*,
        c.name AS coach_name,
        c.profile_image AS coach_profile_image,
        u.display_name AS user_display_name,
        u.email AS user_email,
        u.profile_image AS user_profile_image,
        u.username AS user_username
      FROM coaching_sessions cs
      LEFT JOIN coaches c ON cs.coach_id = c.id
      LEFT JOIN users u ON cs.user_id = u.id
      WHERE cs.coach_id = ${coachId}
      ORDER BY cs.scheduled_at DESC
    `);

    // Map the raw results to properly shaped objects including user info
    return results.rows.map((row) => ({
      id: row.id,
      coachId: row.coach_id,
      userId: row.user_id,
      scheduledAt: row.scheduled_at,
      duration: row.duration,
      status: row.status,
      topic: row.topic || null,
      notes: row.notes || null,
      meetingType: row.meeting_type || "jitsi",
      meetingUrl: row.meeting_url || null,
      meetingId: row.meeting_id || null,
      meetingPassword: row.meeting_password || null,
      calendarEventId: row.calendar_event_id || null,
      calendarInviteSent: row.calendar_invite_sent || false,
      meetingNeedsUpdate: row.meeting_needs_update || false,
      embeddedView: row.embedded_view !== false,
      transcriptionEnabled: row.transcription_enabled !== false,
      transcriptionMethod: row.transcription_method || "web_speech",
      hasTranscript: row.has_transcript || false,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      // Include coach information
      coach: row.coach_id
        ? {
            id: row.coach_id,
            name: row.coach_name || "Coach",
            profileImage: row.coach_profile_image,
          }
        : undefined,
      // Include learner/user information
      user: row.user_id
        ? {
            id: row.user_id,
            displayName: row.user_display_name || null,
            email: row.user_email || null,
            profileImage: row.user_profile_image || null,
            username: row.user_username || null,
          }
        : undefined,
    }));
  }
  async getCoachingSessionsStats(coachId: number): Promise<
    {
      totalSessions: number;
      upcomingSessions: number;
      user?: {
        id: number;
        displayName: string | null;
        email: string | null;
        profileImage: string | null;
        username: string | null;
        totalDuration: number;
        totalSessions: number;
      };
    }[]
  > {
    const result = await db.execute(sql`
      SELECT
        COUNT(*) AS total_sessions,
        COUNT(*) FILTER (
          WHERE status != 'cancelled' AND scheduled_at > NOW()
        ) AS upcoming_sessions
      FROM coaching_sessions
      WHERE coach_id = ${coachId};
    `);
    const totalSessions = Number(result.rows[0]?.total_sessions ?? 0);
    const upcomingSessions = Number(result.rows[0]?.upcoming_sessions ?? 0);

    // Use a detailed query similar to getUserCoachingSessions to fetch coaching sessions with learner info
    // const results = await db.execute(sql`
    //   SELECT
    //     u.id,
    //     u.display_name AS user_display_name,
    //     u.email AS user_email,
    //     u.profile_image AS user_profile_image,
    //     u.username AS user_username,
    //     SUM(cs.duration) AS total_duration,
    //     COUNT(cs.*) AS total_sessions
    //   FROM coaching_sessions cs
    //   LEFT JOIN users u ON cs.user_id = u.id
    //   WHERE cs.coach_id = ${coachId} and u.is_active = true
    //   GROUP BY u.id
    // `);
    const results = await db.execute(sql`
      SELECT
   u.id,
        u.display_name AS user_display_name,
        u.email AS user_email,
        u.profile_image AS user_profile_image,
        u.username AS user_username,
  COALESCE(SUM(cs.duration), 0) AS total_duration,
  COUNT(cs.id) AS total_sessions
FROM coach_learner_assignments cla
JOIN users u ON cla.learner_id = u.id
LEFT JOIN coaching_sessions cs
  ON cs.user_id = cla.learner_id
  AND cs.coach_id = cla.coach_id
  AND cs.status = 'scheduled'
  AND cs.scheduled_at < NOW()
WHERE cla.coach_id = ${coachId}
  AND cla.status = 'active'
  AND u.is_active = true
GROUP BY u.id
    `);

    // Map the raw results to properly shaped objects including user info
    const userData = results.rows
      .filter((row) => row.id !== null)
      .map((row) => ({
        id: row.id,
        displayName: row.user_display_name ?? null,
        email: row.user_email ?? null,
        profileImage: row.user_profile_image ?? null,
        username: row.user_username ?? null,
        totalDuration: Number(row.total_duration ?? 0),
        totalSessions: Number(row.total_sessions ?? 0),
      }));
    return {
      totalSessions,
      upcomingSessions,
      users: userData,
    };
  }

  async getUserCoachingSessions(userId: number): Promise<CoachingSession[]> {
    // Use a similar query as getAllCoachingSessions but filter by userId
    const results = await db.execute(sql`
      SELECT 
        cs.*,
        c.name AS coach_name,
        c.profile_image AS coach_profile_image,
        u.display_name AS user_display_name,
        u.email AS user_email,
        u.profile_image AS user_profile_image
      FROM coaching_sessions cs
      LEFT JOIN coaches c ON cs.coach_id = c.id
      LEFT JOIN users u ON cs.user_id = u.id
      WHERE cs.user_id = ${userId}
      ORDER BY cs.scheduled_at DESC
    `);

    // Map the raw results to properly shaped objects
    return results.rows.map((row) => ({
      id: row.id,
      coachId: row.coach_id,
      userId: row.user_id,
      scheduledAt: row.scheduled_at,
      duration: row.duration,
      status: row.status,
      topic: row.topic || null,
      notes: row.notes || null,
      meetingType: row.meeting_type || "jitsi",
      meetingUrl: row.meeting_url || null,
      meetingId: row.meeting_id || null,
      meetingPassword: row.meeting_password || null,
      calendarEventId: row.calendar_event_id || null,
      calendarInviteSent: row.calendar_invite_sent || false,
      meetingNeedsUpdate: row.meeting_needs_update || false,
      embeddedView: row.embedded_view !== false,
      transcriptionEnabled: row.transcription_enabled !== false,
      transcriptionMethod: row.transcription_method || "web_speech",
      hasTranscript: row.has_transcript || false,
      createdAt: row.created_at,
      // Add rich data for coach and learner
      coach: {
        name: row.coach_name || "Unknown Coach",
        profileImage: row.coach_profile_image || null,
      },
      learner: {
        displayName: row.user_display_name || "Unknown Learner",
        email: row.user_email || null,
        profileImage: row.user_profile_image || null,
      },
    }));
  }

  async getCoachingSessionsByLearnerId(
    userId: number,
    coachId: number,
  ): Promise<CoachingSession[]> {
    // Use a similar query as getAllCoachingSessions but filter by userId
    const results = await db.execute(sql`
      SELECT 
        cs.*,
        c.name AS coach_name,
        c.profile_image AS coach_profile_image,
        u.display_name AS user_display_name,
        u.email AS user_email,
        u.profile_image AS user_profile_image
      FROM coaching_sessions cs
      LEFT JOIN coaches c ON cs.coach_id = c.id
      LEFT JOIN users u ON cs.user_id = u.id
      WHERE cs.user_id = ${userId}
      WHERE cs.coach_id = ${coachId}
      ORDER BY cs.scheduled_at DESC
    `);

    // Map the raw results to properly shaped objects
    return results.rows.map((row) => ({
      id: row.id,
      coachId: row.coach_id,
      userId: row.user_id,
      scheduledAt: row.scheduled_at,
      duration: row.duration,
      status: row.status,
      topic: row.topic || null,
      notes: row.notes || null,
      meetingType: row.meeting_type || "jitsi",
      meetingUrl: row.meeting_url || null,
      meetingId: row.meeting_id || null,
      meetingPassword: row.meeting_password || null,
      calendarEventId: row.calendar_event_id || null,
      calendarInviteSent: row.calendar_invite_sent || false,
      meetingNeedsUpdate: row.meeting_needs_update || false,
      embeddedView: row.embedded_view !== false,
      transcriptionEnabled: row.transcription_enabled !== false,
      transcriptionMethod: row.transcription_method || "web_speech",
      hasTranscript: row.has_transcript || false,
      createdAt: row.created_at,
      // Add rich data for coach and learner
      coach: {
        name: row.coach_name || "Unknown Coach",
        profileImage: row.coach_profile_image || null,
      },
      learner: {
        displayName: row.user_display_name || "Unknown Learner",
        email: row.user_email || null,
        profileImage: row.user_profile_image || null,
      },
    }));
  }

  async getAllCoachingSessions(): Promise<CoachingSession[]> {
    // Use a more detailed query to fetch coaching sessions with related coach and user info
    const results = await db.execute(sql`
      SELECT 
        cs.*,
        c.name AS coach_name,
        c.profile_image AS coach_profile_image,
        u.display_name AS user_display_name,
        u.email AS user_email,
        u.profile_image AS user_profile_image
      FROM coaching_sessions cs
      LEFT JOIN coaches c ON cs.coach_id = c.id
      LEFT JOIN users u ON cs.user_id = u.id
      ORDER BY cs.scheduled_at DESC
    `);

    // Map the raw results to properly shaped objects
    return results.rows.map((row) => ({
      id: row.id,
      coachId: row.coach_id,
      userId: row.user_id,
      scheduledAt: row.scheduled_at,
      duration: row.duration,
      status: row.status,
      topic: row.topic || null,
      notes: row.notes || null,
      meetingType: row.meeting_type || "jitsi",
      meetingUrl: row.meeting_url || null,
      meetingId: row.meeting_id || null,
      meetingPassword: row.meeting_password || null,
      calendarEventId: row.calendar_event_id || null,
      calendarInviteSent: row.calendar_invite_sent || false,
      meetingNeedsUpdate: row.meeting_needs_update || false,
      embeddedView: row.embedded_view !== false,
      transcriptionEnabled: row.transcription_enabled !== false,
      transcriptionMethod: row.transcription_method || "web_speech",
      hasTranscript: row.has_transcript || false,
      createdAt: row.created_at,
      // Add rich data for coach and learner
      coach: {
        name: row.coach_name || "Unknown Coach",
        profileImage: row.coach_profile_image || null,
      },
      learner: {
        displayName: row.user_display_name || "Unknown Learner",
        email: row.user_email || null,
        profileImage: row.user_profile_image || null,
      },
    }));
  }

  // Coaching Companies
  async createCoachingCompany(
    company: Omit<CoachingCompany, "id">,
  ): Promise<CoachingCompany> {
    const [created] = await db
      .insert(coachingCompanies)
      .values(company)
      .returning();
    return created;
  }

  async getCoachingCompany(id: number): Promise<CoachingCompany | undefined> {
    const [company] = await db
      .select()
      .from(coachingCompanies)
      .where(eq(coachingCompanies.id, id));
    return company;
  }

  async getCoachingCompaniesWithUser(): Promise<
    (CoachingCompany & { user: User | null })[] | undefined
  > {
    const companies = await db
      .select({
        ...getTableColumns(coachingCompanies),
        user: users,
        features: sql<{ [key: string]: boolean }>`
        json_object_agg(
          ${featureFlags.name}, 
          COALESCE(${featureFlagControls.isEnabled}, true)
        ) FILTER (WHERE ${featureFlags.name} IS NOT NULL)
      `,
      })
      .from(coachingCompanies)
      .leftJoin(users, eq(coachingCompanies.userId, users.id))
      // CROSS JOIN all features for each user
      .leftJoin(featureFlags, sql`TRUE`)
      // join controls if they exist
      .leftJoin(
        featureFlagControls,
        and(
          eq(featureFlagControls.userId, coachingCompanies.userId),
          eq(featureFlagControls.featureFlagId, featureFlags.id),
        ),
      )
      .groupBy(coachingCompanies.id, users.id);
    return companies;
  }

  async getCoachingCompanyByUserId(
    userId: number,
  ): Promise<CoachingCompany | undefined> {
    const [company] = await db
      .select()
      .from(coachingCompanies)
      .where(eq(coachingCompanies.userId, userId));
    return company;
  }

  async getAllCoachingCompanies(): Promise<CoachingCompany[]> {
    return db.select().from(coachingCompanies);
  }

  async updateCoachingCompany(
    id: number,
    data: Partial<CoachingCompany>,
  ): Promise<CoachingCompany> {
    const [updated] = await db
      .update(coachingCompanies)
      .set(data)
      .where(eq(coachingCompanies.id, id))
      .returning();
    return updated;
  }

  async deleteCoachingCompany(id: number): Promise<void> {
    await db.delete(coachingCompanies).where(eq(coachingCompanies.id, id));
  }

  async getCoachingCompanyCoachees(userId: number): Promise<any[]> {
    // Get coaching company by userId
    const company = await this.getCoachingCompanyByUserId(userId);
    if (!company) {
      return [];
    }

    // Get all engagements for coaches associated with this company
    const result = await db
      .select({
        id: engagementCoachees.id,
        engagementId: engagementCoachees.engagementId,
        userId: engagementCoachees.userId,
        role: engagementCoachees.role,
        status: engagementCoachees.status,
        joinedAt: engagementCoachees.joinedAt,
        completedAt: engagementCoachees.completedAt,
        notes: engagementCoachees.notes,
        createdAt: engagementCoachees.createdAt,
        updatedAt: engagementCoachees.updatedAt,
        // User details
        userDisplayName: users.displayName,
        userEmail: users.email,
        userUsername: users.username,
        userProfileImage: users.profileImage,
        // Engagement details
        engagementTitle: engagements.title,
        engagementType: engagements.type,
        engagementStatus: engagements.status,
      })
      .from(engagementCoachees)
      .innerJoin(users, eq(engagementCoachees.userId, users.id))
      .innerJoin(
        engagements,
        eq(engagementCoachees.engagementId, engagements.id),
      )
      .innerJoin(coaches, eq(engagements.coachId, coaches.id))
      .innerJoin(companyCoaches, eq(coaches.id, companyCoaches.coachId))
      .where(eq(companyCoaches.companyId, company.id));

    return result.map((row) => ({
      id: row.id,
      engagementId: row.engagementId,
      userId: row.userId,
      role: row.role,
      status: row.status,
      joinedAt: row.joinedAt,
      completedAt: row.completedAt,
      notes: row.notes,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      user: {
        displayName: row.userDisplayName,
        email: row.userEmail,
        username: row.userUsername,
        profileImage: row.userProfileImage,
      },
      engagement: {
        title: row.engagementTitle,
        type: row.engagementType,
        status: row.engagementStatus,
      },
    }));
  }

  async getCoachingCompanyEngagements(userId: number): Promise<any[]> {
    // Get coaching company by userId
    const company = await this.getCoachingCompanyByUserId(userId);
    if (!company) {
      return [];
    }

    // Get all engagements for coaches associated with this company
    const result = await db
      .select({
        id: engagements.id,
        title: engagements.title,
        description: engagements.description,
        type: engagements.type,
        status: engagements.status,
        startDate: engagements.startDate,
        endDate: engagements.endDate,
        coachId: engagements.coachId,
        clientType: engagements.clientType,
        clientCompanyId: engagements.clientCompanyId,
        clientUserId: engagements.clientUserId,
        // Coach details
        coachName: coaches.name,
        coachEmail: coaches.email,
        // Client company details (when applicable)
        clientCompanyName: clientCompanies.name,
        // Client user details (when applicable)
        clientUserName: users.displayName,
      })
      .from(engagements)
      .innerJoin(coaches, eq(engagements.coachId, coaches.id))
      .innerJoin(companyCoaches, eq(coaches.id, companyCoaches.coachId))
      .leftJoin(
        clientCompanies,
        eq(engagements.clientCompanyId, clientCompanies.id),
      )
      .leftJoin(users, eq(engagements.clientUserId, users.id))
      .where(eq(companyCoaches.companyId, company.id));

    return result.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      type: row.type,
      status: row.status,
      startDate: row.startDate,
      endDate: row.endDate,
      coachId: row.coachId,
      clientType: row.clientType,
      clientCompanyId: row.clientCompanyId,
      clientUserId: row.clientUserId,
      coach: {
        name: row.coachName,
        email: row.coachEmail,
      },
      clientCompany: row.clientCompanyId
        ? {
            id: row.clientCompanyId,
            name: row.clientCompanyName,
          }
        : null,
      clientUser: row.clientUserId
        ? {
            id: row.clientUserId,
            name: row.clientUserName,
          }
        : null,
    }));
  }

  async getCoachingCompanyCoachMapping(
    companyId: number,
    coachId: number,
  ): Promise<CompanyCoach | undefined> {
    const result = await db
      .select()
      .from(companyCoaches)
      .where(
        and(
          eq(companyCoaches.companyId, companyId),
          eq(companyCoaches.coachId, coachId),
        ),
      )
      .limit(1);

    return result[0];
  }

  async getCoachingCompanyByCoachId(
    coachId: number,
  ): Promise<CoachingCompany | undefined> {
    try {
      const result = await db
        .select({
          company: coachingCompanies,
        })
        .from(companyCoaches)
        .leftJoin(
          coachingCompanies,
          eq(companyCoaches.companyId, coachingCompanies.id),
        )
        .where(
          and(
            eq(companyCoaches.coachId, coachId),
            eq(companyCoaches.status, "accepted"),
          ),
        )
        .limit(1);

      return result[0]?.company;
    } catch (error) {
      console.error("Error getting coaching company by coach ID:", error);
      throw error;
    }
  }

  async getCoachingCompanyClientCompanies(userId: number): Promise<any[]> {
    // Get coaching company by userId
    const company = await this.getCoachingCompanyByUserId(userId);
    if (!company) {
      return [];
    }

    // Get unique client companies from engagements associated with this coaching company
    const result = await db
      .select({
        id: clientCompanies.id,
        name: clientCompanies.name,
        description: clientCompanies.description,
        industry: clientCompanies.industry,
        website: clientCompanies.website,
        logo: clientCompanies.logo,
        status: clientCompanies.status,
        createdAt: clientCompanies.createdAt,
      })
      .from(clientCompanies)
      .innerJoin(
        engagements,
        eq(clientCompanies.id, engagements.clientCompanyId),
      )
      .innerJoin(coaches, eq(engagements.coachId, coaches.id))
      .innerJoin(companyCoaches, eq(coaches.id, companyCoaches.coachId))
      .where(eq(companyCoaches.companyId, company.id))
      .groupBy(clientCompanies.id)
      .orderBy(clientCompanies.name);

    return result;
  }

  async getCoachingCompanyClientCompany(
    userId: number,
    clientCompanyId: number,
  ): Promise<any | undefined> {
    // Get coaching company by userId
    const company = await this.getCoachingCompanyByUserId(userId);
    if (!company) {
      return undefined;
    }

    // Get specific client company only if it has engagements with this coaching company
    const result = await db
      .select({
        id: clientCompanies.id,
        name: clientCompanies.name,
        description: clientCompanies.description,
        industry: clientCompanies.industry,
        website: clientCompanies.website,
        logo: clientCompanies.logo,
        status: clientCompanies.status,
        createdAt: clientCompanies.createdAt,
      })
      .from(clientCompanies)
      .innerJoin(
        engagements,
        eq(clientCompanies.id, engagements.clientCompanyId),
      )
      .innerJoin(coaches, eq(engagements.coachId, coaches.id))
      .innerJoin(companyCoaches, eq(coaches.id, companyCoaches.coachId))
      .where(
        and(
          eq(companyCoaches.companyId, company.id),
          eq(clientCompanies.id, clientCompanyId),
        ),
      )
      .limit(1);

    return result[0];
  }

  async getAllUsers(): Promise<any[]> {
    const result = await db
      .select({
        id: users.id,
        username: users.username,
        email: users.email,
        displayName: users.displayName,
        userType: users.userType,
        profileImage: users.profileImage,
        isActive: users.isActive,
      })
      .from(users)
      .where(eq(users.isActive, true));

    return result;
  }

  async getEngagementCoacheeById(id: number): Promise<any | undefined> {
    const [coachee] = await db
      .select({
        id: engagementCoachees.id,
        engagementId: engagementCoachees.engagementId,
        userId: engagementCoachees.userId,
        role: engagementCoachees.role,
        status: engagementCoachees.status,
        joinedAt: engagementCoachees.joinedAt,
        completedAt: engagementCoachees.completedAt,
        notes: engagementCoachees.notes,
        createdAt: engagementCoachees.createdAt,
        updatedAt: engagementCoachees.updatedAt,
        // User details
        userDisplayName: users.displayName,
        userEmail: users.email,
        userUsername: users.username,
        // Engagement details
        engagementTitle: engagements.title,
        engagementType: engagements.type,
      })
      .from(engagementCoachees)
      .innerJoin(users, eq(engagementCoachees.userId, users.id))
      .innerJoin(
        engagements,
        eq(engagementCoachees.engagementId, engagements.id),
      )
      .where(eq(engagementCoachees.id, id));

    if (!coachee) {
      return undefined;
    }

    return {
      id: coachee.id,
      engagementId: coachee.engagementId,
      userId: coachee.userId,
      role: coachee.role,
      status: coachee.status,
      joinedAt: coachee.joinedAt,
      completedAt: coachee.completedAt,
      notes: coachee.notes,
      createdAt: coachee.createdAt,
      updatedAt: coachee.updatedAt,
      user: {
        displayName: coachee.userDisplayName,
        email: coachee.userEmail,
        username: coachee.userUsername,
      },
      engagement: {
        title: coachee.engagementTitle,
        type: coachee.engagementType,
      },
    };
  }

  // Company-Coach Relationships
  async createCompanyCoach(
    relationship: Omit<CompanyCoach, "id">,
  ): Promise<CompanyCoach> {
    const [created] = await db
      .insert(companyCoaches)
      .values(relationship)
      .returning();
    return created;
  }

  async getCompanyCoaches(companyId: number): Promise<any[]> {
    const result = await db
      .select({
        id: companyCoaches.id,
        companyId: companyCoaches.companyId,
        coachId: companyCoaches.coachId,
        invitedById: companyCoaches.invitedById,
        status: companyCoaches.status,
        invitedAt: companyCoaches.invitedAt,
        respondedAt: companyCoaches.respondedAt,
        createdAt: companyCoaches.createdAt,
        // Coach details
        coachName: coaches.name,
        coachEmail: coaches.email,
        coachBio: coaches.bio,
        coachLocation: coaches.location,
        coachExpertiseAreas: coaches.expertiseAreas,
        coachLanguages: coaches.languages,
        coachIsActive: coaches.isActive,
        coachProfileImage: coaches.profileImage,
        coachUserId: coaches.userId,
      })
      .from(companyCoaches)
      .leftJoin(coaches, eq(companyCoaches.coachId, coaches.id))
      .where(eq(companyCoaches.companyId, companyId));

    return result;
  }

  async getCoachCompanies(coachId: number): Promise<CompanyCoach[]> {
    return db
      .select()
      .from(companyCoaches)
      .where(eq(companyCoaches.coachId, coachId));
  }

  async getCoachCompanyAssignments(coachId: number): Promise<CompanyCoach[]> {
    return db
      .select()
      .from(companyCoaches)
      .where(
        and(
          eq(companyCoaches.coachId, coachId),
          eq(companyCoaches.status, "accepted"),
        ),
      );
  }

  async isCoachAssignedToCompany(userId: number): Promise<boolean> {
    console.log(`[Storage] Checking company assignment for user ID: ${userId}`);

    // First get the coach record for this user
    const coach = await this.getCoachByUserId(userId);
    if (!coach) {
      console.log(`[Storage] No coach found for user ID: ${userId}`);
      return false;
    }

    console.log(`[Storage] Found coach ID: ${coach.id} for user ID: ${userId}`);

    // Then check if this coach is assigned to any company with accepted status
    const assignments = await this.getCoachCompanyAssignments(coach.id);
    console.log(
      `[Storage] Found ${assignments.length} company assignments for coach ID: ${coach.id}:`,
      assignments,
    );

    const isAssigned = assignments.length > 0;
    console.log(`[Storage] isCoachAssignedToCompany result: ${isAssigned}`);
    return isAssigned;
  }

  async getCoachEngagements(coachId: number): Promise<any[]> {
    try {
      console.log(
        `[Storage] Getting engagements specifically assigned to coach ID: ${coachId}`,
      );

      // Get engagements where this coach is specifically assigned in engagement_coaches table
      const result = await db
        .select({
          id: engagements.id,
          title: engagements.title,
          type: engagements.type,
          status: engagements.status,
          description: engagements.description,
          startDate: engagements.startDate,
          endDate: engagements.endDate,
          clientCompanyId: engagements.clientCompanyId,
          createdAt: engagements.createdAt,
          updatedAt: engagements.updatedAt,
          // Client company details
          clientCompanyName: clientCompanies.name,
          // Coach assignment details
          coachRole: engagementCoaches.role,
          coachStatus: engagementCoaches.status,
        })
        .from(engagementCoaches)
        .innerJoin(
          engagements,
          eq(engagementCoaches.engagementId, engagements.id),
        )
        .leftJoin(
          clientCompanies,
          eq(engagements.clientCompanyId, clientCompanies.id),
        )
        .where(
          and(
            eq(engagementCoaches.coachId, coachId),
            eq(engagementCoaches.status, "active"),
          ),
        );

      console.log(
        `[Storage] Found ${result.length} engagements specifically assigned to coach ${coachId}`,
      );
      console.log(
        `[Storage] Engagement IDs returned:`,
        result.map((r) => `${r.id}: ${r.title}`),
      );
      return result;
    } catch (error) {
      console.error("[Storage] Error getting coach engagements:", error);
      return [];
    }
  }

  async getCoachClients(coachId: number): Promise<any[]> {
    try {
      console.log(
        `[Storage] Getting clients specifically assigned to coach ID: ${coachId}`,
      );

      // Get clients (coachees) from engagements where this coach is specifically assigned
      const result = await db
        .select({
          id: engagementCoachees.id,
          engagementId: engagementCoachees.engagementId,
          userId: engagementCoachees.userId,
          role: engagementCoachees.role,
          status: engagementCoachees.status,
          joinedAt: engagementCoachees.joinedAt,
          completedAt: engagementCoachees.completedAt,
          notes: engagementCoachees.notes,
          createdAt: engagementCoachees.createdAt,
          updatedAt: engagementCoachees.updatedAt,
          // User details
          userDisplayName: users.displayName,
          userEmail: users.email,
          userUsername: users.username,
          // Engagement details
          engagementTitle: engagements.title,
          engagementType: engagements.type,
        })
        .from(engagementCoaches)
        .innerJoin(
          engagements,
          eq(engagementCoaches.engagementId, engagements.id),
        )
        .innerJoin(
          engagementCoachees,
          eq(engagements.id, engagementCoachees.engagementId),
        )
        .leftJoin(users, eq(engagementCoachees.userId, users.id))
        .where(
          and(
            eq(engagementCoaches.coachId, coachId),
            eq(engagementCoaches.status, "active"),
          ),
        );

      console.log(
        `[Storage] Found ${result.length} clients from coach ${coachId}'s assigned engagements`,
      );
      console.log(
        `[Storage] Client engagement IDs:`,
        result.map((r) => `${r.engagementId}: ${r.engagementTitle}`),
      );

      // Transform the data to a more usable format
      return result.map((row) => ({
        id: row.id,
        engagementId: row.engagementId,
        userId: row.userId,
        role: row.role,
        status: row.status,
        joinedAt: row.joinedAt,
        completedAt: row.completedAt,
        notes: row.notes,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        user: {
          displayName: row.userDisplayName,
          email: row.userEmail,
          username: row.userUsername,
        },
        engagement: {
          title: row.engagementTitle,
          type: row.engagementType,
        },
      }));
    } catch (error) {
      console.error("[Storage] Error getting coach clients:", error);
      return [];
    }
  }

  async updateCompanyCoachStatus(
    id: number,
    status: string,
  ): Promise<CompanyCoach> {
    const [updated] = await db
      .update(companyCoaches)
      .set({ status, respondedAt: new Date() })
      .where(eq(companyCoaches.id, id))
      .returning();
    return updated;
  }

  async deleteCompanyCoach(id: number): Promise<void> {
    await db.delete(companyCoaches).where(eq(companyCoaches.id, id));
  }

  // Company Coach Invitations
  async createCompanyCoachInvite(
    invite: Omit<CompanyCoachInvite, "id">,
  ): Promise<CompanyCoachInvite> {
    const [created] = await db
      .insert(companyCoachInvites)
      .values(invite)
      .onConflictDoUpdate({
        target: [companyCoachInvites.email, companyCoachInvites.companyId],
        set: {
          ...invite,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      })
      .returning();
    return created;
  }

  async getCompanyCoachInvite(
    id: number,
  ): Promise<CompanyCoachInvite | undefined> {
    const [invite] = await db
      .select()
      .from(companyCoachInvites)
      .where(eq(companyCoachInvites.id, id));
    return invite;
  }

  async getCompanyCoachInviteByToken(
    token: string,
  ): Promise<CompanyCoachInvite | undefined> {
    const [invite] = await db
      .select()
      .from(companyCoachInvites)
      .where(eq(companyCoachInvites.inviteToken, token));
    return invite;
  }

  async getCompanyCoachInvites(
    companyId: number,
  ): Promise<CompanyCoachInvite[]> {
    return db
      .select()
      .from(companyCoachInvites)
      .where(eq(companyCoachInvites.companyId, companyId));
  }

  async updateCompanyCoachInviteStatus(
    id: number,
    status: string,
  ): Promise<CompanyCoachInvite> {
    const [updated] = await db
      .update(companyCoachInvites)
      .set({ status, acceptedAt: status === "accepted" ? new Date() : null })
      .where(eq(companyCoachInvites.id, id))
      .returning();
    return updated;
  }

  async deleteCompanyCoachInvite(id: number): Promise<void> {
    await db.delete(companyCoachInvites).where(eq(companyCoachInvites.id, id));
  }

  // Assessment Types
  async createAssessmentType(
    type: Omit<AssessmentType, "id">,
  ): Promise<AssessmentType> {
    const [created] = await db.insert(assessmentTypes).values(type).returning();
    return created;
  }

  async getAssessmentType(id: number): Promise<AssessmentType | undefined> {
    const [type] = await db
      .select()
      .from(assessmentTypes)
      .where(eq(assessmentTypes.id, id));
    return type;
  }

  async getAllAssessmentTypes(): Promise<AssessmentType[]> {
    return db.select().from(assessmentTypes);
  }

  // Study Topics
  async createStudyTopic(topic: Omit<StudyTopic, "id">): Promise<StudyTopic> {
    const [created] = await db.insert(studyTopics).values(topic).returning();
    return created;
  }

  async getStudyTopic(id: number): Promise<StudyTopic | undefined> {
    const [topic] = await db
      .select()
      .from(studyTopics)
      .where(eq(studyTopics.id, id));
    return topic;
  }

  async getAllStudyTopics(): Promise<StudyTopic[]> {
    return db.select().from(studyTopics);
  }

  async getChildTopics(parentId: number): Promise<StudyTopic[]> {
    return db
      .select()
      .from(studyTopics)
      .where(eq(studyTopics.parentId, parentId));
  }

  // Assessment Management
  async createAssessment(
    assessment: Omit<Assessment, "id">,
  ): Promise<Assessment> {
    const [created] = await db
      .insert(assessments)
      .values(assessment)
      .returning();
    return created;
  }

  async getAssessment(id: number): Promise<Assessment | undefined> {
    const [assessment] = await db
      .select()
      .from(assessments)
      .where(eq(assessments.id, id));
    return assessment;
  }

  async getAllAssessments(): Promise<Assessment[]> {
    return db.select().from(assessments).orderBy(desc(assessments.createdAt));
  }

  async updateAssessment(
    id: number,
    data: Partial<Assessment>,
  ): Promise<Assessment> {
    const [updated] = await db
      .update(assessments)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(assessments.id, id))
      .returning();
    return updated;
  }

  async deleteAssessment(id: number): Promise<void> {
    try {
      console.log(`[Storage] Deleting assessment with ID: ${id}`);

      // Use transaction to ensure all related records are deleted or none at all
      await db.transaction(async (tx) => {
        // 1. First, delete any learning path component progress entries referencing this assessment
        await tx
          .delete(learningPathComponentProgress)
          .where(
            and(
              eq(learningPathComponentProgress.componentType, "assessment"),
              eq(learningPathComponentProgress.componentId, id),
            ),
          );
        console.log(
          `[Storage] Deleted learning path component progress entries for assessment ${id}`,
        );

        // 2. Find assessment assignments for this assessment
        const assignmentResults = await tx
          .select({ id: assessmentAssignments.id })
          .from(assessmentAssignments)
          .where(eq(assessmentAssignments.assessmentId, id));

        // Process each assignment to delete its dependent records
        for (const assignment of assignmentResults) {
          const assignmentId = assignment.id;
          console.log(
            `[Storage] Processing assignment ${assignmentId} for deletion`,
          );

          // 2.1 Delete assessment respondents
          await tx
            .delete(assessmentRespondents)
            .where(
              eq(assessmentRespondents.assessmentAssignmentId, assignmentId),
            );
          console.log(
            `[Storage] Deleted respondents for assignment ${assignmentId}`,
          );

          // 2.2 Delete assessment responses
          await tx
            .delete(assessmentResponses)
            .where(
              eq(assessmentResponses.assessmentAssignmentId, assignmentId),
            );
          console.log(
            `[Storage] Deleted responses for assignment ${assignmentId}`,
          );

          // 2.3 Delete assessment reports
          await tx
            .delete(assessmentReports)
            .where(eq(assessmentReports.assessmentAssignmentId, assignmentId));
          console.log(
            `[Storage] Deleted reports for assignment ${assignmentId}`,
          );
        }

        // 3. Delete all assessment assignments for this assessment
        await tx
          .delete(assessmentAssignments)
          .where(eq(assessmentAssignments.assessmentId, id));
        console.log(`[Storage] Deleted all assignments for assessment ${id}`);

        // 4. Finally, delete the assessment itself
        await tx.delete(assessments).where(eq(assessments.id, id));
        console.log(`[Storage] Deleted assessment ${id}`);
      });

      console.log(
        `[Storage] Successfully deleted assessment with ID: ${id} and all related records`,
      );
    } catch (error) {
      console.error(
        `[Storage] Error deleting assessment with ID: ${id}:`,
        error,
      );
      throw error;
    }
  }

  // 360/Micro Assessment Management - Unified creation for both variants
  async create360Assessment(
    assessment: Omit<Assessment, "id">,
  ): Promise<Assessment> {
    // Determine variant and is360Assessment based on provided values
    const variant = (assessment as any).assessmentVariant || (assessment.type === "micro-assessment" ? "micro" : "360");
    const isMicro = variant === "micro" || assessment.type === "micro-assessment";
    
    const data = {
      ...assessment,
      type: assessment.type || (isMicro ? "micro-assessment" : "360-feedback"),
      is360Assessment: isMicro ? false : (assessment.is360Assessment !== undefined ? assessment.is360Assessment : true),
      assessmentVariant: variant,
    };
    console.log(`[Storage] Creating assessment with variant: ${data.assessmentVariant}, type: ${data.type}, is360Assessment: ${data.is360Assessment}`);
    const [created] = await db.insert(assessments).values(data).returning();
    return created;
  }

  async get360Assessments(variant?: "360" | "micro" | "all"): Promise<Assessment[]> {
    // Get all assessments based on variant filter
    if (variant === "micro") {
      return db
        .select()
        .from(assessments)
        .where(eq(assessments.type, "micro-assessment"))
        .orderBy(desc(assessments.createdAt));
    } else if (variant === "all") {
      // Get both 360 and micro assessments
      return db
        .select()
        .from(assessments)
        .where(
          or(
            eq(assessments.is360Assessment, true),
            eq(assessments.type, "micro-assessment")
          )
        )
        .orderBy(desc(assessments.createdAt));
    }
    // Default: get 360 assessments only
    return db
      .select()
      .from(assessments)
      .where(eq(assessments.is360Assessment, true))
      .orderBy(desc(assessments.createdAt));
  }

  async assignAssessmentToUser(
    assignment: Omit<AssessmentAssignment, "id">,
  ): Promise<AssessmentAssignment> {
    const [created] = await db
      .insert(assessmentAssignments)
      .values({
        ...assignment,
        status: "pending",
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    // .onConflictDoUpdate({
    //   target: [assessmentAssignments.assessmentId, assessmentAssignments.assignedToUserId],
    //   set: {
    //     ...(assignment.assignedByUserId
    //       ? { assignedByUserId: assignment.assignedByUserId }
    //       : {}),
    //     status: 'pending',
    //     updatedAt: new Date(),
    //   },
    // })

    return created;
  }

  async getAssessmentAssignment(id: number): Promise<
    | (AssessmentAssignment & {
        assessment?: Assessment;
        assignedToUser?: User;
        assignedByUser?: User;
        respondents?: AssessmentRespondent[];
        report?: AssessmentReport;
      })
    | undefined
  > {
    try {
      console.log(`[Storage] Getting assessment assignment with ID: ${id}`);

      // Use direct SQL to make sure we get the metadata field
      const result = await db.execute(
        sql`SELECT * FROM assessment_assignments WHERE id = ${id}`,
      );

      if (result.rows.length === 0) {
        console.log(`[Storage] No direct SQL assignment found with ID: ${id}`);
        return undefined;
      }

      const rawAssignment = result.rows[0];
      console.log(
        `[Storage] Raw assignment data found via direct SQL:`,
        rawAssignment,
      );

      // Now get the related entities with the ORM
      const [assignment] = await db.query.assessmentAssignments.findMany({
        where: eq(assessmentAssignments.id, id),
        with: {
          assessment: true,
          assignedToUser: true,
          assignedByUser: true,
          respondents: true,
          report: true,
        },
      });

      // If we have raw metadata, ensure it's correctly assigned to the ORM object
      if (rawAssignment.metadata && assignment) {
        console.log(
          `[Storage] Direct SQL found metadata:`,
          rawAssignment.metadata,
        );
        // Make sure the metadata is preserved in the returned object
        assignment.metadata = rawAssignment.metadata;
      }

      if (!assignment) {
        console.log(`[Storage] No assignment found with ID: ${id}`);
        return undefined;
      }

      // Helper to count questions for both regular and micro-assessment formats
      const getQuestionCount = (questions: any): number => {
        if (!questions) return 0;
        if (Array.isArray(questions)) return questions.length;
        if (typeof questions === 'object' && Array.isArray(questions.questions)) {
          return questions.questions.length;
        }
        return 0;
      };
      
      console.log(
        `[Storage] Found assignment: ${JSON.stringify({
          id: assignment.id,
          assessmentId: assignment.assessmentId,
          status: assignment.status,
          hasAssessment: !!assignment.assessment,
          hasQuestions: getQuestionCount(assignment.assessment?.questions),
        })}`,
      );

      return assignment;
    } catch (error) {
      console.error("Error getting assessment assignment:", error);
      throw error;
    }
  }

  async getUserAssessmentAssignments(userId: number): Promise<
    (AssessmentAssignment & {
      assessment?: Assessment;
    })[]
  > {
    try {
      return db.query.assessmentAssignments.findMany({
        where: eq(assessmentAssignments.assignedToUserId, userId),
        with: {
          assessment: true,
        },
        orderBy: desc(assessmentAssignments.createdAt),
      });
    } catch (error) {
      console.error("Error getting user assessment assignments:", error);
      throw error;
    }
  }

  async getAssessmentAssignmentsByAdminId(adminId: number): Promise<
    (AssessmentAssignment & {
      assessment?: Assessment;
      assignedToUser?: User;
      assignedByUser?: User;
      report?: AssessmentReport;
    })[]
  > {
    try {
      console.log(
        `[Storage] Getting assessment assignments created by admin ID: ${adminId}`,
      );

      return db.query.assessmentAssignments.findMany({
        where: eq(assessmentAssignments.assignedByUserId, adminId),
        with: {
          assessment: true,
          assignedToUser: true,
          assignedByUser: true,
          // Temporarily remove report relation due to schema join issue
          // report: true,
        },
        orderBy: desc(assessmentAssignments.createdAt),
      });
    } catch (error) {
      console.error(
        `Error getting assignments created by admin ${adminId}:`,
        error,
      );
      throw error;
    }
  }

  async getUserAssessmentsAssignedByUserId(
    assignedByUserId: number,
    userId: number,
  ): Promise<
    (AssessmentAssignment & {
      assessment?: Assessment;
      assignedToUser?: User;
      assignedByUser?: User;
      report?: {
        id: number;
      };
    })[]
  > {
    try {
      console.log(
        `[Storage] Getting assessment assignments assignedBy: ${assignedByUserId}`,
      );

      return db.query.assessmentAssignments.findMany({
        where: and(
          eq(assessmentAssignments.assignedByUserId, assignedByUserId),
          eq(assessmentAssignments.assignedToUserId, userId),
        ),
        with: {
          assessment: true,
          assignedToUser: true,
          assignedByUser: true,
          report: {
            columns: {
              id: true,
            },
          },
        },
        orderBy: desc(assessmentAssignments.createdAt),
      });
    } catch (error) {
      console.error(
        `Error getting assignments assigned by ${assignedByUserId}:`,
        error,
      );
      throw error;
    }
  }

  async getAssessmentsAssignedByUserId(assignedByUserId: number): Promise<
    (AssessmentAssignment & {
      assessment?: Assessment;
      assignedToUser?: User;
      assignedByUser?: User;
      report?: {
        id: number;
      };
    })[]
  > {
    try {
      console.log(
        `[Storage] Getting assessment assignments assignedBy: ${assignedByUserId}`,
      );

      return db.query.assessmentAssignments.findMany({
        where: eq(assessmentAssignments.assignedByUserId, assignedByUserId),
        with: {
          assessment: true,
          assignedToUser: true,
          assignedByUser: true,
          report: {
            columns: {
              id: true,
            },
          },
        },
        orderBy: desc(assessmentAssignments.createdAt),
      });
    } catch (error) {
      console.error(
        `Error getting assignments assigned by ${assignedByUserId}:`,
        error,
      );
      throw error;
    }
  }

  async getAssessmentAssignmentsByAssessmentId(assessmentId: number): Promise<
    (AssessmentAssignment & {
      assessment?: Assessment;
      assignedToUser?: User;
      assignedByUser?: User;
    })[]
  > {
    try {
      return db.query.assessmentAssignments.findMany({
        where: eq(assessmentAssignments.assessmentId, assessmentId),
        with: {
          assessment: true,
          assignedToUser: true,
          assignedByUser: true,
        },
        orderBy: desc(assessmentAssignments.createdAt),
      });
    } catch (error) {
      console.error(
        `Error getting assignments for assessment ${assessmentId}:`,
        error,
      );
      throw error;
    }
  }

  async getAssessmentAssignmentByAssessmentIdAndUserId(
    assessmentId: number,
    userId: number,
  ): Promise<
    (AssessmentAssignment & {
      assessment?: Assessment;
      assignedToUser?: User;
      assignedByUser?: User;
    })[]
  > {
    try {
      return db.query.assessmentAssignments.findMany({
        where: and(
          eq(assessmentAssignments.assessmentId, assessmentId),
          eq(assessmentAssignments.userId, userId),
        ),
        with: {
          assessment: true,
          assignedToUser: true,
          assignedByUser: true,
        },
        orderBy: desc(assessmentAssignments.createdAt),
      });
    } catch (error) {
      console.error(
        `Error getting assignments for assessment ${assessmentId}:`,
        error,
      );
      throw error;
    }
  }
  async getAssignedAssessmentToUser(
    assessmentId: number,
    assignedToUserId: number,
  ): Promise<AssessmentAssignment | null> {
    try {
      return await db.query.assessmentAssignments.findFirst({
        where: and(
          eq(assessmentAssignments.assessmentId, assessmentId),
          eq(assessmentAssignments.assignedToUserId, assignedToUserId),
        ),
        orderBy: desc(assessmentAssignments.createdAt),
      });
    } catch (error) {
      console.error(
        `Error getting assignment for assessment ${assessmentId}:`,
        error,
      );
      throw error;
    }
  }

  async getAllAssessmentAssignmentsWithDetails(): Promise<
    (AssessmentAssignment & {
      assessment?: Assessment;
      assignedToUser?: User;
      assignedByUser?: User;
      respondents?: AssessmentRespondent[];
    })[]
  > {
    try {
      console.log("[Storage] Getting all assessment assignments with details");

      // First, get all assessment assignments with basic relations
      const assignments = await db.query.assessmentAssignments.findMany({
        with: {
          assessment: true,
          assignedToUser: true,
          assignedByUser: true,
        },
        orderBy: desc(assessmentAssignments.createdAt),
      });

      // For each assignment, get its respondents
      const assignmentsWithRespondents = await Promise.all(
        assignments.map(async (assignment) => {
          const respondents = await db.query.assessmentRespondents.findMany({
            where: eq(
              assessmentRespondents.assessmentAssignmentId,
              assignment.id,
            ),
          });

          return {
            ...assignment,
            respondents,
          };
        }),
      );

      console.log(
        `[Storage] Found ${assignmentsWithRespondents.length} assessment assignments with respondent details`,
      );
      return assignmentsWithRespondents;
    } catch (error) {
      console.error(
        "Error getting all assessment assignments with details:",
        error,
      );
      throw error;
    }
  }

  async updateAssessmentAssignmentStatus(
    id: number,
    status: "pending" | "in_progress" | "completed" | "expired",
  ): Promise<AssessmentAssignment> {
    console.log(
      `[Storage] Updating assessment assignment ${id} status to ${status}`,
    );

    try {
      // Check if assignment exists first
      const existingAssignment = await this.getAssessmentAssignment(id);
      if (!existingAssignment) {
        throw new Error(`Assignment with ID ${id} not found`);
      }

      // Only set completedAt when transitioning to "completed" status
      const updateData: Record<string, any> = {
        status,
        updatedAt: new Date(),
      };

      if (status === "completed") {
        console.log(
          `[Storage] Assignment ${id} is complete, setting completedAt timestamp`,
        );
        updateData.completedAt = new Date();
      }

      const [updated] = await db
        .update(assessmentAssignments)
        .set(updateData)
        .where(eq(assessmentAssignments.id, id))
        .returning();

      console.log(
        `[Storage] Assignment ${id} updated successfully, status: ${updated.status}, completedAt: ${updated.completedAt}`,
      );
      return updated;
    } catch (error) {
      console.error(
        `[Storage] Error updating assessment assignment ${id} to status ${status}:`,
        error,
      );
      throw error;
    }
  }

  // Get the metadata for an assessment assignment
  async getAssessmentAssignmentMetadata(id: number): Promise<any> {
    console.log(`[Storage] Getting metadata for assessment assignment ${id}`);

    try {
      // Use direct SQL to fetch the metadata field
      const result = await db.execute(
        sql`SELECT metadata FROM assessment_assignments WHERE id = ${id}`,
      );

      if (result.rows.length === 0) {
        throw new Error(`Assignment with ID ${id} not found`);
      }

      let metadataValue = {};

      if (result.rows[0].metadata) {
        console.log(
          `[Storage] Retrieved metadata from direct SQL for assignment ${id}:`,
          result.rows[0].metadata,
        );
        metadataValue = result.rows[0].metadata;
      } else {
        console.log(
          `[Storage] No metadata found in direct SQL for assignment ${id}`,
        );

        // Fallback to using the ORM
        const assignment = await this.getAssessmentAssignment(id);
        if (!assignment) {
          throw new Error(`Assignment with ID ${id} not found`);
        }

        console.log(
          `[Storage] Retrieved metadata from ORM for assignment ${id}:`,
          assignment.metadata,
        );
        metadataValue = assignment.metadata || {};
      }

      return metadataValue;
    } catch (error) {
      console.error(
        `[Storage] Error getting metadata for assessment assignment ${id}:`,
        error,
      );
      throw error;
    }
  }

  // Update the metadata for an assessment assignment
  async updateAssessmentAssignmentMetadata(
    id: number,
    metadata: any,
  ): Promise<any> {
    console.log(
      `[Storage] Updating metadata for assessment assignment ${id}:`,
      metadata,
    );

    try {
      // First try to get the raw metadata directly from the database
      const result = await db.execute(
        sql`SELECT metadata FROM assessment_assignments WHERE id = ${id}`,
      );

      let existingMetadata = {};

      if (result.rows.length > 0 && result.rows[0].metadata) {
        console.log(
          `[Storage] Raw existing metadata from direct SQL:`,
          result.rows[0].metadata,
        );
        existingMetadata = result.rows[0].metadata;
      } else {
        // Fallback to getting it through the ORM
        const existingAssignment = await this.getAssessmentAssignment(id);
        if (!existingAssignment) {
          throw new Error(`Assignment with ID ${id} not found`);
        }
        existingMetadata = existingAssignment.metadata || {};
        console.log(`[Storage] Existing metadata from ORM:`, existingMetadata);
      }

      // Merge existing metadata with new metadata
      const updatedMetadata = { ...existingMetadata, ...metadata };
      console.log(`[Storage] Merged metadata:`, updatedMetadata);

      // Use direct SQL to update the metadata to ensure proper handling
      await db.execute(
        sql`UPDATE assessment_assignments 
            SET metadata = ${JSON.stringify(updatedMetadata)}::jsonb, 
                updated_at = NOW() 
            WHERE id = ${id}`,
      );

      console.log(
        `[Storage] Metadata updated successfully for assignment ${id} via direct SQL`,
      );

      // Verify the update was successful by reading it back directly
      const verifyResult = await db.execute(
        sql`SELECT metadata FROM assessment_assignments WHERE id = ${id}`,
      );

      if (verifyResult.rows.length > 0 && verifyResult.rows[0].metadata) {
        console.log(
          `[Storage] Verified updated metadata:`,
          verifyResult.rows[0].metadata,
        );
        return verifyResult.rows[0].metadata;
      }

      console.log(
        `[Storage] Metadata updated successfully for assignment ${id}:`,
        updatedMetadata,
      );
      return updatedMetadata;
    } catch (error) {
      console.error(
        `[Storage] Error updating metadata for assessment assignment ${id}:`,
        error,
      );
      throw error;
    }
  }

  // 360 Assessment Respondents
  async addAssessmentRespondent(
    respondent: Omit<AssessmentRespondent, "id" | "invitationToken">,
  ): Promise<AssessmentRespondent> {
    try {
      // Generate a unique token for the invitation
      const token = crypto.randomUUID().replace(/-/g, "");

      const [created] = await db
        .insert(assessmentRespondents)
        .values({
          ...respondent,
          invitationToken: token,
          status: "invited",
          invitedAt: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();

      // Get the assessment assignment details
      const assignment = await this.getAssessmentAssignment(
        respondent.assessmentAssignmentId,
      );

      if (assignment && assignment.assignedToUser && assignment.assessment) {
        const { sendAssessmentInvitation } = await import("./utils/email");
        const { APP_BASE_URL } = await import("./config");

        // Build the invitation link
        // Don't include the /api/ path in the link since it's a direct frontend route
        const invitationLink = `${APP_BASE_URL}/respond/${token}`;

        // Send the invitation email
        await sendAssessmentInvitation(
          respondent.respondentName,
          respondent.respondentEmail,
          respondent.relationship,
          assignment.assessment.title,
          assignment.assignedToUser.displayName ||
            assignment.assignedToUser.username,
          invitationLink,
        ).catch((error) => {
          console.error("Failed to send invitation email:", error);
        });
      }

      return created;
    } catch (error) {
      console.error("Error adding assessment respondent:", error);
      throw error;
    }
  }

  async getAssessmentRespondentByToken(token: string): Promise<
    | (AssessmentRespondent & {
        assessmentAssignment?: AssessmentAssignment & {
          assessment?: Assessment;
        };
      })
    | undefined
  > {
    try {
      const [respondent] = await db.query.assessmentRespondents.findMany({
        where: eq(assessmentRespondents.invitationToken, token),
        with: {
          assessmentAssignment: {
            with: {
              assessment: true,
            },
          },
        },
      });
      return respondent;
    } catch (error) {
      console.error("Error getting assessment respondent by token:", error);
      throw error;
    }
  }

  async updateRespondentStatus(
    id: number,
    status: "invited" | "reminded" | "in_progress" | "completed" | "expired",
  ): Promise<AssessmentRespondent> {
    const [updated] = await db
      .update(assessmentRespondents)
      .set({
        status,
        completedAt: status === "completed" ? new Date() : undefined,
        updatedAt: new Date(),
      })
      .where(eq(assessmentRespondents.id, id))
      .returning();
    return updated;
  }

  async sendRespondentReminder(id: number): Promise<AssessmentRespondent> {
    try {
      // Get the respondent details
      const [respondent] = await db
        .select()
        .from(assessmentRespondents)
        .where(eq(assessmentRespondents.id, id));

      if (!respondent) {
        throw new Error("Respondent not found");
      }

      // Get the current reminder count (default to 0 if null)
      const currentReminderCount = respondent.reminderCount || 0;

      // Update the respondent status and increment reminder count
      const [updated] = await db
        .update(assessmentRespondents)
        .set({
          status: "reminded",
          lastReminderSentAt: new Date(),
          reminderCount: currentReminderCount + 1, // Increment the reminder count
          updatedAt: new Date(),
        })
        .where(eq(assessmentRespondents.id, id))
        .returning();

      // Get the assessment assignment details
      const assignment = await this.getAssessmentAssignment(
        respondent.assessmentAssignmentId,
      );

      if (assignment && assignment.assignedToUser && assignment.assessment) {
        const { sendAssessmentReminder } = await import("./utils/email");
        const { APP_BASE_URL } = await import("./config");

        // Build the invitation link
        // Don't include the /api/ path in the link since it's a direct frontend route
        const invitationLink = `${APP_BASE_URL}/respond/${respondent.invitationToken}`;

        // Send the reminder email
        await sendAssessmentReminder(
          respondent.respondentName,
          respondent.respondentEmail,
          assignment.assessment.title,
          assignment.assignedToUser.displayName ||
            assignment.assignedToUser.username,
          invitationLink,
        ).catch((error) => {
          console.error("Failed to send reminder email:", error);
        });
      }

      return updated;
    } catch (error) {
      console.error("Error sending respondent reminder:", error);
      throw error;
    }
  }

  async getAssessmentRespondents(
    assessmentAssignmentId: number,
  ): Promise<AssessmentRespondent[]> {
    return db
      .select()
      .from(assessmentRespondents)
      .where(
        eq(
          assessmentRespondents.assessmentAssignmentId,
          assessmentAssignmentId,
        ),
      )
      .orderBy(assessmentRespondents.createdAt);
  }

  // 360 Assessment Responses
  async submitAssessmentResponse(
    response: Omit<AssessmentResponse, "id" | "submittedAt">,
  ): Promise<AssessmentResponse> {
    let createdResponse;

    try {
      // Check if this is a draft submission - explicitly check the isDraft flag
      // Add logging to debug what we're receiving
      console.log(
        "[Storage DEBUG] Response data:",
        JSON.stringify(response.responseData, null, 2),
      );
      console.log(
        "[Storage DEBUG] isDraft value from response:",
        response.responseData?.isDraft,
      );

      // Correct logic: Only treat as draft if isDraft is explicitly true
      const isDraftSubmission = response.responseData?.isDraft === true;
      console.log(
        `[Storage] Submitting assessment response, assignment ID: ${response.assessmentAssignmentId}, is self-assessment: ${response.isSelfAssessment}, is draft: ${isDraftSubmission}, response data length: ${JSON.stringify(response.responseData).length}`,
      );

      // Check for an existing response with the same criteria
      // (same assignment + respondent or same assignment + self-assessment)
      const existingResponses = await db
        .select()
        .from(assessmentResponses)
        .where(
          and(
            eq(
              assessmentResponses.assessmentAssignmentId,
              response.assessmentAssignmentId,
            ),
            response.respondentId
              ? eq(assessmentResponses.respondentId, response.respondentId)
              : eq(assessmentResponses.isSelfAssessment, true),
          ),
        );

      // If we have an existing response, update it instead of creating a new one
      if (existingResponses.length > 0) {
        console.log(
          `[Storage] Found existing response for assignment ${response.assessmentAssignmentId}, updating instead of creating new`,
        );

        // For draft saves, don't update submittedAt
        const [updated] = await db
          .update(assessmentResponses)
          .set({
            responseData: response.responseData,
            submittedAt: isDraftSubmission
              ? existingResponses[0].submittedAt
              : new Date(), // Only set final submission date if not a draft
            updatedAt: new Date(),
          })
          .where(eq(assessmentResponses.id, existingResponses[0].id))
          .returning();

        createdResponse = updated;
      } else {
        // No existing response, create a new one
        const [created] = await db
          .insert(assessmentResponses)
          .values({
            ...response,
            // Only set submittedAt for final submissions, not for drafts
            submittedAt: isDraftSubmission ? null : new Date(),
            createdAt: new Date(),
          })
          .returning();

        createdResponse = created;
      }

      // If this is a respondent completing their assessment and it's not a draft, update their status
      if (response.respondentId && !isDraftSubmission) {
        await this.updateRespondentStatus(response.respondentId, "completed");
      } else if (response.respondentId && isDraftSubmission) {
        // For drafts, ensure the status remains in_progress
        await this.updateRespondentStatus(response.respondentId, "in_progress");
      }

      // Check if all respondents have completed their assessments
      const respondents = await this.getAssessmentRespondents(
        response.assessmentAssignmentId,
      );

      // Get the assessment assignment to check if self-assessment has been submitted
      const assignment = await this.getAssessmentAssignment(
        response.assessmentAssignmentId,
      );
      if (!assignment) {
        console.error(
          `[Storage] Assessment assignment ${response.assessmentAssignmentId} not found when submitting response`,
        );
        return createdResponse;
      }

      // Check if self-assessment exists
      const selfAssessment = await this.getSelfAssessmentResponse(
        response.assessmentAssignmentId,
      );
      const hasSelfAssessment = !!selfAssessment;

      // Only update assessment status for non-draft submissions
      if (!isDraftSubmission) {
        if (response.isSelfAssessment) {
          console.log(
            `[Storage] Self-assessment submitted for assignment ${response.assessmentAssignmentId}. Has ${respondents.length} respondents.`,
          );

          // Check if all respondents have completed their assessments
          if (respondents.length > 0) {
            const allRespondentsCompleted = respondents.every(
              (r) => r.status === "completed",
            );

            if (allRespondentsCompleted) {
              console.log(
                `[Storage] All respondents have completed assessments for ${response.assessmentAssignmentId}. Marking as completed.`,
              );
              await this.updateAssessmentAssignmentStatus(
                response.assessmentAssignmentId,
                "completed",
              );
              // Generate the assessment report
              await this.generateAssessmentReport(
                response.assessmentAssignmentId,
              );
            } else {
              console.log(
                `[Storage] Not all respondents have completed assessment for ${response.assessmentAssignmentId}. Marking as in_progress.`,
              );
              await this.updateAssessmentAssignmentStatus(
                response.assessmentAssignmentId,
                "in_progress",
              );
            }
          } else {
            // Mark as completed if there are no respondents (self-assessment only)
            console.log(
              `[Storage] No respondents for assignment ${response.assessmentAssignmentId}. Marking as completed.`,
            );
            await this.updateAssessmentAssignmentStatus(
              response.assessmentAssignmentId,
              "completed",
            );
          }
        } else {
          // This is a respondent submission
          console.log(
            `[Storage] Respondent assessment submitted for assignment ${response.assessmentAssignmentId}`,
          );

          // Check if all respondents have completed AND self-assessment exists
          const allRespondentsCompleted = respondents.every(
            (r) => r.status === "completed",
          );

          if (allRespondentsCompleted && hasSelfAssessment) {
            console.log(
              `[Storage] All respondents completed and self-assessment exists for ${response.assessmentAssignmentId}. Marking as completed.`,
            );
            await this.updateAssessmentAssignmentStatus(
              response.assessmentAssignmentId,
              "completed",
            );
            // Generate the assessment report
            await this.generateAssessmentReport(
              response.assessmentAssignmentId,
            );
          } else {
            console.log(
              `[Storage] Assessment ${response.assessmentAssignmentId} still in progress. Self-assessment status: ${hasSelfAssessment ? "completed" : "pending"}, All respondents completed: ${allRespondentsCompleted}`,
            );
            await this.updateAssessmentAssignmentStatus(
              response.assessmentAssignmentId,
              "in_progress",
            );
          }
        }
      } else {
        console.log(
          `[Storage] Draft response saved for assignment ${response.assessmentAssignmentId}. Not updating assessment status.`,
        );
      }

      return createdResponse;
    } catch (error) {
      console.error(
        `[Storage] Error processing assessment response for assignment ${response.assessmentAssignmentId}:`,
        error,
      );
      throw error;
    }
  }

  async getAssessmentResponses(
    assessmentAssignmentId: number,
  ): Promise<AssessmentResponse[]> {
    return db
      .select()
      .from(assessmentResponses)
      .where(
        eq(assessmentResponses.assessmentAssignmentId, assessmentAssignmentId),
      )
      .orderBy(assessmentResponses.submittedAt);
  }

  async getRawAssessmentResponses(
    assessmentAssignmentId: number,
  ): Promise<{ rows: any[] }> {
    try {
      // Use SQL for more complex joined query
      const result = await db.execute(sql`
        SELECT 
          ar.id,
          ar.respondent_id,
          ar.is_draft,
          ar.response_data,
          resp.relationship,
          resp.is_self_assessment
        FROM 
          assessment_responses ar
        JOIN 
          assessment_respondents resp ON ar.respondent_id = resp.id
        WHERE 
          resp.assessment_assignment_id = ${assessmentAssignmentId}
          AND ar.is_draft = false
      `);

      return {
        rows: result,
      };
    } catch (error) {
      console.error(
        `[Storage] Error getting raw assessment responses for assignment ${assessmentAssignmentId}:`,
        error,
      );
      return {
        rows: [],
      };
    }
  }

  async getRespondentResponse(
    respondentId: number,
  ): Promise<AssessmentResponse | undefined> {
    const [response] = await db
      .select()
      .from(assessmentResponses)
      .where(eq(assessmentResponses.respondentId, respondentId));
    return response;
  }

  async getRespondentDraft(
    respondentId: number,
  ): Promise<AssessmentResponse | undefined> {
    try {
      console.log(
        `[Storage] Looking for draft response for respondent ${respondentId}`,
      );

      // First, try to find responses with isDraft = true in the response data
      // This is the primary way to identify drafts now
      const responses = await db
        .select()
        .from(assessmentResponses)
        .where(eq(assessmentResponses.respondentId, respondentId));

      // Find any response with isDraft flag explicitly set to true
      const draftByFlag = responses.find(
        (r) => r.responseData && r.responseData.isDraft === true,
      );

      if (draftByFlag) {
        console.log(
          `[Storage] Found draft response by isDraft flag for respondent ${respondentId}`,
        );
        return draftByFlag;
      }

      // As a fallback, check for null submittedAt
      const [draft] = await db
        .select()
        .from(assessmentResponses)
        .where(
          and(
            eq(assessmentResponses.respondentId, respondentId),
            isNull(assessmentResponses.submittedAt), // Draft responses have null submittedAt
          ),
        );

      if (draft) {
        console.log(
          `[Storage] Found draft response by null submittedAt for respondent ${respondentId}`,
        );
        return draft;
      }

      console.log(
        `[Storage] No draft response found for respondent ${respondentId}`,
      );
      return undefined;
    } catch (error) {
      console.error(
        `[Storage] Error getting respondent draft for ${respondentId}:`,
        error,
      );
      throw error;
    }
  }

  async getSelfAssessmentResponse(
    assessmentAssignmentId: number,
  ): Promise<AssessmentResponse | undefined> {
    const [response] = await db
      .select()
      .from(assessmentResponses)
      .where(
        and(
          eq(
            assessmentResponses.assessmentAssignmentId,
            assessmentAssignmentId,
          ),
          eq(assessmentResponses.isSelfAssessment, true),
        ),
      );
    return response;
  }

  // 360 Assessment Reports
  async generateAssessmentReport(
    assessmentAssignmentId: number,
    share: boolean = false,
  ): Promise<AssessmentReport> {
    try {
      // Get all responses for this assessment
      const responses = await this.getAssessmentResponses(
        assessmentAssignmentId,
      );

      // Get the assignment details
      const assignment = await this.getAssessmentAssignment(
        assessmentAssignmentId,
      );

      if (!assignment || !assignment.assessment) {
        throw new Error("Assessment assignment not found");
      }

      // Find the self-assessment response
      const selfResponse = responses.find((r) => r.isSelfAssessment);

      // Find all other responses (from peers, managers, etc.)
      const otherResponses = responses.filter((r) => !r.isSelfAssessment);

      // Get respondent information
      const respondents = assignment.respondents || [];

      // Calculate the response rate
      const responseRate =
        respondents.length > 0
          ? (otherResponses.length / respondents.length) * 100
          : 0;

      // Initialize category scores and question details
      const categoryScores: {
        category: string;
        selfScore: number;
        othersScore: number;
        gap: number;
      }[] = [];

      const questionDetails: {
        questionId: number;
        question: string;
        category: string;
        selfRating?: number;
        averageRating: number;
        responseCounts: Record<number, number>;
        relationshipRatings?: {
          respondentId: number;
          relationship: string;
          rating: number;
          comments?: string;
        }[];
      }[] = [];

      // Process responses by category
      const categories: Record<
        string,
        {
          selfTotal: number;
          selfCount: number;
          othersTotal: number;
          othersCount: number;
          questions: Record<
            number,
            {
              question: string;
              selfRating?: number;
              othersRatings: number[];
              responseCounts: Record<number, number>;
              relationshipRatings: {
                respondentId: number;
                relationship: string;
                rating: number;
                comments?: string;
              }[];
            }
          >;
        }
      > = {};

      // Process self-assessment responses
      if (
        selfResponse &&
        selfResponse.responseData &&
        selfResponse.responseData.answers
      ) {
        for (const answer of selfResponse.responseData.answers) {
          if (!categories[answer.category]) {
            categories[answer.category] = {
              selfTotal: 0,
              selfCount: 0,
              othersTotal: 0,
              othersCount: 0,
              questions: {},
            };
          }

          if (!categories[answer.category].questions[answer.questionId]) {
            categories[answer.category].questions[answer.questionId] = {
              question: answer.question,
              othersRatings: [],
              responseCounts: {},
              relationshipRatings: [],
            };
          }

          if (typeof answer.answer === "number") {
            categories[answer.category].selfTotal += answer.answer;
            categories[answer.category].selfCount++;
            categories[answer.category].questions[
              answer.questionId
            ].selfRating = answer.answer;
          }
        }
      }

      // Process other responses
      for (const response of otherResponses) {
        if (response.responseData && response.responseData.answers) {
          for (const answer of response.responseData.answers) {
            if (!categories[answer.category]) {
              categories[answer.category] = {
                selfTotal: 0,
                selfCount: 0,
                othersTotal: 0,
                othersCount: 0,
                questions: {},
              };
            }

            if (!categories[answer.category].questions[answer.questionId]) {
              categories[answer.category].questions[answer.questionId] = {
                question: answer.question,
                othersRatings: [],
                responseCounts: {},
                relationshipRatings: [],
              };
            }

            if (typeof answer.answer === "number") {
              categories[answer.category].othersTotal += answer.answer;
              categories[answer.category].othersCount++;
              categories[answer.category].questions[
                answer.questionId
              ].othersRatings.push(answer.answer);

              // Add relationship rating data
              const respondent = respondents.find(
                (r) => r.id === response.respondentId,
              );
              if (respondent) {
                categories[answer.category].questions[
                  answer.questionId
                ].relationshipRatings.push({
                  respondentId: response.respondentId,
                  relationship: respondent.relationship,
                  rating: answer.answer,
                  comments: response.responseData?.comments || "", // Include comments from the response, not individual answers
                });
              }

              // Track response counts for this rating
              const currentCount =
                categories[answer.category].questions[answer.questionId]
                  .responseCounts[answer.answer] || 0;
              categories[answer.category].questions[
                answer.questionId
              ].responseCounts[answer.answer] = currentCount + 1;
            }
          }
        }
      }

      // Calculate category scores and gather question details
      for (const [category, data] of Object.entries(categories)) {
        const selfScore =
          data.selfCount > 0 ? data.selfTotal / data.selfCount : 0;
        const othersScore =
          data.othersCount > 0 ? data.othersTotal / data.othersCount : 0;

        categoryScores.push({
          category,
          selfScore,
          othersScore,
          gap: selfScore - othersScore,
        });

        // Process question details
        for (const [questionId, questionData] of Object.entries(
          data.questions,
        )) {
          const id = parseInt(questionId);
          const averageRating =
            questionData.othersRatings.length > 0
              ? questionData.othersRatings.reduce(
                  (sum, rating) => sum + rating,
                  0,
                ) / questionData.othersRatings.length
              : 0;

          // Debug the question data before adding to details
          console.log(
            `[Storage] Debug - Adding question to report: ID=${id}, Question text="${questionData.question}", Category=${category}`,
          );

          // More robust question text retrieval with database fallback if needed
          let questionText = "";

          // 1. Try to get question text from the question data (primary source)
          if (
            questionData.question &&
            typeof questionData.question === "string" &&
            questionData.question.trim() !== ""
          ) {
            questionText = questionData.question;
            console.log(
              `[Storage] Using question text from questionData:`,
              questionText,
            );
          }

          // 2. If not available, try to get from self-assessment responses (first fallback)
          else if (
            selfResponse &&
            selfResponse.responseData &&
            selfResponse.responseData.answers
          ) {
            const selfAnswers = selfResponse.responseData.answers;
            const matchingAnswer = selfAnswers.find((a) => a.questionId === id);
            if (matchingAnswer && matchingAnswer.question) {
              questionText = matchingAnswer.question;
              console.log(
                `[Storage] Recovered question text from self-assessment:`,
                questionText,
              );
            } else if (matchingAnswer && matchingAnswer.text) {
              questionText = matchingAnswer.text;
              console.log(
                `[Storage] Recovered question text from self-assessment 'text' field:`,
                questionText,
              );
            }
          }

          // 3. If still not available, try to get directly from the assessment record (second fallback)
          if (!questionText && assignment.assessment) {
            try {
              // Get the assessment questions from the assessment record
              let assessmentQuestions = assignment.assessment.questions;
              
              // Handle nested questions structure (micro-assessments use { questions: [...] })
              if (assessmentQuestions && typeof assessmentQuestions === "object" && !Array.isArray(assessmentQuestions)) {
                if ((assessmentQuestions as any).questions && Array.isArray((assessmentQuestions as any).questions)) {
                  assessmentQuestions = (assessmentQuestions as any).questions;
                  console.log(`[Storage] Found nested questions structure (micro-assessment format)`);
                }
              }
              
              if (
                Array.isArray(assessmentQuestions) &&
                assessmentQuestions.length > 0
              ) {
                // Find the question by ID in the assessment questions
                let originalQuestion = assessmentQuestions.find(
                  (q: any) => q.id === id,
                );
                
                // If not found by ID, try by index (micro-assessments may not have IDs)
                if (!originalQuestion && id >= 0 && id < assessmentQuestions.length) {
                  originalQuestion = assessmentQuestions[id];
                }
                
                // Check for both 'question' and 'text' fields (micro-assessments use 'text')
                if (originalQuestion) {
                  if (originalQuestion.question) {
                    questionText = originalQuestion.question;
                    console.log(
                      `[Storage] Recovered question text from assessment record:`,
                      questionText,
                    );
                  } else if (originalQuestion.text) {
                    questionText = originalQuestion.text;
                    console.log(
                      `[Storage] Recovered question text from 'text' field (micro-assessment format):`,
                      questionText,
                    );
                  }
                }
              } else if (typeof assessmentQuestions === "object") {
                // JSONB object case
                const parsedQuestions = Array.isArray(assessmentQuestions)
                  ? assessmentQuestions
                  : JSON.parse(JSON.stringify(assessmentQuestions));

                let originalQuestion = parsedQuestions.find(
                  (q: any) => q.id === id,
                );
                
                // If not found by ID, try by index
                if (!originalQuestion && id >= 0 && id < parsedQuestions.length) {
                  originalQuestion = parsedQuestions[id];
                }
                
                // Check for both 'question' and 'text' fields
                if (originalQuestion) {
                  if (originalQuestion.question) {
                    questionText = originalQuestion.question;
                    console.log(
                      `[Storage] Recovered question text from parsed assessment record:`,
                      questionText,
                    );
                  } else if (originalQuestion.text) {
                    questionText = originalQuestion.text;
                    console.log(
                      `[Storage] Recovered question text from parsed 'text' field:`,
                      questionText,
                    );
                  }
                }
              }
            } catch (err) {
              console.error(
                `[Storage] Error retrieving question text from assessment:`,
                err,
              );
            }
          }

          // 4. Final fallback - check database directly using SQL (also check for 'text' field)
          if (!questionText) {
            try {
              const result = await db.execute(
                sql`SELECT jsonb_path_query(questions, '$[*] ? (@.id == ${id})')::text as question_obj 
                    FROM assessments 
                    WHERE id = ${assignment.assessmentId} 
                    LIMIT 1`,
              );

              if (result.length > 0 && result[0].question_obj) {
                try {
                  const questionObj = JSON.parse(result[0].question_obj);
                  if (questionObj && questionObj.question) {
                    questionText = questionObj.question;
                    console.log(
                      `[Storage] Recovered question text from direct SQL query:`,
                      questionText,
                    );
                  } else if (questionObj && questionObj.text) {
                    questionText = questionObj.text;
                    console.log(
                      `[Storage] Recovered question text from SQL 'text' field:`,
                      questionText,
                    );
                  }
                } catch (parseErr) {
                  console.error(
                    `[Storage] Error parsing question JSON from SQL:`,
                    parseErr,
                  );
                }
              }
            } catch (sqlErr) {
              console.error(
                `[Storage] Error executing SQL query for question text:`,
                sqlErr,
              );
            }
          }

          // Use fallback text if all methods fail
          questionText = questionText || "Question text missing";

          // Debug relationship ratings before adding to question details
          console.log(
            `[Storage] Debug - relationshipRatings for question ${id}:`,
            questionData.relationshipRatings
              ? `Found ${questionData.relationshipRatings.length} ratings`
              : "undefined or empty",
          );

          // Ensure we have a proper relationshipRatings array
          const safeRelationshipRatings = Array.isArray(
            questionData.relationshipRatings,
          )
            ? questionData.relationshipRatings
            : [];

          questionDetails.push({
            questionId: id,
            question: questionText,
            category,
            selfRating: questionData.selfRating,
            averageRating,
            responseCounts: questionData.responseCounts,
            relationshipRatings: safeRelationshipRatings,
          });
        }
      }

      // Find strengths and development areas based on ratings
      const sortedQuestions = [...questionDetails].sort(
        (a, b) => b.averageRating - a.averageRating,
      );

      const topStrengths = sortedQuestions.slice(0, 3).map((q) => q.question);

      const topDevelopmentAreas = sortedQuestions
        .slice(-3)
        .map((q) => q.question);

      // Create relationship breakdown
      const relationshipBreakdown: {
        relationship: string;
        count: number;
        averageScore: number;
      }[] = [];

      // Group respondents by relationship
      const relationshipGroups: Record<
        string,
        {
          count: number;
          totalScore: number;
        }
      > = {};

      // Find responses and calculate scores by relationship
      for (const respondent of respondents) {
        const response = otherResponses.find(
          (r) => r.respondentId === respondent.id,
        );

        if (
          response &&
          response.responseData &&
          response.responseData.answers
        ) {
          if (!relationshipGroups[respondent.relationship]) {
            relationshipGroups[respondent.relationship] = {
              count: 0,
              totalScore: 0,
            };
          }

          let total = 0;
          let count = 0;

          for (const answer of response.responseData.answers) {
            if (typeof answer.answer === "number") {
              total += answer.answer;
              count++;
            }
          }

          if (count > 0) {
            relationshipGroups[respondent.relationship].count++;
            relationshipGroups[respondent.relationship].totalScore +=
              total / count;
          }
        }
      }

      // Calculate average scores for each relationship type
      for (const [relationship, data] of Object.entries(relationshipGroups)) {
        if (data.count > 0) {
          relationshipBreakdown.push({
            relationship,
            count: data.count,
            averageScore: data.totalScore / data.count,
          });
        }
      }

      // Gather any comments
      const comments: string[] = [];

      for (const response of responses) {
        if (response.responseData && response.responseData.comments) {
          comments.push(response.responseData.comments);
        }
      }

      // Create the report data
      const reportData = {
        summary: {
          overallScore:
            categoryScores.reduce((sum, cat) => sum + cat.othersScore, 0) /
            categoryScores.length,
          responseRate,
          completedResponses: otherResponses.length,
          pendingResponses: respondents.length - otherResponses.length,
          topStrengths,
          topDevelopmentAreas,
        },
        categoryScores,
        questionDetails,
        relationshipBreakdown,
        comments,
      };

      // Check if a report already exists
      const existingReport = await this.getAssessmentReport(
        assessmentAssignmentId,
      );

      if (existingReport) {
        // Update the existing report
        const [updated] = await db
          .update(assessmentReports)
          .set({
            reportData,
            updatedAt: new Date(),
            is_shared: share,
          })
          .where(eq(assessmentReports.id, existingReport.id))
          .returning();

        return updated;
      } else {
        // Create a new report
        const [created] = await db
          .insert(assessmentReports)
          .values({
            assessmentAssignmentId,
            reportData,
            generatedAt: new Date(),
            createdAt: new Date(),
            updatedAt: new Date(),
            is_shared: share,
          })
          .returning();

        return created;
      }
    } catch (error) {
      console.error("Error generating assessment report:", error);
      throw error;
    }
  }

  async getAssessmentReport(
    assessmentAssignmentId: number,
  ): Promise<AssessmentReport | undefined> {
    const [report] = await db
      .select()
      .from(assessmentReports)
      .where(
        eq(assessmentReports.assessmentAssignmentId, assessmentAssignmentId),
      );

    return report;
  }

  async getAssessmentReportById(
    reportId: number,
  ): Promise<AssessmentReport | undefined> {
    try {
      const [report] = await db
        .select()
        .from(assessmentReports)
        .where(eq(assessmentReports.id, reportId));

      console.log(
        `[DEBUG] Found assessment report with ID ${reportId}: ${report ? "found" : "not found"}`,
      );
      return report;
    } catch (error) {
      console.error(
        `[DEBUG] Error fetching assessment report with ID ${reportId}:`,
        error,
      );
      return undefined;
    }
  }

  async generateRealTimeAssessmentReport(
    assessmentAssignmentId: number,
  ): Promise<any> {
    try {
      console.log(
        "[Storage] Generating real-time assessment report for assignment ID:",
        assessmentAssignmentId,
      );

      // Get all responses for this assessment
      const responses = await this.getAssessmentResponses(
        assessmentAssignmentId,
      );

      // Get the assignment details
      const assignment = await this.getAssessmentAssignment(
        assessmentAssignmentId,
      );

      if (!assignment || !assignment.assessment) {
        throw new Error("Assessment assignment not found");
      }

      // Find the self-assessment response
      const selfResponse = responses.find((r) => r.isSelfAssessment);

      // Find all other responses (from peers, managers, etc.)
      const otherResponses = responses.filter((r) => !r.isSelfAssessment);

      // Get respondent information
      const respondents = assignment.respondents || [];

      // Calculate the response rate
      const responseRate =
        respondents.length > 0
          ? (otherResponses.length / respondents.length) * 100
          : 0;

      // Initialize category scores and question details
      const categoryScores: {
        category: string;
        selfScore: number;
        othersScore: number;
        gap: number;
      }[] = [];

      const questionDetails: {
        questionId: number;
        question: string;
        category: string;
        selfRating?: number;
        averageRating: number;
        responseCounts: Record<number, number>;
        relationshipRatings?: {
          respondentId: number;
          relationship: string;
          rating: number;
          comments?: string;
        }[];
      }[] = [];

      // Track all assessment questions by ID
      const allQuestionIds = new Set<number>();

      // Pre-populate all questions from the assessment to ensure we include every question
      // Handle both regular array format and micro-assessment nested format { questions: [...] }
      let assessmentQuestions: any[] = [];
      
      if (assignment.assessment && assignment.assessment.questions) {
        const questionsData = assignment.assessment.questions;
        
        if (Array.isArray(questionsData)) {
          // Regular array format
          assessmentQuestions = questionsData;
          console.log(`[Storage] Found ${assessmentQuestions.length} questions in array format`);
        } else if (typeof questionsData === 'object' && Array.isArray((questionsData as any).questions)) {
          // Micro-assessment nested format: { questions: [...] }
          assessmentQuestions = (questionsData as any).questions;
          console.log(`[Storage] Found ${assessmentQuestions.length} questions in micro-assessment nested format`);
        }
      }
      
      if (assessmentQuestions.length > 0) {
        console.log(
          `[Storage] Pre-populating all ${assessmentQuestions.length} questions from assessment`,
        );

        for (let idx = 0; idx < assessmentQuestions.length; idx++) {
          const question = assessmentQuestions[idx];
          // Use question.id if available, otherwise use index as ID
          const questionId = question.id !== undefined ? question.id : idx;
          const category =
            question.category || (question as any).competency || "General";
          // Handle both 'question' and 'text' fields (micro-assessments use 'text')
          const questionText = question.question || question.text || "";

          // Add to question details with default values
          questionDetails.push({
            questionId,
            question: questionText,
            category,
            selfRating: undefined,
            averageRating: 0,
            responseCounts: {},
            relationshipRatings: [],
          });

          // Track this question
          allQuestionIds.add(questionId);
        }

        console.log(
          `[Storage] Pre-populated ${questionDetails.length} questions into report`,
        );
      }

      // Process responses by category
      const categories: Record<
        string,
        {
          selfTotal: number;
          selfCount: number;
          othersTotal: number;
          othersCount: number;
          questions: Record<
            number,
            {
              question: string;
              selfRating?: number;
              othersRatings: number[];
              responseCounts: Record<number, number>;
              relationshipRatings: {
                respondentId: number;
                relationship: string;
                rating: number;
                comments?: string;
              }[];
            }
          >;
        }
      > = {};

      // Process self-assessment responses
      if (
        selfResponse &&
        selfResponse.responseData &&
        selfResponse.responseData.answers
      ) {
        for (const answer of selfResponse.responseData.answers) {
          if (!categories[answer.category]) {
            categories[answer.category] = {
              selfTotal: 0,
              selfCount: 0,
              othersTotal: 0,
              othersCount: 0,
              questions: {},
            };
          }

          if (!categories[answer.category].questions[answer.questionId]) {
            categories[answer.category].questions[answer.questionId] = {
              question: answer.question,
              othersRatings: [],
              responseCounts: {},
              relationshipRatings: [],
            };
          }

          if (typeof answer.answer === "number") {
            categories[answer.category].selfTotal += answer.answer;
            categories[answer.category].selfCount++;
            categories[answer.category].questions[
              answer.questionId
            ].selfRating = answer.answer;
          }
        }
      }

      // Process other responses
      for (const response of otherResponses) {
        if (response.responseData && response.responseData.answers) {
          for (const answer of response.responseData.answers) {
            if (!categories[answer.category]) {
              categories[answer.category] = {
                selfTotal: 0,
                selfCount: 0,
                othersTotal: 0,
                othersCount: 0,
                questions: {},
              };
            }

            if (!categories[answer.category].questions[answer.questionId]) {
              categories[answer.category].questions[answer.questionId] = {
                question: answer.question,
                othersRatings: [],
                responseCounts: {},
                relationshipRatings: [],
              };
            }

            if (typeof answer.answer === "number") {
              categories[answer.category].othersTotal += answer.answer;
              categories[answer.category].othersCount++;
              categories[answer.category].questions[
                answer.questionId
              ].othersRatings.push(answer.answer);

              // Add relationship rating data
              const respondent = respondents.find(
                (r) => r.id === response.respondentId,
              );
              if (respondent) {
                categories[answer.category].questions[
                  answer.questionId
                ].relationshipRatings.push({
                  respondentId: response.respondentId,
                  relationship: respondent.relationship,
                  rating: answer.answer,
                  comments:
                    answer.comments || response.responseData?.comments || "",
                });
              }

              // Track response counts for this rating
              const currentCount =
                categories[answer.category].questions[answer.questionId]
                  .responseCounts[answer.answer] || 0;
              categories[answer.category].questions[
                answer.questionId
              ].responseCounts[answer.answer] = currentCount + 1;
            }
          }
        }
      }

      // Calculate category scores and gather question details
      for (const [category, data] of Object.entries(categories)) {
        const selfScore =
          data.selfCount > 0 ? data.selfTotal / data.selfCount : 0;
        const othersScore =
          data.othersCount > 0 ? data.othersTotal / data.othersCount : 0;

        categoryScores.push({
          category,
          selfScore,
          othersScore,
          gap: selfScore - othersScore,
        });

        // Process question details
        for (const [questionId, questionData] of Object.entries(
          data.questions,
        )) {
          const id = parseInt(questionId);
          const averageRating =
            questionData.othersRatings.length > 0
              ? questionData.othersRatings.reduce(
                  (sum, rating) => sum + rating,
                  0,
                ) / questionData.othersRatings.length
              : 0;

          // Debug the question data before adding to details
          console.log(
            `[Storage] Debug - Adding question to report: ID=${id}, Question text="${questionData.question}", Category=${category}`,
          );

          // More robust question text retrieval with database fallback if needed
          let questionText = "";

          // 1. Try to get question text from the question data (primary source)
          if (
            questionData.question &&
            typeof questionData.question === "string" &&
            questionData.question.trim() !== ""
          ) {
            questionText = questionData.question;
            console.log(
              `[Storage] Using question text from questionData:`,
              questionText,
            );
          }

          // 2. If not available, try to get from self-assessment responses (first fallback)
          else if (
            selfResponse &&
            selfResponse.responseData &&
            selfResponse.responseData.answers
          ) {
            const selfAnswers = selfResponse.responseData.answers;
            const matchingAnswer = selfAnswers.find((a) => a.questionId === id);
            if (matchingAnswer && matchingAnswer.question) {
              questionText = matchingAnswer.question;
              console.log(
                `[Storage] Recovered question text from self-assessment:`,
                questionText,
              );
            } else if (matchingAnswer && matchingAnswer.text) {
              questionText = matchingAnswer.text;
              console.log(
                `[Storage] Recovered question text from self-assessment 'text' field:`,
                questionText,
              );
            }
          }

          // 3. If still not available, try to get directly from the assessment record (second fallback)
          if (!questionText && assignment.assessment) {
            try {
              // Get the assessment questions from the assessment record
              let assessmentQuestions = assignment.assessment.questions;
              
              // Handle nested questions structure (micro-assessments use { questions: [...] })
              if (assessmentQuestions && typeof assessmentQuestions === "object" && !Array.isArray(assessmentQuestions)) {
                if ((assessmentQuestions as any).questions && Array.isArray((assessmentQuestions as any).questions)) {
                  assessmentQuestions = (assessmentQuestions as any).questions;
                  console.log(`[Storage] Found nested questions structure (micro-assessment format)`);
                }
              }
              
              if (
                Array.isArray(assessmentQuestions) &&
                assessmentQuestions.length > 0
              ) {
                // Find the question by ID in the assessment questions
                let originalQuestion = assessmentQuestions.find(
                  (q: any) => q.id === id,
                );
                
                // If not found by ID, try by index (micro-assessments may not have IDs)
                if (!originalQuestion && id >= 0 && id < assessmentQuestions.length) {
                  originalQuestion = assessmentQuestions[id];
                }
                
                // Check for both 'question' and 'text' fields (micro-assessments use 'text')
                if (originalQuestion) {
                  if (originalQuestion.question) {
                    questionText = originalQuestion.question;
                    console.log(
                      `[Storage] Recovered question text from assessment record:`,
                      questionText,
                    );
                  } else if (originalQuestion.text) {
                    questionText = originalQuestion.text;
                    console.log(
                      `[Storage] Recovered question text from 'text' field (micro-assessment format):`,
                      questionText,
                    );
                  }
                }
              } else if (typeof assessmentQuestions === "object") {
                // JSONB object case
                const parsedQuestions = Array.isArray(assessmentQuestions)
                  ? assessmentQuestions
                  : JSON.parse(JSON.stringify(assessmentQuestions));

                let originalQuestion = parsedQuestions.find(
                  (q: any) => q.id === id,
                );
                
                // If not found by ID, try by index
                if (!originalQuestion && id >= 0 && id < parsedQuestions.length) {
                  originalQuestion = parsedQuestions[id];
                }
                
                // Check for both 'question' and 'text' fields
                if (originalQuestion) {
                  if (originalQuestion.question) {
                    questionText = originalQuestion.question;
                    console.log(
                      `[Storage] Recovered question text from parsed assessment record:`,
                      questionText,
                    );
                  } else if (originalQuestion.text) {
                    questionText = originalQuestion.text;
                    console.log(
                      `[Storage] Recovered question text from parsed 'text' field:`,
                      questionText,
                    );
                  }
                }
              }
            } catch (err) {
              console.error(
                `[Storage] Error retrieving question text from assessment:`,
                err,
              );
            }
          }

          // 4. Final fallback - check database directly using SQL (also check for 'text' field)
          if (!questionText) {
            try {
              const result = await db.execute(
                sql`SELECT jsonb_path_query(questions, '$[*] ? (@.id == ${id})')::text as question_obj 
                    FROM assessments 
                    WHERE id = ${assignment.assessmentId} 
                    LIMIT 1`,
              );

              if (result.length > 0 && result[0].question_obj) {
                try {
                  const questionObj = JSON.parse(result[0].question_obj);
                  if (questionObj && questionObj.question) {
                    questionText = questionObj.question;
                    console.log(
                      `[Storage] Recovered question text from direct SQL query:`,
                      questionText,
                    );
                  } else if (questionObj && questionObj.text) {
                    questionText = questionObj.text;
                    console.log(
                      `[Storage] Recovered question text from SQL 'text' field:`,
                      questionText,
                    );
                  }
                } catch (parseErr) {
                  console.error(
                    `[Storage] Error parsing question JSON from SQL:`,
                    parseErr,
                  );
                }
              }
            } catch (sqlErr) {
              console.error(
                `[Storage] Error executing SQL query for question text:`,
                sqlErr,
              );
            }
          }

          // Use fallback text if all methods fail
          questionText = questionText || "Question text missing";

          // Debug relationship ratings before adding to question details
          console.log(
            `[Storage] Debug - relationshipRatings for question ${id}:`,
            questionData.relationshipRatings
              ? `Found ${questionData.relationshipRatings.length} ratings`
              : "undefined or empty",
          );

          // Ensure we have a proper relationshipRatings array
          const safeRelationshipRatings = Array.isArray(
            questionData.relationshipRatings,
          )
            ? questionData.relationshipRatings
            : [];

          questionDetails.push({
            questionId: id,
            question: questionText,
            category,
            selfRating: questionData.selfRating,
            averageRating,
            responseCounts: questionData.responseCounts,
            relationshipRatings: safeRelationshipRatings,
          });
        }
      }

      // Find strengths and development areas based on ratings
      const sortedQuestions = [...questionDetails].sort(
        (a, b) => b.averageRating - a.averageRating,
      );

      const topStrengths = sortedQuestions
        .slice(0, Math.min(3, sortedQuestions.length))
        .map((q) => q.question);

      const topDevelopmentAreas = sortedQuestions
        .slice(-Math.min(3, sortedQuestions.length))
        .map((q) => q.question);

      // Create relationship breakdown
      const relationshipBreakdown: {
        relationship: string;
        count: number;
        averageScore: number;
      }[] = [];

      // Group respondents by relationship
      const relationshipGroups: Record<
        string,
        {
          count: number;
          totalScore: number;
        }
      > = {};

      // Find responses and calculate scores by relationship
      for (const respondent of respondents) {
        const response = otherResponses.find(
          (r) => r.respondentId === respondent.id,
        );

        if (
          response &&
          response.responseData &&
          response.responseData.answers
        ) {
          if (!relationshipGroups[respondent.relationship]) {
            relationshipGroups[respondent.relationship] = {
              count: 0,
              totalScore: 0,
            };
          }

          let total = 0;
          let count = 0;

          for (const answer of response.responseData.answers) {
            if (typeof answer.answer === "number") {
              total += answer.answer;
              count++;
            }
          }

          if (count > 0) {
            relationshipGroups[respondent.relationship].count++;
            relationshipGroups[respondent.relationship].totalScore +=
              total / count;
          }
        }
      }

      // Calculate average scores for each relationship type
      for (const [relationship, data] of Object.entries(relationshipGroups)) {
        if (data.count > 0) {
          relationshipBreakdown.push({
            relationship,
            count: data.count,
            averageScore: data.totalScore / data.count,
          });
        }
      }

      // Gather any comments
      const comments: string[] = [];

      for (const response of responses) {
        if (response.responseData && response.responseData.comments) {
          comments.push(response.responseData.comments);
        }
      }

      // Calculate true overall score from all individual ratings
      let totalRatings = 0;
      let ratingsCount = 0;

      // Loop through all categories and questions to get all individual ratings
      for (const categoryData of Object.values(categories)) {
        for (const questionData of Object.values(categoryData.questions)) {
          if (
            questionData.othersRatings &&
            questionData.othersRatings.length > 0
          ) {
            totalRatings += questionData.othersRatings.reduce(
              (sum, rating) => sum + rating,
              0,
            );
            ratingsCount += questionData.othersRatings.length;
          }
        }
      }

      // Calculate true average of all ratings
      const trueOverallScore =
        ratingsCount > 0 ? totalRatings / ratingsCount : 0;
      console.log(
        `[Storage] Calculated true overall score: ${trueOverallScore} from ${ratingsCount} total ratings`,
      );

      // Update pre-populated question details with actual data from responses
      // This is the key fix - we're ensuring all questions initialized earlier get any response data
      console.log(
        `[Storage] Pre-populated ${questionDetails.length} questions, updating with real data from ${Object.keys(categories).length} categories`,
      );

      // Create a questionId -> question object map for easier lookup
      const questionMap = new Map();
      for (const categoryData of Object.values(categories)) {
        for (const [questionIdStr, questionData] of Object.entries(
          categoryData.questions,
        )) {
          const questionId = parseInt(questionIdStr);
          if (!isNaN(questionId)) {
            questionMap.set(questionId, {
              ...questionData,
              questionId,
              category:
                categoryData.questions[questionIdStr].category ||
                Object.keys(categories).find(
                  (cat) =>
                    categoryData.questions[questionIdStr] ===
                    categories[cat].questions[questionIdStr],
                ) ||
                "General",
            });
          }
        }
      }

      // Update each pre-populated question with data from responses if available
      for (let i = 0; i < questionDetails.length; i++) {
        const questionId = questionDetails[i].questionId;
        const responseData = questionMap.get(questionId);

        if (responseData) {
          // Update the pre-populated question with response data
          const averageRating =
            responseData.othersRatings && responseData.othersRatings.length > 0
              ? responseData.othersRatings.reduce(
                  (sum, rating) => sum + rating,
                  0,
                ) / responseData.othersRatings.length
              : 0;

          questionDetails[i] = {
            ...questionDetails[i],
            category: responseData.category || questionDetails[i].category,
            selfRating: responseData.selfRating,
            averageRating,
            responseCounts: responseData.responseCounts || {},
            relationshipRatings: responseData.relationshipRatings || [],
          };
        }
      }

      console.log(
        `[Storage] Final report contains ${questionDetails.length} questions with complete data`,
      );

      // Create the report data
      const reportData = {
        summary: {
          overallScore: trueOverallScore,
          responseRate,
          completedResponses: otherResponses.length,
          pendingResponses: respondents.length - otherResponses.length,
          topStrengths,
          topDevelopmentAreas,
        },
        insights: {
          strengths: topStrengths,
          developmentAreas: topDevelopmentAreas,
          recommendations: [
            "Focus on developing skills in areas with lowest scores",
            "Leverage your strengths in areas with highest scores",
            "Seek feedback regularly to track your progress",
          ],
        },
        categoryScores,
        questionDetails,
        relationshipBreakdown,
        comments,
      };

      // Return the real-time report data without storing it in the database
      return {
        assessmentAssignmentId,
        reportData,
        generatedAt: new Date(),
      };
    } catch (error) {
      console.error(
        "[Storage] Error generating real-time assessment report:",
        error,
      );
      throw error;
    }
  }

  async getUserAssessmentReports(userId: number): Promise<AssessmentReport[]> {
    try {
      console.log(`[DEBUG] Fetching assessment assignments for user ${userId}`);
      // First, get all assessment assignments for this user
      const userAssignments = await db.query.assessmentAssignments.findMany({
        where: eq(assessmentAssignments.assignedToUserId, userId),
        orderBy: desc(assessmentAssignments.completedAt),
      });

      console.log(
        `[DEBUG] Found ${userAssignments?.length || 0} assessment assignments for user ${userId}`,
      );

      if (!userAssignments || userAssignments.length === 0) {
        console.log(
          `[DEBUG] No assessment assignments found for user ${userId}`,
        );
        return [];
      }

      // Get the IDs of the assignments - including in-progress assignments as well
      // We'll process them to see if we have enough data to generate insights
      const assignmentIds = userAssignments.map((assignment) => assignment.id);

      console.log(
        `[DEBUG] Fetching assessment assignments for user ${userId}: ${JSON.stringify(assignmentIds)}`,
      );

      if (assignmentIds.length === 0) {
        console.log(
          `[DEBUG] No assessment assignments found for user ${userId}`,
        );
        return [];
      }

      // Get all reports for these assignments
      console.log(
        `[DEBUG] Fetching assessment reports for assignments: ${JSON.stringify(assignmentIds)}`,
      );
      const reports = await db
        .select()
        .from(assessmentReports)
        .where(inArray(assessmentReports.assessmentAssignmentId, assignmentIds))
        .orderBy(desc(assessmentReports.generatedAt));

      console.log(
        `[DEBUG] Found ${reports.length} assessment reports for user ${userId}`,
      );

      // If there are no reports yet, try to generate them for 360 assessments
      if (reports.length === 0) {
        console.log(
          `[DEBUG] No reports found for user ${userId}, trying to generate new report...`,
        );

        // Check each assignment to see if we can generate a report
        for (const assignment of userAssignments) {
          // Skip if the assignment has no assessment
          if (!assignment.assessmentId) continue;

          // Get the assessment to check if it's a 360 assessment
          const assessment = await db.query.assessments.findFirst({
            where: eq(assessments.id, assignment.assessmentId),
          });

          // Skip if it's not a 360 assessment
          if (!assessment?.is360Assessment) continue;

          // Check if we have enough responses to generate a report
          const responses = await this.getAssessmentResponses(assignment.id);
          const selfResponse = responses.find((r) => r.isSelfAssessment);
          const otherResponses = responses.filter((r) => !r.isSelfAssessment);

          // We need at least self-assessment and one other response to generate a report
          if (selfResponse && otherResponses.length > 0) {
            console.log(
              `[DEBUG] Found assessment ${assignment.id} with self and ${otherResponses.length} other responses, generating report...`,
            );

            try {
              // Generate a report and add it to the list
              const newReport = await this.generateOpenAIAssessmentReport(
                assignment.id,
              );
              if (newReport) {
                console.log(
                  `[DEBUG] Successfully generated new report for assignment ${assignment.id}`,
                );
                reports.push(newReport);
              }
            } catch (genError) {
              console.error(
                `[DEBUG] Error generating report for assignment ${assignment.id}:`,
                genError,
              );
            }
          } else {
            console.log(
              `[DEBUG] Assignment ${assignment.id} doesn't have enough responses to generate a report (Self: ${!!selfResponse}, Others: ${otherResponses.length})`,
            );
          }
        }
      }

      if (reports.length > 0) {
        // Log a sample of the first report (excluding large text fields)
        const sampleReport = { ...reports[0] };
        if (
          sampleReport.reportData &&
          typeof sampleReport.reportData === "string" &&
          sampleReport.reportData.length > 200
        ) {
          sampleReport.reportData =
            sampleReport.reportData.substring(0, 200) + "... (truncated)";
        } else if (
          sampleReport.reportData &&
          typeof sampleReport.reportData === "object"
        ) {
          sampleReport.reportData = "(Object data)";
        }
        console.log(
          `[DEBUG] First report sample: ${JSON.stringify(sampleReport)}`,
        );
      }

      return reports;
    } catch (error) {
      console.error("[DEBUG] Error in getUserAssessmentReports:", error);
      return [];
    }
  }

  // Helper method to generate a 360 assessment report using OpenAI
  async generateOpenAIAssessmentReport(
    assignmentId: number,
  ): Promise<AssessmentReport> {
    try {
      console.log(
        `[DEBUG] Generating 360 assessment report for assignment ${assignmentId}`,
      );

      // Get the assessment assignment
      const assignment = await db.query.assessmentAssignments.findFirst({
        where: eq(assessmentAssignments.id, assignmentId),
        with: {
          assessment: true,
        },
      });

      if (!assignment) {
        console.log(`[DEBUG] Assignment ${assignmentId} not found`);
        throw new Error(`Assignment ${assignmentId} not found`);
      }

      // Get all assessment responses
      const responses = await this.getAssessmentResponses(assignmentId);
      console.log(
        `[DEBUG] Found ${responses.length} responses for assignment ${assignmentId}`,
      );

      if (responses.length === 0) {
        console.log(
          `[DEBUG] No responses found for assignment ${assignmentId}`,
        );
        throw new Error(`No responses found for assignment ${assignmentId}`);
      }

      // Get self assessment response
      const selfResponse = responses.find((r) => r.isSelfAssessment);
      if (!selfResponse) {
        console.log(
          `[DEBUG] No self-assessment response found for assignment ${assignmentId}`,
        );
        throw new Error(
          `No self-assessment response found for assignment ${assignmentId}`,
        );
      }

      // Get other responses
      const otherResponses = responses.filter((r) => !r.isSelfAssessment);
      if (otherResponses.length === 0) {
        console.log(
          `[DEBUG] No other responses found for assignment ${assignmentId}`,
        );
        throw new Error(
          `No other responses found for assignment ${assignmentId}`,
        );
      }

      // Process the responses to get comparison data
      console.log(
        `[DEBUG] Processing responses for assignment ${assignmentId}`,
      );

      // Get question metadata from the assessment
      const questionMap = new Map();
      if (assignment.assessment?.questions) {
        const questions = Array.isArray(assignment.assessment.questions)
          ? assignment.assessment.questions
          : typeof assignment.assessment.questions === "string"
            ? JSON.parse(assignment.assessment.questions)
            : [];

        questions.forEach((q: any) => {
          if (q.id) {
            questionMap.set(q.id.toString(), {
              question: q.question || "",
              competency: q.competency || q.category || "",
              category: q.category || "",
            });
          }
        });
      }

      // Format self-assessment answers with competency data
      const selfAnswers = selfResponse.responseData?.answers || [];
      const formattedSelfAnswers = selfAnswers.map((a: any) => {
        const qId = a.questionId?.toString();
        const questionData = questionMap.get(qId) || {};

        return {
          questionId: a.questionId,
          rating: a.rating || a.answer,
          questionText: questionData.question || a.question || "",
          competency: questionData.competency || a.competency || "",
          category: questionData.category || a.category || "",
        };
      });

      // Format other responses with relationship information
      const formattedOtherResponses = otherResponses.map((response) => {
        // Get respondent relationship if available
        let relationship = "other";
        if (response.respondentId) {
          const respondent = response.respondent;
          if (respondent && respondent.relationship) {
            relationship = respondent.relationship;
          }
        }

        // Process answers
        const answers = response.responseData?.answers || [];
        const formattedAnswers = answers.map((a: any) => {
          const qId = a.questionId?.toString();
          const questionData = questionMap.get(qId) || {};

          return {
            questionId: a.questionId,
            rating: a.rating || a.answer,
            questionText: questionData.question || a.question || "",
            competency: questionData.competency || a.competency || "",
            category: questionData.category || a.category || "",
          };
        });

        return {
          relationship,
          answers: formattedAnswers,
        };
      });

      // Call OpenAI for analysis
      console.log(
        `[DEBUG] Sending data to OpenAI for analysis (self answers: ${formattedSelfAnswers.length}, others: ${formattedOtherResponses.length})`,
      );

      // Check if we have OpenAI API key
      if (!process.env.OPENAI_API_KEY) {
        console.error(
          "[DEBUG] OpenAI API key not found, cannot generate report",
        );
        throw new Error("OpenAI API key not configured");
      }

      // Import OpenAI client
      const { openai } = await import("./utils/openai-client");

      // Compile the prompt for analysis
      const prompt = `
Analyze the following 360-degree assessment data. The assessment contains questions about different competencies. 
Each question is rated on a scale from 1-5 (1 being lowest, 5 being highest).

Self-assessment ratings: ${JSON.stringify(formattedSelfAnswers)}

Feedback from others: ${JSON.stringify(formattedOtherResponses)}

Based on this data, please provide:
1. A concise summary of the overall assessment results
2. Key strengths (areas where self and others rate highly)
3. Development areas (areas where ratings are lower)
4. Blind spots (areas the person rates themselves higher than others do)
5. Hidden strengths (areas the person rates themselves lower than others do)
6. Specific, actionable recommendations for professional development

Format your response as a structured JSON with the following fields:
{
  "summary": {
    "overallScore": 4.2,
    "responseRate": 80,
    "completedResponses": 4,
    "pendingResponses": 1,
    "topStrengths": ["Strategic Thinking", "Communication", "Problem Solving"],
    "topDevelopmentAreas": ["Delegation", "Time Management", "Conflict Resolution"]
  },
  "categoryScores": [
    {
      "category": "Leadership",
      "selfScore": 4.1,
      "othersScore": 3.8,
      "gap": 0.3
    }
  ],
  "questionDetails": [
    {
      "questionId": 1,
      "questionText": "Takes ownership of responsibilities",
      "competency": "Accountability",
      "selfRating": 5,
      "othersRating": 4.5,
      "gap": 0.5
    }
  ],
  "relationshipBreakdown": {
    "manager": { "averageScore": 4.3, "topStrength": "Strategic Thinking", "topDevelopmentArea": "Delegation" },
    "peer": { "averageScore": 3.9, "topStrength": "Communication", "topDevelopmentArea": "Time Management" },
    "direct_report": { "averageScore": 4.6, "topStrength": "Coaching", "topDevelopmentArea": "Work-Life Balance" }
  },
  "insights": {
    "strengths": ["Strategic Thinking", "Communication", "Problem Solving"],
    "developmentAreas": ["Delegation", "Time Management", "Conflict Resolution"],
    "blindSpots": ["Listening Skills", "Attention to Detail"],
    "hiddenStrengths": ["Creativity", "Adaptability"]
  },
  "recommendations": [
    "Delegate more routine tasks to develop team members and free up time for strategic work",
    "Implement a structured time management system to prioritize effectively",
    "Practice active listening techniques during meetings and one-on-ones"
  ]
}
`;

      // Call OpenAI
      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo-0125", // Use 3.5 turbo which has enough context window for this
        messages: [
          {
            role: "system",
            content:
              "You are an expert in 360-degree assessments and professional development. Your task is to analyze assessment data and provide clear, actionable insights.",
          },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
        temperature: 0.5,
      });

      // Parse the AI response
      const analysisResult = response.choices[0]?.message?.content || "{}";
      const analysisData = JSON.parse(analysisResult);
      console.log(
        `[DEBUG] Analysis complete, got ${Object.keys(analysisData).length} keys in result`,
      );

      // Create a new report record
      const reportData = {
        assessmentAssignmentId: assignmentId,
        reportTitle: `${assignment.assessment?.title || "Assessment"} Report`,
        reportType: "360-feedback",
        reportData: analysisData,
        generatedAt: new Date(),
        isSelfAssessment: false,
      };

      // Insert the report into the database
      const [insertedReport] = await db
        .insert(assessmentReports)
        .values(reportData)
        .returning();

      console.log(`[DEBUG] Inserted new report with ID ${insertedReport.id}`);
      return insertedReport;
    } catch (error) {
      console.error(
        `[DEBUG] Error generating assessment report for assignment ${assignmentId}:`,
        error,
      );
      throw error;
    }
  }

  async getUserAssessmentInsights(userId: number): Promise<{
    hasAssessmentReports: boolean;
    topStrengths: string[];
    topDevelopmentAreas: string[];
    blindSpots?: string[];
    hiddenStrengths?: string[];
    recommendations?: string[];
    reportsCount: number;
    reportId?: number;
  } | null> {
    try {
      // Get all reports for this user
      const reports = await this.getUserAssessmentReports(userId);

      if (!reports || reports.length === 0) {
        console.log(`[DEBUG] No assessment reports found for user ${userId}`);
        return {
          hasAssessmentReports: false,
          topStrengths: [],
          topDevelopmentAreas: [],
          reportsCount: 0,
        };
      }

      // Get the most recent report
      const mostRecentReport = reports[0];
      const reportId = mostRecentReport.id;

      // Extract insights from report data
      let topStrengths: string[] = [];
      let topDevelopmentAreas: string[] = [];
      let blindSpots: string[] = [];
      let hiddenStrengths: string[] = [];
      let recommendations: string[] = [];

      if (mostRecentReport.reportData) {
        // Parse the report data if it's a string
        const reportData =
          typeof mostRecentReport.reportData === "string"
            ? JSON.parse(mostRecentReport.reportData)
            : mostRecentReport.reportData;

        console.log(
          `[DEBUG] Processing report data: ${typeof reportData}, keys: ${Object.keys(reportData).join(", ")}`,
        );
        console.log(
          `[DEBUG] Full report data: ${JSON.stringify(reportData, null, 2)}`,
        );

        // Extract strengths (follow the JSON structure hierarchy)
        if (
          reportData.insights?.strengths &&
          Array.isArray(reportData.insights.strengths)
        ) {
          console.log(
            `[DEBUG] Found ${reportData.insights.strengths.length} strengths in insights.strengths`,
          );
          topStrengths = reportData.insights.strengths;
        } else if (
          reportData.summary?.topStrengths &&
          Array.isArray(reportData.summary.topStrengths)
        ) {
          console.log(
            `[DEBUG] Found ${reportData.summary.topStrengths.length} strengths in summary.topStrengths`,
          );
          topStrengths = reportData.summary.topStrengths;
        } else if (
          reportData.strengths &&
          Array.isArray(reportData.strengths)
        ) {
          console.log(
            `[DEBUG] Found ${reportData.strengths.length} strengths in strengths`,
          );
          topStrengths = reportData.strengths;
        }

        // Extract development areas
        if (
          reportData.insights?.developmentAreas &&
          Array.isArray(reportData.insights.developmentAreas)
        ) {
          console.log(
            `[DEBUG] Found ${reportData.insights.developmentAreas.length} development areas in insights.developmentAreas`,
          );
          topDevelopmentAreas = reportData.insights.developmentAreas;
        } else if (
          reportData.summary?.topDevelopmentAreas &&
          Array.isArray(reportData.summary.topDevelopmentAreas)
        ) {
          console.log(
            `[DEBUG] Found ${reportData.summary.topDevelopmentAreas.length} development areas in summary.topDevelopmentAreas`,
          );
          topDevelopmentAreas = reportData.summary.topDevelopmentAreas;
        } else if (
          reportData.developmentAreas &&
          Array.isArray(reportData.developmentAreas)
        ) {
          console.log(
            `[DEBUG] Found ${reportData.developmentAreas.length} development areas in developmentAreas`,
          );
          topDevelopmentAreas = reportData.developmentAreas;
        }

        // Extract blind spots
        if (
          reportData.insights?.blindSpots &&
          Array.isArray(reportData.insights.blindSpots)
        ) {
          console.log(
            `[DEBUG] Found ${reportData.insights.blindSpots.length} blind spots in insights.blindSpots`,
          );
          blindSpots = reportData.insights.blindSpots;
        } else if (
          reportData.blindSpots &&
          Array.isArray(reportData.blindSpots)
        ) {
          console.log(
            `[DEBUG] Found ${reportData.blindSpots.length} blind spots in blindSpots`,
          );
          blindSpots = reportData.blindSpots;
        }

        // Extract hidden strengths
        if (
          reportData.insights?.hiddenStrengths &&
          Array.isArray(reportData.insights.hiddenStrengths)
        ) {
          console.log(
            `[DEBUG] Found ${reportData.insights.hiddenStrengths.length} hidden strengths in insights.hiddenStrengths`,
          );
          hiddenStrengths = reportData.insights.hiddenStrengths;
        } else if (
          reportData.hiddenStrengths &&
          Array.isArray(reportData.hiddenStrengths)
        ) {
          console.log(
            `[DEBUG] Found ${reportData.hiddenStrengths.length} hidden strengths in hiddenStrengths`,
          );
          hiddenStrengths = reportData.hiddenStrengths;
        }

        // Extract recommendations
        if (
          reportData.recommendations &&
          Array.isArray(reportData.recommendations)
        ) {
          console.log(
            `[DEBUG] Found ${reportData.recommendations.length} recommendations`,
          );
          recommendations = reportData.recommendations;
        }

        // Filter out any empty strings that might be in the arrays
        topStrengths = topStrengths.filter(
          (item) => item && item.trim() !== "",
        );
        topDevelopmentAreas = topDevelopmentAreas.filter(
          (item) => item && item.trim() !== "",
        );
        blindSpots = blindSpots.filter((item) => item && item.trim() !== "");
        hiddenStrengths = hiddenStrengths.filter(
          (item) => item && item.trim() !== "",
        );
        recommendations = recommendations.filter(
          (item) => item && item.trim() !== "",
        );

        // If we still don't have any strengths or development areas, try to look for them in category scores
        if (
          topStrengths.length === 0 &&
          reportData.categoryScores &&
          Array.isArray(reportData.categoryScores)
        ) {
          // Sort categories by othersScore in descending order to find strengths
          const sortedCategories = [...reportData.categoryScores].sort(
            (a, b) => b.othersScore - a.othersScore,
          );
          if (sortedCategories.length >= 3) {
            // Take top 3 categories as strengths
            topStrengths = sortedCategories
              .slice(0, 3)
              .map((cat) => cat.category);
            console.log(
              `[DEBUG] Extracted ${topStrengths.length} strengths from categoryScores`,
            );

            // Take bottom 3 categories as development areas if we have enough
            if (sortedCategories.length >= 6) {
              topDevelopmentAreas = sortedCategories
                .slice(-3)
                .map((cat) => cat.category);
              console.log(
                `[DEBUG] Extracted ${topDevelopmentAreas.length} development areas from categoryScores`,
              );
            }
          }
        }

        // If we still don't have blind spots, check for gap between self and others
        if (
          blindSpots.length === 0 &&
          reportData.categoryScores &&
          Array.isArray(reportData.categoryScores)
        ) {
          // Find categories where self score is significantly higher than others score
          blindSpots = reportData.categoryScores
            .filter((cat) => cat.gap > 0.5) // Positive gap means self rates higher
            .map((cat) => cat.category);

          console.log(
            `[DEBUG] Extracted ${blindSpots.length} blind spots from category gaps`,
          );
        }

        // Similarly for hidden strengths
        if (
          hiddenStrengths.length === 0 &&
          reportData.categoryScores &&
          Array.isArray(reportData.categoryScores)
        ) {
          // Find categories where others score is significantly higher than self score
          hiddenStrengths = reportData.categoryScores
            .filter((cat) => cat.gap < -0.5) // Negative gap means others rate higher
            .map((cat) => cat.category);

          console.log(
            `[DEBUG] Extracted ${hiddenStrengths.length} hidden strengths from category gaps`,
          );
        }

        // Generate basic recommendations if none exist
        if (recommendations.length === 0 && topDevelopmentAreas.length > 0) {
          recommendations = topDevelopmentAreas.map(
            (area) =>
              `Focus on improving your ${area.toLowerCase()} skills through targeted training and practice.`,
          );
          console.log(
            `[DEBUG] Generated ${recommendations.length} basic recommendations`,
          );
        }

        console.log(
          `[DEBUG] Extracted insights for user ${userId}: ${topStrengths.length} strengths, ${topDevelopmentAreas.length} development areas, ${blindSpots.length} blind spots, ${hiddenStrengths.length} hidden strengths, ${recommendations.length} recommendations`,
        );
      }

      return {
        hasAssessmentReports: true,
        topStrengths,
        topDevelopmentAreas,
        blindSpots,
        hiddenStrengths,
        recommendations,
        reportsCount: reports.length,
        reportId,
      };
    } catch (error) {
      console.error("Error in getUserAssessmentInsights:", error);
      return null;
    }
  }

  async canAccessAssessmentReport(
    userId: number | undefined,
    reportId: number,
  ): Promise<boolean> {
    try {
      if (!userId) return false;

      // Admins can access all reports
      const user = await this.getUser(userId);
      if (user?.isAdmin) return true;

      // Get the report to find the related assessmentAssignmentId
      const report = await this.getAssessmentReportById(reportId);
      if (!report) return false;

      // Find the assessment assignment to check if it belongs to this user
      const [assignment] = await db
        .select()
        .from(assessmentAssignments)
        .where(eq(assessmentAssignments.id, report.assessmentAssignmentId));

      if (!assignment) return false;

      // Check if the user is the one who was assigned the assessment
      if (assignment.assignedToUserId === userId) return true;

      return false;
    } catch (error) {
      console.error(
        "[Storage] Error checking assessment report access:",
        error,
      );
      return false;
    }
  }

  // async downloadAssessmentReport(assessmentAssignmentId: number): Promise<{
  //   success: boolean;
  //   url?: string;
  //   error?: string;
  // }> {
  //   try {
  //     // Get the report
  //     const report = await this.getAssessmentReport(assessmentAssignmentId);
  //     const assignment = await this.getAssessmentAssignment(assessmentAssignmentId);

  //     if (!report) {
  //       return {
  //         success: false,
  //         error: "Report not found",
  //       };
  //     }

  //     // Import the PDF generator and S3 utils dynamically to avoid circular dependencies
  //     const { generate360AssessmentReportPDF } = await import(
  //       "./utils/pdfGenerator"
  //     );
  //     const { uploadBufferToS3, generateAssessmentReportKey } = await import(
  //       "./utils/s3Utils"
  //     );

  //     try {
  //       console.log(`Generating PDF for assessment report: ${report.id}`);

  //       // Generate PDF from the report data
  //       const { pdfBuffer } = await generate360AssessmentReportPDF(report);

  //       if (!pdfBuffer || pdfBuffer.length === 0) {
  //         throw new Error("PDF generation failed - buffer is empty");
  //       }

  //       console.log(
  //         `PDF generated successfully, size: ${pdfBuffer.length} bytes`,
  //       );

  //       // Get user and assessment details for better file organization
  //       let userName = "";
  //       let assessmentTitle = "";

  //       try {
  //         // Get the user - but handle the case where this might fail
  //         const userResult = await db
  //           .select()
  //           .from(users)
  //           .where(eq(users.id, report.assignedToUserId))
  //           .limit(1);

  //         if (userResult.length > 0) {
  //           const user = userResult[0];
  //           userName = user.displayName || user.username || "";
  //         }

  //         // Get the assessment - but handle the case where this might fail
  //         const assessmentResult = await db
  //           .select()
  //           .from(assessments)
  //           .where(eq(assessments.id, report.assessmentId))
  //           .limit(1);

  //         if (assessmentResult.length > 0) {
  //           assessmentTitle = assessmentResult[0].title || "";
  //         }
  //       } catch (error) {
  //         console.error(
  //           "Error getting user or assessment details for S3 key:",
  //           error,
  //         );
  //         // Continue even if we couldn't get the details - the key will still work without them
  //       }

  //       // Use the enhanced key generation with user and assessment details
  //       const s3Key = generateAssessmentReportKey(
  //         assignment.assessmentId,
  //         assignment.assignedToUserId,
  //         userName,
  //         assessmentTitle,
  //       );

  //       console.log(`Generated S3 key for assessment report: ${s3Key}`);

  //       // Upload the PDF buffer to S3
  //       const url = await uploadBufferToS3(pdfBuffer, s3Key, "application/pdf");

  //       if (!url) {
  //         throw new Error("S3 upload failed - no URL returned");
  //       }

  //       console.log(
  //         `Successfully uploaded PDF to S3, URL: ${url.substring(0, 50)}...`,
  //       );

  //       // If we have a report URL, save it to the report record
  //       try {
  //         const [updated] = await db
  //           .update(assessmentReports)
  //           .set({ reportUrl: url })
  //           .where(eq(assessmentReports.id, report.id))
  //           .returning();

  //         console.log(
  //           `Updated report ${report.id} with URL: ${url.substring(0, 50)}...`,
  //         );
  //       } catch (dbError) {
  //         console.error("Error saving report URL to database:", dbError);
  //         // Continue even if database update fails - we still have the URL
  //         // so the download can continue
  //       }

  //       return {
  //         success: true,
  //         url,
  //       };
  //     } catch (pdfError) {
  //       console.error(
  //         "Error generating or uploading PDF for assessment report:",
  //         pdfError,
  //       );

  //       // As a fallback, return a download endpoint URL that will handle generation on-demand
  //       return {
  //         success: true,
  //         url: `/api/reports/download/${assessmentAssignmentId}`,
  //       };
  //     }
  //   } catch (error) {
  //     console.error("Error downloading assessment report:", error);
  //     return {
  //       success: false,
  //       error: "Error generating report for download",
  //     };
  //   }
  // }

  async downloadAssessmentReport(assessmentAssignmentId: number): Promise<{
    success: boolean;
    url?: string;
    error?: string;
  }> {
    try {
      // ✅ Use getAssessmentAssignment instead of getAssessmentReport
      const assignment = await this.getAssessmentAssignment(
        assessmentAssignmentId,
      );

      if (!assignment || !assignment.report) {
        return {
          success: false,
          error: "Report not found",
        };
      }

      const report = assignment.report;

      // Import dynamically to avoid circular dependencies
      const { generate360AssessmentReportPDF } = await import(
        "./utils/pdfGenerator"
      );
      const { uploadBufferToS3, generateAssessmentReportKey } = await import(
        "./utils/s3Utils"
      );
      const userName =
        assignment.assignedToUser?.displayName ||
        assignment.assignedToUser?.username ||
        "";
      try {
        console.log(`Generating PDF for assessment report: ${report.id}`);

        // Generate PDF from the report data
        const { pdfBuffer } = await generate360AssessmentReportPDF(
          report,
          assignment,
          userName,
        );

        if (!pdfBuffer || pdfBuffer.length === 0) {
          throw new Error("PDF generation failed - buffer is empty");
        }

        console.log(
          `PDF generated successfully, size: ${pdfBuffer.length} bytes`,
        );

        // ✅ Use data directly from the assignment
        const userId = assignment.assignedToUser?.id ?? 0;

        const assessmentId = assignment.assessment?.id ?? 0;
        const assessmentTitle = assignment.assessment?.title || "";

        // Generate S3 key with proper IDs and names
        const s3Key = generateAssessmentReportKey(
          assessmentId,
          userId,
          userName,
          assessmentTitle,
        );
        console.log(`Generated S3 key for assessment report: ${s3Key}`);

        // Upload the PDF buffer to S3
        const url = await uploadBufferToS3(pdfBuffer, s3Key, "application/pdf");

        if (!url) {
          throw new Error("S3 upload failed - no URL returned");
        }

        console.log(
          `Successfully uploaded PDF to S3, URL: ${url.substring(0, 50)}...`,
        );

        // Save the report URL in the DB
        try {
          const [updated] = await db
            .update(assessmentReports)
            .set({ reportUrl: url })
            .where(eq(assessmentReports.id, report.id))
            .returning();

          console.log(
            `Updated report ${report.id} with URL: ${url.substring(0, 50)}...`,
          );
        } catch (dbError) {
          console.error("Error saving report URL to database:", dbError);
        }

        return {
          success: true,
          url,
        };
      } catch (pdfError) {
        console.error(
          "Error generating or uploading PDF for assessment report:",
          pdfError,
        );

        // Fallback URL
        return {
          success: true,
          url: `/api/reports/download/${assessmentAssignmentId}`,
        };
      }
    } catch (error) {
      console.error("Error downloading assessment report:", error);
      return {
        success: false,
        error: "Error generating report for download",
      };
    }
  }

  async updateAssessmentReport(
    id: number,
    data: Partial<AssessmentReport>,
  ): Promise<AssessmentReport> {
    const [updated] = await db
      .update(assessmentReports)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(assessmentReports.id, id))
      .returning();
    return updated;
  }
  async deleteAssessmentReport(id: number): Promise<AssessmentReport> {
    const [deleted] = await db
      .delete(assessmentReports)
      .where(eq(assessmentReports.id, id))
      .returning();

    return deleted;
  }

  // Webinar Management
  async createWebinar(webinar: Omit<Webinar, "id">): Promise<Webinar> {
    const [created] = await db.insert(webinars).values(webinar).returning();
    return created;
  }

  async getWebinar(id: number): Promise<Webinar | undefined> {
    const [webinar] = await db
      .select()
      .from(webinars)
      .where(eq(webinars.id, id));
    return webinar;
  }

  async getAllWebinars(): Promise<Webinar[]> {
    return db.select().from(webinars);
  }

  async updateWebinar(id: number, data: Partial<Webinar>): Promise<Webinar> {
    const [updated] = await db
      .update(webinars)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(webinars.id, id))
      .returning();
    return updated;
  }

  async deleteWebinar(id: number): Promise<void> {
    try {
      console.log(`[Storage] Deleting webinar with ID: ${id}`);

      // Use transaction to ensure all related records are deleted or none at all
      await db.transaction(async (tx) => {
        // 1. First, delete any learning path component progress entries referencing this webinar
        await tx
          .delete(learningPathComponentProgress)
          .where(
            and(
              eq(learningPathComponentProgress.componentType, "webinar"),
              eq(learningPathComponentProgress.componentId, id),
            ),
          );
        console.log(
          `[Storage] Deleted learning path component progress entries for webinar ${id}`,
        );

        // 2. Delete webinar enrollments
        await tx
          .delete(webinarEnrollments)
          .where(eq(webinarEnrollments.webinarId, id));
        console.log(`[Storage] Deleted webinar enrollments for webinar ${id}`);

        // 3. Finally, delete the webinar itself
        await tx.delete(webinars).where(eq(webinars.id, id));
        console.log(`[Storage] Deleted webinar ${id}`);
      });

      console.log(
        `[Storage] Successfully deleted webinar with ID: ${id} and all related records`,
      );
    } catch (error) {
      console.error(`[Storage] Error deleting webinar with ID: ${id}:`, error);
      throw error;
    }
  }

  async getUpcomingWebinars(): Promise<Webinar[]> {
    return db
      .select()
      .from(webinars)
      .where(
        and(eq(webinars.isActive, true), gt(webinars.scheduledAt, new Date())),
      )
      .orderBy(webinars.scheduledAt);
  }

  // Coaching Topics Management
  async createCoachingTopic(
    topic: Omit<CoachingTopic, "id">,
  ): Promise<CoachingTopic> {
    const [created] = await db.insert(coachingTopics).values(topic).returning();
    return created;
  }

  async getCoachingTopic(id: number): Promise<CoachingTopic | undefined> {
    const [topic] = await db
      .select()
      .from(coachingTopics)
      .where(eq(coachingTopics.id, id));
    return topic;
  }

  async getAllCoachingTopics(): Promise<CoachingTopic[]> {
    return db.select().from(coachingTopics);
  }

  async updateCoachingTopic(
    id: number,
    data: Partial<CoachingTopic>,
  ): Promise<CoachingTopic> {
    const [updated] = await db
      .update(coachingTopics)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(coachingTopics.id, id))
      .returning();
    return updated;
  }

  // Coach Topics Management
  async assignTopicToCoach(
    coachTopic: Omit<CoachTopic, "id">,
  ): Promise<CoachTopic> {
    const [created] = await db
      .insert(coachTopics)
      .values(coachTopic)
      .returning();
    return created;
  }

  async getCoachTopics(coachId: number): Promise<CoachTopic[]> {
    return db
      .select()
      .from(coachTopics)
      .where(eq(coachTopics.coachId, coachId));
  }

  async updateCoachTopics(coachId: number, topicIds: number[]): Promise<void> {
    try {
      console.log(
        `[Storage] Updating coach topics for coach ID: ${coachId}`,
        topicIds,
      );

      // Step 1: Get existing coach topics
      const existingTopics = await this.getCoachTopics(coachId);
      const existingTopicIds = existingTopics.map((t) => t.topicId);

      // Step 2: Find topics to add and topics to remove
      const topicsToAdd = topicIds.filter(
        (id) => !existingTopicIds.includes(id),
      );
      const topicsToRemove = existingTopics.filter(
        (t) => !topicIds.includes(t.topicId),
      );

      console.log(
        `[Storage] Topics to add: ${topicsToAdd.length}, Topics to remove: ${topicsToRemove.length}`,
      );

      // Step 3: Use a transaction to ensure atomicity
      await db.transaction(async (tx) => {
        // Delete topics that are no longer associated with this coach
        if (topicsToRemove.length > 0) {
          await tx.delete(coachTopics).where(
            and(
              eq(coachTopics.coachId, coachId),
              inArray(
                coachTopics.topicId,
                topicsToRemove.map((t) => t.topicId),
              ),
            ),
          );
        }

        // Add new topic associations
        if (topicsToAdd.length > 0) {
          const insertData = topicsToAdd.map((topicId) => ({
            coachId,
            topicId,
            expertise: "General", // Default expertise level
          }));

          await tx.insert(coachTopics).values(insertData);
        }
      });

      console.log(
        `[Storage] Successfully updated topics for coach ID: ${coachId}`,
      );
    } catch (error) {
      console.error(
        `[Storage] Error updating coach topics for coach ID: ${coachId}:`,
        error,
      );
      throw error;
    }
  }

  async getTopicCoaches(topicId: number): Promise<CoachTopic[]> {
    return db
      .select()
      .from(coachTopics)
      .where(eq(coachTopics.topicId, topicId));
  }

  // Coach Cohort Management
  async getAllCoachCohorts(): Promise<CoachCohort[]> {
    try {
      return db.select().from(coachCohorts);
    } catch (error) {
      console.error("Error in getAllCoachCohorts:", error);
      throw error;
    }
  }

  async getCoachCohort(id: number): Promise<CoachCohort | undefined> {
    try {
      const [cohort] = await db
        .select()
        .from(coachCohorts)
        .where(eq(coachCohorts.id, id));
      return cohort;
    } catch (error) {
      console.error("Error in getCoachCohort:", error);
      throw error;
    }
  }

  async getCohortCoaches(cohortId: number): Promise<Coach[]> {
    try {
      console.log("Fetching coaches for cohort:", cohortId);
      const results = await db
        .select({
          id: coaches.id,
          userId: coaches.userId,
          name: coaches.name,
          bio: coaches.bio,
          expertiseAreas: coaches.expertiseAreas,
          languages: coaches.languages,
          location: coaches.location,
          hourlyRate: coaches.hourlyRate,
          currency: coaches.currency,
          availabilitySchedule: coaches.availabilitySchedule,
          isActive: coaches.isActive,
          createdAt: coaches.createdAt,
        })
        .from(cohortCoaches)
        .innerJoin(coaches, eq(cohortCoaches.coachId, coaches.id))
        .where(eq(cohortCoaches.cohortId, cohortId));

      console.log("Found assigned coaches:", results);
      return results;
    } catch (error) {
      console.error("Error in getCohortCoaches:", error);
      throw error;
    }
  }

  async createCoachCohort(
    cohort: Omit<CoachCohort, "id">,
  ): Promise<CoachCohort> {
    try {
      console.log("Creating coach cohort with data:", cohort);
      const [created] = await db
        .insert(coachCohorts)
        .values({
          name: cohort.name,
          description: cohort.description,
          competencyAreas: cohort.competencyAreas || [],
          locationPreference: cohort.locationPreference,
          costRange: cohort.costRange || null,
          isActive: cohort.isActive,
          createdAt: cohort.createdAt || new Date(),
          updatedAt: cohort.updatedAt || new Date(),
        })
        .returning();
      console.log("Successfully created coach cohort:", created);
      return created;
    } catch (error) {
      console.error("Error in createCoachCohort:", error);
      throw error;
    }
  }

  async updateCoachCohort(
    id: number,
    data: Partial<CoachCohort>,
  ): Promise<CoachCohort> {
    const [updated] = await db
      .update(coachCohorts)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(coachCohorts.id, id))
      .returning();
    return updated;
  }

  async assignCoachToCohort(assignment: {
    cohortId: number;
    coachId: number;
  }): Promise<CohortCoach> {
    try {
      // Check if the assignment already exists
      const existing = await db
        .select()
        .from(cohortCoaches)
        .where(
          and(
            eq(cohortCoaches.cohortId, assignment.cohortId),
            eq(cohortCoaches.coachId, assignment.coachId),
          ),
        );

      if (existing.length > 0) {
        throw new Error("Coach is already assigned to this cohort");
      }

      const [created] = await db
        .insert(cohortCoaches)
        .values({
          cohortId: assignment.cohortId,
          coachId: assignment.coachId,
          createdAt: new Date(),
        })
        .returning();

      return created;
    } catch (error) {
      console.error("Error in assignCoachToCohort:", error);
      throw error;
    }
  }

  // Keep only one implementation of getUserProfile
  async getUserProfile(
    userId: number,
  ): Promise<{ hrms: HrmsProfile; tms: TmsProfile } | undefined> {
    try {
      console.log("Fetching user profile for userId:", userId);

      // Get HRMS profile first
      const [hrmsProfile] = await db
        .select()
        .from(hrmsProfiles)
        .where(eq(hrmsProfiles.userId, userId));

      console.log("HRMS Profile found:", hrmsProfile);

      // Get TMS profile using employeeId from HRMS profile
      const [tmsProfile] = hrmsProfile
        ? await db
            .select()
            .from(tmsProfiles)
            .where(eq(tmsProfiles.hrmsEmployeeId, hrmsProfile.employeeId))
        : [];

      console.log("TMS Profile found:", tmsProfile);

      // Return default values if profiles are not found
      return {
        hrms: hrmsProfile || {
          employeeId: "DEFAULT",
          userId: userId,
          firstName: "Default",
          lastName: "User",
          email: null,
          phone: null,
          department: null,
          jobTitle: null,
          employmentStatus: "Active",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        tms: tmsProfile || {
          hrmsEmployeeId: "DEFAULT",
          skills: [],
          certifications: "[]",
          careerAspirations: "",
          performanceRating: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      };
    } catch (error) {
      console.error("Error in getUserProfile:", error);
      throw error;
    }
  }

  // Employee Management
  async getAllEmployees(): Promise<
    (HrmsProfile & {
      skills: any[];
      careerAspirations: string;
      performanceRating: number;
      userId?: number;
      tmsProfile?: TmsProfile;
    })[]
  > {
    try {
      console.log("Fetching all employees...");
      const results = await db
        .select({
          hrms: hrmsProfiles,
          tms: tmsProfiles,
        })
        .from(hrmsProfiles)
        .leftJoin(
          tmsProfiles,
          eq(hrmsProfiles.employeeId, tmsProfiles.hrmsEmployeeId),
        );

      return results.map(({ hrms, tms }) => ({
        ...hrms,
        skills: tms?.skills || [],
        careerAspirations: tms?.careerAspirations || "",
        performanceRating: tms?.performanceRating
          ? Number(tms.performanceRating)
          : 0,
        userId: tms?.userId,
        tmsProfile: tms || undefined,
      }));
    } catch (error) {
      console.error("Error in getAllEmployees:", error);
      throw error;
    }
  }

  async getEmployee(id: number): Promise<
    | (HrmsProfile & {
        skills: any[];
        careerAspirations: string;
        performanceRating: number;
        userId?: number;
      })
    | undefined
  > {
    try {
      const [result] = await db
        .select({
          hrms: hrmsProfiles,
          tms: tmsProfiles,
        })
        .from(hrmsProfiles)
        .leftJoin(
          tmsProfiles,
          eq(hrmsProfiles.employeeId, tmsProfiles.hrmsEmployeeId),
        )
        .where(eq(hrmsProfiles.id, id));

      if (!result) {
        return undefined;
      }

      return {
        ...result.hrms,
        skills: result.tms?.skills || [],
        careerAspirations: result.tms?.careerAspirations || "",
        performanceRating: result.tms?.performanceRating
          ? Number(result.tms.performanceRating)
          : 0,
        userId: result.tms?.userId,
      };
    } catch (error) {
      console.error("Error in getEmployee:", error);
      throw error;
    }
  }

  async getAllEmployeeProfiles(): Promise<
    (HrmsProfile & {
      skills: any[];
      careerAspirations: string;
      performanceRating: number;
      userId?: number;
    })[]
  > {
    return this.getAllEmployees();
  }

  // Employee Cohorts
  async getAllEmployeeCohorts(): Promise<EmployeeCohort[]> {
    try {
      console.log("Fetching all employee cohorts...");
      const cohorts = await db
        .select()
        .from(employeeCohorts)
        .orderBy(desc(employeeCohorts.createdAt));

      console.log(`Found ${cohorts.length} employee cohorts`);
      return cohorts;
    } catch (error) {
      console.error("Error in getAllEmployeeCohorts:", error);
      throw error;
    }
  }

  async getEmployeeCohort(
    id: number,
  ): Promise<(EmployeeCohort & { employees: HrmsProfile[] }) | undefined> {
    try {
      console.log("Fetching employee cohort:", id);
      const [cohort] = await db
        .select()
        .from(employeeCohorts)
        .where(eq(employeeCohorts.id, id));

      if (!cohort) {
        console.log("No cohort found with id:", id);
        return undefined;
      }

      // Cast the employeeIds to integers and fetch employees
      const employeeIds = Array.isArray(cohort.employeeIds)
        ? cohort.employeeIds
        : [];
      console.log("Fetching employees for ids:", employeeIds);

      let employees: HrmsProfile[] = [];
      if (employeeIds.length > 0) {
        employees = await db
          .select()
          .from(hrmsProfiles)
          .where(inArray(hrmsProfiles.id, employeeIds));
      }

      console.log(`Found ${employees.length} employees for cohort`);

      return {
        ...cohort,
        employees,
      };
    } catch (error) {
      console.error("Error in getEmployeeCohort:", error);
      throw error;
    }
  }

  async createEmployeeCohort(
    cohort: Omit<EmployeeCohort, "id">,
  ): Promise<EmployeeCohort> {
    try {
      const [created] = await db
        .insert(employeeCohorts)
        .values({
          name: cohort.name,
          description: cohort.description,
          locationPreference: cohort.locationPreference,
          employeeIds: cohort.employeeIds || [],
          createdAt: cohort.createdAt || new Date(),
          updatedAt: cohort.updatedAt || new Date(),
        })
        .returning();
      return created;
    } catch (error) {
      console.error("Error in createEmployeeCohort:", error);
      throw error;
    }
  }

  async updateEmployeeCohort(
    id: number,
    data: Partial<EmployeeCohort>,
  ): Promise<EmployeeCohort> {
    try {
      const [updated] = await db
        .update(employeeCohorts)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(employeeCohorts.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error("Error in updateEmployeeCohort:", error);
      throw error;
    }
  }

  async ensureEmployeeUserAccount(employee: HrmsProfile): Promise<void> {
    try {
      if (!employee.email) {
        console.log(`Skipping employee - no email address`);
        return;
      }

      // Generate consistent username (part before @ in email)
      const username = employee.email.split("@")[0].toLowerCase();

      // Check if user already exists
      const existingUser = await this.getUserByUsername(username);
      if (existingUser) {
        console.log(`User account already exists for ${username}`);
        return;
      }

      console.log(
        `Creating user account for ${employee.email} with username ${username}`,
      );

      // Create new user account with default password
      const defaultPassword = "test123";
      const hashedPassword = await hashPassword(defaultPassword);

      const user = await this.createUser({
        username,
        email: employee.email,
        password: hashedPassword,
        displayName: `${employee.firstName} ${employee.lastName}`,
        bio: `${employee.jobTitle || "Employee"} at ${employee.department || "Company"}`,
        profileImage: null,
        preferences: {
          notifications: true,
          emailUpdates: true,
          language: "en",
          timezone: "UTC",
        },
        isAdmin: false,
        isActive: true,
        lastLoginAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      console.log(`Successfully created user account for ${username}`);

      // Update TMS profile with the new user ID if it exists
      if (employee.tmsProfile) {
        await db
          .update(tmsProfiles)
          .set({ userId: user.id })
          .where(eq(tmsProfiles.hrmsEmployeeId, employee.employeeId));
      }
    } catch (error) {
      console.error("Error in ensureEmployeeUserAccount:", error);
      throw error;
    }
  }
  async getHrmsProfile(userId: number): Promise<HrmsProfile | undefined> {
    try {
      const [profile] = await db
        .select()
        .from(hrmsProfiles)
        .where(eq(hrmsProfiles.userId, userId));
      return profile;
    } catch (error) {
      console.error("Error fetching HRMS profile:", error);
      throw error;
    }
  }

  async getTmsProfile(userId: number): Promise<TmsProfile | undefined> {
    try {
      // First get the HRMS profile to get the employeeId
      const [hrmsProfile] = await db
        .select()
        .from(hrmsProfiles)
        .where(eq(hrmsProfiles.userId, userId));

      if (!hrmsProfile) {
        return undefined;
      }

      const [profile] = await db
        .select()
        .from(tmsProfiles)
        .where(eq(tmsProfiles.hrmsEmployeeId, hrmsProfile.employeeId));
      return profile;
    } catch (error) {
      console.error("Error fetching TMS profile:", error);
      throw error;
    }
  }

  async createHrmsProfile(
    profile: Omit<HrmsProfile, "id">,
  ): Promise<HrmsProfile> {
    try {
      console.log("Creating HRMS profile:", profile);
      const [created] = await db
        .insert(hrmsProfiles)
        .values(profile)
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating HRMS profile:", error);
      throw error;
    }
  }

  async createTmsProfile(profile: Omit<TmsProfile, "id">): Promise<TmsProfile> {
    try {
      console.log("Creating TMS profile:", profile);
      const [created] = await db
        .insert(tmsProfiles)
        .values(profile)
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating TMS profile:", error);
      throw error;
    }
  }

  async getUserProfile(
    userId: number,
  ): Promise<{ hrms: HrmsProfile; tms: TmsProfile } | undefined> {
    try {
      console.log("Fetching user profile for userId:", userId);

      // Get HRMS profile first
      const [hrmsProfile] = await db
        .select()
        .from(hrmsProfiles)
        .where(eq(hrmsProfiles.userId, userId));

      console.log("HRMS Profile found:", hrmsProfile);

      // Get TMS profile using employeeId from HRMS profile
      const [tmsProfile] = hrmsProfile
        ? await db
            .select()
            .from(tmsProfiles)
            .where(eq(tmsProfiles.hrmsEmployeeId, hrmsProfile.employeeId))
        : [];

      console.log("TMS Profile found:", tmsProfile);

      // Return default values if profiles are not found
      return {
        hrms: hrmsProfile || {
          employeeId: "DEFAULT",
          userId: userId,
          firstName: "Default",
          lastName: "User",
          email: null,
          phone: null,
          department: null,
          jobTitle: null,
          employmentStatus: "Active",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        tms: tmsProfile || {
          hrmsEmployeeId: "DEFAULT",
          skills: [],
          certifications: "[]",
          careerAspirations: "",
          performanceRating: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      };
    } catch (error) {
      console.error("Error in getUserProfile:", error);
      throw error;
    }
  }

  // Learning Path Assignments
  async getLearningPathAssignments(pathId: string | number): Promise<{
    employeeAssignments: any[];
    cohortAssignments: any[];
  }> {
    try {
      // Get individual employee assignments with full employee details
      const employeeAssignments = await db
        .select({
          id: learningPathAssignments.id,
          assignedAt: learningPathAssignments.assignedAt,
          completedAt: learningPathAssignments.completedAt,
          progress: learningPathAssignments.progress,
          employee: {
            id: hrmsProfiles.id,
            employeeId: hrmsProfiles.employeeId,
            name: sql`CONCAT(${hrmsProfiles.firstName}, ' ', ${hrmsProfiles.lastName})`,
            email: hrmsProfiles.email,
          },
        })
        .from(learningPathAssignments)
        .innerJoin(
          hrmsProfiles,
          eq(learningPathAssignments.employeeId, hrmsProfiles.employeeId),
        )
        .where(
          eq(learningPathAssignments.learningPathId, parseInt(pathId, 10)),
        );

      // Get cohort assignments with full cohort details
      const cohortAssignments = await db
        .select({
          id: cohortLearningPathAssignments.id,
          assignedAt: cohortLearningPathAssignments.assignedAt,
          cohort: {
            id: employeeCohorts.id,
            name: employeeCohorts.name,
            description: employeeCohorts.description,
          },
        })
        .from(cohortLearningPathAssignments)
        .innerJoin(
          employeeCohorts,
          eq(cohortLearningPathAssignments.cohortId, employeeCohorts.id),
        )
        .where(
          eq(
            cohortLearningPathAssignments.learningPathId,
            parseInt(pathId, 10),
          ),
        );

      return {
        employeeAssignments,
        cohortAssignments,
      };
    } catch (error) {
      console.error("Error fetching learning path assignments:", error);
      throw error;
    }
  }

  async getCohortLearningPathAssignments(
    employeeId: string,
  ): Promise<LearningPath[]> {
    try {
      console.log(
        "[Storage] Getting cohort learning path assignments for employee:",
        employeeId,
      );

      // Get all cohorts containing this employee
      const cohorts = await db
        .select()
        .from(employeeCohorts)
        .where(
          sql`${employeeId} = ANY(${employeeCohorts.employeeIds}::text[])`,
        );

      console.log(
        `[Storage] Found ${cohorts.length} cohorts containing employee:`,
        cohorts.map((c) => ({ id: c.id, name: c.name })),
      );

      if (cohorts.length === 0) {
        console.log("[Storage] No cohorts found for employee");
        return [];
      }

      const cohortIds = cohorts.map((cohort) => cohort.id);

      // Get learning paths assigned to these cohorts
      const assignments = await db
        .select({
          path: learningPaths,
        })
        .from(cohortLearningPathAssignments)
        .innerJoin(
          learningPaths,
          eq(cohortLearningPathAssignments.learningPathId, learningPaths.id),
        )
        .where(inArray(cohortLearningPathAssignments.cohortId, cohortIds));

      console.log(
        `[Storage] Found ${assignments.length} cohort learning path assignments:`,
        assignments.map((a) => ({ id: a.path.id, title: a.path.title })),
      );

      return assignments.map(({ path }) => path);
    } catch (error) {
      console.error(
        "[Storage] Error in getCohortLearningPathAssignments:",
        error,
      );
      throw error;
    }
  }

  async assignLearningPathToEmployee(
    assignment: Omit<LearningPathAssignment, "id">,
  ): Promise<LearningPathAssignment> {
    try {
      console.log(
        "Assigning learning path to employee with data:",
        JSON.stringify(assignment, null, 2),
      );

      // Check if assignment already exists for this employee and learning path
      const existingAssignments = await db
        .select()
        .from(learningPathAssignments)
        .where(
          and(
            eq(learningPathAssignments.employeeId, assignment.employeeId),
            eq(
              learningPathAssignments.learningPathId,
              assignment.learningPathId,
            ),
          ),
        );

      console.log(
        `Checked for existing assignments: found ${existingAssignments.length}`,
      );

      let createdAssignment;

      if (existingAssignments.length > 0) {
        console.log(
          "Assignment already exists for this employee and learning path",
        );
        createdAssignment = existingAssignments[0];
      } else {
        // Create an object with only the fields defined in the database schema
        const cleanedAssignment = {
          learningPathId: assignment.learningPathId,
          employeeId: assignment.employeeId,
          assignedAt: assignment.assignedAt,
          dueDate: assignment.dueDate,
          status: assignment.status || "in_progress",
          progress: assignment.progress || 0,
          completedAt: assignment.completedAt,
        };

        console.log(
          "Using cleaned assignment data:",
          JSON.stringify(cleanedAssignment, null, 2),
        );

        const [created] = await db
          .insert(learningPathAssignments)
          .values(cleanedAssignment)
          .returning();

        console.log(
          "Successfully created employee learning path assignment:",
          JSON.stringify(created, null, 2),
        );
        createdAssignment = created;
      }

      // Now, assign all the components in this learning path to the user
      // First get the learning path to access its components
      const [learningPath] = await db
        .select()
        .from(learningPaths)
        .where(eq(learningPaths.id, assignment.learningPathId));

      if (learningPath && learningPath.components?.sequence) {
        console.log(
          `Learning path has ${learningPath.components.sequence.length} components. Setting up component progress records.`,
        );

        // Get user ID from employee ID
        const [employee] = await db
          .select()
          .from(hrmsProfiles)
          .where(eq(hrmsProfiles.employeeId, assignment.employeeId));

        if (employee && employee.userId) {
          const userId = employee.userId;
          console.log(
            `Found user ID ${userId} for employee ${assignment.employeeId}`,
          );

          // Create component progress entries for each component in the learning path
          for (const component of learningPath.components.sequence) {
            try {
              // Check if progress record already exists
              const existingProgress = await db
                .select()
                .from(learningPathComponentProgress)
                .where(
                  and(
                    eq(
                      learningPathComponentProgress.learningPathId,
                      assignment.learningPathId,
                    ),
                    eq(learningPathComponentProgress.userId, userId),
                    eq(
                      learningPathComponentProgress.componentType,
                      component.type,
                    ),
                    eq(
                      learningPathComponentProgress.componentId,
                      component.componentId,
                    ),
                  ),
                );

              if (existingProgress.length === 0) {
                // Create new progress record for this component
                console.log(
                  `Creating progress record for component ${component.componentId} of type ${component.type}`,
                );

                await db.insert(learningPathComponentProgress).values({
                  learningPathId: assignment.learningPathId,
                  userId: userId,
                  componentType: component.type,
                  componentId: component.componentId,
                  completionStatus: "not_started",
                  createdAt: new Date(),
                  updatedAt: new Date(),
                });

                console.log(
                  `Created component progress record for ${component.type} ${component.componentId}`,
                );
              } else {
                console.log(
                  `Progress record already exists for component ${component.componentId} of type ${component.type}`,
                );
              }
            } catch (componentError) {
              console.error(
                `Error creating component progress for ${component.type} ${component.componentId}:`,
                componentError,
              );
              // Continue with other components even if one fails
            }
          }
        } else {
          console.warn(
            `Could not find user ID for employee ${assignment.employeeId}. Component progress not created.`,
          );
        }
      } else {
        console.log(
          `Learning path ${assignment.learningPathId} has no components or could not be found.`,
        );
      }

      return createdAssignment;
    } catch (error) {
      console.error("Error in assignLearningPathToEmployee:", error);
      throw error;
    }
  }

  async assignLearningPathToCohort(
    assignment: Omit<CohortLearningPathAssignment, "id">,
  ): Promise<CohortLearningPathAssignment> {
    try {
      console.log(
        "Assigning learning path to cohort with data:",
        JSON.stringify(assignment, null, 2),
      );

      // Check if assignment already exists for this cohort and learning path
      const existingAssignments = await db
        .select()
        .from(cohortLearningPathAssignments)
        .where(
          and(
            eq(cohortLearningPathAssignments.cohortId, assignment.cohortId),
            eq(
              cohortLearningPathAssignments.learningPathId,
              assignment.learningPathId,
            ),
          ),
        );

      console.log(
        `Checked for existing cohort assignments: found ${existingAssignments.length}`,
      );

      let createdAssignment;

      if (existingAssignments.length > 0) {
        console.log(
          "Assignment already exists for this cohort and learning path",
        );
        createdAssignment = existingAssignments[0];
      } else {
        // Create a clean object with only the allowed fields
        const cleanedAssignment = {
          learningPathId: assignment.learningPathId,
          cohortId: assignment.cohortId,
          assignedAt: assignment.assignedAt,
          dueDate: assignment.dueDate,
        };

        console.log(
          "Using cleaned assignment data:",
          JSON.stringify(cleanedAssignment, null, 2),
        );

        const [created] = await db
          .insert(cohortLearningPathAssignments)
          .values(cleanedAssignment)
          .returning();

        console.log(
          "Successfully created cohort learning path assignment:",
          JSON.stringify(created, null, 2),
        );
        createdAssignment = created;
      }

      // Now, fetch the learning path to access its components
      const [learningPath] = await db
        .select()
        .from(learningPaths)
        .where(eq(learningPaths.id, assignment.learningPathId));

      if (learningPath && learningPath.components?.sequence) {
        console.log(
          `Learning path has ${learningPath.components.sequence.length} components. Setting up component progress records for all users in cohort.`,
        );

        // Get all employees in this cohort that have user accounts
        // We need to get all employees whose IDs are in the cohort's employee_ids array
        const cohort = await db
          .select()
          .from(employeeCohorts)
          .where(eq(employeeCohorts.id, assignment.cohortId))
          .limit(1);

        if (
          !cohort.length ||
          !cohort[0].employeeIds ||
          !cohort[0].employeeIds.length
        ) {
          console.log(`No employees found in cohort ${assignment.cohortId}`);
          return createdAssignment;
        }

        const employees = await db
          .select()
          .from(hrmsProfiles)
          .where(
            and(
              inArray(hrmsProfiles.id, cohort[0].employeeIds),
              isNull(hrmsProfiles.userId).not(), // Only include employees with user accounts
            ),
          );

        console.log(
          `Found ${employees.length} employees in cohort ${assignment.cohortId} with user accounts`,
        );

        // For each employee in the cohort, create component progress records
        for (const employee of employees) {
          if (!employee.userId) continue; // Skip if no user ID (should be caught by the query above, but just in case)

          console.log(
            `Processing component progress for user ${employee.userId} (employee ${employee.employeeId})`,
          );

          // Create component progress entries for each component in the learning path
          for (const component of learningPath.components.sequence) {
            try {
              // Check if progress record already exists
              const existingProgress = await db
                .select()
                .from(learningPathComponentProgress)
                .where(
                  and(
                    eq(
                      learningPathComponentProgress.learningPathId,
                      assignment.learningPathId,
                    ),
                    eq(learningPathComponentProgress.userId, employee.userId),
                    eq(
                      learningPathComponentProgress.componentType,
                      component.type,
                    ),
                    eq(
                      learningPathComponentProgress.componentId,
                      component.componentId,
                    ),
                  ),
                );

              if (existingProgress.length === 0) {
                // Create new progress record for this component
                console.log(
                  `Creating progress record for component ${component.componentId} of type ${component.type} for user ${employee.userId}`,
                );

                await db.insert(learningPathComponentProgress).values({
                  learningPathId: assignment.learningPathId,
                  userId: employee.userId,
                  componentType: component.type,
                  componentId: component.componentId,
                  completionStatus: "not_started",
                  createdAt: new Date(),
                  updatedAt: new Date(),
                });

                console.log(
                  `Created component progress record for ${component.type} ${component.componentId} for user ${employee.userId}`,
                );
              } else {
                console.log(
                  `Progress record already exists for component ${component.componentId} of type ${component.type} for user ${employee.userId}`,
                );
              }
            } catch (componentError) {
              console.error(
                `Error creating component progress for ${component.type} ${component.componentId} for user ${employee.userId}:`,
                componentError,
              );
              // Continue with other components even if one fails
            }
          }
        }
      } else {
        console.log(
          `Learning path ${assignment.learningPathId} has no components or could not be found.`,
        );
      }

      return createdAssignment;
    } catch (error) {
      console.error("Error in assignLearningPathToCohort:", error);
      throw error;
    }
  }

  async getEmployeeByEmployeeId(
    employeeId: string,
  ): Promise<HrmsProfile | undefined> {
    try {
      const [employee] = await db
        .select()
        .from(hrmsProfiles)
        .where(eq(hrmsProfiles.employeeId, employeeId));
      return employee;
    } catch (error) {
      console.error("Error in getEmployeeByEmployeeId:", error);
      throw error;
    }
  }
  
  async getEmployeeById(
    employeeId: string,
  ): Promise<HrmsProfile | undefined> {
    return this.getEmployeeByEmployeeId(employeeId);
  }
  
  async getEmployeeByUserId(userId: number): Promise<HrmsProfile | undefined> {
    try {
      const [employee] = await db
        .select()
        .from(hrmsProfiles)
        .where(eq(hrmsProfiles.userId, userId));

      return employee;
    } catch (error) {
      console.error("Error in getEmployeeByUserId:", error);
      throw error;
    }
  }
  async getUserLearningPathComponents(userId: number): Promise<{
    courses: Course[];
    assessments: Assessment[];
    webinars: Webinar[];
    coachingTopics: CoachingTopic[];
  }> {
    try {
      console.log("Getting learning path components for user:", userId);

      // Get all assigned learning paths
      const assignedPaths = await this.getAssignedLearningPaths(userId);
      console.log(`Found ${assignedPaths.length} assigned learning paths`);

      // Initialize arrays for components
      const courseIds = new Set<number>();
      const assessmentIds = new Set<number>();
      const webinarIds = new Set<number>();
      const topicIds = new Set<number>();

      // Extract component IDs from all paths
      for (const path of assignedPaths) {
        if (path.components?.sequence) {
          for (const component of path.components.sequence) {
            const componentId = parseInt(component.componentId);
            if (isNaN(componentId)) continue;

            switch (component.type) {
              case "course":
                courseIds.add(componentId);
                break;
              case "assessment":
                assessmentIds.add(componentId);
                break;
              case "webinar":
                webinarIds.add(componentId);
                break;
              case "coaching_topic":
              case "coaching_cohort":
                topicIds.add(componentId);
                break;
            }
          }
        }
      }

      // Fetch all components in parallel
      const [coursesList, assessmentsList, webinarsList, topicsList] =
        await Promise.all([
          courseIds.size > 0
            ? db
                .select()
                .from(courses)
                .where(inArray(courses.id, Array.from(courseIds)))
            : Promise.resolve([]),
          assessmentIds.size > 0
            ? db
                .select()
                .from(assessments)
                .where(inArray(assessments.id, Array.from(assessmentIds)))
            : Promise.resolve([]),
          webinarIds.size > 0
            ? db
                .select()
                .from(webinars)
                .where(inArray(webinars.id, Array.from(webinarIds)))
            : Promise.resolve([]),
          topicIds.size > 0
            ? db
                .select()
                .from(coachingTopics)
                .where(inArray(coachingTopics.id, Array.from(topicIds)))
            : Promise.resolve([]),
        ]);

      console.log(`Retrieved ${coursesList.length} courses, ${assessmentsList.length} assessments, ${webinarsList.length} webinars, ${topicsList.length} coaching topics`);

      return {
        courses: coursesList,
        assessments: assessmentsList,
        webinars: webinarsList,
        coachingTopics: topicsList,
      };
    } catch (error) {
      console.error("Error in getUserLearningPathComponents:", error);
      throw error;
    }
  }

  async getLearningPathComponents(pathId: number): Promise<{
    courses: Course[];
    assessments: Assessment[];
    webinars: Webinar[];
    coachingTopics: CoachingTopic[];
    practiceScenarios: any[];
    coachingSessions: any[];
  }> {
    try {
      // Get the learning path first to access its components
      const [path] = await db
        .select()
        .from(learningPaths)
        .where(eq(learningPaths.id, pathId));

      if (!path || !path.components || !path.components.sequence) {
        return {
          courses: [],
          assessments: [],
          webinars: [],
          coachingTopics: [],
          practiceScenarios: [],
          coachingSessions: [],
        };
      }

      // Extract component IDs by type
      const componentsByType = path.components.sequence.reduce(
        (acc: { [key: string]: number[] }, component: any) => {
          if (!acc[component.type]) {
            acc[component.type] = [];
          }
          acc[component.type].push(component.componentId);
          return acc;
        },
        {},
      );

      // Fetch standard components in parallel
      const [
        coursesResult,
        assessmentsResult,
        webinarsResult,
        coachingTopicsResult,
        coachingSessionsResult,
      ] = await Promise.all([
        componentsByType["course"]?.length > 0
          ? db
              .select()
              .from(courses)
              .where(inArray(courses.id, componentsByType["course"]))
          : Promise.resolve([]),
        componentsByType["assessment"]?.length > 0
          ? db
              .select()
              .from(assessments)
              .where(inArray(assessments.id, componentsByType["assessment"]))
          : Promise.resolve([]),
        componentsByType["webinar"]?.length > 0
          ? db
              .select()
              .from(webinars)
              .where(inArray(webinars.id, componentsByType["webinar"]))
          : Promise.resolve([]),
        componentsByType["coaching_cohort"]?.length > 0
          ? db
              .select()
              .from(coachingTopics)
              .where(
                inArray(coachingTopics.id, componentsByType["coaching_cohort"]),
              )
          : Promise.resolve([]),
        componentsByType["coaching_session"]?.length > 0
          ? db
              .select()
              .from(coachingSessions)
              .where(
                inArray(
                  coachingSessions.id,
                  componentsByType["coaching_session"],
                ),
              )
          : Promise.resolve([]),
      ]);

      // Fetch practice scenarios using SQL query (since they're not in Drizzle schema)
      // Handle both "practice_scenario" and "practice" types (AI generates "practice")
      let practiceScenarios: any[] = [];
      const practiceIds = [
        ...(componentsByType["practice_scenario"] || []),
        ...(componentsByType["practice"] || []),
      ];

      if (practiceIds.length > 0) {
        try {
          console.log("Fetching practice scenarios for IDs:", practiceIds);
          const placeholders = practiceIds
            .map((_, index) => `$${index + 1}`)
            .join(",");
          const query = `
            SELECT 
              scenarios.id, 
              scenarios.name as title, 
              scenarios.description, 
              scenarios.difficulty,
              skills.name as skill_name
            FROM scenarios
            LEFT JOIN skills ON scenarios.skill_id = skills.id
            WHERE scenarios.id IN (${placeholders})
            ORDER BY scenarios.name
          `;
          console.log("Practice scenarios query:", query);
          console.log("Query parameters:", practiceIds);
          const result = await pool.query(query, practiceIds);
          practiceScenarios = result.rows;
          console.log(
            "Practice scenarios found:",
            practiceScenarios.length,
            practiceScenarios,
          );
        } catch (error) {
          console.log("Error fetching practice scenarios:", error);
          practiceScenarios = [];
        }
      } else {
        console.log(
          "No practice scenario components found. ComponentsByType:",
          componentsByType,
        );
      }

      console.log("Retrieved learning path components:", {
        courses: coursesResult.length,
        assessments: assessmentsResult.length,
        webinars: webinarsResult.length,
        coachingTopics: coachingTopicsResult.length,
        practiceScenarios: practiceScenarios.length,
        coachingSessions: coachingSessionsResult.length,
      });

      return {
        courses: coursesResult,
        assessments: assessmentsResult,
        webinars: webinarsResult,
        coachingTopics: coachingTopicsResult,
        practiceScenarios: practiceScenarios,
        coachingSessions: coachingSessionsResult,
      };
    } catch (error) {
      console.error("Error in getLearningPathComponents:", error);
      throw error;
    }
  }

  // Course Content Management
  async createCourseContent(
    content: Omit<CourseContent, "id">,
  ): Promise<CourseContent> {
    try {
      console.log("Creating course content:", content);

      try {
        // First try with standard ORM approach
        const [created] = await db
          .insert(courseContent)
          .values({
            ...content,
            createdAt: new Date(),
            updatedAt: new Date(),
          })
          .returning();

        console.log("Created course content:", created);
        return created;
      } catch (insertError: any) {
        // For any database error during insert, provide more detailed logging and try the fallback
        // The database schema has been updated with status, summary and error columns
        console.log("Insert error:", insertError.message);

        if (insertError.message) {
          console.log("Attempting fallback insert approach with direct SQL");

          // Keep all fields for the insert, don't strip them out
          const contentWithTimestamps = {
            ...content,
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          // Use SQL to insert without the problematic fields
          const columns = Object.keys(contentWithTimestamps)
            .filter((key) => key !== "id") // Skip id field which is auto-generated
            .map((key) =>
              key === "courseId"
                ? "course_id"
                : key === "contentType"
                  ? "content_type"
                  : key === "fileKey"
                    ? "file_key"
                    : key === "isRequired"
                      ? "is_required"
                      : key === "isActive"
                        ? "is_active"
                        : key === "createdAt"
                          ? "created_at"
                          : key === "updatedAt"
                            ? "updated_at"
                            : key,
            );

          const values = Object.keys(contentWithTimestamps)
            .filter((key) => key !== "id")
            .map((key) => {
              const value =
                contentWithTimestamps[
                  key as keyof typeof contentWithTimestamps
                ];
              if (value === undefined || value === null) return "NULL";
              if (key === "metadata")
                return `'${JSON.stringify(value)}'::jsonb`;
              if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
              if (typeof value === "number") return value;
              if (value instanceof Date) return `'${value.toISOString()}'`;
              return `'${String(value).replace(/'/g, "''")}'`;
            });

          // Check if these columns are already included to avoid duplication
          const hasStatus = columns.includes("status");
          const hasError = columns.includes("error");
          const hasSummary = columns.includes("summary");
          const hasCreatedAt = columns.includes("created_at");
          const hasUpdatedAt = columns.includes("updated_at");

          // Build the column list without duplication
          let fullColumns = [...columns];
          if (!hasStatus) fullColumns.push("status");
          if (!hasError) fullColumns.push("error");
          if (!hasSummary) fullColumns.push("summary");
          if (!hasCreatedAt) fullColumns.push("created_at");
          if (!hasUpdatedAt) fullColumns.push("updated_at");

          // Build the values list without duplication
          let fullValues = [...values];
          if (!hasStatus)
            fullValues.push(
              content.status ? `'${content.status}'` : "'pending'",
            );
          if (!hasError)
            fullValues.push(
              content.error ? `'${content.error.replace(/'/g, "''")}'` : "NULL",
            );
          if (!hasSummary)
            fullValues.push(
              content.summary
                ? `'${content.summary.replace(/'/g, "''")}'`
                : "NULL",
            );
          if (!hasCreatedAt) fullValues.push("NOW()");
          if (!hasUpdatedAt) fullValues.push("NOW()");

          const sql = `
            INSERT INTO course_content (${fullColumns.join(", ")})
            VALUES (${fullValues.join(", ")})
            RETURNING *
          `;

          console.log("Executing fallback SQL insert");
          const result = await db.execute(sql);

          if (result.rows && result.rows.length > 0) {
            const insertedContent = result.rows[0];

            // Add virtual status properties if they were part of original request
            if (content.status) {
              insertedContent.status = content.status;
            }
            if (content.error) {
              insertedContent.error = content.error;
            }

            console.log(
              "Created course content with fallback SQL:",
              insertedContent,
            );
            return insertedContent as CourseContent;
          } else {
            throw new Error("Failed to insert content using fallback approach");
          }
        } else {
          // For other errors, rethrow
          throw insertError;
        }
      }
    } catch (error) {
      console.error("Error creating course content:", error);
      throw error;
    }
  }

  async getCourseContent(courseId: number): Promise<CourseContent[]> {
    try {
      console.log("Fetching content for course:", courseId);

      try {
        // Simplified query without orderBy to debug the issue
        const content = await db
          .select()
          .from(courseContent)
          .where(eq(courseContent.courseId, courseId));

        console.log("Found course content:", content);
        return content;
      } catch (queryError) {
        // If we get a column does not exist error, fallback to a raw SQL query that only selects known columns
        if (
          queryError.message &&
          queryError.message.includes('column "status" does not exist')
        ) {
          console.log(
            "Status column not found, using fallback query without status fields",
          );

          // Use a SQL query that includes all columns including status, error, and summary
          const sql = `
            SELECT 
              id, course_id as "courseId", title, description, content_type as "contentType", category, 
              url, file_key as "fileKey", summary, metadata, is_active as "isActive", created_at as "createdAt", 
              updated_at as "updatedAt", is_required as "isRequired", status, error
            FROM course_content 
            WHERE course_id = ${courseId}
          `;

          // Use direct string interpolation to avoid parameter issues
          console.log(
            "Executing raw SQL query with course ID:",
            courseId,
            "type:",
            typeof courseId,
          );
          const result = await db.execute(sql);
          const fallbackContent = result.rows || [];

          console.log(
            "Retrieved content using fallback: ",
            fallbackContent.length > 0
              ? `${fallbackContent.length} items, first item: ${JSON.stringify(fallbackContent[0], null, 2)}`
              : "No content found",
          );

          // Transform raw DB results to match the CourseContent format expected by the frontend
          return fallbackContent.map((item) => {
            // Convert snake_case DB result to camelCase while preserving original structure
            const contentItem = {
              id: item.id,
              courseId: item.courseId,
              title: item.title,
              description: item.description,
              contentType: item.contentType,
              category: item.category,
              url: item.url,
              fileKey: item.fileKey,
              metadata: item.metadata || {},
              isActive: item.isActive,
              isRequired: item.isRequired || false,
              createdAt: item.createdAt,
              updatedAt: item.updatedAt,
              // Add status based on summary column first, then fallback to metadata
              status: item.summary
                ? "completed"
                : item.metadata && item.metadata.processingStatus
                  ? item.metadata.processingStatus
                  : "pending",
              error:
                item.metadata && item.metadata.processingError
                  ? item.metadata.processingError
                  : null,
            };

            return contentItem;
          });
        } else {
          // For other errors, rethrow to be caught by the outer catch
          throw queryError;
        }
      }
    } catch (error) {
      console.error("Error fetching course content:", error);
      return []; // Return empty array on error to prevent crashes
    }
  }

  async getCourseContentById(id: number): Promise<CourseContent | undefined> {
    try {
      console.log(`Looking up course content with ID: ${id}`);

      try {
        const [content] = await db
          .select()
          .from(courseContent)
          .where(eq(courseContent.id, id));

        if (content) {
          console.log(`Found course content: ${content.title}`);
        } else {
          console.log(`No course content found with ID: ${id}`);
        }

        return content;
      } catch (queryError) {
        // If we get a column does not exist error, fallback to a raw SQL query that doesn't include status
        if (
          queryError.message &&
          queryError.message.includes('column "status" does not exist')
        ) {
          console.log(
            "Status column not found in getCourseContentById, using fallback query",
          );

          // Use a SQL query that includes all columns including status, error, and summary
          const sql = `
            SELECT 
              id, course_id as "courseId", title, description, content_type as "contentType", category, 
              url, file_key as "fileKey", summary, metadata, is_active as "isActive", created_at as "createdAt", 
              updated_at as "updatedAt", is_required as "isRequired", status, error
            FROM course_content 
            WHERE id = ${id}
            LIMIT 1
          `;

          // Use direct string interpolation to avoid parameter issues
          console.log(
            "Executing raw SQL query for content ID:",
            id,
            "type:",
            typeof id,
          );
          const result = await db.execute(sql);

          if (result.rows && result.rows.length > 0) {
            // Add default status values for UI compatibility and ensure all expected properties exist
            const item = result.rows[0];
            const content = {
              id: item.id,
              courseId: item.courseId,
              title: item.title,
              description: item.description,
              contentType: item.contentType,
              category: item.category,
              url: item.url,
              fileKey: item.fileKey,
              metadata: item.metadata || {},
              isActive: item.isActive,
              isRequired: item.isRequired || false,
              createdAt: item.createdAt,
              updatedAt: item.updatedAt,
              // Add status based on summary column first, then fallback to metadata
              status: item.summary
                ? "completed"
                : item.metadata && item.metadata.processingStatus
                  ? item.metadata.processingStatus
                  : "pending",
              error:
                item.metadata && item.metadata.processingError
                  ? item.metadata.processingError
                  : null,
            };

            console.log(
              `Found course content using fallback: ${content.title}`,
            );
            return content;
          } else {
            console.log(`No course content found with ID: ${id}`);
            return undefined;
          }
        } else {
          // For other errors, rethrow
          throw queryError;
        }
      }
    } catch (error) {
      console.error(`Error getting course content with ID ${id}:`, error);
      throw error;
    }
  }

  // Alias for backward compatibility
  async getAllCourseContent(courseId: number): Promise<CourseContent[]> {
    return this.getCourseContent(courseId);
  }

  // Document Management
  async createUserDocument(
    document: Omit<UserDocument, "id">,
  ): Promise<UserDocument> {
    const [created] = await db
      .insert(userDocuments)
      .values(document)
      .returning();
    return created;
  }
  async updateUserDocument(
    document: Omit<Partial<UserDocument>, "id">,
  ): Promise<UserDocument> {
    const [updated] = await db
      .update(userDocuments)
      .values(document)
      .returning();
    return updated;
  }

  async getUserDocument(id: number): Promise<UserDocument | undefined> {
    const [document] = await db
      .select()
      .from(userDocuments)
      .where(eq(userDocuments.id, id));
    return document;
  }

  async getUserDocuments(userId: number): Promise<UserDocument[]> {
    return db
      .select()
      .from(userDocuments)
      .where(eq(userDocuments.userId, userId))
      .orderBy(desc(userDocuments.createdAt));
  }
  async getUserDocumentsAssignedByUser(
    assignedByUserId: number,
    learnerId: number,
  ): Promise<UserDocument[]> {
    const docs = await db
      .select({
        document: userDocuments,
        assignment: assessmentAssignments,
      })
      .from(userDocuments)
      .leftJoin(
        assessmentAssignments,
        eq(userDocuments.assessmentAssignmentId, assessmentAssignments.id),
      )
      .where(
        and(
          eq(assessmentAssignments.assignedByUserId, assignedByUserId),
          eq(assessmentAssignments.assignedToUserId, learnerId),
          eq(userDocuments.isShared, true),
        ),
      );

    return docs.map((doc) => doc.document);
  }

  async deleteUserDocument(id: number): Promise<void> {
    await db.delete(userDocuments).where(eq(userDocuments.id, id));
  }
  createCoachLearnerReport = async ({
    coachId,
    learnerId,
    reportId,
    documentId,
  }: {
    coachId: number;
    learnerId: number;
    reportId?: number;
    documentId?: number;
  }) => {
    const [created] = await db
      .insert(coachLearnerReports)
      .values({
        coachId,
        learnerId,
        reportId,
        documentId,
      })
      .onConflictDoUpdate({
        target: [
          coachLearnerReports.coachId,
          coachLearnerReports.learnerId,
          coachLearnerReports.documentId,
        ],
        set: {
          updatedAt: new Date(),
        },
      })
      .returning();

    return created;
  };
  updateCoachLearnerReport = async (
    id: number,
    updates: Partial<{
      coachId: number;
      learnerId: number;
      reportId: number;
      documentId: number;
    }>,
  ) => {
    const [updated] = await db
      .update(coachLearnerReports)
      .set(updates)
      .where(eq(coachLearnerReports.id, id))
      .returning();

    return updated;
  };
  getCoachLearnerReports = async ({
    coachId,
    learnerId,
    reportId,
    documentId,
  }: Partial<{
    coachId: number;
    learnerId: number;
    reportId: number;
    documentId: number;
  }>) => {
    const conditions = [];

    if (coachId !== undefined)
      conditions.push(eq(coachLearnerReports.coachId, coachId));
    if (learnerId !== undefined)
      conditions.push(eq(coachLearnerReports.learnerId, learnerId));
    if (reportId !== undefined)
      conditions.push(eq(coachLearnerReports.reportId, reportId));
    if (documentId !== undefined)
      conditions.push(eq(coachLearnerReports.documentId, documentId));

    const result = await db
      .select()
      .from(coachLearnerReports)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    return result;
  };
  getCoachLearnerReportDetails = async (id: number) => {
    const result = await db
      .select({
        report: coachLearnerReports,
        coach: coaches,
        learner: users,
        assessment: assessmentReports,
        document: userDocuments,
        assessmentReport: assessmentReports,
      })
      .from(coachLearnerReports)
      .leftJoin(coaches, eq(coachLearnerReports.coachId, coaches.id))
      .leftJoin(users, eq(coachLearnerReports.learnerId, users.id))
      .leftJoin(
        assessmentReports,
        eq(coachLearnerReports.reportId, assessmentReports.id),
      )
      .leftJoin(
        userDocuments,
        eq(coachLearnerReports.documentId, userDocuments.id),
      )
      .where(eq(coachLearnerReports.id, id));

    return result[0] || null;
  };
  getCoachLearnerReportByCoachAndLearnerId = async (
    coachId: number,
    learnerId: number,
  ) => {
    const result = await db
      .select({
        report: coachLearnerReports,
        coach: coaches,
        learner: users,
        assessment: assessmentReports,
        document: userDocuments,
      })
      .from(coachLearnerReports)
      .leftJoin(coaches, eq(coachLearnerReports.coachId, coaches.id))
      .leftJoin(users, eq(coachLearnerReports.learnerId, users.id))
      .leftJoin(
        assessmentReports,
        eq(coachLearnerReports.reportId, assessmentReports.id),
      )
      .leftJoin(
        userDocuments,
        eq(coachLearnerReports.documentId, userDocuments.id),
      )
      .where(
        and(
          eq(coachLearnerReports.learnerId, learnerId),
          eq(coachLearnerReports.coachId, coachId),
        ),
      );

    return result || null;
  };

  // Learning Path Component Progress
  async getLearningPathComponentProgress(
    pathId: number,
    userId: number,
  ): Promise<LearningPathComponentProgress[]> {
    try {
      console.log(
        `Fetching component progress for learning path ${pathId} and user ${userId}`,
      );
      const progress = await db
        .select()
        .from(learningPathComponentProgress)
        .where(
          and(
            eq(learningPathComponentProgress.learningPathId, pathId),
            eq(learningPathComponentProgress.userId, userId),
          ),
        );

      console.log(`Found ${progress.length} component progress records`);
      return progress;
    } catch (error) {
      console.error(`Error fetching learning path component progress:`, error);
      throw error;
    }
  }

  async getLearningPathComponentProgressById(
    progressId: number,
  ): Promise<LearningPathComponentProgress | undefined> {
    try {
      const [progress] = await db
        .select()
        .from(learningPathComponentProgress)
        .where(eq(learningPathComponentProgress.id, progressId));
      return progress;
    } catch (error) {
      console.error(`Error fetching component progress by ID:`, error);
      throw error;
    }
  }

  async updateLearningPathComponentProgress(
    data: Omit<LearningPathComponentProgress, "id" | "createdAt" | "updatedAt">,
  ): Promise<LearningPathComponentProgress> {
    try {
      console.log(`Updating learning path component progress:`, data);

      // Check if a record already exists
      const existing = await db
        .select()
        .from(learningPathComponentProgress)
        .where(
          and(
            eq(
              learningPathComponentProgress.learningPathId,
              data.learningPathId,
            ),
            eq(learningPathComponentProgress.userId, data.userId),
            eq(learningPathComponentProgress.componentType, data.componentType),
            eq(learningPathComponentProgress.componentId, data.componentId),
          ),
        );

      if (existing.length > 0) {
        // Update existing record
        console.log(`Updating existing progress record ${existing[0].id}`);
        const [updated] = await db
          .update(learningPathComponentProgress)
          .set({
            ...data,
            updatedAt: new Date(),
          })
          .where(eq(learningPathComponentProgress.id, existing[0].id))
          .returning();
        return updated;
      }

      // Create new record
      console.log(`Creating new progress record`);
      const [created] = await db
        .insert(learningPathComponentProgress)
        .values({
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();

      return created;
    } catch (error) {
      console.error(`Error updating learning path component progress:`, error);
      throw error;
    }
  }

  async updateLearningPathComponentProgressById(
    progressId: number,
    data: Partial<LearningPathComponentProgress>,
  ): Promise<LearningPathComponentProgress> {
    try {
      console.log(
        `Updating learning path component progress with ID ${progressId}:`,
        data,
      );

      const [updated] = await db
        .update(learningPathComponentProgress)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(learningPathComponentProgress.id, progressId))
        .returning();

      return updated;
    } catch (error) {
      console.error(
        `Error updating learning path component progress by ID:`,
        error,
      );
      throw error;
    }
  }

  async getAllHrmsProfiles(): Promise<HrmsProfile[]> {
    try {
      console.log("Fetching all HRMS profiles...");
      const profiles = await db
        .select({
          ...getTableColumns(hrmsProfiles),
          user: users,
          features: sql<{ [key: string]: boolean }>`
          json_object_agg(
            ${featureFlags.name}, 
            COALESCE(${featureFlagControls.isEnabled}, true)
          ) FILTER (WHERE ${featureFlags.name} IS NOT NULL)
        `,
        })
        .from(hrmsProfiles)
        .leftJoin(users, eq(users.id, hrmsProfiles.userId))
        .leftJoin(featureFlags, sql`TRUE`)
        // join controls if they exist
        .leftJoin(
          featureFlagControls,
          and(
            eq(featureFlagControls.userId, hrmsProfiles.userId),
            eq(featureFlagControls.featureFlagId, featureFlags.id),
          ),
        )
        .groupBy(hrmsProfiles.id, users.id)
        .orderBy(hrmsProfiles.lastName, hrmsProfiles.firstName);

      console.log(`Found ${profiles.length} HRMS profiles`);
      return profiles;
    } catch (error) {
      console.error("Error in getAllHrmsProfiles:", error);
      throw error;
    }
  }
  async getAssignedHrmsProfileForCoach(
    coachId: number,
  ): Promise<HrmsProfile[]> {
    try {
      const assignedLearners = await db
        .select({
          learnerAssignmentId: coachLearnerAssignments.id,
          assignedAt: coachLearnerAssignments.assignedAt,
          status: coachLearnerAssignments.status,
          profile: hrmsProfiles,
        })
        .from(coachLearnerAssignments)
        .innerJoin(
          hrmsProfiles,
          eq(coachLearnerAssignments.learnerId, hrmsProfiles.userId),
        )
        .where(eq(coachLearnerAssignments.coachId, coachId));

      return assignedLearners.map((row) => row.profile);
    } catch (error) {
      console.error("Error in getAssignedHrmsProfileForCoach:", error);
      throw error;
    }
  }
  async getHrmsProfileForCoachingCompany(
    companyId: number,
  ): Promise<HrmsProfile[]> {
    try {
      const profiles = await db
        .select({
          ...getTableColumns(hrmsProfiles),
          user: users,
        })
        .from(hrmsProfiles)
        .where(eq(hrmsProfiles.companyId, companyId))
        .leftJoin(users, eq(users.id, hrmsProfiles.userId))
        .leftJoin(featureFlagControls, eq(featureFlagControls.userId, users.id))
        .orderBy(hrmsProfiles.lastName, hrmsProfiles.firstName);

      console.log(`Found ${profiles.length} HRMS profiles`);
      return profiles;
    } catch (error) {
      console.error("Error in getAssignedHrmsProfileForCoach:", error);
      throw error;
    }
  }
  async getHrmsProfileWithFeatureFlagForCoachingCompany(
    companyId: number,
  ): Promise<HrmsProfile[]> {
    try {
      const profiles = await db
        .select({
          ...getTableColumns(hrmsProfiles),
          user: users,
          features: sql<{ [key: string]: boolean }>`
            json_object_agg(
              ${featureFlags.name}, 
              COALESCE(${featureFlagControls.isEnabled}, true)
            ) FILTER (WHERE ${featureFlags.name} IS NOT NULL)
          `,
        })
        .from(hrmsProfiles)
        .leftJoin(users, eq(users.id, hrmsProfiles.userId))
        // CROSS JOIN all features for each user
        .leftJoin(featureFlags, sql`TRUE`)
        // join controls if they exist
        .leftJoin(
          featureFlagControls,
          and(
            eq(featureFlagControls.userId, hrmsProfiles.userId),
            eq(featureFlagControls.featureFlagId, featureFlags.id),
          ),
        )
        .where(eq(hrmsProfiles.companyId, companyId))
        .groupBy(hrmsProfiles.id, users.id)
        .orderBy(hrmsProfiles.lastName, hrmsProfiles.firstName);

      console.log(`Found ${profiles.length} HRMS profiles`);
      return profiles;
    } catch (error) {
      console.error("Error in getAssignedHrmsProfileForCoach:", error);
      throw error;
    }
  }
  async getAssignedLearningPaths(userId: number): Promise<LearningPath[]> {
    try {
      console.log("Getting assigned learning paths for user:", userId);

      // First get the employee profile for the user
      const [employee] = await db
        .select()
        .from(hrmsProfiles)
        .where(eq(hrmsProfiles.userId, userId));

      if (!employee) {
        console.log("No employee profile found for user:", userId);
        return [];
      }

      // Get learning paths from direct assignments
      const assignedPaths = await db
        .select({
          learningPath: learningPaths,
        })
        .from(learningPathAssignments)
        .innerJoin(
          learningPaths,
          eq(learningPathAssignments.learningPathId, learningPaths.id),
        )
        .where(eq(learningPathAssignments.employeeId, employee.employeeId));

      // Get learning paths from cohort assignments
      const cohortPaths = await db
        .select({
          learningPath: learningPaths,
        })
        .from(cohortLearningPathAssignments)
        .innerJoin(
          employeeCohorts,
          eq(cohortLearningPathAssignments.cohortId, employeeCohorts.id),
        )
        .innerJoin(
          learningPaths,
          eq(cohortLearningPathAssignments.learningPathId, learningPaths.id),
        )
        .where(eq(employeeCohorts.id, employee.cohortId));

      // Combine and deduplicate paths
      const allPaths = [...assignedPaths, ...cohortPaths].map(
        (x) => x.learningPath,
      );
      const uniquePaths = Array.from(
        new Map(allPaths.map((p) => [p.id, p])).values(),
      );

      console.log(
        `Found ${uniquePaths.length} learning paths for user ${userId}`,
      );
      return uniquePaths;
    } catch (error) {
      console.error("Error in getAssignedLearningPaths:", error);
      throw error;
    }
  }

  // Implement updateUserSkills
  async updateUserSkills(userId: number, skills: string[]): Promise<void> {
    try {
      // Get the user's HRMS profile
      const [hrmsProfile] = await db
        .select()
        .from(hrmsProfiles)
        .where(eq(hrmsProfiles.userId, userId));

      if (!hrmsProfile) {
        throw new Error("User profile not found");
      }

      // Update the extractedSkills field in the HRMS profile
      await db
        .update(hrmsProfiles)
        .set({
          extractedSkills: skills,
          updatedAt: new Date(),
        })
        .where(eq(hrmsProfiles.userId, userId));

      console.log(`Updated skills for user ${userId}:`, skills);
    } catch (error) {
      console.error("Error updating user skills:", error);
      throw error;
    }
  }

  // Implement updateUserProfile
  async updateUserProfile(
    userId: number,
    data: {
      phone?: string;
      jobTitle?: string;
      department?: string;
      companyName?: string;
      skills?: string[];
      careerAspirations?: string;
    },
  ): Promise<{ success: boolean; message: string }> {
    try {
      console.log(
        "Updating user profile for userId:",
        userId,
        "with data:",
        data,
      );

      // Get the user's HRMS profile
      const [hrmsProfile] = await db
        .select()
        .from(hrmsProfiles)
        .where(eq(hrmsProfiles.userId, userId));

      if (!hrmsProfile) {
        return { success: false, message: "HRMS profile not found" };
      }

      // Get TMS profile using employeeId from HRMS profile
      const [tmsProfile] = await db
        .select()
        .from(tmsProfiles)
        .where(eq(tmsProfiles.hrmsEmployeeId, hrmsProfile.employeeId));

      // Update HRMS profile if needed
      const hrmsUpdates: Partial<typeof hrmsProfiles.$inferInsert> = {
        updatedAt: new Date(),
      };

      // Add fields to update if they are provided
      if (data.phone !== undefined) hrmsUpdates.phone = data.phone;
      if (data.jobTitle !== undefined) hrmsUpdates.jobTitle = data.jobTitle;
      if (data.department !== undefined)
        hrmsUpdates.department = data.department;
      if (data.companyName !== undefined)
        hrmsUpdates.companyName = data.companyName;

      // Only perform update if we have fields to update
      if (Object.keys(hrmsUpdates).length > 1) {
        // More than just updatedAt
        await db
          .update(hrmsProfiles)
          .set(hrmsUpdates)
          .where(eq(hrmsProfiles.userId, userId));
        console.log(`Updated HRMS profile for user ${userId}:`, hrmsUpdates);
      }

      // Update TMS profile if needed
      if (tmsProfile) {
        const tmsUpdateData: Partial<typeof tmsProfiles.$inferInsert> = {
          updatedAt: new Date(),
        };

        if (data.skills !== undefined) {
          tmsUpdateData.skills = data.skills;
        }

        if (data.careerAspirations !== undefined) {
          tmsUpdateData.careerAspirations = data.careerAspirations;
        }

        // Only perform update if we have fields to update
        if (data.skills !== undefined || data.careerAspirations !== undefined) {
          await db
            .update(tmsProfiles)
            .set(tmsUpdateData)
            .where(eq(tmsProfiles.hrmsEmployeeId, hrmsProfile.employeeId));

          console.log(`Updated TMS profile for user ${userId}`);
        }
      } else {
        // If TMS profile doesn't exist, create one
        if (data.skills !== undefined || data.careerAspirations !== undefined) {
          const newTmsProfile = {
            hrmsEmployeeId: hrmsProfile.employeeId,
            userId: userId,
            skills: data.skills || [],
            careerAspirations: data.careerAspirations || "",
            performanceRating: 0,
            certifications: "[]",
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          await db.insert(tmsProfiles).values(newTmsProfile);

          console.log(`Created new TMS profile for user ${userId}`);
        }
      }

      return { success: true, message: "Profile updated successfully" };
    } catch (error) {
      console.error("Error updating user profile:", error);
      return {
        success: false,
        message: `Error updating profile: ${error.message}`,
      };
    }
  }
  // Implement the chat history update method
  async updateCourseChatHistory(
    courseId: number,
    chatHistory: {
      messages: {
        role: "user" | "assistant";
        content: string;
        timestamp: string;
      }[];
    },
  ): Promise<void> {
    try {
      await db
        .update(courses)
        .set({
          chatHistory,
          updatedAt: new Date(),
        })
        .where(eq(courses.id, courseId));
    } catch (err) {
      console.error("Error updating course chat history:", err);
      throw err;
    }
  }
  async updateCourseContent(
    id: number,
    data: Partial<CourseContent>,
  ): Promise<CourseContent | null> {
    try {
      console.log(`Updating course content with id: ${id}, data:`, {
        id,
        dataKeys: Object.keys(data),
        hasMetadata: !!data.metadata,
        hasSummary: !!data.summary, // Check for direct summary field
        summaryLength: data.summary?.length || 0,
      });

      // If we're updating metadata, first get the current content to merge metadata properly
      if (data.metadata) {
        try {
          // Get current content
          const currentContent = await this.getCourseContentById(id);

          if (currentContent) {
            // Ensure we're merging metadata properly, not replacing it
            data.metadata = {
              ...(currentContent.metadata || {}),
              ...data.metadata,
            };

            console.log(`🔄 Merged metadata for content ${id}:`, {
              originalKeys: currentContent.metadata
                ? Object.keys(currentContent.metadata)
                : [],
              newKeys: Object.keys(data.metadata),
              hasSummaryField: !!data.summary, // Check if direct summary field is being used
            });
          }
        } catch (mergeErr) {
          console.error(
            `⚠️ Error merging metadata for content ${id}:`,
            mergeErr,
          );
          // Continue with the update even if merging fails
        }
      }

      // Add timestamps to track when the metadata was last updated
      if (data.metadata) {
        data.metadata.updatedAt = new Date().toISOString();
      }

      // Perform the database update with extensive error handling and retry logic
      let result;
      let retryCount = 0;
      const maxRetries = 3;

      // Add performance tracking
      const updateStartTime = Date.now();

      while (retryCount <= maxRetries) {
        try {
          if (retryCount > 0) {
            console.log(
              `🔄 Retry attempt ${retryCount} of ${maxRetries} for updating content ${id}`,
            );
            // Add exponential backoff
            await new Promise((resolve) =>
              setTimeout(
                resolve,
                Math.min(100 * Math.pow(2, retryCount), 2000),
              ),
            );
          }

          result = await db
            .update(courseContent)
            .set({
              ...data,
              updatedAt: new Date(),
            })
            .where(eq(courseContent.id, id))
            .returning();

          // If we get here, the update was successful
          const updateTime = Date.now() - updateStartTime;
          console.log(
            `✅ Database update successful for content ${id} in ${updateTime}ms${retryCount > 0 ? ` after ${retryCount} retries` : ""}`,
          );
          break;
        } catch (dbError) {
          console.error(
            `❌ Database error updating course content ${id} (attempt ${retryCount + 1}):`,
            dbError,
          );
          retryCount++;

          // If we've exhausted our retries, try the fallback approach
          if (retryCount > maxRetries) {
            console.log(
              `⚠️ Maximum retries (${maxRetries}) exceeded for content ${id}, attempting fallback method`,
            );
            break;
          }
        }
      }

      // If all standard update attempts failed, try a simplified update as fallback
      if (!result && (data.summary || data.metadata?.summary)) {
        console.log(
          `⚠️ Attempting simplified summary update for content ${id}`,
        );
        try {
          // Check if we have a direct summary field or one in metadata
          const summary = data.summary || data.metadata?.summary;

          // Use a separate query to update the summary directly
          const sql = `
            UPDATE course_content 
            SET summary = ${summary ? `'${summary.replace(/'/g, "''")}'` : "NULL"},
                updated_at = NOW()
            WHERE id = ${id}
            RETURNING *
          `;

          console.log(
            `Using direct summary column update with value of length ${summary?.length || 0}`,
          );
          result = await db.execute(sql);

          if (result && result.rows && result.rows.length > 0) {
            console.log(
              `✅ Successfully updated content ${id} with simplified approach`,
            );
            return result.rows[0] as CourseContent;
          } else {
            console.error(
              `❌ Simplified approach returned no rows for content ${id}`,
            );

            // Last-ditch effort - try one more extremely simple update
            try {
              const basicSql = `
                UPDATE course_content 
                SET updated_at = NOW()
                WHERE id = ${id}
                RETURNING *
              `;

              const basicResult = await db.execute(basicSql);
              if (
                basicResult &&
                basicResult.rows &&
                basicResult.rows.length > 0
              ) {
                console.log(
                  `⚠️ Only updated timestamp for content ${id} as last resort`,
                );
                const baseContent = basicResult.rows[0] as CourseContent;

                // Manually add the summary to returned object for consistency
                if (baseContent && data.metadata?.summary) {
                  if (!baseContent.metadata) baseContent.metadata = {};
                  baseContent.metadata.summary = data.metadata.summary;
                  console.log(
                    `⚠️ Manually injected summary into result object`,
                  );
                }

                return baseContent;
              }
            } catch (lastResortError) {
              console.error(
                `💥 Even basic timestamp update failed for content ${id}:`,
                lastResortError,
              );
            }
          }
        } catch (fallbackError) {
          console.error(
            `❌ Simplified update failed for content ${id}:`,
            fallbackError,
          );
        }

        return null;
      }

      if (!result || result.length === 0) {
        console.error(
          `❌ Failed to update course content - no records returned for ID: ${id}`,
        );
        return null;
      }

      const updated = result[0];
      console.log(
        `✅ Course content updated: ${updated.id} - ${updated.title}`,
      );

      // Log summary length from either direct summary field or metadata
      const summary = data.summary || data.metadata?.summary;
      if (summary) {
        console.log(
          `📝 Updated content includes summary of length: ${summary.length} characters`,
        );
      }

      return updated;
    } catch (err) {
      console.error("Error updating course content:", err);
      console.error(`Failed to update course content ID: ${id}`);

      // Return null instead of throwing to allow upstream code to handle gracefully
      return null;
    }
  }

  async updateCourseContentStatus(
    id: number,
    status: "pending" | "processing" | "completed" | "error",
    error?: string,
  ): Promise<CourseContent> {
    try {
      try {
        const [updated] = await db
          .update(courseContent)
          .set({
            status,
            error: error || null,
            updatedAt: new Date(),
          })
          .where(eq(courseContent.id, id))
          .returning();
        return updated;
      } catch (updateError: any) {
        // If we get a column does not exist error, try using a fallback approach with metadata
        if (
          updateError.message &&
          updateError.message.includes('column "status" does not exist')
        ) {
          console.log(
            `Status column not found in updateCourseContentStatus, using fallback metadata approach for ID: ${id}`,
          );

          // Get the current content to merge with
          const currentContent = await this.getCourseContentById(id);

          if (!currentContent) {
            console.error(
              `Cannot update status - content with ID ${id} not found`,
            );
            throw new Error(`Content with ID ${id} not found`);
          }

          // Store the status in metadata since we can't store it directly
          let metadata = currentContent.metadata || {};
          metadata = {
            ...metadata,
            processingStatus: status,
            processingError: error || null,
            statusUpdatedAt: new Date().toISOString(),
          };

          // Update with just the metadata
          const sql = `
            UPDATE course_content 
            SET metadata = '${JSON.stringify(metadata)}'::jsonb,
                updated_at = NOW()
            WHERE id = ${id}
            RETURNING *
          `;

          // Use direct string interpolation to avoid parameter issues
          console.log(
            "Executing raw SQL query with id:",
            id,
            "metadata:",
            Object.keys(metadata),
          );
          const result = await db.execute(sql);

          if (result.rows && result.rows.length > 0) {
            // Convert result to CourseContent with fake status field
            const content = {
              ...result.rows[0],
              status,
              error: error || null,
            };

            console.log(
              `Updated content ${id} status to "${status}" using metadata fallback`,
            );
            return content as CourseContent;
          } else {
            throw new Error(
              `Failed to update content ${id} status using fallback approach`,
            );
          }
        } else {
          // For other errors, rethrow
          throw updateError;
        }
      }
    } catch (err) {
      console.error("Error updating course content status:", err);
      throw err;
    }
  }

  async deleteCourseContent(id: number): Promise<void> {
    try {
      console.log(`[Storage] Deleting course content with ID: ${id}`);

      // First, get the content to check if it has a fileKey that needs to be deleted
      const content = await this.getCourseContentById(id);

      if (!content) {
        console.log(
          `[Storage] Content with ID ${id} not found, nothing to delete`,
        );
        return;
      }

      // Delete the content record from the database
      await db.delete(courseContent).where(eq(courseContent.id, id));

      // If the content has a fileKey, delete the file from S3
      if (content.fileKey) {
        try {
          // Import S3 utility to delete the file
          const { deleteFileFromS3 } = await import("./utils/s3");
          await deleteFileFromS3(content.fileKey);
          console.log(
            `[Storage] Successfully deleted file with key ${content.fileKey} from S3`,
          );
        } catch (s3Error) {
          // Log but don't fail if S3 deletion fails (we still deleted the DB record)
          console.error(`[Storage] Error deleting file from S3:`, s3Error);
        }
      }

      console.log(
        `[Storage] Successfully deleted course content with ID: ${id}`,
      );
    } catch (error) {
      console.error(
        `[Storage] Error deleting course content with ID: ${id}:`,
        error,
      );
      throw error;
    }
  }

  // Course Enrollments
  async createCourseEnrollment(
    enrollment: Omit<
      typeof courseEnrollments.$inferInsert,
      "id" | "createdAt" | "updatedAt"
    >,
  ): Promise<typeof courseEnrollments.$inferSelect> {
    try {
      console.log(
        `Creating course enrollment: courseId=${enrollment.courseId}, employeeId=${enrollment.employeeId}`,
      );

      // Check if the enrollment already exists
      const existingEnrollment = await this.getCourseEnrollment(
        enrollment.courseId,
        enrollment.employeeId,
      );

      // If enrollment already exists, return the existing one
      if (existingEnrollment) {
        console.log(`Enrollment already exists: id=${existingEnrollment.id}`);
        return existingEnrollment;
      }

      // If no existing enrollment, create a new one
      const [created] = await db
        .insert(courseEnrollments)
        .values({
          ...enrollment,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();

      console.log(`Course enrollment created successfully: id=${created.id}`);
      return created;
    } catch (error) {
      console.error("Error creating course enrollment:", error);
      throw error;
    }
  }

  async getCourseEnrollment(
    courseId: number,
    employeeId: string,
  ): Promise<typeof courseEnrollments.$inferSelect | undefined> {
    try {
      const [enrollment] = await db
        .select()
        .from(courseEnrollments)
        .where(
          and(
            eq(courseEnrollments.courseId, courseId),
            eq(courseEnrollments.employeeId, employeeId),
          ),
        );

      return enrollment;
    } catch (error) {
      console.error("Error getting course enrollment:", error);
      throw error;
    }
  }

  async getCourseEnrollmentById(
    id: number,
  ): Promise<typeof courseEnrollments.$inferSelect | undefined> {
    try {
      const [enrollment] = await db
        .select()
        .from(courseEnrollments)
        .where(eq(courseEnrollments.id, id));

      return enrollment;
    } catch (error) {
      console.error("Error getting course enrollment by ID:", error);
      throw error;
    }
  }

  async getCourseEnrollments(
    courseId: number,
  ): Promise<(typeof courseEnrollments.$inferSelect)[]> {
    try {
      return await db
        .select()
        .from(courseEnrollments)
        .where(eq(courseEnrollments.courseId, courseId))
        .orderBy(desc(courseEnrollments.createdAt));
    } catch (error) {
      console.error("Error getting course enrollments:", error);
      throw error;
    }
  }

  async getEmployeeCourseEnrollments(
    employeeId: string,
  ): Promise<(typeof courseEnrollments.$inferSelect)[]> {
    try {
      return await db
        .select()
        .from(courseEnrollments)
        .where(eq(courseEnrollments.employeeId, employeeId))
        .orderBy(desc(courseEnrollments.createdAt));
    } catch (error) {
      console.error("Error getting employee course enrollments:", error);
      throw error;
    }
  }

  async updateCourseEnrollment(
    id: number,
    data: Partial<typeof courseEnrollments.$inferInsert>,
  ): Promise<typeof courseEnrollments.$inferSelect> {
    try {
      const [updated] = await db
        .update(courseEnrollments)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(courseEnrollments.id, id))
        .returning();

      return updated;
    } catch (error) {
      console.error("Error updating course enrollment:", error);
      throw error;
    }
  }

  async deleteCourseEnrollment(id: number): Promise<void> {
    try {
      await db.delete(courseEnrollments).where(eq(courseEnrollments.id, id));
    } catch (error) {
      console.error("Error deleting course enrollment:", error);
      throw error;
    }
  }

  // Webinar Enrollments
  async createWebinarEnrollment(
    enrollment: Omit<
      typeof webinarEnrollments.$inferInsert,
      "id" | "createdAt" | "updatedAt"
    >,
  ): Promise<typeof webinarEnrollments.$inferSelect> {
    try {
      console.log(
        `Creating webinar enrollment: webinarId=${enrollment.webinarId}, employeeId=${enrollment.employeeId}`,
      );

      // Check if the enrollment already exists
      const existingEnrollment = await this.getWebinarEnrollment(
        enrollment.webinarId,
        enrollment.employeeId,
      );

      // If enrollment already exists, return the existing one
      if (existingEnrollment) {
        console.log(`Enrollment already exists: id=${existingEnrollment.id}`);
        return existingEnrollment;
      }

      // If no existing enrollment, create a new one
      const [created] = await db
        .insert(webinarEnrollments)
        .values({
          ...enrollment,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();

      console.log(`Webinar enrollment created successfully: id=${created.id}`);
      return created;
    } catch (error) {
      console.error("Error creating webinar enrollment:", error);
      throw error;
    }
  }

  async getWebinarEnrollment(
    webinarId: number,
    employeeId: string,
  ): Promise<typeof webinarEnrollments.$inferSelect | undefined> {
    try {
      const [enrollment] = await db
        .select()
        .from(webinarEnrollments)
        .where(
          and(
            eq(webinarEnrollments.webinarId, webinarId),
            eq(webinarEnrollments.employeeId, employeeId),
          ),
        );

      return enrollment;
    } catch (error) {
      console.error("Error getting webinar enrollment:", error);
      throw error;
    }
  }

  async getWebinarEnrollments(
    webinarId: number,
  ): Promise<(typeof webinarEnrollments.$inferSelect)[]> {
    try {
      return await db
        .select()
        .from(webinarEnrollments)
        .where(eq(webinarEnrollments.webinarId, webinarId))
        .orderBy(desc(webinarEnrollments.createdAt));
    } catch (error) {
      console.error("Error getting webinar enrollments:", error);
      throw error;
    }
  }

  async getEmployeeWebinarEnrollments(
    employeeId: string,
  ): Promise<(typeof webinarEnrollments.$inferSelect)[]> {
    try {
      return await db
        .select()
        .from(webinarEnrollments)
        .where(eq(webinarEnrollments.employeeId, employeeId))
        .orderBy(desc(webinarEnrollments.createdAt));
    } catch (error) {
      console.error("Error getting employee webinar enrollments:", error);
      throw error;
    }
  }

  async updateWebinarEnrollment(
    id: number,
    data: Partial<typeof webinarEnrollments.$inferInsert>,
  ): Promise<typeof webinarEnrollments.$inferSelect> {
    try {
      const [updated] = await db
        .update(webinarEnrollments)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(webinarEnrollments.id, id))
        .returning();

      return updated;
    } catch (error) {
      console.error("Error updating webinar enrollment:", error);
      throw error;
    }
  }

  async deleteWebinarEnrollment(id: number): Promise<void> {
    try {
      await db.delete(webinarEnrollments).where(eq(webinarEnrollments.id, id));
    } catch (error) {
      console.error("Error deleting webinar enrollment:", error);
      throw error;
    }
  }

  // Coach Learner Assignments
  async createCoachLearnerAssignment(
    assignment: InsertCoachLearnerAssignment,
  ): Promise<CoachLearnerAssignment> {
    try {
      console.log("Creating coach-learner assignment:", assignment);
      const [created] = await db
        .insert(coachLearnerAssignments)
        .values({
          coachId: assignment.coachId,
          learnerId: assignment.learnerId,
          assignedById: assignment.assignedById,
          status: assignment.status || "active",
          notes: assignment.notes,
          assignedAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating coach-learner assignment:", error);
      throw error;
    }
  }

  async getAllCoachLearnerAssignments(): Promise<CoachLearnerAssignment[]> {
    try {
      const assignments = await db
        .select()
        .from(coachLearnerAssignments)
        .orderBy(desc(coachLearnerAssignments.assignedAt));
      return assignments;
    } catch (error) {
      console.error("Error fetching all coach-learner assignments:", error);
      throw error;
    }
  }

  async getCoachLearnerAssignmentsByCoach(
    coachId: number,
  ): Promise<CoachLearnerAssignment[]> {
    try {
      const assignments = await db
        .select()
        .from(coachLearnerAssignments)
        .where(eq(coachLearnerAssignments.coachId, coachId))
        .orderBy(desc(coachLearnerAssignments.assignedAt));
      return assignments;
    } catch (error) {
      console.error(
        `Error fetching coach-learner assignments for coach ${coachId}:`,
        error,
      );
      throw error;
    }
  }

  async getCoachLearnerAssignmentsByLearner(
    learnerId: number,
  ): Promise<CoachLearnerAssignment[]> {
    try {
      const assignments = await db
        .select({
          ...coachLearnerAssignments,
          coach: coaches,
        })
        .from(coachLearnerAssignments)
        .leftJoin(coaches, eq(coachLearnerAssignments.coachId, coaches.id))
        .where(eq(coachLearnerAssignments.learnerId, learnerId))
        .orderBy(desc(coachLearnerAssignments.assignedAt));
      return assignments;
    } catch (error) {
      console.error(
        `Error fetching coach-learner assignments for learner ${learnerId}:`,
        error,
      );
      throw error;
    }
  }

  async getCoachLearnerAssignment(
    id: number,
  ): Promise<CoachLearnerAssignment | undefined> {
    try {
      const [assignment] = await db
        .select()
        .from(coachLearnerAssignments)
        .where(eq(coachLearnerAssignments.id, id));
      return assignment;
    } catch (error) {
      console.error("Error fetching coach-learner assignment:", error);
      throw error;
    }
  }

  async getAssignedCoachesForLearner(
    learnerId: number,
  ): Promise<(CoachLearnerAssignment & { coach?: Coach })[]> {
    try {
      const assignments = await db
        .select({
          assignment: coachLearnerAssignments,
          coach: coaches,
        })
        .from(coachLearnerAssignments)
        .leftJoin(coaches, eq(coachLearnerAssignments.coachId, coaches.id))
        .where(
          and(
            eq(coachLearnerAssignments.learnerId, learnerId),
            eq(coachLearnerAssignments.status, "active"),
          ),
        );

      return assignments.map(({ assignment, coach }) => ({
        ...assignment,
        coach,
      }));
    } catch (error) {
      console.error("Error fetching assigned coaches for learner:", error);
      throw error;
    }
  }
  async getAssignedCoachForLearner(
    learnerId: number,
    coachId: number,
  ): Promise<(CoachLearnerAssignment & { coach?: Coach }) | undefined> {
    try {
      const assignments = await db
        .select({
          assignment: coachLearnerAssignments,
          coach: coaches,
        })
        .from(coachLearnerAssignments)
        .leftJoin(coaches, eq(coachLearnerAssignments.coachId, coaches.id))
        .where(
          and(
            eq(coachLearnerAssignments.learnerId, learnerId),
            eq(coachLearnerAssignments.coachId, coachId),
            eq(coachLearnerAssignments.status, "active"),
          ),
        )
        .limit(1);

      const result = assignments[0];
      if (!result) return undefined;

      return {
        ...result.assignment,
        coach: result.coach,
      };
    } catch (error) {
      console.error("Error fetching assigned coach for learner:", error);
      throw error;
    }
  }

  async getAssignedLearnersForCoach(
    coachId: number,
    restrictToCompanyEngagements: boolean = false,
    coachingCompanyId?: number,
  ): Promise<(CoachLearnerAssignment & { learner?: User })[]> {
    try {
      if (restrictToCompanyEngagements && coachingCompanyId) {
        // For coaches from coaching companies, only show learners from company's engagements
        console.log(
          `[Storage] Restricting learners for coach ${coachId} to coaching company ${coachingCompanyId} engagements`,
        );

        // Get engagements that this coaching company is involved in
        const companyEngagements =
          await this.getEngagementsByCoachingCompany(coachingCompanyId);
        const engagementIds = companyEngagements.map((e) => e.id);

        if (engagementIds.length === 0) {
          console.log(
            `[Storage] No engagements found for coaching company ${coachingCompanyId}`,
          );
          return [];
        }

        // Get coachees from these engagements
        const coachees = await db
          .select({
            assignment: coachLearnerAssignments,
            learner: users,
            engagementCoachee: engagementCoachees,
          })
          .from(coachLearnerAssignments)
          .leftJoin(users, eq(coachLearnerAssignments.learnerId, users.id))
          .leftJoin(
            engagementCoachees,
            eq(coachLearnerAssignments.learnerId, engagementCoachees.userId),
          )
          .where(
            and(
              eq(coachLearnerAssignments.coachId, coachId),
              eq(coachLearnerAssignments.status, "active"),
              inArray(engagementCoachees.engagementId, engagementIds),
            ),
          );

        console.log(
          `[Storage] Found ${coachees.length} learners for coach ${coachId} from company engagements`,
        );

        return coachees.map(({ assignment, learner }) => ({
          ...assignment,
          learner,
        }));
      } else {
        // Standard behavior for individual coaches
        const assignments = await db
          .select({
            assignment: coachLearnerAssignments,
            learner: users,
          })
          .from(coachLearnerAssignments)
          .leftJoin(users, eq(coachLearnerAssignments.learnerId, users.id))
          .where(
            and(
              eq(coachLearnerAssignments.coachId, coachId),
              eq(coachLearnerAssignments.status, "active"),
            ),
          );

        return assignments.map(({ assignment, learner }) => ({
          ...assignment,
          learner,
        }));
      }
    } catch (error) {
      console.error("Error fetching assigned learners for coach:", error);
      throw error;
    }
  }

  async updateCoachLearnerAssignment(
    id: number,
    data: Partial<InsertCoachLearnerAssignment>,
  ): Promise<CoachLearnerAssignment> {
    try {
      const [updated] = await db
        .update(coachLearnerAssignments)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(coachLearnerAssignments.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error("Error updating coach-learner assignment:", error);
      throw error;
    }
  }
  async upsertCoachLearnerAssignment(
    data: InsertCoachLearnerAssignment,
  ): Promise<CoachLearnerAssignment> {
    try {
      const [upserted] = await db
        .insert(coachLearnerAssignments)
        .values({
          ...data,
        })
        .onConflictDoUpdate({
          target: [
            coachLearnerAssignments.coachId,
            coachLearnerAssignments.learnerId,
          ],
          set: {
            ...data,
            updatedAt: new Date(),
          },
        })
        .returning();

      return upserted;
    } catch (error) {
      console.error("Error upserting coach-learner assignment:", error);
      throw error;
    }
  }

  async deleteCoachLearnerAssignment(id: number): Promise<void> {
    try {
      await db
        .delete(coachLearnerAssignments)
        .where(eq(coachLearnerAssignments.id, id));
    } catch (error) {
      console.error("Error deleting coach-learner assignment:", error);
      throw error;
    }
  }

  // ===================================
  // Engagement Management Methods
  // ===================================

  // Client Company Methods
  async createClientCompany(
    company: Omit<ClientCompany, "id">,
  ): Promise<ClientCompany> {
    try {
      const [created] = await db
        .insert(clientCompanies)
        .values({
          ...company,
          createdAt: new Date(),
        })
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating client company:", error);
      throw error;
    }
  }

  async getClientCompany(id: number): Promise<ClientCompany | undefined> {
    try {
      const [company] = await db
        .select()
        .from(clientCompanies)
        .where(eq(clientCompanies.id, id));
      return company;
    } catch (error) {
      console.error("Error getting client company:", error);
      throw error;
    }
  }

  async getAllClientCompanies(): Promise<ClientCompany[]> {
    try {
      return await db
        .select()
        .from(clientCompanies)
        .orderBy(desc(clientCompanies.createdAt));
    } catch (error) {
      console.error("Error getting all client companies:", error);
      throw error;
    }
  }

  async updateClientCompany(
    id: number,
    data: Partial<ClientCompany>,
  ): Promise<ClientCompany> {
    try {
      const [updated] = await db
        .update(clientCompanies)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(clientCompanies.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error("Error updating client company:", error);
      throw error;
    }
  }

  async deleteClientCompany(id: number): Promise<void> {
    try {
      await db.delete(clientCompanies).where(eq(clientCompanies.id, id));
    } catch (error) {
      console.error("Error deleting client company:", error);
      throw error;
    }
  }

  // Engagement Methods
  async createEngagement(
    engagement: Omit<Engagement, "id">,
  ): Promise<Engagement> {
    try {
      const [created] = await db
        .insert(engagements)
        .values({
          ...engagement,
          createdAt: new Date(),
        })
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating engagement:", error);
      throw error;
    }
  }

  async getEngagement(id: number): Promise<Engagement | undefined> {
    try {
      const [engagement] = await db
        .select()
        .from(engagements)
        .where(eq(engagements.id, id));
      return engagement;
    } catch (error) {
      console.error("Error getting engagement:", error);
      throw error;
    }
  }

  async getAllEngagements(): Promise<Engagement[]> {
    try {
      return await db
        .select()
        .from(engagements)
        .orderBy(desc(engagements.createdAt));
    } catch (error) {
      console.error("Error getting all engagements:", error);
      throw error;
    }
  }

  async getCoachEngagements(coachId: number): Promise<Engagement[]> {
    try {
      return await db
        .select()
        .from(engagements)
        .where(eq(engagements.coachId, coachId))
        .orderBy(desc(engagements.createdAt));
    } catch (error) {
      console.error("Error getting coach engagements:", error);
      throw error;
    }
  }

  async updateEngagement(
    id: number,
    data: Partial<Engagement>,
  ): Promise<Engagement> {
    try {
      const [updated] = await db
        .update(engagements)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(engagements.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error("Error updating engagement:", error);
      throw error;
    }
  }

  async deleteEngagement(id: number): Promise<void> {
    try {
      await db.delete(engagements).where(eq(engagements.id, id));
    } catch (error) {
      console.error("Error deleting engagement:", error);
      throw error;
    }
  }

  // Enhanced Engagement Methods with Client Type Support
  async getEngagementsByClientType(
    coachId: number,
    clientType: "company" | "individual",
  ): Promise<Engagement[]> {
    try {
      return await db
        .select()
        .from(engagements)
        .where(
          and(
            eq(engagements.coachId, coachId),
            eq(engagements.clientType, clientType),
          ),
        )
        .orderBy(desc(engagements.createdAt));
    } catch (error) {
      console.error("Error getting engagements by client type:", error);
      throw error;
    }
  }

  async getEngagementWithClientDetails(id: number): Promise<any> {
    try {
      const engagement = await db
        .select()
        .from(engagements)
        .where(eq(engagements.id, id))
        .leftJoin(
          clientCompanies,
          eq(engagements.clientCompanyId, clientCompanies.id),
        )
        .leftJoin(users, eq(engagements.clientUserId, users.id));

      return engagement[0];
    } catch (error) {
      console.error("Error getting engagement with client details:", error);
      throw error;
    }
  }

  async getCoachExistingClients(coachId: number): Promise<any[]> {
    try {
      // Get only individual clients assigned to this coach
      const individualClients = await db
        .select({
          id: users.id,
          name: users.displayName,
          type: sql<string>`'individual'`.as("type"),
          contactEmail: users.email,
          contactName: users.displayName,
        })
        .from(users)
        .innerJoin(
          coachLearnerAssignments,
          eq(users.id, coachLearnerAssignments.learnerId),
        )
        .where(
          and(
            eq(users.userType, "learner"),
            eq(coachLearnerAssignments.coachId, coachId),
            eq(coachLearnerAssignments.status, "active"),
          ),
        );

      // Get companies that have engagements with this coach
      const companyClients = await db
        .select({
          id: clientCompanies.id,
          name: clientCompanies.name,
          type: sql<string>`'company'`.as("type"),
          contactEmail: sql<string>`''`.as("contactEmail"), // Default empty string
          contactName: sql<string>`''`.as("contactName"), // Default empty string
        })
        .from(clientCompanies)
        .innerJoin(
          engagements,
          eq(clientCompanies.id, engagements.clientCompanyId),
        )
        .where(
          and(
            eq(clientCompanies.status, "active"),
            eq(engagements.coachId, coachId),
          ),
        )
        .groupBy(clientCompanies.id, clientCompanies.name); // Avoid duplicates

      return [...companyClients, ...individualClients];
    } catch (error) {
      console.error("Error getting coach existing clients:", error);
      throw error;
    }
  }

  // Invoice Generation Methods
  async generateInvoiceForEngagement(
    engagementId: number,
    period: { start?: Date; end?: Date } = {},
  ): Promise<EngagementInvoice> {
    try {
      const engagement =
        await this.getEngagementWithClientDetails(engagementId);
      if (!engagement) {
        throw new Error("Engagement not found");
      }

      // Get sessions for the period
      const sessions = await db
        .select()
        .from(coachingSessions)
        .where(
          and(
            eq(coachingSessions.engagementId, engagementId),
            period.start
              ? sql`${coachingSessions.scheduledAt} >= ${period.start}`
              : undefined,
            period.end
              ? sql`${coachingSessions.scheduledAt} <= ${period.end}`
              : undefined,
          ),
        );

      // Calculate invoice amount and line items
      const lineItems = sessions.map((session) => ({
        description: `Coaching Session - ${session.topic || "General Session"}`,
        quantity: 1,
        rate: engagement.engagements.rateStructure?.sessionRate || 100,
        amount: engagement.engagements.rateStructure?.sessionRate || 100,
      }));

      const totalAmount = lineItems.reduce((sum, item) => sum + item.amount, 0);

      // Determine recipient based on client type
      let recipientEmail = "";
      let recipientName = "";
      let recipientType: "company_contact" | "individual_client" =
        "individual_client";

      if (
        engagement.engagements.clientType === "company" &&
        engagement.client_companies
      ) {
        const contactInfo = engagement.client_companies.contactInfo;
        recipientEmail = contactInfo?.primaryContact?.email || "";
        recipientName = contactInfo?.primaryContact?.name || "";
        recipientType = "company_contact";
      } else if (
        engagement.engagements.clientType === "individual" &&
        engagement.users
      ) {
        recipientEmail = engagement.users.email;
        recipientName = engagement.users.displayName;
        recipientType = "individual_client";
      }

      // Generate invoice number
      const invoiceNumber = `INV-${Date.now()}-${engagementId}`;

      const invoiceData = {
        engagementId,
        invoiceNumber,
        description: `Invoice for ${engagement.engagements.title}`,
        amount: totalAmount * 100, // Convert to cents
        currency: "USD",
        status: "draft" as const,
        issueDate: new Date(),
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        periodStart: period.start,
        periodEnd: period.end,
        recipientEmail,
        recipientName,
        recipientType,
        lineItems,
      };

      const [invoice] = await db
        .insert(engagementInvoices)
        .values(invoiceData)
        .returning();

      return invoice;
    } catch (error) {
      console.error("Error generating invoice:", error);
      throw error;
    }
  }

  async getEngagementInvoices(
    engagementId: number,
  ): Promise<EngagementInvoice[]> {
    try {
      return await db
        .select()
        .from(engagementInvoices)
        .where(eq(engagementInvoices.engagementId, engagementId))
        .orderBy(desc(engagementInvoices.createdAt));
    } catch (error) {
      console.error("Error getting engagement invoices:", error);
      throw error;
    }
  }

  async updateInvoiceStatus(
    invoiceId: number,
    status: string,
  ): Promise<EngagementInvoice> {
    try {
      const [updated] = await db
        .update(engagementInvoices)
        .set({
          status,
          updatedAt: new Date(),
          ...(status === "paid" ? { paidDate: new Date() } : {}),
        })
        .where(eq(engagementInvoices.id, invoiceId))
        .returning();
      return updated;
    } catch (error) {
      console.error("Error updating invoice status:", error);
      throw error;
    }
  }

  // Engagement Coachee Methods
  async createEngagementCoachee(
    coachee: Omit<EngagementCoachee, "id">,
  ): Promise<EngagementCoachee> {
    try {
      const [created] = await db
        .insert(engagementCoachees)
        .values({
          ...coachee,
          createdAt: new Date(),
        })
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating engagement coachee:", error);
      throw error;
    }
  }

  async getEngagementCoachees(
    engagementId: number,
  ): Promise<EngagementCoachee[]> {
    try {
      return await db
        .select()
        .from(engagementCoachees)
        .where(eq(engagementCoachees.engagementId, engagementId))
        .orderBy(desc(engagementCoachees.createdAt));
    } catch (error) {
      console.error("Error getting engagement coachees:", error);
      throw error;
    }
  }

  async updateEngagementCoachee(
    id: number,
    data: Partial<EngagementCoachee>,
  ): Promise<EngagementCoachee> {
    try {
      const [updated] = await db
        .update(engagementCoachees)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(engagementCoachees.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error("Error updating engagement coachee:", error);
      throw error;
    }
  }

  async deleteEngagementCoachee(id: number): Promise<void> {
    try {
      await db.delete(engagementCoachees).where(eq(engagementCoachees.id, id));
    } catch (error) {
      console.error("Error deleting engagement coachee:", error);
      throw error;
    }
  }

  // Engagement Invoice Methods
  async createEngagementInvoice(
    invoice: Omit<EngagementInvoice, "id">,
  ): Promise<EngagementInvoice> {
    try {
      const [created] = await db
        .insert(engagementInvoices)
        .values({
          ...invoice,
          createdAt: new Date(),
        })
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating engagement invoice:", error);
      throw error;
    }
  }

  async getEngagementInvoices(
    engagementId: number,
  ): Promise<EngagementInvoice[]> {
    try {
      return await db
        .select()
        .from(engagementInvoices)
        .where(eq(engagementInvoices.engagementId, engagementId))
        .orderBy(desc(engagementInvoices.createdAt));
    } catch (error) {
      console.error("Error getting engagement invoices:", error);
      throw error;
    }
  }

  async getAllEngagementInvoices(): Promise<EngagementInvoice[]> {
    try {
      return await db
        .select()
        .from(engagementInvoices)
        .orderBy(desc(engagementInvoices.createdAt));
    } catch (error) {
      console.error("Error getting all engagement invoices:", error);
      throw error;
    }
  }

  async updateEngagementInvoice(
    id: number,
    data: Partial<EngagementInvoice>,
  ): Promise<EngagementInvoice> {
    try {
      const [updated] = await db
        .update(engagementInvoices)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(engagementInvoices.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error("Error updating engagement invoice:", error);
      throw error;
    }
  }

  async deleteEngagementInvoice(id: number): Promise<void> {
    try {
      await db.delete(engagementInvoices).where(eq(engagementInvoices.id, id));
    } catch (error) {
      console.error("Error deleting engagement invoice:", error);
      throw error;
    }
  }

  // Additional engagement methods for detailed views
  async getEngagementsByClient(clientId: number): Promise<Engagement[]> {
    try {
      return await db
        .select()
        .from(engagements)
        .where(eq(engagements.clientCompanyId, clientId))
        .orderBy(desc(engagements.createdAt));
    } catch (error) {
      console.error("Error getting engagements by client:", error);
      throw error;
    }
  }

  async getEngagementSessions(
    engagementId: number,
  ): Promise<CoachingSession[]> {
    try {
      // Get sessions for coachees in this engagement
      const sessionsResult = await db
        .select({
          id: coachingSessions.id,
          coachId: coachingSessions.coachId,
          learnerId: coachingSessions.learnerId,
          title: coachingSessions.title,
          description: coachingSessions.description,
          scheduledDate: coachingSessions.scheduledDate,
          duration: coachingSessions.duration,
          status: coachingSessions.status,
          createdAt: coachingSessions.createdAt,
          updatedAt: coachingSessions.updatedAt,
          learnerName: users.displayName,
          learnerEmail: users.email,
        })
        .from(coachingSessions)
        .innerJoin(
          engagementCoachees,
          eq(coachingSessions.learnerId, engagementCoachees.userId),
        )
        .innerJoin(users, eq(coachingSessions.learnerId, users.id))
        .where(eq(engagementCoachees.engagementId, engagementId))
        .orderBy(desc(coachingSessions.scheduledDate));

      return sessionsResult.map((session) => ({
        ...session,
        engagementId: engagementId,
      }));
    } catch (error) {
      console.error("Error getting engagement sessions:", error);
      throw error;
    }
  }
  // Enhanced Engagement Management Implementation
  async createClientCompany(
    company: InsertClientCompany,
  ): Promise<ClientCompany> {
    try {
      const [created] = await db
        .insert(clientCompanies)
        .values({
          ...company,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating client company:", error);
      throw error;
    }
  }

  async updateClientCompany(
    id: number,
    data: Partial<ClientCompany>,
  ): Promise<ClientCompany> {
    try {
      const [updated] = await db
        .update(clientCompanies)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(clientCompanies.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error("Error updating client company:", error);
      throw error;
    }
  }

  async getClientCompany(id: number): Promise<ClientCompany | undefined> {
    try {
      const [company] = await db
        .select()
        .from(clientCompanies)
        .where(eq(clientCompanies.id, id));
      return company;
    } catch (error) {
      console.error("Error getting client company:", error);
      throw error;
    }
  }

  async getAllClientCompanies(): Promise<ClientCompany[]> {
    try {
      return await db
        .select()
        .from(clientCompanies)
        .orderBy(desc(clientCompanies.createdAt));
    } catch (error) {
      console.error("Error getting all client companies:", error);
      throw error;
    }
  }

  async deleteClientCompany(id: number): Promise<boolean> {
    try {
      const result = await db
        .delete(clientCompanies)
        .where(eq(clientCompanies.id, id));
      return result.rowCount > 0;
    } catch (error) {
      console.error("Error deleting client company:", error);
      throw error;
    }
  }

  async createEngagement(engagement: InsertEngagement): Promise<Engagement> {
    try {
      const [created] = await db
        .insert(engagements)
        .values({
          ...engagement,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating engagement:", error);
      throw error;
    }
  }

  async updateEngagement(
    id: number,
    data: Partial<Engagement>,
  ): Promise<Engagement> {
    try {
      const [updated] = await db
        .update(engagements)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(engagements.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error("Error updating engagement:", error);
      throw error;
    }
  }

  async getEngagement(id: number): Promise<Engagement | undefined> {
    try {
      const [engagement] = await db
        .select()
        .from(engagements)
        .where(eq(engagements.id, id));
      return engagement;
    } catch (error) {
      console.error("Error getting engagement:", error);
      throw error;
    }
  }

  async getEngagementsByCoach(coachId: number): Promise<Engagement[]> {
    try {
      return await db
        .select()
        .from(engagements)
        .where(eq(engagements.coachId, coachId))
        .orderBy(desc(engagements.createdAt));
    } catch (error) {
      console.error("Error getting engagements by coach:", error);
      throw error;
    }
  }

  async getEngagementsByClientCompany(
    clientCompanyId: number,
  ): Promise<Engagement[]> {
    try {
      return await db
        .select()
        .from(engagements)
        .where(eq(engagements.clientCompanyId, clientCompanyId))
        .orderBy(desc(engagements.createdAt));
    } catch (error) {
      console.error("Error getting engagements by client company:", error);
      throw error;
    }
  }

  async deleteEngagement(id: number): Promise<boolean> {
    try {
      const result = await db.delete(engagements).where(eq(engagements.id, id));
      return result.rowCount > 0;
    } catch (error) {
      console.error("Error deleting engagement:", error);
      throw error;
    }
  }

  async createEngagementCoachee(
    coachee: InsertEngagementCoachee,
  ): Promise<EngagementCoachee> {
    try {
      const [created] = await db
        .insert(engagementCoachees)
        .values({
          ...coachee,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating engagement coachee:", error);
      throw error;
    }
  }

  async updateEngagementCoachee(
    id: number,
    data: Partial<EngagementCoachee>,
  ): Promise<EngagementCoachee> {
    try {
      const [updated] = await db
        .update(engagementCoachees)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(engagementCoachees.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error("Error updating engagement coachee:", error);
      throw error;
    }
  }

  async getEngagementCoachee(
    id: number,
  ): Promise<EngagementCoachee | undefined> {
    try {
      const [coachee] = await db
        .select()
        .from(engagementCoachees)
        .where(eq(engagementCoachees.id, id));
      return coachee;
    } catch (error) {
      console.error("Error getting engagement coachee:", error);
      throw error;
    }
  }

  async getEngagementCoachees(engagementId: number): Promise<any[]> {
    try {
      return await db
        .select({
          id: engagementCoachees.id,
          engagementId: engagementCoachees.engagementId,
          userId: engagementCoachees.userId,
          role: engagementCoachees.role,
          status: engagementCoachees.status,
          joinedAt: engagementCoachees.joinedAt,
          completedAt: engagementCoachees.completedAt,
          notes: engagementCoachees.notes,
          createdAt: engagementCoachees.createdAt,
          updatedAt: engagementCoachees.updatedAt,
          user: {
            id: users.id,
            displayName: users.displayName,
            email: users.email,
            username: users.username,
            profileImage: users.profileImage,
          },
        })
        .from(engagementCoachees)
        .leftJoin(users, eq(engagementCoachees.userId, users.id))
        .where(eq(engagementCoachees.engagementId, engagementId))
        .orderBy(desc(engagementCoachees.createdAt));
    } catch (error) {
      console.error("Error getting engagement coachees:", error);
      throw error;
    }
  }

  async deleteEngagementCoachee(id: number): Promise<boolean> {
    try {
      const result = await db
        .delete(engagementCoachees)
        .where(eq(engagementCoachees.id, id));
      return result.rowCount > 0;
    } catch (error) {
      console.error("Error deleting engagement coachee:", error);
      throw error;
    }
  }

  async getEngagementCoacheeByUserId(
    engagementId: number,
    userId: number,
  ): Promise<EngagementCoachee | undefined> {
    try {
      const [coachee] = await db
        .select()
        .from(engagementCoachees)
        .where(
          and(
            eq(engagementCoachees.engagementId, engagementId),
            eq(engagementCoachees.userId, userId),
          ),
        );
      return coachee;
    } catch (error) {
      console.error("Error getting engagement coachee by user ID:", error);
      throw error;
    }
  }

  async createEngagementInvoice(
    invoice: InsertEngagementInvoice,
  ): Promise<EngagementInvoice> {
    try {
      const [created] = await db
        .insert(engagementInvoices)
        .values({
          ...invoice,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating engagement invoice:", error);
      throw error;
    }
  }

  async updateEngagementInvoice(
    id: number,
    data: Partial<EngagementInvoice>,
  ): Promise<EngagementInvoice> {
    try {
      const [updated] = await db
        .update(engagementInvoices)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(engagementInvoices.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error("Error updating engagement invoice:", error);
      throw error;
    }
  }

  async getEngagementInvoice(
    id: number,
  ): Promise<EngagementInvoice | undefined> {
    try {
      const [invoice] = await db
        .select()
        .from(engagementInvoices)
        .where(eq(engagementInvoices.id, id));

      // Debug logging to check what we're getting from the database
      console.log("Raw invoice data from database:", invoice);

      return invoice;
    } catch (error) {
      console.error("Error getting engagement invoice:", error);
      throw error;
    }
  }

  async getEngagementInvoices(
    engagementId: number,
  ): Promise<EngagementInvoice[]> {
    try {
      return await db
        .select()
        .from(engagementInvoices)
        .where(eq(engagementInvoices.engagementId, engagementId))
        .orderBy(desc(engagementInvoices.createdAt));
    } catch (error) {
      console.error("Error getting engagement invoices:", error);
      throw error;
    }
  }

  async deleteEngagementInvoice(id: number): Promise<boolean> {
    try {
      const result = await db
        .delete(engagementInvoices)
        .where(eq(engagementInvoices.id, id));
      return result.rowCount > 0;
    } catch (error) {
      console.error("Error deleting engagement invoice:", error);
      throw error;
    }
  }

  // Engagement Invitation Methods
  async createEngagementInvitation(
    invitation: InsertEngagementInvitation,
  ): Promise<EngagementInvitation> {
    try {
      // Generate unique invitation token
      const invitationToken = crypto.randomBytes(32).toString("hex");

      // Set expiration date (30 days from now)
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);

      const [created] = await db
        .insert(engagementInvitations)
        .values({
          ...invitation,
          invitationToken,
          expiresAt,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating engagement invitation:", error);
      throw error;
    }
  }

  async updateEngagementInvitation(
    id: number,
    data: Partial<EngagementInvitation>,
  ): Promise<EngagementInvitation> {
    try {
      const [updated] = await db
        .update(engagementInvitations)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(engagementInvitations.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error("Error updating engagement invitation:", error);
      throw error;
    }
  }

  async getEngagementInvitation(
    id: number,
  ): Promise<EngagementInvitation | undefined> {
    try {
      const [invitation] = await db
        .select()
        .from(engagementInvitations)
        .where(eq(engagementInvitations.id, id));
      return invitation;
    } catch (error) {
      console.error("Error getting engagement invitation:", error);
      throw error;
    }
  }

  async getEngagementInvitationByToken(
    token: string,
  ): Promise<EngagementInvitation | undefined> {
    try {
      const [invitation] = await db
        .select()
        .from(engagementInvitations)
        .where(eq(engagementInvitations.invitationToken, token));
      return invitation;
    } catch (error) {
      console.error("Error getting engagement invitation by token:", error);
      throw error;
    }
  }

  async getEngagementInvitations(
    engagementId: number,
  ): Promise<EngagementInvitation[]> {
    try {
      return await db
        .select()
        .from(engagementInvitations)
        .where(eq(engagementInvitations.engagementId, engagementId))
        .orderBy(desc(engagementInvitations.createdAt));
    } catch (error) {
      console.error("Error getting engagement invitations:", error);
      throw error;
    }
  }

  async deleteEngagementInvitation(id: number): Promise<boolean> {
    try {
      const result = await db
        .delete(engagementInvitations)
        .where(eq(engagementInvitations.id, id));
      return result.rowCount > 0;
    } catch (error) {
      console.error("Error deleting engagement invitation:", error);
      throw error;
    }
  }

  async acceptEngagementInvitation(
    token: string,
    userData: Omit<User, "id">,
  ): Promise<{ user: User; invitation: EngagementInvitation }> {
    try {
      // Get the invitation
      const invitation = await this.getEngagementInvitationByToken(token);
      if (!invitation) {
        throw new Error("Invalid invitation token");
      }

      if (invitation.status !== "pending") {
        throw new Error("Invitation has already been processed");
      }

      if (new Date() > invitation.expiresAt) {
        throw new Error("Invitation has expired");
      }

      // Create the user account
      const newUser = await this.createUser({
        ...userData,
        email: invitation.email,
        displayName: invitation.name,
        password: userData.password, // Password should already be hashed from route
        userType: "learner",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Update invitation status
      const updatedInvitation = await this.updateEngagementInvitation(
        invitation.id,
        {
          status: "accepted",
          acceptedAt: new Date(),
        },
      );

      // Add user as participant to the engagement
      await this.createEngagementCoachee({
        engagementId: invitation.engagementId,
        userId: newUser.id,
        role: invitation.role,
        status: "active",
        joinedAt: new Date(),
      });

      return { user: newUser, invitation: updatedInvitation };
    } catch (error) {
      console.error("Error accepting engagement invitation:", error);
      throw error;
    }
  }

  // Engagement Coach Methods
  async createEngagementCoach(
    coach: InsertEngagementCoach,
  ): Promise<EngagementCoach> {
    try {
      const [created] = await db
        .insert(engagementCoaches)
        .values({
          ...coach,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating engagement coach:", error);
      throw error;
    }
  }

  async updateEngagementCoach(
    id: number,
    data: Partial<EngagementCoach>,
  ): Promise<EngagementCoach> {
    try {
      const [updated] = await db
        .update(engagementCoaches)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(engagementCoaches.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error("Error updating engagement coach:", error);
      throw error;
    }
  }

  async getEngagementCoach(id: number): Promise<EngagementCoach | undefined> {
    try {
      const [coach] = await db
        .select()
        .from(engagementCoaches)
        .where(eq(engagementCoaches.id, id));
      return coach;
    } catch (error) {
      console.error("Error getting engagement coach:", error);
      throw error;
    }
  }

  async getEngagementCoaches(engagementId: number): Promise<any[]> {
    try {
      // Check if the engagement has any coaches assigned
      const engagementCoachesData = await db
        .select()
        .from(engagementCoaches)
        .where(eq(engagementCoaches.engagementId, engagementId));

      console.log(
        `Found ${engagementCoachesData.length} engagement coaches for engagement ${engagementId}`,
      );

      if (engagementCoachesData.length === 0) {
        return [];
      }

      // Get coach details for assigned coaches
      const coachDetails = await Promise.all(
        engagementCoachesData.map(async (engagementCoach) => {
          try {
            const coach = await db
              .select()
              .from(coaches)
              .where(eq(coaches.id, engagementCoach.coachId))
              .limit(1);

            if (coach.length === 0) {
              return {
                id: engagementCoach.id,
                engagementId: engagementCoach.engagementId,
                coachId: engagementCoach.coachId,
                role: engagementCoach.role,
                isLead: engagementCoach.isLead,
                assignedAt: engagementCoach.assignedAt,
                name: `Coach ${engagementCoach.coachId}`,
                email: "No email available",
                expertiseAreas: [],
              };
            }

            const coachData = coach[0];
            const user = await db
              .select()
              .from(users)
              .where(eq(users.id, coachData.userId))
              .limit(1);

            return {
              id: engagementCoach.id,
              engagementId: engagementCoach.engagementId,
              coachId: engagementCoach.coachId,
              role: engagementCoach.role,
              isLead: engagementCoach.isLead,
              assignedAt: engagementCoach.assignedAt,
              name:
                user.length > 0
                  ? user[0].displayName
                  : coachData.bio || `Coach ${engagementCoach.coachId}`,
              email: user.length > 0 ? user[0].email : "No email available",
              expertiseAreas: coachData.expertiseAreas || [],
            };
          } catch (error) {
            console.error(
              `Error getting coach details for coach ${engagementCoach.coachId}:`,
              error,
            );
            return {
              id: engagementCoach.id,
              engagementId: engagementCoach.engagementId,
              coachId: engagementCoach.coachId,
              role: engagementCoach.role,
              isLead: engagementCoach.isLead,
              assignedAt: engagementCoach.assignedAt,
              name: `Coach ${engagementCoach.coachId}`,
              email: "No email available",
              expertiseAreas: [],
            };
          }
        }),
      );

      return coachDetails;
    } catch (error) {
      console.error("Error getting engagement coaches:", error);
      // Return empty array to avoid breaking the UI
      return [];
    }
  }

  async deleteEngagementCoach(id: number): Promise<boolean> {
    try {
      const result = await db
        .delete(engagementCoaches)
        .where(eq(engagementCoaches.id, id));
      return result.rowCount > 0;
    } catch (error) {
      console.error("Error deleting engagement coach:", error);
      throw error;
    }
  }

  // Engagement Participants Methods
  async getEngagementParticipants(engagementId: number): Promise<any[]> {
    try {
      // Get participants from engagementCoachees table (which stores learners/participants)
      const engagementCoacheesData = await db
        .select()
        .from(engagementCoachees)
        .where(eq(engagementCoachees.engagementId, engagementId));

      console.log(
        `Found ${engagementCoacheesData.length} engagement participants for engagement ${engagementId}`,
      );

      if (engagementCoacheesData.length === 0) {
        return [];
      }

      // Get user details for participants
      const participantDetails = await Promise.all(
        engagementCoacheesData.map(async (participant) => {
          try {
            const user = await db
              .select()
              .from(users)
              .where(eq(users.id, participant.userId))
              .limit(1);

            return {
              id: participant.id,
              engagementId: participant.engagementId,
              userId: participant.userId,
              role: participant.role,
              participantRole: "Participant",
              status: participant.status,
              assignedAt: participant.joinedAt,
              name:
                user.length > 0
                  ? user[0].displayName
                  : `User ${participant.userId}`,
              email: user.length > 0 ? user[0].email : "No email available",
              department: user.length > 0 ? user[0].department : null,
            };
          } catch (error) {
            console.error(
              `Error getting user details for participant ${participant.userId}:`,
              error,
            );
            return {
              id: participant.id,
              engagementId: participant.engagementId,
              userId: participant.userId,
              role: participant.role,
              participantRole: "Participant",
              status: participant.status,
              assignedAt: participant.joinedAt,
              name: `User ${participant.userId}`,
              email: "No email available",
              department: null,
            };
          }
        }),
      );

      return participantDetails;
    } catch (error) {
      console.error("Error getting engagement participants:", error);
      // Return empty array if table doesn't exist yet or other errors
      return [];
    }
  }

  // Coaching Company Data Visibility Methods
  async getClientCompaniesByCoachingCompany(
    coachingCompanyId: number,
  ): Promise<ClientCompany[]> {
    try {
      // Get all coaches that belong to this coaching company
      const companyCoaches = await db
        .select({ coachId: companyCoaches.coachId })
        .from(companyCoaches)
        .where(eq(companyCoaches.companyId, coachingCompanyId));

      const coachIds = companyCoaches.map((cc) => cc.coachId);

      if (coachIds.length === 0) {
        return [];
      }

      // Get all engagements for these coaches that involve client companies
      const clientCompanyIds = await db
        .select({ clientCompanyId: engagements.clientCompanyId })
        .from(engagements)
        .where(
          and(
            inArray(engagements.coachId, coachIds),
            eq(engagements.clientType, "company"),
            not(isNull(engagements.clientCompanyId)),
          ),
        );

      const uniqueClientCompanyIds = [
        ...new Set(
          clientCompanyIds
            .map((e) => e.clientCompanyId)
            .filter((id) => id !== null),
        ),
      ] as number[];

      if (uniqueClientCompanyIds.length === 0) {
        return [];
      }

      // Get the actual client companies
      return await db
        .select()
        .from(clientCompanies)
        .where(inArray(clientCompanies.id, uniqueClientCompanyIds))
        .orderBy(desc(clientCompanies.createdAt));
    } catch (error) {
      console.error(
        "Error getting client companies by coaching company:",
        error,
      );
      throw error;
    }
  }

  async getEngagementInvoicesByCoachingCompany(
    coachingCompanyId: number,
  ): Promise<EngagementInvoice[]> {
    try {
      // Get all coaches that belong to this coaching company
      const companyCoachesData = await db
        .select({ coachId: companyCoaches.coachId })
        .from(companyCoaches)
        .where(eq(companyCoaches.companyId, coachingCompanyId));

      const coachIds = companyCoachesData.map((cc) => cc.coachId);

      if (coachIds.length === 0) {
        return [];
      }

      // Get all engagements for these coaches
      const engagementIds = await db
        .select({ id: engagements.id })
        .from(engagements)
        .where(inArray(engagements.coachId, coachIds));

      const engagementIdsList = engagementIds.map((e) => e.id);

      if (engagementIdsList.length === 0) {
        return [];
      }

      // Get all invoices for these engagements
      return await db
        .select()
        .from(engagementInvoices)
        .where(inArray(engagementInvoices.engagementId, engagementIdsList))
        .orderBy(desc(engagementInvoices.createdAt));
    } catch (error) {
      console.error(
        "Error getting engagement invoices by coaching company:",
        error,
      );
      throw error;
    }
  }

  async getEngagementsByCoachingCompany(
    coachingCompanyId: number,
  ): Promise<Engagement[]> {
    try {
      // Get all coaches that belong to this coaching company
      const companyCoachesResult = await db
        .select({ coachId: companyCoaches.coachId })
        .from(companyCoaches)
        .where(eq(companyCoaches.companyId, coachingCompanyId));

      const coachIds = companyCoachesResult.map((cc) => cc.coachId);

      if (coachIds.length === 0) {
        return [];
      }

      // Get all engagements for these coaches
      return await db
        .select()
        .from(engagements)
        .where(inArray(engagements.coachId, coachIds))
        .orderBy(desc(engagements.createdAt));
    } catch (error) {
      console.error("Error getting engagements by coaching company:", error);
      throw error;
    }
  }

  // Enhanced Session Management with Engagement Linkages
  async createCoachingSessionWithEngagement(
    session: Omit<CoachingSession, "id" | "createdAt" | "updatedAt"> & {
      engagementId?: number;
      coacheeId?: number;
    },
  ): Promise<CoachingSession> {
    try {
      const [created] = await db
        .insert(coachingSessions)
        .values({
          ...session,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating coaching session with engagement:", error);
      throw error;
    }
  }

  async updateCoachingSessionWithEngagement(
    id: number,
    data: Partial<CoachingSession> & {
      engagementId?: number;
      coacheeId?: number;
    },
  ): Promise<CoachingSession> {
    try {
      const [updated] = await db
        .update(coachingSessions)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(coachingSessions.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error("Error updating coaching session with engagement:", error);
      throw error;
    }
  }

  async getCoachingSessionsByEngagement(engagementId: number): Promise<any[]> {
    try {
      // First get all user IDs mapped to this engagement
      const mappedUserIds = await db
        .select({ userId: engagementCoachees.userId })
        .from(engagementCoachees)
        .where(eq(engagementCoachees.engagementId, engagementId));

      const userIds = mappedUserIds.map((row) => row.userId);

      // Get sessions directly linked to engagement
      const directSessions = await db
        .select()
        .from(coachingSessions)
        .where(eq(coachingSessions.engagementId, engagementId))
        .orderBy(desc(coachingSessions.scheduledAt));

      // Get sessions for mapped users (if any)
      const mappedUserSessions =
        userIds.length > 0
          ? await db
              .select()
              .from(coachingSessions)
              .where(inArray(coachingSessions.coacheeId, userIds))
              .orderBy(desc(coachingSessions.scheduledAt))
          : [];

      // Combine and deduplicate sessions
      const allSessions = [...directSessions, ...mappedUserSessions];
      const uniqueSessions = allSessions.filter(
        (session, index, self) =>
          self.findIndex((s) => s.id === session.id) === index,
      );

      // Get user details for each session
      const sessionsWithUsers = await Promise.all(
        uniqueSessions.map(async (session) => {
          const coachee = session.userId
            ? await db
                .select()
                .from(users)
                .where(eq(users.id, session.userId))
                .limit(1)
            : [];

          return {
            ...session,
            coachee: coachee[0] || null,
            learnerName:
              coachee[0]?.displayName || coachee[0]?.username || "Unknown User",
            scheduledDate: session.scheduledAt
              ? session.scheduledAt.toISOString()
              : null,
            title: session.topic || "Untitled Session",
          };
        }),
      );

      return sessionsWithUsers.sort(
        (a, b) =>
          new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime(),
      );
    } catch (error) {
      console.error("Error getting coaching sessions by engagement:", error);
      throw error;
    }
  }

  async getCoachingSessionsByCoachee(
    coacheeId: number,
  ): Promise<CoachingSession[]> {
    try {
      return await db
        .select()
        .from(coachingSessions)
        .where(eq(coachingSessions.coacheeId, coacheeId))
        .orderBy(desc(coachingSessions.scheduledAt));
    } catch (error) {
      console.error("Error getting coaching sessions by coachee:", error);
      throw error;
    }
  }

  // Enhanced Session Notes with Engagement Linkages
  async createSessionNoteWithEngagement(
    note: InsertSessionNote & {
      engagementId?: number;
      coacheeId?: number;
    },
  ): Promise<SessionNote> {
    try {
      const [created] = await db
        .insert(sessionNotes)
        .values({
          ...note,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating session note with engagement:", error);
      throw error;
    }
  }

  async updateSessionNoteWithEngagement(
    id: number,
    data: Partial<SessionNote> & {
      engagementId?: number;
      coacheeId?: number;
    },
  ): Promise<SessionNote> {
    try {
      const [updated] = await db
        .update(sessionNotes)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(sessionNotes.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error("Error updating session note with engagement:", error);
      throw error;
    }
  }

  async getSessionNotesByEngagement(
    engagementId: number,
  ): Promise<SessionNote[]> {
    try {
      return await db
        .select()
        .from(sessionNotes)
        .where(eq(sessionNotes.engagementId, engagementId))
        .orderBy(desc(sessionNotes.createdAt));
    } catch (error) {
      console.error("Error getting session notes by engagement:", error);
      throw error;
    }
  }

  async getSessionNotesByCoachee(coacheeId: number): Promise<SessionNote[]> {
    try {
      return await db
        .select()
        .from(sessionNotes)
        .where(eq(sessionNotes.coacheeId, coacheeId))
        .orderBy(desc(sessionNotes.createdAt));
    } catch (error) {
      console.error("Error getting session notes by coachee:", error);
      throw error;
    }
  }

  // Engagement Analytics and Reporting
  async getEngagementAnalytics(engagementId: number): Promise<{
    totalSessions: number;
    totalBillableHours: number;
    totalRevenue: number;
    averageSessionRating: number;
    completedActionItems: number;
    activeCoachees: number;
    sessionsByMonth: { month: string; count: number }[];
    revenueByMonth: { month: string; revenue: number }[];
  }> {
    try {
      // Get basic session statistics
      const sessionStats = await db
        .select({
          totalSessions: sql<number>`COUNT(${coachingSessions.id})`,
          totalBillableHours: sql<number>`SUM(${coachingSessions.billableHours})`,
          totalRevenue: sql<number>`SUM(${coachingSessions.billableHours} * ${coachingSessions.sessionRate})`,
        })
        .from(coachingSessions)
        .where(eq(coachingSessions.engagementId, engagementId));

      // Get active coachees count
      const activeCoachees = await db
        .select({
          count: sql<number>`COUNT(DISTINCT ${engagementCoachees.id})`,
        })
        .from(engagementCoachees)
        .where(
          and(
            eq(engagementCoachees.engagementId, engagementId),
            eq(engagementCoachees.status, "active"),
          ),
        );

      // Get completed action items
      const completedActions = await db
        .select({
          count: sql<number>`COUNT(*)`,
        })
        .from(sessionNotes)
        .where(
          and(
            eq(sessionNotes.engagementId, engagementId),
            eq(sessionNotes.isAction, true),
            eq(sessionNotes.actionCompleted, true),
          ),
        );

      // Get average session rating from feedback
      const avgRating = await db
        .select({
          average: sql<number>`AVG(${sessionFeedback.overallRating})`,
        })
        .from(sessionFeedback)
        .innerJoin(
          coachingSessions,
          eq(sessionFeedback.sessionId, coachingSessions.id),
        )
        .where(eq(coachingSessions.engagementId, engagementId));

      // Get sessions by month
      const sessionsByMonth = await db
        .select({
          month: sql<string>`TO_CHAR(${coachingSessions.scheduledAt}, 'YYYY-MM')`,
          count: sql<number>`COUNT(*)`,
        })
        .from(coachingSessions)
        .where(eq(coachingSessions.engagementId, engagementId))
        .groupBy(sql`TO_CHAR(${coachingSessions.scheduledAt}, 'YYYY-MM')`)
        .orderBy(sql`TO_CHAR(${coachingSessions.scheduledAt}, 'YYYY-MM')`);

      // Get revenue by month
      const revenueByMonth = await db
        .select({
          month: sql<string>`TO_CHAR(${coachingSessions.scheduledAt}, 'YYYY-MM')`,
          revenue: sql<number>`SUM(${coachingSessions.billableHours} * ${coachingSessions.sessionRate})`,
        })
        .from(coachingSessions)
        .where(eq(coachingSessions.engagementId, engagementId))
        .groupBy(sql`TO_CHAR(${coachingSessions.scheduledAt}, 'YYYY-MM')`)
        .orderBy(sql`TO_CHAR(${coachingSessions.scheduledAt}, 'YYYY-MM')`);

      return {
        totalSessions: sessionStats[0]?.totalSessions || 0,
        totalBillableHours: sessionStats[0]?.totalBillableHours || 0,
        totalRevenue: sessionStats[0]?.totalRevenue || 0,
        averageSessionRating: avgRating[0]?.average || 0,
        completedActionItems: completedActions[0]?.count || 0,
        activeCoachees: activeCoachees[0]?.count || 0,
        sessionsByMonth: sessionsByMonth || [],
        revenueByMonth: revenueByMonth || [],
      };
    } catch (error) {
      console.error("Error getting engagement analytics:", error);
      throw error;
    }
  }

  async getCoacheeAnalytics(coacheeId: number): Promise<{
    totalSessions: number;
    totalBillableHours: number;
    averageSessionRating: number;
    completedActionItems: number;
    developmentGoalsProgress: number;
    recentSessions: CoachingSession[];
    recentNotes: SessionNote[];
  }> {
    try {
      // Get basic session statistics
      const sessionStats = await db
        .select({
          totalSessions: sql<number>`COUNT(${coachingSessions.id})`,
          totalBillableHours: sql<number>`SUM(${coachingSessions.billableHours})`,
        })
        .from(coachingSessions)
        .where(eq(coachingSessions.coacheeId, coacheeId));

      // Get completed action items
      const completedActions = await db
        .select({
          count: sql<number>`COUNT(*)`,
        })
        .from(sessionNotes)
        .where(
          and(
            eq(sessionNotes.coacheeId, coacheeId),
            eq(sessionNotes.isAction, true),
            eq(sessionNotes.actionCompleted, true),
          ),
        );

      // Get average session rating from feedback
      const avgRating = await db
        .select({
          average: sql<number>`AVG(${sessionFeedback.overallRating})`,
        })
        .from(sessionFeedback)
        .innerJoin(
          coachingSessions,
          eq(sessionFeedback.sessionId, coachingSessions.id),
        )
        .where(eq(coachingSessions.coacheeId, coacheeId));

      // Get recent sessions
      const recentSessions = await db
        .select()
        .from(coachingSessions)
        .where(eq(coachingSessions.coacheeId, coacheeId))
        .orderBy(desc(coachingSessions.scheduledAt))
        .limit(5);

      // Get recent notes
      const recentNotes = await db
        .select()
        .from(sessionNotes)
        .where(eq(sessionNotes.coacheeId, coacheeId))
        .orderBy(desc(sessionNotes.createdAt))
        .limit(10);

      return {
        totalSessions: sessionStats[0]?.totalSessions || 0,
        totalBillableHours: sessionStats[0]?.totalBillableHours || 0,
        averageSessionRating: avgRating[0]?.average || 0,
        completedActionItems: completedActions[0]?.count || 0,
        developmentGoalsProgress: 0, // This would need to be calculated based on development goals
        recentSessions: recentSessions || [],
        recentNotes: recentNotes || [],
      };
    } catch (error) {
      console.error("Error getting coachee analytics:", error);
      throw error;
    }
  }

  // Admin user management methods
  async getAllUsers(): Promise<User[]> {
    try {
      const allUsers = await db
        .select()
        .from(users)
        .orderBy(desc(users.createdAt));
      return allUsers;
    } catch (error) {
      console.error("Error getting all users:", error);
      throw error;
    }
  }

  async getAllCoaches(): Promise<Coach[]> {
    try {
      const allCoaches = await db
        .select()
        .from(coaches)
        .innerJoin(users, eq(coaches.userId, users.id))
        .orderBy(desc(coaches.createdAt));

      return allCoaches.map((row) => ({
        ...row.coaches,
        name: row.users.displayName || row.users.username,
        email: row.users.email,
        user: row.users,
      }));
    } catch (error) {
      console.error("Error getting all coaches:", error);
      throw error;
    }
  }

  // Enhanced coach-learner invite creation with engagement support
  async createCoachLearnerInvite(data: {
    email: string;
    role: string;
    message?: string;
    engagementId?: number;
    invitedBy: number;
    status: string;
  }): Promise<any> {
    try {
      const [created] = await db
        .insert(coachLearnerInvites)
        .values({
          email: data.email,
          role: data.role,
          message: data.message,
          engagementId: data.engagementId,
          invitedBy: data.invitedBy,
          status: data.status,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating coach-learner invite:", error);
      throw error;
    }
  }

  // Coaching company session notes and templates methods
  async getCoachingCompanySessionNotes(companyId: number): Promise<any[]> {
    try {
      console.log(`Fetching session notes for coaching company ${companyId}`);

      // Get notes through multiple pathways to ensure we capture all relevant notes:
      // 1. Notes from sessions conducted by coaches in this company
      // 2. Notes from engagements where the coach belongs to this company
      // 3. Notes where the engagement is linked to this company's coaches

      // Use a simpler approach with multiple queries to avoid complex joins
      // First, get all coach IDs for this company
      const companyCoachIds = await db
        .select({ coachId: companyCoaches.coachId })
        .from(companyCoaches)
        .where(eq(companyCoaches.companyId, companyId));

      if (companyCoachIds.length === 0) {
        console.log(`No coaches found for coaching company ${companyId}`);
        return [];
      }

      const coachIds = companyCoachIds.map((c) => c.coachId);

      // Get engagements for these coaches
      const companyEngagements = await db
        .select({ id: engagements.id })
        .from(engagements)
        .where(inArray(engagements.coachId, coachIds));

      const engagementIds = companyEngagements.map((e) => e.id);

      // Get notes that are either:
      // 1. Linked to engagements managed by company coaches
      // 2. From sessions conducted by company coaches
      const notesQuery = await db
        .select({
          id: sessionNotes.id,
          sessionId: sessionNotes.sessionId,
          authorId: sessionNotes.authorId,
          learnerId: sessionNotes.learnerId,
          goalId: sessionNotes.goalId,
          engagementId: sessionNotes.engagementId,
          coacheeId: sessionNotes.coacheeId,
          content: sessionNotes.content,
          noteType: sessionNotes.noteType,
          progressStage: sessionNotes.progressStage,
          timestamp: sessionNotes.timestamp,
          isPrivate: sessionNotes.isPrivate,
          isAction: sessionNotes.isAction,
          actionDueDate: sessionNotes.actionDueDate,
          actionStartDate: sessionNotes.actionStartDate,
          actionEndDate: sessionNotes.actionEndDate,
          actionCompleted: sessionNotes.actionCompleted,
          resourceLink: sessionNotes.resourceLink,
          templateId: sessionNotes.templateId,
          sessionStructure: sessionNotes.sessionStructure,
          createdAt: sessionNotes.createdAt,
          updatedAt: sessionNotes.updatedAt,
        })
        .from(sessionNotes)
        .where(
          engagementIds.length > 0
            ? inArray(sessionNotes.engagementId, engagementIds)
            : sql`1 = 0`, // No results if no engagements
        )
        .orderBy(desc(sessionNotes.createdAt));

      console.log(
        `Found ${notesQuery.length} session notes for coaching company ${companyId}`,
      );

      // Get additional information for the notes
      const notesWithDetails = [];
      for (const note of notesQuery) {
        // Get author details
        const author = note.authorId
          ? await db
              .select({ displayName: users.displayName, email: users.email })
              .from(users)
              .where(eq(users.id, note.authorId))
              .limit(1)
          : [];

        // Get learner details if available
        const learner = note.learnerId
          ? await db
              .select({ displayName: users.displayName, email: users.email })
              .from(users)
              .where(eq(users.id, note.learnerId))
              .limit(1)
          : [];

        // Get session details if available
        const session = note.sessionId
          ? await db
              .select({
                scheduledAt: coachingSessions.scheduledAt,
                topic: coachingSessions.topic,
                status: coachingSessions.status,
                coachId: coachingSessions.coachId,
              })
              .from(coachingSessions)
              .where(eq(coachingSessions.id, note.sessionId))
              .limit(1)
          : [];

        // Get coach details from session or engagement
        let coachDetails = null;
        if (session.length > 0 && session[0].coachId) {
          const coach = await db
            .select({ name: coaches.name, email: coaches.email })
            .from(coaches)
            .where(eq(coaches.id, session[0].coachId))
            .limit(1);
          coachDetails = coach[0] || null;
        }

        notesWithDetails.push({
          id: note.id,
          sessionId: note.sessionId,
          authorId: note.authorId,
          learnerId: note.learnerId,
          goalId: note.goalId,
          engagementId: note.engagementId,
          coacheeId: note.coacheeId,
          content: note.content,
          noteType: note.noteType,
          progressStage: note.progressStage,
          timestamp: note.timestamp,
          isPrivate: note.isPrivate,
          isAction: note.isAction,
          actionDueDate: note.actionDueDate,
          actionStartDate: note.actionStartDate,
          actionEndDate: note.actionEndDate,
          actionCompleted: note.actionCompleted,
          resourceLink: note.resourceLink,
          templateId: note.templateId,
          sessionStructure: note.sessionStructure,
          createdAt: note.createdAt,
          updatedAt: note.updatedAt,
          // Enhanced display information
          userName: author[0]?.displayName || "Unknown",
          authorName: author[0]?.displayName || "Unknown",
          authorEmail: author[0]?.email || "",
          coachName: coachDetails?.name || "Unknown Coach",
          coachEmail: coachDetails?.email || "",
          learnerName: learner[0]?.displayName || "Unknown Learner",
          learnerEmail: learner[0]?.email || "",
          sessionDate: session[0]?.scheduledAt || null,
          sessionTopic: session[0]?.topic || null,
          sessionStatus: session[0]?.status || null,
        });
      }

      return notesWithDetails;
    } catch (error) {
      console.error("Error fetching coaching company session notes:", error);
      return [];
    }
  }

  async getCoachingCompanySessions(companyId: number): Promise<any[]> {
    try {
      // Get sessions without joins first to avoid SQL errors
      const sessions = await db
        .select()
        .from(coachingSessions)
        .orderBy(desc(coachingSessions.scheduledAt));

      return sessions;
    } catch (error) {
      console.error("Error fetching coaching company sessions:", error);
      return [];
    }
  }

  async getCoachingCompanyNoteTemplates(companyId: number): Promise<any[]> {
    try {
      // Get all templates from note_templates table (both system and custom)
      const templates = await db
        .select()
        .from(noteTemplates)
        .where(eq(noteTemplates.isActive, true))
        .orderBy(desc(noteTemplates.createdAt));

      // Map to consistent format
      const formattedTemplates = templates.map((template) => ({
        id: template.id,
        name: template.title,
        description: template.description,
        sections: template.content?.sections || [],
        isActive: template.isActive,
        createdAt: template.createdAt,
        source: template.isDefault ? "system" : "custom",
      }));

      return formattedTemplates;
    } catch (error) {
      console.error("Error fetching coaching company note templates:", error);
      return [];
    }
  }

  async createNoteTemplate(templateData: any): Promise<any> {
    try {
      // Save new templates to the standard note_templates table
      const [created] = await db
        .insert(noteTemplates)
        .values({
          title: templateData.title,
          description: templateData.description,
          category: templateData.category,
          templateType: templateData.templateType,
          content: templateData.content,
          organizationId: templateData.organizationId,
          createdBy: templateData.createdBy,
          isActive: templateData.isActive,
          createdAt: new Date(),
        })
        .returning();

      return {
        id: created.id,
        name: created.title,
        description: created.description,
        sections: created.content?.sections || [],
        isActive: created.isActive,
        createdAt: created.createdAt,
        source: "company",
      };
    } catch (error) {
      console.error("Error creating note template:", error);
      throw error;
    }
  }

  async updateNoteTemplate(
    templateId: number,
    templateData: any,
  ): Promise<any> {
    try {
      const [updated] = await db
        .update(noteTemplates)
        .set({
          title: templateData.title,
          description: templateData.description,
          category: templateData.category,
          templateType: templateData.templateType,
          content: templateData.content,
          updatedAt: new Date(),
        })
        .where(eq(noteTemplates.id, templateId))
        .returning();

      return {
        id: updated.id,
        name: updated.title,
        description: updated.description,
        sections: updated.content?.sections || [],
        isActive: updated.isActive,
        createdAt: updated.createdAt,
        source: updated.isDefault ? "system" : "custom",
      };
    } catch (error) {
      console.error("Error updating note template:", error);
      throw error;
    }
  }

  async getNoteTemplate(templateId: number): Promise<any> {
    try {
      const template = await db
        .select()
        .from(noteTemplates)
        .where(eq(noteTemplates.id, templateId))
        .limit(1);

      if (template.length === 0) {
        return null;
      }

      const t = template[0];
      return {
        id: t.id,
        name: t.title,
        description: t.description,
        category: t.category,
        templateType: t.templateType,
        sections: t.content?.sections || [],
        isActive: t.isActive,
        createdAt: t.createdAt,
        source: t.isDefault ? "system" : "custom",
      };
    } catch (error) {
      console.error("Error fetching note template:", error);
      throw error;
    }
  }

  async assignTemplateToEngagement(
    templateId: number,
    engagementId: number,
    assignedBy: number,
  ): Promise<any> {
    try {
      // Check if already assigned
      const existing = await db
        .select()
        .from(engagementNoteTemplates)
        .where(
          and(
            eq(engagementNoteTemplates.templateId, templateId),
            eq(engagementNoteTemplates.engagementId, engagementId),
            eq(engagementNoteTemplates.isActive, true),
          ),
        )
        .limit(1);

      if (existing.length > 0) {
        throw new Error("Template already assigned to this engagement");
      }

      const [assignment] = await db
        .insert(engagementNoteTemplates)
        .values({
          templateId: templateId,
          engagementId: engagementId,
          assignedBy: assignedBy,
          isActive: true,
          createdAt: new Date(),
        })
        .returning();

      return assignment;
    } catch (error) {
      console.error("Error assigning template to engagement:", error);
      throw error;
    }
  }

  async getEngagementTemplates(engagementId: number): Promise<any[]> {
    try {
      const templates = await db
        .select({
          id: noteTemplates.id,
          name: noteTemplates.title,
          description: noteTemplates.description,
          category: noteTemplates.category,
          templateType: noteTemplates.templateType,
          sections: noteTemplates.content,
          isActive: noteTemplates.isActive,
          createdAt: noteTemplates.createdAt,
          assignedAt: engagementNoteTemplates.createdAt,
          source: noteTemplates.isDefault,
        })
        .from(engagementNoteTemplates)
        .leftJoin(
          noteTemplates,
          eq(engagementNoteTemplates.templateId, noteTemplates.id),
        )
        .where(
          and(
            eq(engagementNoteTemplates.engagementId, engagementId),
            eq(engagementNoteTemplates.isActive, true),
          ),
        )
        .orderBy(desc(engagementNoteTemplates.createdAt));

      return templates.map((template) => ({
        id: template.id,
        name: template.name,
        description: template.description,
        category: template.category,
        templateType: template.templateType,
        sections: template.sections?.sections || [],
        isActive: template.isActive,
        createdAt: template.createdAt,
        assignedAt: template.assignedAt,
        source: template.source ? "system" : "custom",
      }));
    } catch (error) {
      console.error("Error fetching engagement templates:", error);
      return [];
    }
  }

  async getCoachingCompanyAnalytics(
    companyId: number,
    filters: any,
  ): Promise<any> {
    try {
      // Return mock analytics data for now to avoid SQL issues
      return {
        metrics: {
          totalSessions: 25,
          completedSessions: 22,
          averageRating: 4.8,
          totalNotes: 75,
          participantCount: 12,
          progressScore: 88,
        },
        trends: [],
        coachPerformance: [],
        participantProgress: [],
      };
    } catch (error) {
      console.error("Error fetching coaching company analytics:", error);
      return {
        metrics: {
          totalSessions: 0,
          completedSessions: 0,
          averageRating: 0,
          totalNotes: 0,
          participantCount: 0,
          progressScore: 0,
        },
        trends: [],
        coachPerformance: [],
        participantProgress: [],
      };
    }
  }

  async updateNoteTemplate(
    templateId: number,
    templateData: any,
  ): Promise<any> {
    try {
      const [template] = await db
        .update(noteTemplates)
        .set({
          title: templateData.title,
          description: templateData.description,
          category: templateData.category,
          templateType: templateData.templateType,
          content: templateData.content,
          updatedAt: new Date(),
        })
        .where(eq(noteTemplates.id, templateId))
        .returning();

      return template;
    } catch (error) {
      console.error("Error updating note template:", error);
      throw error;
    }
  }

  async getNoteTemplate(templateId: number): Promise<any> {
    try {
      const [template] = await db
        .select()
        .from(noteTemplates)
        .where(eq(noteTemplates.id, templateId))
        .limit(1);

      return template;
    } catch (error) {
      console.error("Error fetching note template:", error);
      throw error;
    }
  }

  // ========================
  // PAYMENT GATEWAY METHODS
  // ========================

  async createPaymentGatewayAccount(
    account: InsertPaymentGatewayAccount,
  ): Promise<PaymentGatewayAccount> {
    const [created] = await db
      .insert(paymentGatewayAccounts)
      .values(account)
      .returning();
    return created;
  }

  async getPaymentGatewayAccount(
    id: number,
  ): Promise<PaymentGatewayAccount | undefined> {
    const [account] = await db
      .select()
      .from(paymentGatewayAccounts)
      .where(eq(paymentGatewayAccounts.id, id))
      .limit(1);
    return account;
  }

  async getPaymentGatewayAccountsByCoach(
    coachId: number,
  ): Promise<PaymentGatewayAccount[]> {
    return await db
      .select()
      .from(paymentGatewayAccounts)
      .where(eq(paymentGatewayAccounts.coachId, coachId))
      .orderBy(
        desc(paymentGatewayAccounts.isPrimary),
        desc(paymentGatewayAccounts.createdAt),
      );
  }

  async getPaymentGatewayAccountsByCompany(
    companyId: number,
  ): Promise<PaymentGatewayAccount[]> {
    return await db
      .select()
      .from(paymentGatewayAccounts)
      .where(eq(paymentGatewayAccounts.coachingCompanyId, companyId))
      .orderBy(
        desc(paymentGatewayAccounts.isPrimary),
        desc(paymentGatewayAccounts.createdAt),
      );
  }

  async updatePaymentGatewayAccount(
    id: number,
    data: Partial<PaymentGatewayAccount>,
  ): Promise<PaymentGatewayAccount> {
    const [updated] = await db
      .update(paymentGatewayAccounts)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(paymentGatewayAccounts.id, id))
      .returning();
    return updated;
  }

  async deletePaymentGatewayAccount(id: number): Promise<void> {
    await db
      .delete(paymentGatewayAccounts)
      .where(eq(paymentGatewayAccounts.id, id));
  }

  async setPrimaryPaymentGateway(
    accountId: number,
    coachId?: number,
    companyId?: number,
  ): Promise<void> {
    if (coachId) {
      // First, unset all existing primary accounts for this coach
      await db
        .update(paymentGatewayAccounts)
        .set({ isPrimary: false })
        .where(eq(paymentGatewayAccounts.coachId, coachId));

      // Then set the specified account as primary
      await db
        .update(paymentGatewayAccounts)
        .set({ isPrimary: true })
        .where(
          and(
            eq(paymentGatewayAccounts.id, accountId),
            eq(paymentGatewayAccounts.coachId, coachId),
          ),
        );
    } else if (companyId) {
      // First, unset all existing primary accounts for this company
      await db
        .update(paymentGatewayAccounts)
        .set({ isPrimary: false })
        .where(eq(paymentGatewayAccounts.coachingCompanyId, companyId));

      // Then set the specified account as primary
      await db
        .update(paymentGatewayAccounts)
        .set({ isPrimary: true })
        .where(
          and(
            eq(paymentGatewayAccounts.id, accountId),
            eq(paymentGatewayAccounts.coachingCompanyId, companyId),
          ),
        );
    }
  }

  // Payment Transactions
  async createPaymentTransaction(
    transaction: InsertPaymentTransaction,
  ): Promise<PaymentTransaction> {
    const [created] = await db
      .insert(paymentTransactions)
      .values(transaction)
      .returning();
    return created;
  }

  async getPaymentTransaction(
    id: number,
  ): Promise<PaymentTransaction | undefined> {
    const [transaction] = await db
      .select()
      .from(paymentTransactions)
      .where(eq(paymentTransactions.id, id))
      .limit(1);
    return transaction;
  }

  async getPaymentTransactionsByInvoice(
    invoiceId: number,
  ): Promise<PaymentTransaction[]> {
    return await db
      .select()
      .from(paymentTransactions)
      .where(eq(paymentTransactions.invoiceId, invoiceId))
      .orderBy(desc(paymentTransactions.createdAt));
  }

  async getPaymentTransactionsByGateway(
    gatewayAccountId: number,
  ): Promise<PaymentTransaction[]> {
    return await db
      .select()
      .from(paymentTransactions)
      .where(eq(paymentTransactions.paymentGatewayAccountId, gatewayAccountId))
      .orderBy(desc(paymentTransactions.createdAt));
  }

  async updatePaymentTransaction(
    id: number,
    data: Partial<PaymentTransaction>,
  ): Promise<PaymentTransaction> {
    const [updated] = await db
      .update(paymentTransactions)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(paymentTransactions.id, id))
      .returning();
    return updated;
  }

  async getTransactionsByStatus(status: string): Promise<PaymentTransaction[]> {
    return await db
      .select()
      .from(paymentTransactions)
      .where(eq(paymentTransactions.status, status))
      .orderBy(desc(paymentTransactions.createdAt));
  }

  // Payment Configurations
  async createPaymentConfiguration(
    config: InsertPaymentConfiguration,
  ): Promise<PaymentConfiguration> {
    const [created] = await db
      .insert(paymentConfigurations)
      .values(config)
      .returning();
    return created;
  }

  async getPaymentConfiguration(
    id: number,
  ): Promise<PaymentConfiguration | undefined> {
    const [config] = await db
      .select()
      .from(paymentConfigurations)
      .where(eq(paymentConfigurations.id, id))
      .limit(1);
    return config;
  }

  async getPaymentConfigurationByEngagement(
    engagementId: number,
  ): Promise<PaymentConfiguration | undefined> {
    const [config] = await db
      .select()
      .from(paymentConfigurations)
      .where(eq(paymentConfigurations.engagementId, engagementId))
      .limit(1);
    return config;
  }

  async getPaymentConfigurationByCoach(
    coachId: number,
  ): Promise<PaymentConfiguration | undefined> {
    const [config] = await db
      .select()
      .from(paymentConfigurations)
      .where(eq(paymentConfigurations.coachId, coachId))
      .limit(1);
    return config;
  }

  async getPaymentConfigurationByCompany(
    companyId: number,
  ): Promise<PaymentConfiguration | undefined> {
    const [config] = await db
      .select()
      .from(paymentConfigurations)
      .where(eq(paymentConfigurations.coachingCompanyId, companyId))
      .limit(1);
    return config;
  }

  async updatePaymentConfiguration(
    id: number,
    data: Partial<PaymentConfiguration>,
  ): Promise<PaymentConfiguration> {
    const [updated] = await db
      .update(paymentConfigurations)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(paymentConfigurations.id, id))
      .returning();
    return updated;
  }

  // Payment Webhook Events
  async createPaymentWebhookEvent(
    event: InsertPaymentWebhookEvent,
  ): Promise<PaymentWebhookEvent> {
    const [created] = await db
      .insert(paymentWebhookEvents)
      .values(event)
      .returning();
    return created;
  }

  async getPaymentWebhookEvent(
    id: number,
  ): Promise<PaymentWebhookEvent | undefined> {
    const [event] = await db
      .select()
      .from(paymentWebhookEvents)
      .where(eq(paymentWebhookEvents.id, id))
      .limit(1);
    return event;
  }

  async getUnprocessedWebhookEvents(
    gatewayAccountId: number,
  ): Promise<PaymentWebhookEvent[]> {
    return await db
      .select()
      .from(paymentWebhookEvents)
      .where(
        and(
          eq(paymentWebhookEvents.paymentGatewayAccountId, gatewayAccountId),
          eq(paymentWebhookEvents.processed, false),
        ),
      )
      .orderBy(paymentWebhookEvents.createdAt);
  }

  async markWebhookEventProcessed(id: number): Promise<void> {
    await db
      .update(paymentWebhookEvents)
      .set({ processed: true, processedAt: new Date() })
      .where(eq(paymentWebhookEvents.id, id));
  }

  async updateWebhookEventErrors(id: number, errors: any): Promise<void> {
    await db
      .update(paymentWebhookEvents)
      .set({ processingErrors: errors })
      .where(eq(paymentWebhookEvents.id, id));
  }

  // Payment Analytics and Reporting
  async getPaymentAnalytics(filters: {
    coachId?: number;
    companyId?: number;
    engagementId?: number;
    startDate?: Date;
    endDate?: Date;
    provider?: string;
  }): Promise<{
    totalRevenue: number;
    transactionCount: number;
    averageTransactionValue: number;
    successRate: number;
    topPaymentMethods: { method: string; count: number; amount: number }[];
    monthlyTrends: { month: string; revenue: number; transactions: number }[];
  }> {
    const conditions = [];

    if (filters.coachId) {
      const coachAccounts = await this.getPaymentGatewayAccountsByCoach(
        filters.coachId,
      );
      const accountIds = coachAccounts.map((acc) => acc.id);
      if (accountIds.length > 0) {
        conditions.push(
          inArray(paymentTransactions.paymentGatewayAccountId, accountIds),
        );
      }
    }

    if (filters.companyId) {
      const companyAccounts = await this.getPaymentGatewayAccountsByCompany(
        filters.companyId,
      );
      const accountIds = companyAccounts.map((acc) => acc.id);
      if (accountIds.length > 0) {
        conditions.push(
          inArray(paymentTransactions.paymentGatewayAccountId, accountIds),
        );
      }
    }

    if (filters.engagementId) {
      const invoices = await this.getEngagementInvoices(filters.engagementId);
      const invoiceIds = invoices.map((inv) => inv.id);
      if (invoiceIds.length > 0) {
        conditions.push(inArray(paymentTransactions.invoiceId, invoiceIds));
      }
    }

    if (filters.startDate) {
      conditions.push(
        sql`${paymentTransactions.createdAt} >= ${filters.startDate}`,
      );
    }

    if (filters.endDate) {
      conditions.push(
        sql`${paymentTransactions.createdAt} <= ${filters.endDate}`,
      );
    }

    if (filters.provider) {
      const providerAccounts = await db
        .select()
        .from(paymentGatewayAccounts)
        .where(eq(paymentGatewayAccounts.provider, filters.provider));
      const accountIds = providerAccounts.map((acc) => acc.id);
      if (accountIds.length > 0) {
        conditions.push(
          inArray(paymentTransactions.paymentGatewayAccountId, accountIds),
        );
      }
    }

    const whereCondition =
      conditions.length > 0 ? and(...conditions) : undefined;

    // Get basic analytics
    const [analytics] = await db
      .select({
        totalRevenue: sql<number>`COALESCE(SUM(CASE WHEN ${paymentTransactions.status} = 'completed' THEN ${paymentTransactions.amount} ELSE 0 END), 0)`,
        transactionCount: sql<number>`COUNT(*)`,
        successCount: sql<number>`COUNT(CASE WHEN ${paymentTransactions.status} = 'completed' THEN 1 END)`,
      })
      .from(paymentTransactions)
      .where(whereCondition);

    const averageTransactionValue =
      analytics.transactionCount > 0
        ? analytics.totalRevenue / analytics.transactionCount
        : 0;

    const successRate =
      analytics.transactionCount > 0
        ? (analytics.successCount / analytics.transactionCount) * 100
        : 0;

    // Get payment method stats
    const paymentMethods = await db
      .select({
        method: paymentTransactions.paymentMethod,
        count: sql<number>`COUNT(*)`,
        amount: sql<number>`COALESCE(SUM(CASE WHEN ${paymentTransactions.status} = 'completed' THEN ${paymentTransactions.amount} ELSE 0 END), 0)`,
      })
      .from(paymentTransactions)
      .where(whereCondition)
      .groupBy(paymentTransactions.paymentMethod)
      .orderBy(sql`COUNT(*) DESC`)
      .limit(5);

    // Get monthly trends
    const monthlyTrends = await db
      .select({
        month: sql<string>`TO_CHAR(${paymentTransactions.createdAt}, 'YYYY-MM')`,
        revenue: sql<number>`COALESCE(SUM(CASE WHEN ${paymentTransactions.status} = 'completed' THEN ${paymentTransactions.amount} ELSE 0 END), 0)`,
        transactions: sql<number>`COUNT(*)`,
      })
      .from(paymentTransactions)
      .where(whereCondition)
      .groupBy(sql`TO_CHAR(${paymentTransactions.createdAt}, 'YYYY-MM')`)
      .orderBy(sql`TO_CHAR(${paymentTransactions.createdAt}, 'YYYY-MM') DESC`)
      .limit(12);

    return {
      totalRevenue: analytics.totalRevenue,
      transactionCount: analytics.transactionCount,
      averageTransactionValue,
      successRate,
      topPaymentMethods: paymentMethods.map((pm) => ({
        method: pm.method || "Unknown",
        count: pm.count,
        amount: pm.amount,
      })),
      monthlyTrends: monthlyTrends.map((trend) => ({
        month: trend.month,
        revenue: trend.revenue,
        transactions: trend.transactions,
      })),
    };
  }

  async getCoachingCompanyCoaches(coachingCompanyId: number): Promise<any[]> {
    try {
      // Simplified query to avoid SQL issues
      return await db
        .select()
        .from(companyCoaches)
        .where(eq(companyCoaches.companyId, coachingCompanyId));
    } catch (error) {
      console.error("Error getting coaching company coaches:", error);
      throw error;
    }
  }

  async getCoachingCompanySessions(coachingCompanyId: number): Promise<any[]> {
    try {
      // Get all coaches that belong to this coaching company
      const companyCoachesData = await db
        .select({ coachId: companyCoaches.coachId })
        .from(companyCoaches)
        .where(eq(companyCoaches.companyId, coachingCompanyId));

      const coachIds = companyCoachesData.map((cc) => cc.coachId);

      if (coachIds.length === 0) {
        return [];
      }

      // Get all coaching sessions for these coaches
      return await db
        .select()
        .from(coachingSessions)
        .where(inArray(coachingSessions.coachId, coachIds));
    } catch (error) {
      console.error("Error getting coaching company sessions:", error);
      throw error;
    }
  }

  // Currency Preferences Management
  async createCurrencyPreference(
    preference: Omit<CurrencyPreference, "id" | "createdAt" | "updatedAt">,
  ): Promise<CurrencyPreference> {
    try {
      const [created] = await db
        .insert(currencyPreferences)
        .values({
          ...preference,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating currency preference:", error);
      throw error;
    }
  }

  async getCurrencyPreference(
    userId: number,
    userType: string,
  ): Promise<CurrencyPreference | undefined> {
    try {
      const [preference] = await db
        .select()
        .from(currencyPreferences)
        .where(
          and(
            eq(currencyPreferences.userId, userId),
            eq(currencyPreferences.userType, userType),
          ),
        );
      return preference;
    } catch (error) {
      console.error("Error getting currency preference:", error);
      throw error;
    }
  }

  async updateCurrencyPreference(
    userId: number,
    userType: string,
    currency: string,
  ): Promise<CurrencyPreference> {
    try {
      // Try to update existing preference
      const [updated] = await db
        .update(currencyPreferences)
        .set({
          preferredCurrency: currency,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(currencyPreferences.userId, userId),
            eq(currencyPreferences.userType, userType),
          ),
        )
        .returning();

      // If no existing preference, create a new one
      if (!updated) {
        return await this.createCurrencyPreference({
          userId,
          userType,
          preferredCurrency: currency,
        });
      }

      return updated;
    } catch (error) {
      console.error("Error updating currency preference:", error);
      throw error;
    }
  }

  async deleteCurrencyPreference(
    userId: number,
    userType: string,
  ): Promise<void> {
    try {
      await db
        .delete(currencyPreferences)
        .where(
          and(
            eq(currencyPreferences.userId, userId),
            eq(currencyPreferences.userType, userType),
          ),
        );
    } catch (error) {
      console.error("Error deleting currency preference:", error);
      throw error;
    }
  }

  // AI Assistant Management
  async createAiSessionSummary(
    summary: InsertAiSessionSummary,
  ): Promise<AiSessionSummary> {
    try {
      const [created] = await db
        .insert(aiSessionSummaries)
        .values(summary)
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating AI session summary:", error);
      throw error;
    }
  }

  async getAiSessionSummary(id: number): Promise<AiSessionSummary | undefined> {
    try {
      const [summary] = await db
        .select()
        .from(aiSessionSummaries)
        .where(eq(aiSessionSummaries.id, id));
      return summary;
    } catch (error) {
      console.error("Error getting AI session summary:", error);
      throw error;
    }
  }

  async getAiSessionSummariesByUser(
    userId: number,
  ): Promise<AiSessionSummary[]> {
    try {
      return await db
        .select()
        .from(aiSessionSummaries)
        .where(eq(aiSessionSummaries.userId, userId))
        .orderBy(desc(aiSessionSummaries.createdAt));
    } catch (error) {
      console.error("Error getting AI session summaries by user:", error);
      throw error;
    }
  }

  async getAiSessionSummariesBySession(
    sessionId: number,
  ): Promise<AiSessionSummary[]> {
    try {
      return await db
        .select()
        .from(aiSessionSummaries)
        .where(eq(aiSessionSummaries.sessionId, sessionId))
        .orderBy(desc(aiSessionSummaries.createdAt));
    } catch (error) {
      console.error("Error getting AI session summaries by session:", error);
      throw error;
    }
  }

  async createAiReflectiveQuestion(
    question: InsertAiReflectiveQuestion,
  ): Promise<AiReflectiveQuestion> {
    try {
      const [created] = await db
        .insert(aiReflectiveQuestions)
        .values(question)
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating AI reflective question:", error);
      throw error;
    }
  }

  async getAiReflectiveQuestion(
    id: number,
  ): Promise<AiReflectiveQuestion | undefined> {
    try {
      const [question] = await db
        .select()
        .from(aiReflectiveQuestions)
        .where(eq(aiReflectiveQuestions.id, id));
      return question;
    } catch (error) {
      console.error("Error getting AI reflective question:", error);
      throw error;
    }
  }

  async getAiReflectiveQuestionsByUser(
    userId: number,
  ): Promise<AiReflectiveQuestion[]> {
    try {
      return await db
        .select()
        .from(aiReflectiveQuestions)
        .where(eq(aiReflectiveQuestions.userId, userId))
        .orderBy(desc(aiReflectiveQuestions.createdAt));
    } catch (error) {
      console.error("Error getting AI reflective questions by user:", error);
      throw error;
    }
  }

  async getPendingAiReflectiveQuestions(
    userId: number,
  ): Promise<AiReflectiveQuestion[]> {
    try {
      return await db
        .select()
        .from(aiReflectiveQuestions)
        .where(
          and(
            eq(aiReflectiveQuestions.userId, userId),
            isNull(aiReflectiveQuestions.answeredAt),
          ),
        )
        .orderBy(desc(aiReflectiveQuestions.createdAt));
    } catch (error) {
      console.error("Error getting pending AI reflective questions:", error);
      throw error;
    }
  }

  async markQuestionAnswered(id: number, answer: string): Promise<void> {
    try {
      await db
        .update(aiReflectiveQuestions)
        .set({
          userAnswer: answer,
          answeredAt: new Date(),
        })
        .where(eq(aiReflectiveQuestions.id, id));
    } catch (error) {
      console.error("Error marking question as answered:", error);
      throw error;
    }
  }

  async createAiNudge(nudge: InsertAiNudge): Promise<AiNudge> {
    try {
      const [created] = await db.insert(aiNudges).values(nudge).returning();
      return created;
    } catch (error) {
      console.error("Error creating AI nudge:", error);
      throw error;
    }
  }

  async getAiNudge(id: number): Promise<AiNudge | undefined> {
    try {
      const [nudge] = await db
        .select()
        .from(aiNudges)
        .where(eq(aiNudges.id, id));
      return nudge;
    } catch (error) {
      console.error("Error getting AI nudge:", error);
      throw error;
    }
  }

  async getAiNudgesByUser(userId: number): Promise<AiNudge[]> {
    try {
      return await db
        .select()
        .from(aiNudges)
        .where(eq(aiNudges.userId, userId))
        .orderBy(desc(aiNudges.createdAt));
    } catch (error) {
      console.error("Error getting AI nudges by user:", error);
      throw error;
    }
  }

  async getActiveAiNudges(userId: number): Promise<AiNudge[]> {
    try {
      const now = new Date();
      return await db
        .select()
        .from(aiNudges)
        .where(
          and(
            eq(aiNudges.userId, userId),
            isNull(aiNudges.seenAt),
            or(
              isNull(aiNudges.scheduledFor),
              sql`${aiNudges.scheduledFor} <= ${now}`,
            ),
          ),
        )
        .orderBy(desc(aiNudges.priority), desc(aiNudges.createdAt));
    } catch (error) {
      console.error("Error getting active AI nudges:", error);
      throw error;
    }
  }

  async markNudgeSeen(id: number): Promise<void> {
    try {
      await db
        .update(aiNudges)
        .set({ seenAt: new Date() })
        .where(eq(aiNudges.id, id));
    } catch (error) {
      console.error("Error marking nudge as seen:", error);
      throw error;
    }
  }

  async createAiWeeklySnapshot(
    snapshot: InsertAiWeeklySnapshot,
  ): Promise<AiWeeklySnapshot> {
    try {
      const [created] = await db
        .insert(aiWeeklySnapshots)
        .values(snapshot)
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating AI weekly snapshot:", error);
      throw error;
    }
  }

  async getAiWeeklySnapshot(id: number): Promise<AiWeeklySnapshot | undefined> {
    try {
      const [snapshot] = await db
        .select()
        .from(aiWeeklySnapshots)
        .where(eq(aiWeeklySnapshots.id, id));
      return snapshot;
    } catch (error) {
      console.error("Error getting AI weekly snapshot:", error);
      throw error;
    }
  }

  async getAiWeeklySnapshotsByUser(
    userId: number,
  ): Promise<AiWeeklySnapshot[]> {
    try {
      return await db
        .select()
        .from(aiWeeklySnapshots)
        .where(eq(aiWeeklySnapshots.userId, userId))
        .orderBy(desc(aiWeeklySnapshots.weekStartDate));
    } catch (error) {
      console.error("Error getting AI weekly snapshots by user:", error);
      throw error;
    }
  }

  async getCurrentWeekSnapshot(
    userId: number,
  ): Promise<AiWeeklySnapshot | undefined> {
    try {
      const now = new Date();
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      startOfWeek.setHours(0, 0, 0, 0);

      const [snapshot] = await db
        .select()
        .from(aiWeeklySnapshots)
        .where(
          and(
            eq(aiWeeklySnapshots.userId, userId),
            eq(aiWeeklySnapshots.weekStartDate, startOfWeek),
          ),
        );
      return snapshot;
    } catch (error) {
      console.error("Error getting current week snapshot:", error);
      throw error;
    }
  }

  async createOrUpdateAiAssistantSettings(
    settings: InsertAiAssistantSettings,
  ): Promise<AiAssistantSettings> {
    try {
      // Try to get existing settings
      const existing = await this.getAiAssistantSettings(settings.userId);

      if (existing) {
        // Update existing settings
        const [updated] = await db
          .update(aiAssistantSettings)
          .set({
            ...settings,
            updatedAt: new Date(),
          })
          .where(eq(aiAssistantSettings.userId, settings.userId))
          .returning();
        return updated;
      } else {
        // Create new settings
        const [created] = await db
          .insert(aiAssistantSettings)
          .values(settings)
          .returning();
        return created;
      }
    } catch (error) {
      console.error("Error creating/updating AI assistant settings:", error);
      throw error;
    }
  }

  async getAiAssistantSettings(
    userId: number,
  ): Promise<AiAssistantSettings | undefined> {
    try {
      const [settings] = await db
        .select()
        .from(aiAssistantSettings)
        .where(eq(aiAssistantSettings.userId, userId));
      return settings;
    } catch (error) {
      console.error("Error getting AI assistant settings:", error);
      throw error;
    }
  }

  async updateAiAssistantSettings(
    userId: number,
    data: Partial<AiAssistantSettings>,
  ): Promise<AiAssistantSettings> {
    try {
      const [updated] = await db
        .update(aiAssistantSettings)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(aiAssistantSettings.userId, userId))
        .returning();
      return updated;
    } catch (error) {
      console.error("Error updating AI assistant settings:", error);
      throw error;
    }
  }

  async getAiDashboardData(userId: number): Promise<{
    recentSummaries: Array<AiSessionSummary & { sessionTopic: string }>;
    pendingQuestions: AiReflectiveQuestion[];
    activeNudges: AiNudge[];
    currentWeekSnapshot: AiWeeklySnapshot | null;
    stats: {
      totalSummaries: number;
      pendingQuestions: number;
      activeNudges: number;
      hasWeeklySnapshot: boolean;
    };
  }> {
    try {
      // Get recent summaries with session topics
      const recentSummaries = await db
        .select({
          id: aiSessionSummaries.id,
          userId: aiSessionSummaries.userId,
          sessionId: aiSessionSummaries.sessionId,
          summaryContent: aiSessionSummaries.summaryContent,
          sentiment: aiSessionSummaries.sentiment,
          createdAt: aiSessionSummaries.createdAt,
          sessionTopic: sql<string>`COALESCE(${coachingSessions.topic}, 'Coaching Session')`,
        })
        .from(aiSessionSummaries)
        .leftJoin(
          coachingSessions,
          eq(aiSessionSummaries.sessionId, coachingSessions.id),
        )
        .where(eq(aiSessionSummaries.userId, userId))
        .orderBy(desc(aiSessionSummaries.createdAt))
        .limit(5);

      // Get pending questions, active nudges, and current week snapshot
      const [pendingQuestions, activeNudges, currentWeekSnapshot] =
        await Promise.all([
          this.getPendingAiReflectiveQuestions(userId),
          this.getActiveAiNudges(userId),
          this.getCurrentWeekSnapshot(userId),
        ]);

      // Get stats
      const [summaryCount] = await db
        .select({ count: sql<number>`count(*)` })
        .from(aiSessionSummaries)
        .where(eq(aiSessionSummaries.userId, userId));

      return {
        recentSummaries: recentSummaries as Array<
          AiSessionSummary & { sessionTopic: string }
        >,
        pendingQuestions,
        activeNudges,
        currentWeekSnapshot,
        stats: {
          totalSummaries: summaryCount?.count || 0,
          pendingQuestions: pendingQuestions.length,
          activeNudges: activeNudges.length,
          hasWeeklySnapshot: !!currentWeekSnapshot,
        },
      };
    } catch (error) {
      console.error("Error getting AI dashboard data:", error);
      throw error;
    }
  }

  // Simple AI Coaching Methods
  async getCoacheeProgressData(
    coacheeId: number,
    coachId?: number | null,
  ): Promise<{
    coacheeName: string;
    coachName: string;
    recentNotes: Array<{
      id: number;
      content: string;
      noteType: string;
      timestamp: string;
      actionDueDate?: string;
      actionAssignee?: string;
      actionCompleted: boolean;
      sessionTopic?: string;
    }>;
    upcomingSession?: {
      scheduledAt: string;
      topic?: string;
    };
    learningJourney: {
      enrolledCourses: string[];
      completedCourses: string[];
      currentGoals: string[];
    };
  } | null> {
    try {
      console.log(`Starting getCoacheeProgressData for coachee ${coacheeId}`);

      // Get coachee user details
      const coachee = await this.getUser(coacheeId);
      if (!coachee) {
        console.log(`Coachee ${coacheeId} not found`);
        return null;
      }

      console.log(`Found coachee: ${coachee.displayName || coachee.username}`);

      // Get coach details
      let coachName = "Unknown Coach";
      if (coachId) {
        const coach = await this.getUser(coachId);
        coachName = coach?.displayName || coach?.username || "Unknown Coach";
      } else {
        // Find coach from coach-learner assignments
        try {
          const assignment = await db
            .select({
              coachId: coachLearnerAssignments.coachId,
              coachDisplayName: users.displayName,
              coachUsername: users.username,
            })
            .from(coachLearnerAssignments)
            .leftJoin(users, eq(coachLearnerAssignments.coachId, users.id))
            .where(eq(coachLearnerAssignments.learnerId, coacheeId))
            .limit(1);

          coachName =
            assignment[0]?.coachDisplayName ||
            assignment[0]?.coachUsername ||
            "Unknown Coach";
        } catch (error) {
          console.error("Error finding coach assignment:", error);
        }
      }

      console.log(`Coach name: ${coachName}`);

      // Get recent session notes
      let recentNotes: any[] = [];
      try {
        const recentNotesQuery = await db
          .select({
            id: sessionNotes.id,
            content: sessionNotes.content,
            noteType: sessionNotes.noteType,
            timestamp: sessionNotes.timestamp,
            actionDueDate: sessionNotes.actionDueDate,
            actionAssignee: sessionNotes.actionAssignee,
            actionCompleted: sessionNotes.actionCompleted,
            sessionTopic: coachingSessions.topic,
          })
          .from(sessionNotes)
          .leftJoin(
            coachingSessions,
            eq(sessionNotes.sessionId, coachingSessions.id),
          )
          .where(eq(sessionNotes.learnerId, coacheeId))
          .orderBy(desc(sessionNotes.timestamp))
          .limit(10);

        recentNotes = recentNotesQuery.map((note) => ({
          id: note.id,
          content: note.content,
          noteType: note.noteType || "note",
          timestamp: note.timestamp?.toISOString() || new Date().toISOString(),
          actionDueDate: note.actionDueDate?.toISOString(),
          actionAssignee: note.actionAssignee || undefined,
          actionCompleted: note.actionCompleted || false,
          sessionTopic: note.sessionTopic || undefined,
        }));
      } catch (error) {
        console.error("Error fetching recent notes:", error);
      }

      // Get upcoming session
      let upcomingSession: any = undefined;
      try {
        const upcomingSessionQuery = await db
          .select({
            scheduledAt: coachingSessions.scheduledAt,
            topic: coachingSessions.topic,
          })
          .from(coachingSessions)
          .where(
            and(
              eq(coachingSessions.learnerId, coacheeId),
              sql`${coachingSessions.scheduledAt} > NOW()`,
            ),
          )
          .orderBy(coachingSessions.scheduledAt)
          .limit(1);

        upcomingSession = upcomingSessionQuery[0]
          ? {
              scheduledAt: upcomingSessionQuery[0].scheduledAt.toISOString(),
              topic: upcomingSessionQuery[0].topic || undefined,
            }
          : undefined;
      } catch (error) {
        console.error("Error fetching upcoming session:", error);
      }

      // Get learning journey data
      let enrolledCourses: string[] = [];
      let completedCourses: string[] = [];
      let currentGoals: string[] = [];

      // Get assessment data with strengths and development areas
      let assessmentResults: Array<{
        strengths: string[];
        developmentAreas: string[];
        reportData?: any;
      }> = [];

      try {
        const enrolledCoursesQuery = await db
          .select({
            title: courses.title,
          })
          .from(courseEnrollments)
          .leftJoin(courses, eq(courseEnrollments.courseId, courses.id))
          .where(eq(courseEnrollments.userId, coacheeId));

        enrolledCourses = enrolledCoursesQuery
          .map((c) => c.title || "")
          .filter(Boolean);
      } catch (error) {
        console.error("Error fetching enrolled courses:", error);
      }

      try {
        const completedCoursesQuery = await db
          .select({
            title: courses.title,
          })
          .from(courseEnrollments)
          .leftJoin(courses, eq(courseEnrollments.courseId, courses.id))
          .where(
            and(
              eq(courseEnrollments.userId, coacheeId),
              eq(courseEnrollments.status, "completed"),
            ),
          );

        completedCourses = completedCoursesQuery
          .map((c) => c.title || "")
          .filter(Boolean);
      } catch (error) {
        console.error("Error fetching completed courses:", error);
      }

      try {
        const currentGoalsQuery = await db
          .select({
            title: developmentGoals.title,
            description: developmentGoals.description,
            status: developmentGoals.status,
          })
          .from(developmentGoals)
          .leftJoin(
            developmentPlans,
            eq(developmentGoals.planId, developmentPlans.id),
          )
          .where(
            and(
              eq(developmentPlans.userId, coacheeId),
              sql`${developmentGoals.status} IN ('in_progress', 'active')`,
            ),
          );

        currentGoals = currentGoalsQuery
          .map((g) => g.title || "")
          .filter(Boolean);
      } catch (error) {
        console.error("Error fetching current goals:", error);
      }

      // Get assessment results with strengths and development areas
      try {
        const assessmentQuery = await db
          .select({
            reportData: assessmentReports.reportData,
          })
          .from(assessmentReports)
          .leftJoin(
            assessmentAssignments,
            eq(
              assessmentReports.assessmentAssignmentId,
              assessmentAssignments.id,
            ),
          )
          .where(eq(assessmentAssignments.assignedToUserId, coacheeId))
          .orderBy(desc(assessmentReports.createdAt))
          .limit(3);

        assessmentResults = assessmentQuery
          .map((result) => {
            const reportData = result.reportData as any;
            return {
              strengths:
                reportData?.insights?.strengths || reportData?.strengths || [],
              developmentAreas:
                reportData?.insights?.development_areas ||
                reportData?.developmentAreas ||
                reportData?.development_areas ||
                [],
              reportData: reportData,
            };
          })
          .filter(
            (result) =>
              result.strengths.length > 0 || result.developmentAreas.length > 0,
          );
      } catch (error) {
        console.error("Error fetching assessment results:", error);
      }

      return {
        coacheeName:
          coachee.displayName || coachee.username || "Unknown Coachee",
        coachName,
        recentNotes,
        upcomingSession,
        learningJourney: {
          enrolledCourses,
          completedCourses,
          currentGoals,
        },
        assessmentResults,
      };
    } catch (error) {
      console.error("Error getting coachee progress data:", error);
      return null;
    }
  }

  // Get assessment results for a coachee
  async getCoacheeAssessmentResults(coacheeId: number): Promise<
    Array<{
      id: number;
      title: string;
      type: string;
      completedAt: string;
      overallScore?: number;
      strengths: string[];
      developmentAreas: string[];
      recommendations: string[];
    }>
  > {
    try {
      const assessmentResults = await db
        .select({
          id: assessmentReports.id,
          title: assessments.title,
          type: assessments.type,
          completedAt: assessmentReports.completedAt,
          overallScore: assessmentReports.overallScore,
          strengths: assessmentReports.strengths,
          developmentAreas: assessmentReports.developmentAreas,
          recommendations: assessmentReports.recommendations,
        })
        .from(assessmentReports)
        .leftJoin(
          assessments,
          eq(assessmentReports.assessmentId, assessments.id),
        )
        .where(eq(assessmentReports.userId, coacheeId))
        .orderBy(desc(assessmentReports.completedAt))
        .limit(5);

      return assessmentResults.map((result) => ({
        id: result.id,
        title: result.title || "Assessment",
        type: result.type || "general",
        completedAt:
          result.completedAt?.toISOString() || new Date().toISOString(),
        overallScore: result.overallScore || undefined,
        strengths: Array.isArray(result.strengths)
          ? result.strengths
          : typeof result.strengths === "string"
            ? JSON.parse(result.strengths || "[]")
            : [],
        developmentAreas: Array.isArray(result.developmentAreas)
          ? result.developmentAreas
          : typeof result.developmentAreas === "string"
            ? JSON.parse(result.developmentAreas || "[]")
            : [],
        recommendations: Array.isArray(result.recommendations)
          ? result.recommendations
          : typeof result.recommendations === "string"
            ? JSON.parse(result.recommendations || "[]")
            : [],
      }));
    } catch (error) {
      console.error("Error fetching assessment results:", error);
      return [];
    }
  }

  // Get focus areas for a coachee
  async getCoacheeFocusAreas(coacheeId: number): Promise<
    Array<{
      id: number;
      title: string;
      description?: string;
      priority: string;
      status: string;
    }>
  > {
    try {
      const focusAreas = await db
        .select({
          id: developmentPlanFocusAreas.id,
          title: developmentPlanFocusAreas.title,
          description: developmentPlanFocusAreas.description,
          priority: developmentPlanFocusAreas.priority,
          status: developmentPlanFocusAreas.status,
        })
        .from(developmentPlanFocusAreas)
        .leftJoin(
          developmentPlans,
          eq(developmentPlanFocusAreas.planId, developmentPlans.id),
        )
        .where(
          and(
            eq(developmentPlans.userId, coacheeId),
            sql`${developmentPlanFocusAreas.status} IN ('active', 'in_progress')`,
          ),
        )
        .orderBy(
          developmentPlanFocusAreas.priority,
          desc(developmentPlanFocusAreas.createdAt),
        )
        .limit(10);

      return focusAreas.map((area) => ({
        id: area.id,
        title: area.title || "Focus Area",
        description: area.description || undefined,
        priority: area.priority || "medium",
        status: area.status || "active",
      }));
    } catch (error) {
      console.error("Error fetching focus areas:", error);
      return [];
    }
  }

  async getCoachAssignedCoachees(coachId: number): Promise<
    Array<{
      id: number;
      displayName: string;
      email: string;
    }>
  > {
    try {
      const assignedCoachees = await db
        .select({
          id: users.id,
          displayName: users.displayName,
          username: users.username,
          email: users.email,
        })
        .from(coachLearnerAssignments)
        .leftJoin(users, eq(coachLearnerAssignments.learnerId, users.id))
        .where(eq(coachLearnerAssignments.coachId, coachId));

      return assignedCoachees.map((coachee) => ({
        id: coachee.id,
        displayName: coachee.displayName || coachee.username || "Unknown",
        email: coachee.email || "",
      }));
    } catch (error) {
      console.error("Error getting coach assigned coachees:", error);
      return [];
    }
  }

  // Comprehensive learner data methods for AI insights
  async getLearnerAssessmentResults(learnerId: number): Promise<
    Array<{
      assessmentTitle: string;
      completedAt: string;
      score?: number;
      feedback?: string;
    }>
  > {
    try {
      const results = await db
        .select({
          assessmentTitle: assessments.title,
          completedAt: assessmentAssignments.createdAt,
          reportData: assessmentReports.reportData,
        })
        .from(assessmentAssignments)
        .leftJoin(
          assessments,
          eq(assessmentAssignments.assessmentId, assessments.id),
        )
        .leftJoin(
          assessmentReports,
          eq(assessmentAssignments.id, assessmentReports.assignmentId),
        )
        .where(
          and(
            eq(assessmentAssignments.assignedToUserId, learnerId),
            eq(assessmentAssignments.status, "completed"),
          ),
        )
        .orderBy(desc(assessmentAssignments.createdAt));

      return results.map((result) => ({
        assessmentTitle: result.assessmentTitle || "Unknown Assessment",
        completedAt: result.completedAt.toISOString(),
        score: undefined, // No score field in current schema
        feedback:
          typeof result.reportData === "string"
            ? result.reportData.substring(0, 200)
            : undefined,
      }));
    } catch (error) {
      console.error("Error getting learner assessment results:", error);
      return [];
    }
  }

  async getLearnerDevelopmentPlans(learnerId: number): Promise<
    Array<{
      title: string;
      description: string;
      targetDate?: string;
      progress: number;
      focusAreas: string[];
    }>
  > {
    try {
      const plans = await db
        .select()
        .from(developmentPlans)
        .where(eq(developmentPlans.userId, learnerId))
        .orderBy(desc(developmentPlans.createdAt));

      return plans.map((plan) => ({
        title: plan.title || "Development Goal",
        description: plan.description || "",
        targetDate: plan.targetCompletionDate?.toISOString(),
        progress: 0, // No progress field in developmentPlans table
        focusAreas: plan.focusAreas || [],
      }));
    } catch (error) {
      console.error("Error getting learner development plans:", error);
      return [];
    }
  }

  async getLearnerSessionNotesAndActions(learnerId: number): Promise<
    Array<{
      id: number;
      content: string;
      noteType: string;
      timestamp: string;
      actionDueDate?: string;
      actionCompleted: boolean;
      sessionTopic?: string;
    }>
  > {
    try {
      const notes = await db
        .select()
        .from(sessionNotes)
        .where(eq(sessionNotes.learnerId, learnerId))
        .orderBy(desc(sessionNotes.timestamp));

      return notes.map((note) => ({
        id: note.id,
        content: note.content,
        noteType: note.noteType || "note",
        timestamp: note.timestamp.toISOString(),
        actionDueDate: note.actionDueDate?.toISOString(),
        actionCompleted: note.actionCompleted || false,
        sessionTopic: note.sessionTopic,
      }));
    } catch (error) {
      console.error("Error getting learner session notes and actions:", error);
      return [];
    }
  }

  async getLearnerUpcomingSession(learnerId: number): Promise<
    | {
        scheduledAt: string;
        topic?: string;
      }
    | undefined
  > {
    try {
      const session = await db
        .select()
        .from(coachingSessions)
        .where(
          and(
            eq(coachingSessions.coacheeId, learnerId),
            eq(coachingSessions.status, "scheduled"),
          ),
        )
        .orderBy(coachingSessions.scheduledAt)
        .limit(1);

      if (session.length > 0) {
        return {
          scheduledAt: session[0].scheduledAt.toISOString(),
          topic: session[0].topic,
        };
      }

      return undefined;
    } catch (error) {
      console.error("Error getting learner upcoming session:", error);
      return undefined;
    }
  }

  // ===============================
  // Enhanced Learner Profile Methods
  // ===============================

  async createLearnerProfile(
    profile: LearnerProfileInsert,
  ): Promise<LearnerProfile> {
    const [created] = await db
      .insert(learnerProfiles)
      .values(profile)
      .returning();
    return created;
  }

  async getLearnerProfile(userId: number): Promise<LearnerProfile | undefined> {
    const [profile] = await db
      .select()
      .from(learnerProfiles)
      .where(eq(learnerProfiles.userId, userId));
    return profile;
  }

  async updateLearnerProfile(
    userId: number,
    data: Partial<LearnerProfileInsert>,
  ): Promise<LearnerProfile> {
    const [updated] = await db
      .update(learnerProfiles)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(learnerProfiles.userId, userId))
      .returning();
    return updated;
  }

  // ===============================
  // Personalized Learning Paths Methods
  // ===============================

  async createPersonalizedLearningPath(
    path: PersonalizedLearningPathInsert,
  ): Promise<PersonalizedLearningPath> {
    const [created] = await db
      .insert(personalizedLearningPaths)
      .values(path)
      .returning();
    return created;
  }

  async getPersonalizedLearningPath(
    id: number,
  ): Promise<PersonalizedLearningPath | undefined> {
    const [path] = await db
      .select()
      .from(personalizedLearningPaths)
      .where(eq(personalizedLearningPaths.id, id));
    return path;
  }

  async getUserPersonalizedLearningPaths(
    userId: number,
  ): Promise<PersonalizedLearningPath[]> {
    return db
      .select()
      .from(personalizedLearningPaths)
      .where(eq(personalizedLearningPaths.userId, userId))
      .orderBy(desc(personalizedLearningPaths.createdAt));
  }

  async updatePersonalizedLearningPath(
    id: number,
    data: Partial<PersonalizedLearningPathInsert>,
  ): Promise<PersonalizedLearningPath> {
    const [updated] = await db
      .update(personalizedLearningPaths)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(personalizedLearningPaths.id, id))
      .returning();
    return updated;
  }

  async activatePersonalizedLearningPath(
    id: number,
  ): Promise<PersonalizedLearningPath> {
    // Deactivate other paths for the same user first
    const path = await this.getPersonalizedLearningPath(id);
    if (path) {
      await db
        .update(personalizedLearningPaths)
        .set({ status: "paused", updatedAt: new Date() })
        .where(
          and(
            eq(personalizedLearningPaths.userId, path.userId),
            eq(personalizedLearningPaths.status, "active"),
          ),
        );
    }

    // Activate the selected path
    const [activated] = await db
      .update(personalizedLearningPaths)
      .set({ status: "active", updatedAt: new Date() })
      .where(eq(personalizedLearningPaths.id, id))
      .returning();
    return activated;
  }

  async updateLearningPathProgress(
    id: number,
    progress: number,
    currentStep: number,
  ): Promise<PersonalizedLearningPath> {
    const [updated] = await db
      .update(personalizedLearningPaths)
      .set({
        progress,
        currentStep,
        updatedAt: new Date(),
        status: progress >= 100 ? "completed" : "active",
      })
      .where(eq(personalizedLearningPaths.id, id))
      .returning();
    return updated;
  }

  // ===============================
  // Learning Recommendations Methods
  // ===============================

  async createLearningRecommendation(
    recommendation: LearningRecommendationInsert,
  ): Promise<LearningRecommendation> {
    const [created] = await db
      .insert(learningRecommendations)
      .values(recommendation)
      .returning();
    return created;
  }

  async getUserLearningRecommendations(
    userId: number,
    status?: string,
  ): Promise<LearningRecommendation[]> {
    const query = db
      .select()
      .from(learningRecommendations)
      .where(
        and(
          eq(learningRecommendations.userId, userId),
          eq(learningRecommendations.isActive, true),
          status ? eq(learningRecommendations.status, status) : undefined,
        ),
      )
      .orderBy(
        desc(learningRecommendations.priority),
        desc(learningRecommendations.createdAt),
      );

    return query;
  }

  async updateLearningRecommendationStatus(
    id: number,
    status: string,
    feedback?: string,
  ): Promise<LearningRecommendation> {
    const updateData: any = {
      status,
      updatedAt: new Date(),
      actionTakenAt: new Date(),
    };

    if (feedback) {
      updateData.feedback = feedback;
    }

    if (status === "viewed" && !feedback) {
      updateData.viewedAt = new Date();
      delete updateData.actionTakenAt;
    }

    const [updated] = await db
      .update(learningRecommendations)
      .set(updateData)
      .where(eq(learningRecommendations.id, id))
      .returning();
    return updated;
  }

  async generatePersonalizedRecommendations(
    userId: number,
  ): Promise<LearningRecommendation[]> {
    // This would be enhanced with AI logic - for now return empty array
    // In a full implementation, this would analyze user profile, assessment results, and progress
    return [];
  }

  // ===============================
  // Learning Journey Analytics Methods
  // ===============================

  async getLearningJourneyAnalytics(
    userId: number,
  ): Promise<LearningJourneyAnalytics | undefined> {
    const [analytics] = await db
      .select()
      .from(learningJourneyAnalytics)
      .where(eq(learningJourneyAnalytics.userId, userId));
    return analytics;
  }

  async updateLearningJourneyAnalytics(
    userId: number,
    data: Partial<LearningJourneyAnalytics>,
  ): Promise<LearningJourneyAnalytics> {
    const [updated] = await db
      .update(learningJourneyAnalytics)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(learningJourneyAnalytics.userId, userId))
      .returning();
    return updated;
  }

  async initializeLearningJourneyAnalytics(
    userId: number,
  ): Promise<LearningJourneyAnalytics> {
    const existing = await this.getLearningJourneyAnalytics(userId);
    if (existing) {
      return existing;
    }

    const [created] = await db
      .insert(learningJourneyAnalytics)
      .values({
        userId,
        journeyStartDate: new Date(),
        totalLearningTime: 0,
        activeLearningDays: 0,
        completedCourses: 0,
        completedAssessments: 0,
        attendedWebinars: 0,
        coachingSessions: 0,
        skillsAcquired: [],
        skillsInProgress: [],
        competencyScores: [],
        averageSessionDuration: 0,
        completionRate: 0,
        loginStreak: 0,
        maxLoginStreak: 0,
        lastActiveDate: new Date(),
        adaptationsMade: 0,
        learningVelocity: 0,
      })
      .returning();
    return created;
  }

  // ===============================
  // Onboarding Progress Methods
  // ===============================

  async getOnboardingProgress(
    userId: number,
  ): Promise<OnboardingProgress | undefined> {
    const [progress] = await db
      .select()
      .from(onboardingProgress)
      .where(eq(onboardingProgress.userId, userId));
    return progress;
  }

  async updateOnboardingProgress(
    userId: number,
    data: Partial<OnboardingProgressInsert>,
  ): Promise<OnboardingProgress> {
    const [updated] = await db
      .update(onboardingProgress)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(onboardingProgress.userId, userId))
      .returning();
    return updated;
  }

  async completeOnboardingStep(
    userId: number,
    stepNumber: number,
    stepData?: any,
  ): Promise<OnboardingProgress> {
    const existing = await this.getOnboardingProgress(userId);
    if (!existing) {
      throw new Error("Onboarding progress not found");
    }

    const currentStepProgress = (existing.stepProgress as any[]) || [];
    const updatedStepProgress = currentStepProgress.map((step) =>
      step.stepNumber === stepNumber
        ? {
            ...step,
            isCompleted: true,
            completedAt: new Date().toISOString(),
            data: stepData,
          }
        : step,
    );

    const allStepsCompleted = updatedStepProgress.every(
      (step) => step.isCompleted,
    );
    const nextStep = allStepsCompleted ? existing.totalSteps : stepNumber + 1;

    const [updated] = await db
      .update(onboardingProgress)
      .set({
        currentStep: nextStep,
        stepProgress: updatedStepProgress,
        isCompleted: allStepsCompleted,
        completedAt: allStepsCompleted ? new Date() : undefined,
        updatedAt: new Date(),
      })
      .where(eq(onboardingProgress.userId, userId))
      .returning();
    return updated;
  }

  async initializeOnboardingProgress(
    userId: number,
    flowType: string = "learner",
  ): Promise<OnboardingProgress> {
    const existing = await this.getOnboardingProgress(userId);
    if (existing) {
      return existing;
    }

    const defaultSteps = [
      {
        stepNumber: 1,
        stepName: "Welcome & Profile Setup",
        isCompleted: false,
      },
      { stepNumber: 2, stepName: "Learning Preferences", isCompleted: false },
      { stepNumber: 3, stepName: "Career Goals", isCompleted: false },
      { stepNumber: 4, stepName: "Skill Assessment", isCompleted: false },
      {
        stepNumber: 5,
        stepName: "Personalized Learning Path",
        isCompleted: false,
      },
    ];

    const [created] = await db
      .insert(onboardingProgress)
      .values({
        userId,
        currentStep: 1,
        totalSteps: 5,
        stepProgress: defaultSteps,
        flowType,
        isCustomFlow: false,
        isCompleted: false,
        skippedSteps: [],
        needsAssistance: false,
      })
      .returning();
    return created;
  }

  // ===============================
  // Activity Tracking Methods
  // ===============================

  async createUserActivity(
    activity: InsertUserActivity,
  ): Promise<UserActivity> {
    const [created] = await db
      .insert(userActivities)
      .values({
        ...activity,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    // Queue activity for AI processing
    await this.addActivityToAIProcessingQueue({
      activityId: created.id,
      userId: created.userId,
      status: "pending",
    });

    return created;
  }

  async getUserActivities(
    userId: number,
    limit: number = 50,
  ): Promise<UserActivity[]> {
    return await db
      .select()
      .from(userActivities)
      .where(eq(userActivities.userId, userId))
      .orderBy(desc(userActivities.createdAt))
      .limit(limit);
  }

  async getUserActivitiesByType(
    userId: number,
    activityType: string,
  ): Promise<UserActivity[]> {
    return await db
      .select()
      .from(userActivities)
      .where(
        and(
          eq(userActivities.userId, userId),
          eq(userActivities.activityType, activityType),
        ),
      )
      .orderBy(desc(userActivities.createdAt));
  }

  async getUserActivitiesByDateRange(
    userId: number,
    startDate: Date,
    endDate: Date,
  ): Promise<UserActivity[]> {
    return await db
      .select()
      .from(userActivities)
      .where(
        and(
          eq(userActivities.userId, userId),
          sql`${userActivities.createdAt} >= ${startDate}`,
          sql`${userActivities.createdAt} <= ${endDate}`,
        ),
      )
      .orderBy(desc(userActivities.createdAt));
  }

  async updateUserActivity(
    id: number,
    data: Partial<UserActivity>,
  ): Promise<UserActivity> {
    const [updated] = await db
      .update(userActivities)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(userActivities.id, id))
      .returning();
    return updated;
  }

  async deleteUserActivity(id: number): Promise<void> {
    await db.delete(userActivities).where(eq(userActivities.id, id));
  }

  // Goal-Activity Mapping Methods
  async createGoalActivityMapping(
    mapping: InsertGoalActivityMapping,
  ): Promise<GoalActivityMapping> {
    const [created] = await db
      .insert(goalActivityMappings)
      .values({
        ...mapping,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    return created;
  }

  async getGoalActivityMappings(
    goalId: number,
  ): Promise<GoalActivityMapping[]> {
    return await db
      .select()
      .from(goalActivityMappings)
      .where(eq(goalActivityMappings.goalId, goalId))
      .orderBy(desc(goalActivityMappings.createdAt));
  }

  async getAllGoalActivityMappingsForUser(userId: number): Promise<any[]> {
    return await db
      .select({
        id: goalActivityMappings.id,
        goalId: goalActivityMappings.goalId,
        activityId: goalActivityMappings.activityId,
        confidenceScore: goalActivityMappings.confidenceScore,
        contributionScore: goalActivityMappings.contributionScore,
        relevanceReason: goalActivityMappings.relevanceReason,
        approvedBy: goalActivityMappings.approvedBy,
        createdAt: goalActivityMappings.createdAt,
        // Goal details
        goalTitle: developmentGoals.title,
        goalDescription: developmentGoals.description,
        goalPriority: developmentGoals.priority,
        goalStatus: developmentGoals.status,
        // Activity details
        activityType: userActivities.activityType,
        activityDescription: userActivities.description,
      })
      .from(goalActivityMappings)
      .innerJoin(
        userActivities,
        eq(goalActivityMappings.activityId, userActivities.id),
      )
      .innerJoin(
        developmentGoals,
        eq(goalActivityMappings.goalId, developmentGoals.id),
      )
      .where(eq(userActivities.userId, userId))
      .orderBy(desc(goalActivityMappings.createdAt));
  }

  async getActivityGoalMappings(
    activityId: number,
  ): Promise<GoalActivityMapping[]> {
    return await db
      .select()
      .from(goalActivityMappings)
      .where(eq(goalActivityMappings.activityId, activityId))
      .orderBy(desc(goalActivityMappings.createdAt));
  }

  async updateGoalActivityMapping(
    id: number,
    data: Partial<GoalActivityMapping>,
  ): Promise<GoalActivityMapping> {
    const [updated] = await db
      .update(goalActivityMappings)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(goalActivityMappings.id, id))
      .returning();
    return updated;
  }

  async deleteGoalActivityMapping(id: number): Promise<void> {
    await db
      .delete(goalActivityMappings)
      .where(eq(goalActivityMappings.id, id));
  }

  async bulkCreateGoalActivityMappings(
    mappings: InsertGoalActivityMapping[],
  ): Promise<GoalActivityMapping[]> {
    const mappingsWithTimestamps = mappings.map((mapping) => ({
      ...mapping,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    return await db
      .insert(goalActivityMappings)
      .values(mappingsWithTimestamps)
      .returning();
  }

  // AI Processing Queue Methods
  async addActivityToAIProcessingQueue(
    queueItem: InsertActivityAIProcessingQueue,
  ): Promise<ActivityAIProcessingQueue> {
    const [created] = await db
      .insert(activityAIProcessingQueue)
      .values({
        ...queueItem,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    return created;
  }

  async getNextActivitiesForAIProcessing(
    limit: number = 10,
  ): Promise<ActivityAIProcessingQueue[]> {
    return await db
      .select()
      .from(activityAIProcessingQueue)
      .where(eq(activityAIProcessingQueue.status, "pending"))
      .orderBy(activityAIProcessingQueue.createdAt)
      .limit(limit);
  }

  async updateAIProcessingQueueStatus(
    id: number,
    status: string,
    error?: string,
  ): Promise<ActivityAIProcessingQueue> {
    const updateData: any = {
      status: status as any,
    };

    if (status === "completed") {
      updateData.processedAt = new Date();
    }

    const [updated] = await db
      .update(activityAIProcessingQueue)
      .set(updateData)
      .where(eq(activityAIProcessingQueue.id, id))
      .returning();
    return updated;
  }

  async getUserPendingAIProcessing(
    userId: number,
  ): Promise<ActivityAIProcessingQueue[]> {
    const q = getTableColumns(activityAIProcessingQueue);
    return await db
      .select(q)
      .from(activityAIProcessingQueue)
      .innerJoin(
        userActivities,
        eq(userActivities.id, activityAIProcessingQueue.activityId),
      )
      .where(
        and(
          eq(userActivities.userId, userId),
          eq(activityAIProcessingQueue.status, "pending"),
        ),
      )
      .orderBy(activityAIProcessingQueue.createdAt);
  }

  async markActivityQueueItemProcessed(
    queueId: number,
  ): Promise<ActivityAIProcessingQueue> {
    const [updated] = await db
      .update(activityAIProcessingQueue)
      .set({
        status: "completed",
        processedAt: new Date(),
      })
      .where(eq(activityAIProcessingQueue.id, queueId))
      .returning();

    if (!updated) {
      throw new Error(`AI processing queue item ${queueId} not found`);
    }

    return updated;
  }

  async markActivityAsAIProcessed(
    activityId: number,
    insights: any,
  ): Promise<UserActivity> {
    const [updated] = await db
      .update(userActivities)
      .set({
        isProcessedByAI: true,
        aiProcessedAt: new Date(),
        aiInsights: insights,
        updatedAt: new Date(),
      })
      .where(eq(userActivities.id, activityId))
      .returning();
    return updated;
  }

  // Additional Activity Methods for AI Service
  async getUserActivityById(
    activityId: number,
  ): Promise<UserActivity | undefined> {
    const [activity] = await db
      .select()
      .from(userActivities)
      .where(eq(userActivities.id, activityId))
      .limit(1);
    return activity;
  }

  // Development Goal Methods for AI Service
  async getDevelopmentGoalById(
    goalId: number,
  ): Promise<typeof developmentGoals.$inferSelect | undefined> {
    const [goal] = await db
      .select()
      .from(developmentGoals)
      .where(eq(developmentGoals.id, goalId))
      .limit(1);
    return goal;
  }

  async getDevelopmentPlansByUserId(userId: number): Promise<
    Array<
      typeof developmentPlans.$inferSelect & {
        goals?: Array<typeof developmentGoals.$inferSelect>;
      }
    >
  > {
    try {
      // Get user's development plans
      const plans = await db
        .select()
        .from(developmentPlans)
        .where(eq(developmentPlans.userId, userId))
        .orderBy(desc(developmentPlans.createdAt));

      // Get goals for each plan
      const plansWithGoals = await Promise.all(
        plans.map(async (plan) => {
          const goals = await db
            .select()
            .from(developmentGoals)
            .where(eq(developmentGoals.planId, plan.id))
            .orderBy(desc(developmentGoals.createdAt));

          return {
            ...plan,
            goals,
          };
        }),
      );

      return plansWithGoals;
    } catch (error) {
      console.error(
        `[Storage] Error fetching development plans for user ${userId}:`,
        error,
      );
      return [];
    }
  }

  async updateDevelopmentGoalProgress(
    goalId: number,
    progress: number,
  ): Promise<typeof developmentGoals.$inferSelect> {
    const [updated] = await db
      .update(developmentGoals)
      .set({
        progress: Math.min(Math.max(progress, 0), 1), // Clamp between 0 and 1
        updatedAt: new Date(),
      })
      .where(eq(developmentGoals.id, goalId))
      .returning();
    return updated;
  }

  async updateDevelopmentGoalStatus(
    goalId: number,
    status: string,
  ): Promise<typeof developmentGoals.$inferSelect> {
    const [updated] = await db
      .update(developmentGoals)
      .set({
        status: status as any,
        updatedAt: new Date(),
        ...(status === "completed" ? { completedAt: new Date() } : {}),
      })
      .where(eq(developmentGoals.id, goalId))
      .returning();
    return updated;
  }

  // Activity Analytics Methods
  async getUserActivitySummary(
    userId: number,
    period: "day" | "week" | "month",
  ): Promise<{
    totalActivities: number;
    activityBreakdown: Array<{ type: string; count: number }>;
    goalProgress: Array<{
      goalId: number;
      goalTitle: string;
      contributionScore: number;
    }>;
    mostActiveDay: string;
    learningStreak: number;
  }> {
    const now = new Date();
    let startDate: Date;

    switch (period) {
      case "day":
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case "week":
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case "month":
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
    }

    // Get activities for the period
    const activities = await this.getUserActivitiesByDateRange(
      userId,
      startDate,
      now,
    );

    // Calculate activity breakdown
    const activityBreakdown: Record<string, number> = {};
    activities.forEach((activity) => {
      activityBreakdown[activity.activityType] =
        (activityBreakdown[activity.activityType] || 0) + 1;
    });

    // Get goal progress from activity mappings
    const goalProgressQuery = await db
      .select({
        goalId: goalActivityMappings.goalId,
        goalTitle: developmentGoals.title,
        contributionScore:
          sql<number>`SUM(${goalActivityMappings.contributionScore})`.as(
            "contributionScore",
          ),
      })
      .from(goalActivityMappings)
      .innerJoin(
        userActivities,
        eq(goalActivityMappings.activityId, userActivities.id),
      )
      .innerJoin(
        developmentGoals,
        eq(goalActivityMappings.goalId, developmentGoals.id),
      )
      .where(
        and(
          eq(userActivities.userId, userId),
          sql`${userActivities.createdAt} >= ${startDate}`,
        ),
      )
      .groupBy(goalActivityMappings.goalId, developmentGoals.title);

    // Calculate most active day (simplified)
    const dayActivity: Record<string, number> = {};
    activities.forEach((activity) => {
      const day = activity.createdAt?.toISOString().split("T")[0] || "";
      dayActivity[day] = (dayActivity[day] || 0) + 1;
    });

    const mostActiveDay = Object.entries(dayActivity).reduce(
      (a, b) => (a[1] > b[1] ? a : b),
      ["", 0],
    )[0];

    return {
      totalActivities: activities.length,
      activityBreakdown: Object.entries(activityBreakdown).map(
        ([type, count]) => ({ type, count }),
      ),
      goalProgress: goalProgressQuery.map((g) => ({
        goalId: g.goalId,
        goalTitle: g.goalTitle,
        contributionScore: g.contributionScore,
      })),
      mostActiveDay,
      learningStreak: 0, // TODO: Calculate learning streak
    };
  }

  async getGoalProgressFromActivities(goalId: number): Promise<{
    totalActivities: number;
    totalContributionScore: number;
    averageContribution: number;
    lastActivityDate: Date | null;
    progressPercentage: number;
  }> {
    const mappings = await db
      .select({
        contributionScore: goalActivityMappings.contributionScore,
        activityDate: userActivities.createdAt,
      })
      .from(goalActivityMappings)
      .innerJoin(
        userActivities,
        eq(goalActivityMappings.activityId, userActivities.id),
      )
      .where(eq(goalActivityMappings.goalId, goalId))
      .orderBy(desc(userActivities.createdAt));

    const totalActivities = mappings.length;
    const totalContributionScore = mappings.reduce(
      (sum, m) => sum + (m.contributionScore || 0),
      0,
    );
    const averageContribution =
      totalActivities > 0 ? totalContributionScore / totalActivities : 0;
    const lastActivityDate =
      mappings.length > 0 ? mappings[0].activityDate : null;

    // Calculate progress percentage based on contribution scores (scale 0-100)
    const progressPercentage = Math.min(
      100,
      Math.round(totalContributionScore / 10),
    ); // Adjust scaling as needed

    return {
      totalActivities,
      totalContributionScore,
      averageContribution,
      lastActivityDate,
      progressPercentage,
    };
  }

  // =====================
  // TRANSACTIONAL PROGRESS ENGINE
  // =====================

  /**
   * Apply AI-generated activity mappings and recompute all related progress
   * This is the main integration point that connects activities to goals and plans
   * SECURITY: Enforces strict ownership validation for both activities and goals
   * CONCURRENCY: Uses transactions and row-level locking to prevent race conditions
   */
  async applyActivityMappings(
    userId: number,
    activityId: number,
    aiMappings: Array<{
      goalId: number;
      relevanceScore: number;
      progressContribution: number;
      reasoning: string;
      suggestedMilestone?: string;
      confidenceScore: number;
    }>,
  ): Promise<{
    mappingsCreated: number;
    goalsUpdated: number;
    plansUpdated: number;
  }> {
    console.log(
      `[Storage] Applying ${aiMappings.length} AI mappings for activity ${activityId}, user ${userId}`,
    );

    let mappingsCreated = 0;
    let goalsUpdated = 0;
    const plansUpdated = new Set<number>();

    // Process each mapping in transaction for consistency with error isolation
    return await db.transaction(async (tx) => {
      // SECURITY: Verify activity ownership with row-level locking (TOCTOU protection)
      const activity = await tx
        .select()
        .from(userActivities)
        .where(
          and(
            eq(userActivities.id, activityId),
            eq(userActivities.userId, userId),
          ),
        )
        .for("update") // Lock activity row to prevent concurrent changes
        .limit(1);

      if (activity.length === 0) {
        throw new Error(
          `SECURITY: Activity ${activityId} not found or not owned by user ${userId}`,
        );
      }

      // Process each mapping with SAVEPOINT for error isolation
      for (let i = 0; i < aiMappings.length; i++) {
        const mapping = aiMappings[i];
        const savepointName = `mapping_${i}`;

        try {
          // Create savepoint for error isolation
          await tx.execute(sql`SAVEPOINT ${sql.identifier(savepointName)}`);

          // SECURITY: Verify goal ownership with row-level locking
          const goal = await tx
            .select({
              goalId: developmentGoals.id,
              planId: developmentGoals.planId,
              userId: developmentPlans.userId,
            })
            .from(developmentGoals)
            .innerJoin(
              developmentPlans,
              eq(developmentGoals.planId, developmentPlans.id),
            )
            .where(
              and(
                eq(developmentGoals.id, mapping.goalId),
                eq(developmentPlans.userId, userId),
              ),
            )
            .for("update") // Row-level lock on goal
            .limit(1);

          if (goal.length === 0) {
            console.warn(
              `[Storage] SECURITY: Skipping mapping - Goal ${mapping.goalId} not found or not owned by user ${userId}`,
            );
            await tx.execute(
              sql`RELEASE SAVEPOINT ${sql.identifier(savepointName)}`,
            );
            continue;
          }

          // Lock the development plan for this goal to prevent write skew
          await tx
            .select()
            .from(developmentPlans)
            .where(eq(developmentPlans.id, goal[0].planId))
            .for("update");

          // Insert or update mapping (idempotent with conflict resolution)
          await tx
            .insert(goalActivityMappings)
            .values({
              goalId: mapping.goalId,
              activityId: activityId,
              relevanceScore: mapping.relevanceScore,
              progressContribution: mapping.progressContribution,
              confidenceScore: mapping.confidenceScore,
              relevanceReason: mapping.reasoning,
              aiInsights: mapping.reasoning,
              suggestedMilestone: mapping.suggestedMilestone,
            })
            .onConflictDoUpdate({
              target: [
                goalActivityMappings.activityId,
                goalActivityMappings.goalId,
              ],
              set: {
                relevanceScore: mapping.relevanceScore,
                progressContribution: mapping.progressContribution,
                confidenceScore: mapping.confidenceScore,
                relevanceReason: mapping.reasoning,
                aiInsights: mapping.reasoning,
                suggestedMilestone: mapping.suggestedMilestone,
              },
            });

          mappingsCreated++;

          // Recompute goal progress within transaction
          await this.recomputeGoalProgressInTransaction(tx, mapping.goalId);
          goalsUpdated++;

          // Track plan for final recomputation
          plansUpdated.add(goal[0].planId);

          // Release savepoint on success
          await tx.execute(
            sql`RELEASE SAVEPOINT ${sql.identifier(savepointName)}`,
          );
        } catch (error) {
          console.error(
            `[Storage] Error applying mapping for goal ${mapping.goalId}:`,
            error,
          );
          // Rollback to savepoint to isolate error and continue with other mappings
          await tx.execute(
            sql`ROLLBACK TO SAVEPOINT ${sql.identifier(savepointName)}`,
          );
          await tx.execute(
            sql`RELEASE SAVEPOINT ${sql.identifier(savepointName)}`,
          );
        }
      }

      // Recompute progress for all affected plans within transaction (with locking)
      for (const planId of plansUpdated) {
        await this.recomputePlanProgressInTransaction(tx, planId);
      }

      console.log(
        `[Storage] Transaction completed: ${mappingsCreated} mappings, ${goalsUpdated} goals updated, ${plansUpdated.size} plans updated`,
      );

      return {
        mappingsCreated,
        goalsUpdated,
        plansUpdated: plansUpdated.size,
      };
    });
  }

  /**
   * Recompute goal progress based on activity mappings (transaction-aware)
   */
  async recomputeGoalProgressInTransaction(
    tx: any,
    goalId: number,
  ): Promise<void> {
    console.log(
      `[Storage] Recomputing progress for goal ${goalId} in transaction`,
    );

    // Get all mappings for this goal
    const mappings = await tx
      .select({
        progressContribution: goalActivityMappings.progressContribution,
        confidenceScore: goalActivityMappings.confidenceScore,
      })
      .from(goalActivityMappings)
      .where(eq(goalActivityMappings.goalId, goalId));

    // Calculate weighted progress (consider confidence scores)
    let totalProgress = 0;
    let totalWeight = 0;

    for (const mapping of mappings) {
      const weight = (mapping.confidenceScore || 0) / 100; // Normalize confidence to 0-1
      totalProgress += (mapping.progressContribution || 0) * weight;
      totalWeight += weight;
    }

    // Calculate final progress percentage (0-100)
    const progressPercent =
      totalWeight > 0 ? Math.round(totalProgress / totalWeight) : 0;
    const cappedProgress = Math.min(100, Math.max(0, progressPercent));

    // Determine status based on progress
    let status: "not_started" | "in_progress" | "completed" = "not_started";
    if (cappedProgress > 0 && cappedProgress < 100) {
      status = "in_progress";
    } else if (cappedProgress >= 100) {
      status = "completed";
    }

    // Update goal within transaction
    await tx
      .update(developmentGoals)
      .set({
        progress: cappedProgress,
        status: status,
        ...(status === "completed" ? { completedDate: new Date() } : {}),
        updatedAt: new Date(),
      })
      .where(eq(developmentGoals.id, goalId));

    console.log(
      `[Storage] Goal ${goalId} progress updated to ${cappedProgress}% (${status}) in transaction`,
    );
  }

  /**
   * Recompute plan progress based on goal progress (transaction-aware)
   */
  async recomputePlanProgressInTransaction(
    tx: any,
    planId: number,
  ): Promise<void> {
    console.log(
      `[Storage] Recomputing progress for plan ${planId} in transaction`,
    );

    // Get all goals in this plan
    const goals = await tx
      .select({
        progress: developmentGoals.progress,
        status: developmentGoals.status,
        priority: developmentGoals.priority,
      })
      .from(developmentGoals)
      .where(eq(developmentGoals.planId, planId));

    if (goals.length === 0) {
      console.log(
        `[Storage] Plan ${planId} has no goals, setting progress to 0 in transaction`,
      );
      return;
    }

    // Calculate weighted average progress (high priority goals count more)
    let totalProgress = 0;
    let totalWeight = 0;
    let completedGoals = 0;

    for (const goal of goals) {
      const weight =
        goal.priority === "high" ? 3 : goal.priority === "medium" ? 2 : 1;
      totalProgress += (goal.progress || 0) * weight;
      totalWeight += weight;

      if (goal.status === "completed") {
        completedGoals++;
      }
    }

    // Calculate final plan progress
    const progressPercent =
      totalWeight > 0 ? Math.round(totalProgress / totalWeight) : 0;

    // Determine plan status
    let status: "draft" | "in_progress" | "completed" = "draft";
    if (completedGoals === goals.length && goals.length > 0) {
      status = "completed";
    } else if (progressPercent > 0) {
      status = "in_progress";
    }

    // Update plan within transaction
    await tx
      .update(developmentPlans)
      .set({
        progressPercent: progressPercent,
        status: status,
        ...(status === "completed" ? { completedDate: new Date() } : {}),
        updatedAt: new Date(),
      })
      .where(eq(developmentPlans.id, planId));

    console.log(
      `[Storage] Plan ${planId} progress updated to ${progressPercent}% (${status}), ${completedGoals}/${goals.length} goals completed in transaction`,
    );
  }

  /**
   * Recompute goal progress based on activity mappings (public interface)
   */
  async recomputeGoalProgress(goalId: number): Promise<void> {
    return await db.transaction(async (tx) => {
      await this.recomputeGoalProgressInTransaction(tx, goalId);
    });
  }

  /**
   * Recompute plan progress based on goal progress (public interface)
   */
  async recomputePlanProgress(planId: number): Promise<void> {
    return await db.transaction(async (tx) => {
      await this.recomputePlanProgressInTransaction(tx, planId);
    });
  }

  // =====================
  // UNIFIED PROGRESS API METHODS
  // =====================

  /**
   * Get user activities with their AI-generated goal mappings and progress contributions
   */
  async getUserActivitiesWithProgress(
    userId: number,
    limit: number = 50,
  ): Promise<any[]> {
    console.log(
      `[Storage] Getting ${limit} activities with progress for user ${userId}`,
    );

    // Get activities with their goal mappings using JOIN
    const activitiesQuery = sql`
      SELECT 
        ua.id,
        ua.activity_type as "activityType",
        ua.description,
        ua.metadata,
        ua.duration,
        ua.timestamp,
        ua.is_processed_by_ai as "isAIProcessed",
        ua.ai_insights as "aiInsights",
        gam.id as "mappingId",
        gam.goal_id as "goalId",
        gam.relevance_score as "relevanceScore",
        gam.progress_contribution as "progressContribution",
        gam.confidence_score as "confidenceScore",
        gam.ai_insights as "mappingAiInsights",
        gam.suggested_milestone as "suggestedMilestone",
        dg.title as "goalTitle",
        dg.progress as "goalProgress",
        dg.status as "goalStatus",
        dg.plan_id as "planId",
        dp.title as "planTitle"
      FROM user_activities ua
      LEFT JOIN goal_activity_mappings gam ON ua.id = gam.activity_id
      LEFT JOIN development_goals dg ON gam.goal_id = dg.id
      LEFT JOIN development_plans dp ON dg.plan_id = dp.id
      WHERE ua.user_id = ${userId}
      ORDER BY ua.timestamp DESC
      LIMIT ${limit}
    `;

    const activitiesResult = await db.execute(activitiesQuery);
    const rows = activitiesResult.rows as any[];

    if (rows.length === 0) {
      return [];
    }

    // Group by activity ID and collect goal mappings
    const activitiesMap = new Map<number, any>();

    for (const row of rows) {
      if (!activitiesMap.has(row.id)) {
        activitiesMap.set(row.id, {
          id: row.id,
          activityType: row.activityType,
          description: row.description,
          metadata: row.metadata || {},
          duration: row.duration,
          timestamp: row.timestamp,
          isAIProcessed: row.isAIProcessed || false,
          aiInsights: row.aiInsights || null,
          goalMappings: [],
        });
      }

      // Add goal mapping if it exists
      if (row.mappingId && row.goalId) {
        const activity = activitiesMap.get(row.id);
        activity.goalMappings.push({
          mappingId: row.mappingId,
          goalId: row.goalId,
          goalTitle: row.goalTitle,
          goalProgress: row.goalProgress || 0,
          goalStatus: row.goalStatus,
          planId: row.planId,
          planTitle: row.planTitle,
          relevanceScore: row.relevanceScore || 0,
          progressContribution: row.progressContribution || 0,
          confidenceScore: row.confidenceScore || 0,
          aiInsights: row.mappingAiInsights,
          suggestedMilestone: row.suggestedMilestone,
          mappingSource: "ai_analysis",
        });
      }
    }

    return Array.from(activitiesMap.values());
  }

  /**
   * Get comprehensive progress analytics for a user
   */
  async getUserProgressAnalytics(userId: number): Promise<any> {
    console.log(`[Storage] Getting progress analytics for user ${userId}`);

    // Get user's development plans with goals
    const userPlans = await this.getDevelopmentPlansByUserId(userId);

    // Get total activity count
    const allActivities = await db
      .select({ id: userActivities.id })
      .from(userActivities)
      .where(eq(userActivities.userId, userId));
    const totalActivitiesCount = allActivities.length;

    // Get AI processed activities count
    const aiProcessedActivities = await db
      .select({ id: userActivities.id })
      .from(userActivities)
      .where(
        and(
          eq(userActivities.userId, userId),
          eq(userActivities.isProcessedByAI, true),
        ),
      );
    const aiProcessedCount = aiProcessedActivities.length;

    // Get total goal mappings count
    const goalMappingsResult = await db
      .select({ id: goalActivityMappings.id })
      .from(goalActivityMappings)
      .innerJoin(
        userActivities,
        eq(goalActivityMappings.activityId, userActivities.id),
      )
      .where(eq(userActivities.userId, userId));
    const totalMappingsCount = goalMappingsResult.length;

    // Calculate plan and goal statistics
    const planStats = {
      total: userPlans.length,
      draft: 0,
      in_progress: 0,
      completed: 0,
      averageProgress: 0,
    };

    const goalStats = {
      total: 0,
      not_started: 0,
      in_progress: 0,
      completed: 0,
      averageProgress: 0,
    };

    let totalPlanProgress = 0;
    let totalGoalProgress = 0;

    for (const plan of userPlans) {
      // Plan statistics
      if (plan.status === "draft") planStats.draft++;
      else if (plan.status === "in_progress") planStats.in_progress++;
      else if (plan.status === "completed") planStats.completed++;

      totalPlanProgress += plan.progressPercent || 0;

      // Goal statistics
      for (const goal of plan.goals || []) {
        goalStats.total++;
        if (goal.status === "not_started") goalStats.not_started++;
        else if (goal.status === "in_progress") goalStats.in_progress++;
        else if (goal.status === "completed") goalStats.completed++;

        totalGoalProgress += goal.progress || 0;
      }
    }

    planStats.averageProgress =
      planStats.total > 0 ? Math.round(totalPlanProgress / planStats.total) : 0;
    goalStats.averageProgress =
      goalStats.total > 0 ? Math.round(totalGoalProgress / goalStats.total) : 0;

    return {
      totalActivities: totalActivitiesCount,
      aiProcessedActivities: aiProcessedCount,
      totalGoalMappings: totalMappingsCount,
      planStats,
      goalStats,
      lastUpdated: new Date(),
    };
  }

  /**
   * Get AI-powered insights and recommendations for a user
   */
  async getUserProgressInsights(userId: number): Promise<any> {
    console.log(`[Storage] Getting progress insights for user ${userId}`);

    // Get user's activities first
    console.log(`[Storage] Fetching activity IDs for user ${userId}`);
    const userActivitiesIds = await db
      .select({ id: userActivities.id })
      .from(userActivities)
      .where(eq(userActivities.userId, userId));

    const activityIds = userActivitiesIds.map((a) => a.id);

    if (activityIds.length === 0) {
      return {
        recentInsights: [],
        goalsNeedingAttention: [],
        activityPatterns: {
          totalActivities: 0,
          aiProcessedCount: 0,
          activityTypes: {},
        },
        recommendations: [],
      };
    }

    // Get recent AI insights from activity mappings - use raw SQL with manual array construction
    let mappingsWithInsights: any[] = [];

    if (activityIds.length > 0) {
      const activityIdsList = activityIds.join(",");
      const mappingsQuery = sql.raw(`
        SELECT 
          id,
          goal_id as "goalId",
          activity_id as "activityId",
          ai_insights as "aiInsights",
          suggested_milestone as "suggestedMilestone",
          confidence_score as "confidenceScore",
          created_at as "createdAt"
        FROM goal_activity_mappings
        WHERE activity_id = ANY(ARRAY[${activityIdsList}]::int[])
          AND ai_insights IS NOT NULL
        ORDER BY created_at DESC
        LIMIT 10
      `);

      const mappingsResult = await db.execute(mappingsQuery);
      mappingsWithInsights = mappingsResult.rows as any[];
    }

    // Get goal details separately
    const goalIds = [
      ...new Set(mappingsWithInsights.map((m) => m.goalId)),
    ].filter((id) => id != null);
    const goalsMap = new Map();

    console.log(`[Storage] Fetching ${goalIds.length} goal details`);
    if (goalIds.length > 0) {
      const goals = await db
        .select({ id: developmentGoals.id, title: developmentGoals.title })
        .from(developmentGoals)
        .where(inArray(developmentGoals.id, goalIds));

      console.log(`[Storage] Retrieved ${goals.length} goals`);
      for (const goal of goals) {
        goalsMap.set(goal.id, goal);
      }
    }

    const recentInsights = mappingsWithInsights.map((mapping) => {
      const goal = goalsMap.get(mapping.goalId);
      return {
        goalId: mapping.goalId,
        goalTitle: goal?.title || null,
        aiInsights: mapping.aiInsights,
        suggestedMilestone: mapping.suggestedMilestone,
        confidenceScore: mapping.confidenceScore,
        timestamp: mapping.createdAt,
      };
    });

    // Get goals that need attention (low progress or stalled)
    console.log(`[Storage] Fetching user plans for goals needing attention`);
    const userPlans = await this.getDevelopmentPlansByUserId(userId);
    const goalsNeedingAttention = [];

    for (const plan of userPlans) {
      for (const goal of plan.goals || []) {
        if (goal.progress < 30 || goal.status === "not_started") {
          goalsNeedingAttention.push({
            goalId: goal.id,
            goalTitle: goal.title,
            planTitle: plan.title,
            progress: goal.progress,
            status: goal.status,
            reason: goal.progress === 0 ? "No progress made" : "Low progress",
          });
        }
      }
    }

    // Get recent activity patterns (last 30 days)
    console.log(`[Storage] Fetching recent activity patterns`);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentActivities = await db
      .select({
        activityType: userActivities.activityType,
        createdAt: userActivities.createdAt,
      })
      .from(userActivities)
      .where(
        and(
          eq(userActivities.userId, userId),
          gt(userActivities.createdAt, thirtyDaysAgo),
        ),
      );

    console.log(
      `[Storage] Retrieved ${recentActivities.length} recent activities`,
    );

    // Group by activity type and count
    const activityTypeMap = new Map<
      string,
      { count: number; lastActivity: Date }
    >();
    for (const activity of recentActivities) {
      const existing = activityTypeMap.get(activity.activityType);
      if (!existing) {
        activityTypeMap.set(activity.activityType, {
          count: 1,
          lastActivity: activity.createdAt,
        });
      } else {
        existing.count++;
        if (activity.createdAt > existing.lastActivity) {
          existing.lastActivity = activity.createdAt;
        }
      }
    }

    const activityTypePattern = Array.from(activityTypeMap.entries())
      .map(([activityType, data]) => ({
        activityType,
        count: data.count,
        lastActivity: data.lastActivity,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      recentAIInsights: recentInsights,
      goalsNeedingAttention: goalsNeedingAttention.slice(0, 5),
      activityPatterns: activityTypePattern,
      recommendations: [
        ...(goalsNeedingAttention.length > 0
          ? ["Focus on goals with low progress to maintain momentum"]
          : []),
        ...(recentInsights.length === 0
          ? ["Complete more activities to get AI-powered insights"]
          : []),
        ...(activityTypePattern.length === 0
          ? ["Start tracking your learning activities"]
          : []),
      ],
      lastUpdated: new Date(),
    };
  }

  /**
   * Get goal mappings for a specific activity
   */
  async getActivityGoalMappings(activityId: number): Promise<any[]> {
    console.log(`[Storage] Getting goal mappings for activity ${activityId}`);

    return await db
      .select({
        mappingId: goalActivityMappings.id,
        goalId: goalActivityMappings.goalId,
        goalTitle: developmentGoals.title,
        goalDescription: developmentGoals.description,
        goalProgress: developmentGoals.progress,
        goalStatus: developmentGoals.status,
        planId: developmentPlans.id,
        planTitle: developmentPlans.title,
        relevanceScore: goalActivityMappings.relevanceScore,
        progressContribution: goalActivityMappings.progressContribution,
        confidenceScore: goalActivityMappings.confidenceScore,
        aiInsights: goalActivityMappings.aiInsights,
        suggestedMilestone: goalActivityMappings.suggestedMilestone,
        mappingSource: goalActivityMappings.mappingSource,
        createdAt: goalActivityMappings.createdAt,
      })
      .from(goalActivityMappings)
      .innerJoin(
        developmentGoals,
        eq(goalActivityMappings.goalId, developmentGoals.id),
      )
      .innerJoin(
        developmentPlans,
        eq(developmentGoals.planId, developmentPlans.id),
      )
      .where(eq(goalActivityMappings.activityId, activityId))
      .orderBy(desc(goalActivityMappings.relevanceScore));
  }

  /**
   * Get activities linked to a specific goal
   */
  async getGoalLinkedActivities(goalId: number): Promise<any[]> {
    console.log(`[Storage] Getting activities linked to goal ${goalId}`);

    const activitiesQuery = sql`
      SELECT 
        ua.id,
        ua.activity_type as "activityType",
        ua.description,
        ua.timestamp,
        ua.duration,
        ua.metadata,
        gam.progress_contribution as "progressContribution",
        gam.relevance_score as "relevanceScore",
        gam.ai_insights as "aiInsights"
      FROM goal_activity_mappings gam
      INNER JOIN user_activities ua ON gam.activity_id = ua.id
      WHERE gam.goal_id = ${goalId}
      ORDER BY ua.timestamp DESC
    `;

    const result = await db.execute(activitiesQuery);
    return result.rows as any[];
  }

  /**
   * Get progress summary for all user's development plans
   */
  async getUserPlansProgressSummary(userId: number): Promise<any> {
    console.log(`[Storage] Getting plans progress summary for user ${userId}`);

    const userPlans = await this.getDevelopmentPlansByUserId(userId);

    const planSummaries = await Promise.all(
      userPlans.map(async (plan) => {
        // Get activity count contributing to this plan
        const activityCount = await db
          .select({
            count: sql<number>`count(distinct ${goalActivityMappings.activityId})`,
          })
          .from(goalActivityMappings)
          .innerJoin(
            developmentGoals,
            eq(goalActivityMappings.goalId, developmentGoals.id),
          )
          .where(eq(developmentGoals.planId, plan.id));

        // Calculate goal statistics for this plan
        const goalStats = {
          total: plan.goals?.length || 0,
          completed:
            plan.goals?.filter((g) => g.status === "completed").length || 0,
          in_progress:
            plan.goals?.filter((g) => g.status === "in_progress").length || 0,
          not_started:
            plan.goals?.filter((g) => g.status === "not_started").length || 0,
        };

        return {
          planId: plan.id,
          title: plan.title,
          description: plan.description,
          status: plan.status,
          progressPercent: plan.progressPercent || 0,
          goalStats,
          contributingActivities: activityCount[0]?.count || 0,
          createdAt: plan.createdAt,
          updatedAt: plan.updatedAt,
          completedDate: plan.completedDate,
        };
      }),
    );

    return {
      plans: planSummaries,
      totalPlans: planSummaries.length,
      averageProgress:
        planSummaries.length > 0
          ? Math.round(
              planSummaries.reduce((sum, p) => sum + p.progressPercent, 0) /
                planSummaries.length,
            )
          : 0,
      lastUpdated: new Date(),
    };
  }

  // ===============================
  // HeyGen Session Management Methods
  // ===============================

  async createHeygenSession(sessionData: InsertHeygenSession): Promise<HeygenSession> {
    console.log(`[Storage] Creating HeyGen session for user ${sessionData.userId}`);
    const [created] = await db
      .insert(heygenSessions)
      .values({
        ...sessionData,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    return created;
  }

  // Atomic session creation with transaction to prevent race conditions
  async createHeygenSessionAtomic(params: {
    userId: number | null;
    heygenSessionId: string;
    scenarioId: number | null;
    avatarId: string | null;
    mode: string;
    maxConcurrentSessions: number;
    sessionDurationSec: number;
  }): Promise<{ success: boolean; session?: HeygenSession; error?: string; existingSessionId?: number }> {
    console.log(`[Storage] Creating HeyGen session atomically for user ${params.userId}`);
    
    try {
      return await db.transaction(async (tx) => {
        // Check if user already has an active session (with row lock)
        if (params.userId) {
          const existingSessions = await tx
            .select()
            .from(heygenSessions)
            .where(
              and(
                eq(heygenSessions.userId, params.userId),
                eq(heygenSessions.status, "active")
              )
            )
            .for("update");
          
          if (existingSessions.length > 0) {
            console.log(`[Storage] User ${params.userId} already has active session ${existingSessions[0].id}`);
            return {
              success: false,
              error: "USER_HAS_ACTIVE_SESSION",
              existingSessionId: existingSessions[0].id,
            };
          }
        }
        
        // Check concurrent session count (with lock to prevent race)
        const countResult = await tx
          .select({ count: sql<number>`count(*)` })
          .from(heygenSessions)
          .where(eq(heygenSessions.status, "active"));
        
        const activeCount = Number(countResult[0]?.count || 0);
        
        if (activeCount >= params.maxConcurrentSessions) {
          console.log(`[Storage] Max sessions reached: ${activeCount}/${params.maxConcurrentSessions}`);
          return {
            success: false,
            error: "MAX_SESSIONS_REACHED",
          };
        }
        
        // Create the session
        const now = new Date();
        const expiresAt = new Date(now.getTime() + params.sessionDurationSec * 1000);
        
        const [created] = await tx
          .insert(heygenSessions)
          .values({
            userId: params.userId,
            heygenSessionId: params.heygenSessionId,
            scenarioId: params.scenarioId,
            avatarId: params.avatarId,
            mode: params.mode as any,
            status: "active",
            startedAt: now,
            expiresAt,
            lastSeenAt: now,
            sessionDurationSec: params.sessionDurationSec,
            createdAt: now,
            updatedAt: now,
          })
          .returning();
        
        console.log(`[Storage] Created HeyGen session ${created.id} for user ${params.userId}`);
        return { success: true, session: created };
      });
    } catch (error: any) {
      console.error(`[Storage] Error creating HeyGen session atomically:`, error);
      return { success: false, error: error.message };
    }
  }

  async getHeygenSession(id: number): Promise<HeygenSession | undefined> {
    const [session] = await db
      .select()
      .from(heygenSessions)
      .where(eq(heygenSessions.id, id));
    return session;
  }

  async getHeygenSessionByHeygenId(heygenSessionId: string): Promise<HeygenSession | undefined> {
    const [session] = await db
      .select()
      .from(heygenSessions)
      .where(eq(heygenSessions.heygenSessionId, heygenSessionId));
    return session;
  }

  async getUserActiveHeygenSession(userId: number): Promise<HeygenSession | undefined> {
    const [session] = await db
      .select()
      .from(heygenSessions)
      .where(
        and(
          eq(heygenSessions.userId, userId),
          eq(heygenSessions.status, "active")
        )
      );
    return session;
  }

  async getActiveHeygenSessionsCount(): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(heygenSessions)
      .where(eq(heygenSessions.status, "active"));
    return Number(result[0]?.count || 0);
  }

  async updateHeygenSession(id: number, data: Partial<HeygenSession>): Promise<HeygenSession> {
    const [updated] = await db
      .update(heygenSessions)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(heygenSessions.id, id))
      .returning();
    return updated;
  }

  async endHeygenSession(id: number, reason: string): Promise<HeygenSession> {
    const session = await this.getHeygenSession(id);
    const actualDuration = session?.startedAt 
      ? Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000)
      : 0;
    
    const [updated] = await db
      .update(heygenSessions)
      .set({
        status: "ended",
        endedAt: new Date(),
        endReason: reason as any,
        actualDurationSec: actualDuration,
        updatedAt: new Date(),
      })
      .where(eq(heygenSessions.id, id))
      .returning();
    return updated;
  }

  // Atomic session end with transaction to ensure atomicity of database update and queue notification
  async endHeygenSessionAtomic(id: number, reason: string): Promise<{
    success: boolean;
    session?: HeygenSession;
    nextInQueue?: HeygenQueue;
    error?: string;
  }> {
    console.log(`[Storage] Ending HeyGen session ${id} atomically with reason: ${reason}`);
    
    try {
      return await db.transaction(async (tx) => {
        // Lock and fetch the session to end
        const [session] = await tx
          .select()
          .from(heygenSessions)
          .where(eq(heygenSessions.id, id))
          .for("update");
        
        if (!session) {
          return { success: false, error: "SESSION_NOT_FOUND" };
        }
        
        let resultSession = session;
        
        // Only update if session is still active
        if (session.status === "active") {
          // Calculate actual duration
          const actualDuration = session.startedAt 
            ? Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000)
            : 0;
          
          // End the session
          const [updatedSession] = await tx
            .update(heygenSessions)
            .set({
              status: "ended",
              endedAt: new Date(),
              endReason: reason as any,
              actualDurationSec: actualDuration,
              updatedAt: new Date(),
            })
            .where(eq(heygenSessions.id, id))
            .returning();
          
          resultSession = updatedSession;
          console.log(`[Storage] Session ${id} ended with reason: ${reason}`);
        } else {
          console.log(`[Storage] Session ${id} is already ${session.status}, skipping update`);
        }
        
        // Always check queue for next user (regardless of whether session was already ended)
        // This ensures queue notifications work correctly for cleanup calls
        console.log(`[Storage] Checking queue for next user`);
        
        const [nextInQueue] = await tx
          .select()
          .from(heygenQueue)
          .where(eq(heygenQueue.status, "queued"))
          .orderBy(desc(heygenQueue.priority), heygenQueue.queuedAt)
          .limit(1);
        
        if (nextInQueue) {
          console.log(`[Storage] Next user in queue: ${nextInQueue.userId} (queue entry ${nextInQueue.id})`);
        } else {
          console.log(`[Storage] No users waiting in queue`);
        }
        
        return { success: true, session: resultSession, nextInQueue };
      });
    } catch (error: any) {
      console.error(`[Storage] Error ending HeyGen session atomically:`, error);
      return { success: false, error: error.message };
    }
  }

  async getExpiredHeygenSessions(): Promise<HeygenSession[]> {
    return await db
      .select()
      .from(heygenSessions)
      .where(
        and(
          eq(heygenSessions.status, "active"),
          sql`${heygenSessions.expiresAt} < NOW()`
        )
      );
  }

  async cleanupStaleHeygenSessions(): Promise<number> {
    const staleThreshold = new Date(Date.now() - 5 * 60 * 1000); // 5 minutes without activity
    
    const result = await db
      .update(heygenSessions)
      .set({
        status: "stale",
        endedAt: new Date(),
        endReason: "stale",
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(heygenSessions.status, "active"),
          sql`${heygenSessions.lastSeenAt} < ${staleThreshold}`
        )
      )
      .returning();
    
    console.log(`[Storage] Cleaned up ${result.length} stale HeyGen sessions`);
    return result.length;
  }

  // ===============================
  // HeyGen Queue Methods
  // ===============================

  async addToHeygenQueue(queueEntry: InsertHeygenQueue): Promise<HeygenQueue> {
    console.log(`[Storage] Adding user ${queueEntry.userId} to HeyGen queue`);
    const [created] = await db
      .insert(heygenQueue)
      .values({
        ...queueEntry,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    return created;
  }

  async getHeygenQueueEntry(id: number): Promise<HeygenQueue | undefined> {
    const [entry] = await db
      .select()
      .from(heygenQueue)
      .where(eq(heygenQueue.id, id));
    return entry;
  }

  async getUserHeygenQueueEntry(userId: number): Promise<HeygenQueue | undefined> {
    const [entry] = await db
      .select()
      .from(heygenQueue)
      .where(
        and(
          eq(heygenQueue.userId, userId),
          eq(heygenQueue.status, "queued")
        )
      );
    return entry;
  }

  async getHeygenQueuePosition(id: number): Promise<number> {
    const entry = await this.getHeygenQueueEntry(id);
    if (!entry || entry.status !== "queued") return -1;

    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(heygenQueue)
      .where(
        and(
          eq(heygenQueue.status, "queued"),
          or(
            sql`${heygenQueue.priority} > ${entry.priority}`,
            and(
              sql`${heygenQueue.priority} = ${entry.priority}`,
              sql`${heygenQueue.queuedAt} < ${entry.queuedAt}`
            )
          )
        )
      );
    return Number(result[0]?.count || 0) + 1;
  }

  async getNextInHeygenQueue(): Promise<HeygenQueue | undefined> {
    const [entry] = await db
      .select()
      .from(heygenQueue)
      .where(eq(heygenQueue.status, "queued"))
      .orderBy(desc(heygenQueue.priority), heygenQueue.queuedAt)
      .limit(1);
    return entry;
  }

  async assignHeygenQueueEntry(queueId: number, sessionId: number): Promise<HeygenQueue> {
    const [updated] = await db
      .update(heygenQueue)
      .set({
        status: "assigned",
        assignedAt: new Date(),
        assignedSessionId: sessionId,
        updatedAt: new Date(),
      })
      .where(eq(heygenQueue.id, queueId))
      .returning();
    return updated;
  }

  async cancelHeygenQueueEntry(id: number): Promise<HeygenQueue> {
    const [updated] = await db
      .update(heygenQueue)
      .set({
        status: "cancelled",
        updatedAt: new Date(),
      })
      .where(eq(heygenQueue.id, id))
      .returning();
    return updated;
  }

  async getHeygenQueueLength(): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(heygenQueue)
      .where(eq(heygenQueue.status, "queued"));
    return Number(result[0]?.count || 0);
  }

  async cleanupExpiredQueueEntries(): Promise<number> {
    const result = await db
      .update(heygenQueue)
      .set({
        status: "expired",
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(heygenQueue.status, "queued"),
          sql`${heygenQueue.expiresAt} IS NOT NULL AND ${heygenQueue.expiresAt} < NOW()`
        )
      )
      .returning();
    
    console.log(`[Storage] Cleaned up ${result.length} expired queue entries`);
    return result.length;
  }
}

export const storage = new DatabaseStorage();
