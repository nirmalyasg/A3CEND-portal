import { users, User, InsertUser, courses, Course, learningPaths, LearningPath, skills, Skill, enrollments, Enrollment } from "@shared/schema";
import { db } from "./db";
import { eq, and } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";
import { hashPassword } from "./auth";

const PostgresSessionStore = connectPg(session);

const DEFAULT_ADMIN = {
  username: "admin",
  password: "admin123", // This will be hashed before storage
  displayName: "Administrator",
  isAdmin: true,
};

export interface IStorage {
  // Session store
  sessionStore: session.Store;

  // User management
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Courses
  createCourse(course: Omit<Course, "id">): Promise<Course>;
  getCourse(id: number): Promise<Course | undefined>;
  getAllCourses(): Promise<Course[]>;

  // Learning paths
  createLearningPath(path: Omit<LearningPath, "id">): Promise<LearningPath>;
  getLearningPath(id: number): Promise<LearningPath | undefined>;
  getAllLearningPaths(): Promise<LearningPath[]>;

  // Skills
  createSkill(skill: Omit<Skill, "id">): Promise<Skill>;
  getSkill(id: number): Promise<Skill | undefined>;
  getAllSkills(): Promise<Skill[]>;

  // Enrollments
  createEnrollment(enrollment: Omit<Enrollment, "id">): Promise<Enrollment>;
  getEnrollment(userId: number, courseId: number): Promise<Enrollment | undefined>;
  updateEnrollment(id: number, data: Partial<Enrollment>): Promise<Enrollment>;
  getUserEnrollments(userId: number): Promise<Enrollment[]>;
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
      await db.insert(users).values({
        username: DEFAULT_ADMIN.username,
        password: hashedPassword,
        displayName: DEFAULT_ADMIN.displayName,
        isAdmin: true,
      });
    }

    // Create a test user if it doesn't exist
    const existingTestUser = await this.getUserByUsername('testuser');
    if (!existingTestUser) {
      const hashedPassword = await hashPassword('test123');
      await db.insert(users).values({
        username: 'testuser',
        password: hashedPassword,
        displayName: 'Test User',
        isAdmin: false,
      });
    }
  }

  // User management
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [created] = await db.insert(users).values(user).returning();
    return created;
  }

  // Courses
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

  // Learning paths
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
}

export const storage = new DatabaseStorage();