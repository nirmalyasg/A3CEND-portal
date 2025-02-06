import { users, User, courses, Course, learningPaths, LearningPath, skills, Skill, enrollments, Enrollment, courseModules, CourseModule, assignments, Assignment, submissions, Submission, discussions, Discussion, discussionReplies, DiscussionReply, achievements, Achievement, userAchievements, UserAchievement, analytics, Analytics, events, Event, coaches, Coach, assessmentTypes, AssessmentType, studyTopics, StudyTopic, eventRegistrations, EventRegistration, coachingSessions, CoachingSession, assessments, Assessment, webinars, Webinar, coachingTopics, CoachingTopic, coachTopics, CoachTopic, coachCohorts, CoachCohort, cohortCoaches, CohortCoach, hrmsProfiles, HrmsProfile, tmsProfiles, TmsProfile, employeeCohorts, EmployeeCohort } from "@shared/schema";
import { db } from "./db";
import { eq, and, gt } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";
import { hashPassword } from "./auth";

const PostgresSessionStore = connectPg(session);

const DEFAULT_ADMIN = {
  username: "admin",
  password: "admin123", // This will be hashed before storage
  email: "admin@example.com",
  displayName: "Administrator",
  bio: "System Administrator",
  profileImage: null,
  preferences: {
    notifications: true,
    emailUpdates: true,
    language: "en",
    timezone: "UTC"
  },
  isAdmin: true,
  isActive: true,
  lastLoginAt: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
};

export interface IStorage {
  // Session store
  sessionStore: session.Store;

