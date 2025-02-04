import session from "express-session";
import createMemoryStore from "memorystore";
import { User, InsertUser, Course, LearningPath, Skill, Enrollment } from "@shared/schema";
import { hashPassword } from "./auth";

const MemoryStore = createMemoryStore(session);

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

const DEFAULT_ADMIN = {
  username: "admin",
  password: "admin123", // This will be hashed before storage
  displayName: "Administrator",
  isAdmin: true,
};

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private courses: Map<number, Course>;
  private learningPaths: Map<number, LearningPath>;
  private skills: Map<number, Skill>;
  private enrollments: Map<number, Enrollment>;
  private currentIds: { [key: string]: number };
  sessionStore: session.Store;

  constructor() {
    this.users = new Map();
    this.courses = new Map();
    this.learningPaths = new Map();
    this.skills = new Map();
    this.enrollments = new Map();
    this.currentIds = {
      users: 1,
      courses: 1,
      learningPaths: 1,
      skills: 1,
      enrollments: 1,
    };
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000,
    });

    // Initialize with default admin user
    this.createDefaultAdmin();
  }

  private async createDefaultAdmin() {
    const existingAdmin = await this.getUserByUsername(DEFAULT_ADMIN.username);
    if (!existingAdmin) {
      const hashedPassword = await hashPassword(DEFAULT_ADMIN.password);
      const adminUser: User = {
        id: this.currentIds.users++,
        username: DEFAULT_ADMIN.username,
        password: hashedPassword,
        displayName: DEFAULT_ADMIN.displayName,
        isAdmin: true,
      };
      this.users.set(adminUser.id, adminUser);
    }
  }

  // User management
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentIds.users++;
    const user: User = { ...insertUser, id, isAdmin: false };
    this.users.set(id, user);
    return user;
  }

  // Courses
  async createCourse(course: Omit<Course, "id">): Promise<Course> {
    const id = this.currentIds.courses++;
    const newCourse: Course = { ...course, id };
    this.courses.set(id, newCourse);
    return newCourse;
  }

  async getCourse(id: number): Promise<Course | undefined> {
    return this.courses.get(id);
  }

  async getAllCourses(): Promise<Course[]> {
    return Array.from(this.courses.values());
  }

  // Learning paths
  async createLearningPath(path: Omit<LearningPath, "id">): Promise<LearningPath> {
    const id = this.currentIds.learningPaths++;
    const newPath: LearningPath = { ...path, id };
    this.learningPaths.set(id, newPath);
    return newPath;
  }

  async getLearningPath(id: number): Promise<LearningPath | undefined> {
    return this.learningPaths.get(id);
  }

  async getAllLearningPaths(): Promise<LearningPath[]> {
    return Array.from(this.learningPaths.values());
  }

  // Skills
  async createSkill(skill: Omit<Skill, "id">): Promise<Skill> {
    const id = this.currentIds.skills++;
    const newSkill: Skill = { ...skill, id };
    this.skills.set(id, newSkill);
    return newSkill;
  }

  async getSkill(id: number): Promise<Skill | undefined> {
    return this.skills.get(id);
  }

  async getAllSkills(): Promise<Skill[]> {
    return Array.from(this.skills.values());
  }

  // Enrollments
  async createEnrollment(enrollment: Omit<Enrollment, "id">): Promise<Enrollment> {
    const id = this.currentIds.enrollments++;
    const newEnrollment: Enrollment = { ...enrollment, id };
    this.enrollments.set(id, newEnrollment);
    return newEnrollment;
  }

  async getEnrollment(userId: number, courseId: number): Promise<Enrollment | undefined> {
    return Array.from(this.enrollments.values()).find(
      (e) => e.userId === userId && e.courseId === courseId,
    );
  }

  async updateEnrollment(id: number, data: Partial<Enrollment>): Promise<Enrollment> {
    const enrollment = this.enrollments.get(id);
    if (!enrollment) throw new Error("Enrollment not found");

    const updated = { ...enrollment, ...data };
    this.enrollments.set(id, updated);
    return updated;
  }

  async getUserEnrollments(userId: number): Promise<Enrollment[]> {
    return Array.from(this.enrollments.values()).filter(
      (e) => e.userId === userId,
    );
  }
}

export const storage = new MemStorage();