  // User management
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: Omit<User, "id">): Promise<User>;
  updateUser(id: number, data: Partial<User>): Promise<User>;
  getAllUsers(): Promise<User[]>;

  // Courses and modules
  createCourse(course: Omit<Course, "id">): Promise<Course>;
  getCourse(id: number): Promise<Course | undefined>;
  getAllCourses(): Promise<Course[]>;
  updateCourse(id: number, data: Partial<Course>): Promise<Course>;
  createCourseModule(module: Omit<CourseModule, "id">): Promise<CourseModule>;
  getCourseModule(id: number): Promise<CourseModule | undefined>;
  getCourseModules(courseId: number): Promise<CourseModule[]>;

  // Learning paths
  createLearningPath(path: Omit<LearningPath, "id">): Promise<LearningPath>;
  getLearningPath(id: number): Promise<LearningPath | undefined>;
  getAllLearningPaths(): Promise<LearningPath[]>;
  updateLearningPath(id: number, data: Partial<LearningPath>): Promise<LearningPath>;

  // Skills
  createSkill(skill: Omit<Skill, "id">): Promise<Skill>;
  getSkill(id: number): Promise<Skill | undefined>;
  getAllSkills(): Promise<Skill[]>;
  updateSkill(id: number, data: Partial<Skill>): Promise<Skill>;

  // Enrollments
  createEnrollment(enrollment: Omit<Enrollment, "id">): Promise<Enrollment>;
  getEnrollment(userId: number, courseId: number): Promise<Enrollment | undefined>;
  updateEnrollment(id: number, data: Partial<Enrollment>): Promise<Enrollment>;
  getUserEnrollments(userId: number): Promise<Enrollment[]>;

  // Assignments and submissions
  createAssignment(assignment: Omit<Assignment, "id">): Promise<Assignment>;
  getAssignment(id: number): Promise<Assignment | undefined>;
  getModuleAssignments(moduleId: number): Promise<Assignment[]>;
  createSubmission(submission: Omit<Submission, "id">): Promise<Submission>;
  getSubmission(id: number): Promise<Submission | undefined>;
  getUserSubmissions(userId: number): Promise<Submission[]>;
  gradeSubmission(id: number, score: number, feedback: string): Promise<Submission>;

  // Discussions
  createDiscussion(discussion: Omit<Discussion, "id">): Promise<Discussion>;
  getDiscussion(id: number): Promise<Discussion | undefined>;
  getModuleDiscussions(moduleId: number): Promise<Discussion[]>;
  createDiscussionReply(reply: Omit<DiscussionReply, "id">): Promise<DiscussionReply>;
  getDiscussionReplies(discussionId: number): Promise<DiscussionReply[]>;

  // Achievements
  createAchievement(achievement: Omit<Achievement, "id">): Promise<Achievement>;
  getAchievement(id: number): Promise<Achievement | undefined>;
  getAllAchievements(): Promise<Achievement[]>;
  trackUserAchievement(userAchievement: Omit<UserAchievement, "id">): Promise<UserAchievement>;
  getUserAchievements(userId: number): Promise<UserAchievement[]>;

  // Analytics
  trackAnalytics(analytics: Omit<Analytics, "id">): Promise<Analytics>;
  getUserAnalytics(userId: number): Promise<Analytics[]>;
  getEntityAnalytics(entityType: string, entityId: number): Promise<Analytics[]>;

  // Events
  createEvent(event: Omit<Event, "id">): Promise<Event>;
  getEvent(id: number): Promise<Event | undefined>;
  getAllEvents(): Promise<Event[]>;
  registerForEvent(registration: Omit<EventRegistration, "id">): Promise<EventRegistration>;
  getEventRegistrations(eventId: number): Promise<EventRegistration[]>;

  // Coaching
  createCoach(coach: Omit<Coach, "id">): Promise<Coach>;
  getCoach(id: number): Promise<Coach | undefined>;
  getAllCoaches(): Promise<Coach[]>;
  scheduleCoachingSession(session: Omit<CoachingSession, "id">): Promise<CoachingSession>;
  getCoachingSessions(coachId: number): Promise<CoachingSession[]>;
  getUserCoachingSessions(userId: number): Promise<CoachingSession[]>;

  // Assessment Types
  createAssessmentType(type: Omit<AssessmentType, "id">): Promise<AssessmentType>;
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

  // Webinar Management
  createWebinar(webinar: Omit<Webinar, "id">): Promise<Webinar>;
  getWebinar(id: number): Promise<Webinar | undefined>;
  getAllWebinars(): Promise<Webinar[]>;
  updateWebinar(id: number, data: Partial<Webinar>): Promise<Webinar>;
  getUpcomingWebinars(): Promise<Webinar[]>;

  // Coaching Topics Management
  createCoachingTopic(topic: Omit<CoachingTopic, "id">): Promise<CoachingTopic>;
  getCoachingTopic(id: number): Promise<CoachingTopic | undefined>;
  getAllCoachingTopics(): Promise<CoachingTopic[]>;
  updateCoachingTopic(id: number, data: Partial<CoachingTopic>): Promise<CoachingTopic>;

  // Coach Topics Management
  assignTopicToCoach(coachTopic: Omit<CoachTopic, "id">): Promise<CoachTopic>;
  getCoachTopics(coachId: number): Promise<CoachTopic[]>;
  getTopicCoaches(topicId: number): Promise<CoachTopic[]>;

  // Coach Cohort Management
  getAllCoachCohorts(): Promise<CoachCohort[]>;
  getCoachCohort(id: number): Promise<CoachCohort | undefined>;
  createCoachCohort(cohort: Omit<CoachCohort, "id">): Promise<CoachCohort>;
  updateCoachCohort(id: number, data: Partial<CoachCohort>): Promise<CoachCohort>;
  assignCoachToCohort(assignment: { cohortId: number; coachId: number }): Promise<CohortCoach>;
  getCohortCoaches(cohortId: number): Promise<Coach[]>;
  getAllCoachingSessions(): Promise<CoachingSession[]>;
  getCohortWithCoaches(cohortId: number): Promise<{cohort: CoachCohort, coaches: Coach[]}>;

  // Employee Management
  getAllEmployees(): Promise<(HrmsProfile & {
    skills: any[],
    careerAspirations: string,
    performanceRating: number,
    userId?: number
  })[]>;
  getEmployee(id: number): Promise<(HrmsProfile & {
    skills: any[],
    careerAspirations: string,
    performanceRating: number,
    userId?: number
  }) | undefined>;
  getAllEmployeeProfiles(): Promise<(HrmsProfile & {
    skills: any[],
    careerAspirations: string,
    performanceRating: number,
    userId?: number
  })[]>;

  // Employee Cohorts
  getAllEmployeeCohorts(): Promise<EmployeeCohort[]>;
  getEmployeeCohort(id: number): Promise<EmployeeCohort | undefined>;
  createEmployeeCohort(cohort: Omit<EmployeeCohort, "id">): Promise<EmployeeCohort>;
  updateEmployeeCohort(id: number, data: Partial<EmployeeCohort>): Promise<EmployeeCohort>;
  ensureEmployeeUserAccount(employee: HrmsProfile): Promise<void>;
  createUserAccountsForAllEmployees(): Promise<void>;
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

    // Create a test user if it doesn't exist
    const existingTestUser = await this.getUserByUsername('testuser');
    if (!existingTestUser) {
      const hashedPassword = await hashPassword('test123');
      await this.createUser({
        username: 'testuser',
        password: hashedPassword,
        email: 'test@example.com',
        displayName: 'Test User',
        bio: 'Test account for development',
        preferences: {
          notifications: true,
          emailUpdates: true,
          language: 'en',
          timezone: 'UTC'
        },
        isAdmin: false,
        isActive: true,
        lastLoginAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }
  }

  // User Management
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(user: Omit<User, "id">): Promise<User> {
    const [created] = await db.insert(users).values(user).returning();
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

  // Courses and Modules
  async createCourse(course: Omit<Course, "id">): Promise<Course> {
    const [created] = await db.insert(courses).values(course).returning();
    return created;
  }

  async getCourse(id: number): Promise<Course | undefined> {
    const [course] = await db.select().from(courses).where(eq(courses.id, id));
    return course;
  }

  async getAllCourses(): Promise<Course[]> {
    return db.select().from(courses);
  }

  async updateCourse(id: number, data: Partial<Course>): Promise<Course> {
    const [updated] = await db
      .update(courses)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(courses.id, id))
      .returning();
    return updated;
  }

  async createCourseModule(module: Omit<CourseModule, "id">): Promise<CourseModule> {
    const [created] = await db.insert(courseModules).values(module).returning();
    return created;
  }

  async getCourseModule(id: number): Promise<CourseModule | undefined> {
    const [module] = await db.select().from(courseModules).where(eq(courseModules.id, id));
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
  async createLearningPath(path: Omit<LearningPath, "id">): Promise<LearningPath> {
    const [created] = await db.insert(learningPaths).values(path).returning();
    return created;
  }

  async getLearningPath(id: number): Promise<LearningPath | undefined> {
    const [path] = await db.select().from(learningPaths).where(eq(learningPaths.id, id));
    return path;
  }

  async getAllLearningPaths(): Promise<LearningPath[]> {
    return db.select().from(learningPaths);
  }

  async updateLearningPath(id: number, data: Partial<LearningPath>): Promise<LearningPath> {
    const [updated] = await db
      .update(learningPaths)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(learningPaths.id, id))
      .returning();
    return updated;
  }

  // Skills
  async createSkill(skill: Omit<Skill, "id">): Promise<Skill> {
    const [created] = await db.insert(skills).values(skill).returning();
    return created;
  }

  async getSkill(id: number): Promise<Skill | undefined> {
    const [skill] = await db.select().from(skills).where(eq(skills.id, id));
    return skill;
  }

  async getAllSkills(): Promise<Skill[]> {
    return db.select().from(skills);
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
  async createEnrollment(enrollment: Omit<Enrollment, "id">): Promise<Enrollment> {
    const [created] = await db.insert(enrollments).values(enrollment).returning();
    return created;
  }

  async getEnrollment(userId: number, courseId: number): Promise<Enrollment | undefined> {
    const [enrollment] = await db
      .select()
      .from(enrollments)
      .where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, courseId)));
    return enrollment;
  }

  async updateEnrollment(id: number, data: Partial<Enrollment>): Promise<Enrollment> {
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
  async createAssignment(assignment: Omit<Assignment, "id">): Promise<Assignment> {
    const [created] = await db.insert(assignments).values(assignment).returning();
    return created;
  }

  async getAssignment(id: number): Promise<Assignment | undefined> {
    const [assignment] = await db.select().from(assignments).where(eq(assignments.id, id));
    return assignment;
  }

  async getModuleAssignments(moduleId: number): Promise<Assignment[]> {
    return db.select().from(assignments).where(eq(assignments.moduleId, moduleId));
  }

  async createSubmission(submission: Omit<Submission, "id">): Promise<Submission> {
    const [created] = await db.insert(submissions).values(submission).returning();
    return created;
  }

  async getSubmission(id: number): Promise<Submission | undefined> {
    const [submission] = await db.select().from(submissions).where(eq(submissions.id, id));
    return submission;
  }

  async getUserSubmissions(userId: number): Promise<Submission[]> {
    return db.select().from(submissions).where(eq(submissions.userId, userId));
  }

  async gradeSubmission(id: number, score: number, feedback: string): Promise<Submission> {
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
  async createDiscussion(discussion: Omit<Discussion, "id">): Promise<Discussion> {
    const [created] = await db.insert(discussions).values(discussion).returning();
    return created;
  }

  async getDiscussion(id: number): Promise<Discussion | undefined> {
    const [discussion] = await db.select().from(discussions).where(eq(discussions.id, id));
    return discussion;
  }

  async getModuleDiscussions(moduleId: number): Promise<Discussion[]> {
    return db.select().from(discussions).where(eq(discussions.moduleId, moduleId));
  }

  async createDiscussionReply(reply: Omit<DiscussionReply, "id">): Promise<DiscussionReply> {
    const [created] = await db.insert(discussionReplies).values(reply).returning();
    return created;
  }

  async getDiscussionReplies(discussionId: number): Promise<DiscussionReply[]> {
    return db
      .select()
      .from(discussionReplies)
      .where(eq(discussionReplies.discussionId, discussionId));
  }

  // Achievements
  async createAchievement(achievement: Omit<Achievement, "id">): Promise<Achievement> {
    const [created] = await db.insert(achievements).values(achievement).returning();
    return created;
  }

  async getAchievement(id: number): Promise<Achievement | undefined> {
    const [achievement] = await db.select().from(achievements).where(eq(achievements.id, id));
    return achievement;
  }

  async getAllAchievements(): Promise<Achievement[]> {
    return db.select().from(achievements);
  }

  async trackUserAchievement(userAchievement: Omit<UserAchievement, "id">): Promise<UserAchievement> {
    const [created] = await db.insert(userAchievements).values(userAchievement).returning();
    return created;
  }

  async getUserAchievements(userId: number): Promise<UserAchievement[]> {
    return db.select().from(userAchievements).where(eq(userAchievements.userId, userId));
  }

  // Analytics
  async trackAnalytics(analyticsData: Omit<Analytics, "id">): Promise<Analytics> {
    const [created] = await db.insert(analytics).values(analyticsData).returning();
    return created;
  }

  async getUserAnalytics(userId: number): Promise<Analytics[]> {
    return db.select().from(analytics).where(eq(analytics.userId, userId));
  }

  async getEntityAnalytics(entityType: string, entityId: number): Promise<Analytics[]> {
    return db
      .select()
      .from(analytics)
      .where(and(eq(analytics.entityType, entityType), eq(analytics.entityId, entityId)));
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

  async registerForEvent(registration: Omit<EventRegistration, "id">): Promise<EventRegistration> {
    const [created] = await db.insert(eventRegistrations).values(registration).returning();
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
    const [coach] = await db.select().from(coaches).where(eq(coaches.id, id));
    return coach;
  }

  async getAllCoaches(): Promise<Coach[]> {
    return db.select().from(coaches);
  }

  async scheduleCoachingSession(session: Omit<CoachingSession, "id">): Promise<CoachingSession> {
    const [created] = await db.insert(coachingSessions).values(session).returning();
    return created;
  }

  async getCoachingSessions(coachId: number): Promise<CoachingSession[]> {
    return db
      .select()
      .from(coachingSessions)
      .where(eq(coachingSessions.coachId, coachId));
  }

  async getUserCoachingSessions(userId: number): Promise<CoachingSession[]> {
    return db
      .select()
      .from(coachingSessions)
      .where(eq(coachingSessions.userId, userId));
  }

  // Assessment Types
  async createAssessmentType(type: Omit<AssessmentType, "id">): Promise<AssessmentType> {
    const [created] = await db.insert(assessmentTypes).values(type).returning();
    return created;
  }

  async getAssessmentType(id: number): Promise<AssessmentType | undefined> {
    const [type] = await db.select().from(assessmentTypes).where(eq(assessmentTypes.id, id));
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
    const [topic] = await db.select().from(studyTopics).where(eq(studyTopics.id, id));
    return topic;
  }

  async getAllStudyTopics(): Promise<StudyTopic[]> {
    return db.select().from(studyTopics);
  }

  async getChildTopics(parentId: number): Promise<StudyTopic[]> {
    return db.select().from(studyTopics).where(eq(studyTopics.parentId, parentId));
  }

  // Assessment Management
  async createAssessment(assessment: Omit<Assessment, "id">): Promise<Assessment> {
    const [created] = await db.insert(assessments).values(assessment).returning();
    return created;
  }

  async getAssessment(id: number): Promise<Assessment | undefined> {
    const [assessment] = await db.select().from(assessments).where(eq(assessments.id, id));
    return assessment;
  }

  async getAllAssessments(): Promise<Assessment[]> {
    return db.select().from(assessments);
  }

  async updateAssessment(id: number, data: Partial<Assessment>): Promise<Assessment> {
    const [updated] = await db
      .update(assessments)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(assessments.id, id))
      .returning();
    return updated;
  }

  // Webinar Management
  async createWebinar(webinar: Omit<Webinar, "id">): Promise<Webinar> {
    const [created] = await db.insert(webinars).values(webinar).returning();
    return created;
  }

  async getWebinar(id: number): Promise<Webinar | undefined> {
    const [webinar] = await db.select().from(webinars).where(eq(webinars.id, id));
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

  async getUpcomingWebinars(): Promise<Webinar[]> {
    return db
      .select()
      .from(webinars)
      .where(
        and(
          eq(webinars.isActive, true),
          gt(webinars.scheduledAt, new Date())
        )
      )
      .orderBy(webinars.scheduledAt);
  }

  // Coaching Topics Management
  async createCoachingTopic(topic: Omit<CoachingTopic, "id">): Promise<CoachingTopic> {
    const [created] = await db.insert(coachingTopics).values(topic).returning();
    return created;
  }

  async getCoachingTopic(id: number): Promise<CoachingTopic | undefined> {
    const [topic] = await db.select().from(coachingTopics).where(eq(coachingTopics.id, id));
    return topic;
  }

  async getAllCoachingTopics(): Promise<CoachingTopic[]> {
    return db.select().from(coachingTopics);
  }

  async updateCoachingTopic(id: number, data: Partial<CoachingTopic>): Promise<CoachingTopic> {
    const [updated] = await db
      .update(coachingTopics)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(coachingTopics.id, id))
      .returning();
    return updated;
  }

  // Coach Topics Management
  async assignTopicToCoach(coachTopic: Omit<CoachTopic, "id">): Promise<CoachTopic> {
    const [created] = await db.insert(coachTopics).values(coachTopic).returning();
    return created;
  }

  async getCoachTopics(coachId: number): Promise<CoachTopic[]> {
    return db.select().from(coachTopics).where(eq(coachTopics.coachId, coachId));
  }

  async getTopicCoaches(topicId: number): Promise<CoachTopic[]> {
    return db.select().from(coachTopics).where(eq(coachTopics.topicId, topicId));
  }

  // Coach Cohort Management
  async getAllCoachCohorts(): Promise<CoachCohort[]> {
    return db.select().from(coachCohorts);
  }

  async getCoachCohort(id: number): Promise<CoachCohort | undefined> {
    const [cohort] = await db.select().from(coachCohorts).where(eq(coachCohorts.id, id));
    return cohort;
  }

  async createCoachCohort(cohort: Omit<CoachCohort, "id">): Promise<CoachCohort> {
    try {
      console.log("Creating coach cohort with data:", cohort);
      const [created] = await db.insert(coachCohorts).values({
        name: cohort.name,
        description: cohort.description,
        competencyAreas: cohort.competencyAreas || [],
        locationPreference: cohort.locationPreference,
        costRange: cohort.costRange || null,
        isActive: cohort.isActive,
        createdAt: cohort.createdAt || new Date(),
        updatedAt: cohort.updatedAt || new Date(),
      }).returning();
      console.log("Successfully created coach cohort:", created);
      return created;
    } catch (error) {
      console.error("Error in createCoachCohort:", error);
      throw error;
    }
  }

  async updateCoachCohort(id: number, data: Partial<CoachCohort>): Promise<CoachCohort> {
    const [updated] = await db
      .update(coachCohorts)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(coachCohorts.id, id))
      .returning();
    return updated;
  }

  async assignCoachToCohort(assignment: { cohortId: number; coachId: number }): Promise<CohortCoach> {
    try {
      console.log("Assigning coach to cohort:", assignment);

      // Check if the assignment already exists
      const existing = await db
        .select()
        .from(cohortCoaches)
        .where(
          and(
            eq(cohortCoaches.cohortId, assignment.cohortId),
            eq(cohortCoaches.coachId, assignment.coachId)
          )
        );

      if (existing.length > 0) {
        throw new Error("Coach is already assigned to this cohort");
      }

      // Create the assignment
      const [created] = await db
        .insert(cohortCoaches)
        .values({
          cohortId: assignment.cohortId,
          coachId: assignment.coachId,
          createdAt: new Date(),
        })
        .returning();

      console.log("Successfully created coach assignment:", created);
      return created;
    } catch (error) {
      console.error("Error in assignCoachToCohort:", error);
      throw error;
    }
  }

  async getCohortCoaches(cohortId: number): Promise<Coach[]> {
    try {
      console.log("Fetching coaches for cohort:", cohortId);

      // Using DISTINCT ON to ensure unique coach entries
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
          createdAt: coaches.createdAt
        })
        .from(cohortCoaches)
        .innerJoin(coaches, eq(cohortCoaches.coachId, coaches.id))
        .where(eq(cohortCoaches.cohortId, cohortId));

      // Remove any potential duplicates using Set
      const uniqueCoaches = Array.from(new Set(results.map(r => JSON.stringify(r))))
        .map(str => JSON.parse(str));

      console.log("Found unique assigned coaches:", uniqueCoaches);
      return uniqueCoaches;
    } catch (error) {
      console.error("Error in getCohortCoaches:", error);
      throw error;
    }
  }

  async getCohortWithCoaches(cohortId: number): Promise<{cohort: CoachCohort, coaches: Coach[]}> {
    try {
      // Get the cohort details
      const cohort = await this.getCoachCohort(cohortId);
      if (!cohort) {
        throw new Error("Cohort not found");
      }

      // Get all coach assignments and their details using a join
      const coachAssignments = await db
        .select({
          coach: coaches,
        })
        .from(cohortCoaches)
        .innerJoin(coaches, eq(cohortCoaches.coachId, coaches.id))
        .where(eq(cohortCoaches.cohortId, cohortId));

      // Extract just the coach objects from the results
      const assignedCoaches = coachAssignments.map(assignment => assignment.coach);

      return {
        cohort,
        coaches: assignedCoaches
      };
    } catch (error) {
      console.error("Error in getCohortWithCoaches:", error);
      throw error;
    }
  }

  async getAllCoachingSessions(): Promise<CoachingSession[]> {
    return db.select().from(coachingSessions);
  }

  // Employee Management
  async getAllEmployees(): Promise<(HrmsProfile & {
    skills: any[],
    careerAspirations: string,
    performanceRating: number,
    userId?: number
  })[]> {
    try {
      const results = await db
        .select({
          hrms: hrmsProfiles,
          tms: tmsProfiles,
        })
        .from(hrmsProfiles)
        .leftJoin(tmsProfiles, eq(hrmsProfiles.employeeId, tmsProfiles.employeeId));

      return results.map(({ hrms, tms }) => ({
        ...hrms,
        tmsProfile: tms || undefined,
        skills: tms?.skills || [],
        careerAspirations: tms?.careerAspirations || '',
        performanceRating: tms?.performanceRating ? Number(tms.performanceRating) : 0,
        userId: tms?.userId
            }));
    } catch (error) {
      console.error("Error fetching all employees:", error);
      throw error;
    }
  }

  async getEmployee(id: number): Promise<(HrmsProfile & {
    skills: any[],
    careerAspirations: string,
    performanceRating: number,
    userId?: number
  }) | undefined> {
    try {
      console.log(`Fetching employeewith id: ${id}`);

      // First get the HRMS profile
      const [hrmsProfile] = await db
        .select()
        .from(hrmsProfiles)
        .where(eq(hrmsProfiles.id, id));

      if (!hrmsProfile) {
        console.log(`No HRMS profile found with id: ${id}`);
        return undefined;
      }

      // Then get the corresponding TMS profile
      const [tmsProfile] = await db
        .select()
        .from(tmsProfiles)
        .where(eq(tmsProfiles.hrmsEmployeeId, hrmsProfile.employeeId));

      console.log('HRMS Profile:', hrmsProfile);
      console.log('TMS Profile:', tmsProfile);

      // Parse skills array
      let parsedSkills = [];
      try {
        if (tmsProfile?.skills) {
          parsedSkills = typeof tmsProfile.skills === 'string'
            ? JSON.parse(tmsProfile.skills)
            : tmsProfile.skills;
        }
      } catch (err) {
        console.error('Error parsing skills:', err);
      }

      // Combine the data
      return {
        ...hrmsProfile,
        skills: parsedSkills,
        careerAspirations: tmsProfile?.careerAspirations || '',
        performanceRating: tmsProfile?.performanceRating ? Number(tmsProfile.performanceRating) : 0,
      };
    } catch (error) {
      console.error("Error in getEmployee:", error);
      throw error;
    }
  }

  async getAllEmployeeProfiles(): Promise<(HrmsProfile & {
    skills: any[],
    careerAspirations: string,
    performanceRating: number,
    userId?: number
  })[]> {
    try {
      // First, get all HRMS profiles with their TMS data
      const query = db
        .select({
          // HRMS fields
          hrms_id: hrmsProfiles.id,
          hrms_employeeId: hrmsProfiles.employeeId,
          hrms_firstName: hrmsProfiles.firstName,
          hrms_lastName: hrmsProfiles.lastName,
          hrms_email: hrmsProfiles.email,
          hrms_phone: hrmsProfiles.phone,
          hrms_jobTitle: hrmsProfiles.jobTitle,
          hrms_department: hrmsProfiles.department,
          hrms_employmentStatus: hrmsProfiles.employmentStatus,
          hrms_hireDate: hrmsProfiles.hireDate,
          hrms_userId: hrmsProfiles.userId,
          // TMS fields
          tms_skills: tmsProfiles.skills,
          tms_careerAspirations: tmsProfiles.careerAspirations,
          tms_performanceRating: tmsProfiles.performanceRating,
        })
        .from(hrmsProfiles)
        .leftJoin(
          tmsProfiles,
          eq(hrmsProfiles.employeeId, tmsProfiles.hrmsEmployeeId)
        );

      const results = await query;

      console.log("Database query results:", JSON.stringify(results, null, 2));

      return results.map(row => {
        let parsedSkills = [];
        try {
          if (row.tms_skills) {
            const skillsData = typeof row.tms_skills === 'string'
              ? JSON.parse(row.tms_skills)
              : row.tms_skills;
            parsedSkills = Array.isArray(skillsData) ? skillsData : [];
          }
        } catch (err) {
          console.error('Error parsing skills:', err);
        }

        return {
          id: row.hrms_id,
          employeeId: row.hrms_employeeId,
          firstName: row.hrms_firstName,
          lastName: row.hrms_lastName,
          email: row.hrms_email,
          phone: row.hrms_phone,
          jobTitle: row.hrms_jobTitle,
          department: row.hrms_department,
          employmentStatus: row.hrms_employmentStatus,
          hireDate: row.hrms_hireDate,
          userId: row.hrms_userId,
          skills: parsedSkills,
          careerAspirations: row.tms_careerAspirations || '',
          performanceRating: row.tms_performanceRating ? Number(row.tms_performanceRating) : 0
        };
      });
    } catch (error) {
      console.error("Error in getAllEmployeeProfiles:", error);
      throw error;
    }
  }

  // Employee Cohorts
  async getAllEmployeeCohorts(): Promise<EmployeeCohort[]> {
    try {
      return db.select().from(employeeCohorts);
    } catch (error) {
      console.error("Error in getAllEmployeeCohorts:", error);
      throw error;
    }
  }

  async getEmployeeCohort(id: number): Promise<EmployeeCohort | undefined> {
    try {
      const [cohort] = await db
        .select()
        .from(employeeCohorts)
        .where(eq(employeeCohorts.id, id));
      return cohort;
    } catch (error) {
      console.error("Error in getEmployeeCohort:", error);
      throw error;
    }
  }

  async createEmployeeCohort(cohort: Omit<EmployeeCohort, "id">): Promise<EmployeeCohort> {
    try {
      const [created] = await db
        .insert(employeeCohorts)
        .values({
          name: cohort.name,
          description: cohort.description,
          locationPreference: cohort.locationPreference,
          employeeIds: cohort.employeeIds || [],
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();
      return created;
    } catch (error) {
      console.error("Error in createEmployeeCohort:", error);
      throw error;
    }
  }

  async updateEmployeeCohort(id: number, data: Partial<EmployeeCohort>): Promise<EmployeeCohort> {
    try {
      const [updated] = await db
        .update(employeeCohorts)
        .set({ ...data, updatedAt: new Date() })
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
      // Check if user already exists
      const existingUser = await db
        .select()
        .from(users)
        .where(eq(users.email, employee.email))
        .limit(1);

      if (existingUser.length > 0) {
        console.log(`User account already exists for ${employee.email}`);
        return;
      }

      // Generate username from email
      const username = employee.email.split('@')[0];

      // Create new user account with default password
      const defaultPassword = 'test123'; // They should change this on first login
      const hashedPassword = await hashPassword(defaultPassword);

      const [user] = await db
        .insert(users)
        .values({
          username,
          email: employee.email,
          password: hashedPassword,
          displayName: `${employee.firstName} ${employee.lastName}`,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          profileImage: null,
          bio: null,
          preferences: {
            notifications: true,
            emailUpdates: true,
            language: 'en',
            timezone: 'UTC'
          },
          isAdmin: false,
          lastLoginAt: null
        })
        .returning();

      console.log(`Successfully created user account for ${employee.email}`);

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

  async createUserAccountsForAllEmployees(): Promise<void> {
    try {
      console.log("Starting to create user accounts for all employees");
      const employees = await this.getAllEmployees();
      console.log(`Found ${employees.length} employees`);

      for (const employee of employees) {
        try {
          if (!employee.email) {
            console.log(`Skipping employee with no email address`);
            continue;
          }

          console.log(`Creating user account for ${employee.email}`);
          await this.ensureEmployeeUserAccount(employee);
        } catch (error) {
          if (error.code === '23505' && error.constraint === 'users_email_key') {
            console.log(`User account already exists for ${employee.email}`);
          } else {
            console.error(`Failed to create account for employee ${employee.email}:`, error);
          }
        }
      }
    } catch (error) {
      console.error("Error in createUserAccountsForAllEmployees:", error);
      throw error;
    }
  }

}

export const storage = new DatabaseStorage();