import { Router } from "express";
import { storage } from "../storage";
import { z } from "zod";

const router = Router();

// Schema for tracking content progress
const contentProgressSchema = z.object({
  contentId: z.number(),
  progressPercentage: z.number().min(0).max(100),
  watchTime: z.number().min(0).optional(), // for videos, in seconds
  completed: z.boolean().optional(),
  lastAccessedAt: z.coerce.date().optional(),
});

// Get progress for a specific content item
router.get("/content/:contentId", async (req, res) => {
  try {
    if (!req.isAuthenticated() || !req.user?.id) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const userId = req.user.id;
    const contentId = parseInt(req.params.contentId);

    if (isNaN(contentId)) {
      return res.status(400).json({ error: "Invalid content ID" });
    }

    // Get content progress directly using userId
    const { db } = await import('../db');
    const { learningPathComponentProgress } = await import('@shared/schema');
    const { eq, and } = await import('drizzle-orm');

    const [progress] = await db
      .select()
      .from(learningPathComponentProgress)
      .where(
        and(
          eq(learningPathComponentProgress.userId, userId),
          eq(learningPathComponentProgress.componentType, 'content'),
          eq(learningPathComponentProgress.componentId, String(contentId))
        )
      );

    const contentProgress = progress ? {
      progressPercentage: progress.progressPercentage || 0,
      watchTime: progress.watchTime || 0,
      completed: progress.completed || false,
      lastAccessedAt: progress.lastAccessedAt,
    } : {
      progressPercentage: 0,
      watchTime: 0,
      completed: false,
      lastAccessedAt: null,
    };

    return res.json({ success: true, data: contentProgress });
  } catch (error) {
    console.error("Error getting content progress:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Get content progress for a specific course for the current user
router.get("/courses/:courseId", async (req, res) => {
  try {
    if (!req.isAuthenticated() || !req.user?.id) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const userId = req.user.id;
    const courseId = parseInt(req.params.courseId);

    if (isNaN(courseId)) {
      return res.status(400).json({ error: "Invalid course ID" });
    }

    // Get all content progress for this course using userId
    const contentProgress = await getContentProgressForCourse(courseId, userId);
    
    return res.json({ success: true, data: contentProgress });
  } catch (error) {
    console.error("Error getting content progress:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Update progress for a specific content item
router.put("/content/:contentId", async (req, res) => {
  try {
    if (!req.isAuthenticated() || !req.user?.id) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const userId = req.user.id;
    const contentId = parseInt(req.params.contentId);

    if (isNaN(contentId)) {
      return res.status(400).json({ error: "Invalid content ID" });
    }

    // Validate input
    const progressData = contentProgressSchema.parse(req.body);

    // Get employee by user ID (needed for enrollment verification)
    const employee = await storage.getEmployeeByUserId(userId);
    if (!employee) {
      return res.status(404).json({ error: "Employee not found" });
    }

    // Verify the content exists and get course info
    const content = await storage.getCourseContentById(contentId);
    if (!content) {
      return res.status(404).json({ error: "Content not found" });
    }

    // Verify user is enrolled in the course
    const enrollment = await storage.getCourseEnrollment(content.courseId, employee.employeeId);
    if (!enrollment) {
      return res.status(403).json({ error: "Not enrolled in this course" });
    }

    // Update or create content progress using userId
    const progress = await updateContentProgress(
      contentId,
      userId,
      progressData
    );

    // Update overall course progress based on content completion
    await updateCourseProgress(content.courseId, employee.employeeId, userId);

    return res.json({ success: true, data: progress });
  } catch (error) {
    console.error("Error updating content progress:", error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid data", details: error.errors });
    }
    
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Mark content as completed
router.post("/content/:contentId/complete", async (req, res) => {
  try {
    if (!req.isAuthenticated() || !req.user?.id) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const userId = req.user.id;
    const contentId = parseInt(req.params.contentId);

    if (isNaN(contentId)) {
      return res.status(400).json({ error: "Invalid content ID" });
    }

    // Get employee by user ID (needed for enrollment verification)
    const employee = await storage.getEmployeeByUserId(userId);
    if (!employee) {
      return res.status(404).json({ error: "Employee not found" });
    }

    // Verify the content exists and get course info
    const content = await storage.getCourseContentById(contentId);
    if (!content) {
      return res.status(404).json({ error: "Content not found" });
    }

    // Verify user is enrolled in the course
    const enrollment = await storage.getCourseEnrollment(content.courseId, employee.employeeId);
    if (!enrollment) {
      return res.status(403).json({ error: "Not enrolled in this course" });
    }

    // Mark content as completed (100% progress) using userId
    const progress = await updateContentProgress(
      contentId,
      userId,
      {
        contentId,
        progressPercentage: 100,
        completed: true,
        lastAccessedAt: new Date(),
      }
    );

    // Update overall course progress
    await updateCourseProgress(content.courseId, employee.employeeId, userId);

    return res.json({ success: true, data: progress });
  } catch (error) {
    console.error("Error marking content as complete:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Helper function to get content progress for a course
async function getContentProgressForCourse(courseId: number, userId: number) {
  const { db } = await import('../db');
  const { courseContent, learningPathComponentProgress } = await import('@shared/schema');
  const { eq, and } = await import('drizzle-orm');

  // Get all content for the course
  const allContent = await db
    .select()
    .from(courseContent)
    .where(eq(courseContent.courseId, courseId));

  // Get progress for each content item using userId
  const contentWithProgress = await Promise.all(
    allContent.map(async (content) => {
      // Check if there's existing progress for this content
      const [progress] = await db
        .select()
        .from(learningPathComponentProgress)
        .where(
          and(
            eq(learningPathComponentProgress.userId, userId),
            eq(learningPathComponentProgress.componentType, 'content'),
            eq(learningPathComponentProgress.componentId, String(content.id))
          )
        );

      return {
        ...content,
        progress: progress ? {
          progressPercentage: progress.progressPercentage || 0,
          watchTime: progress.watchTime || 0,
          completed: progress.completed || false,
          lastAccessedAt: progress.lastAccessedAt,
        } : {
          progressPercentage: 0,
          watchTime: 0,
          completed: false,
          lastAccessedAt: null,
        }
      };
    })
  );

  return contentWithProgress;
}

// Helper function to update content progress
async function updateContentProgress(
  contentId: number,
  userId: number,
  progressData: z.infer<typeof contentProgressSchema>
) {
  const { db } = await import('../db');
  const { learningPathComponentProgress } = await import('@shared/schema');
  const { eq, and } = await import('drizzle-orm');

  // Check if progress record already exists using userId (componentId must be string)
  const [existingProgress] = await db
    .select()
    .from(learningPathComponentProgress)
    .where(
      and(
        eq(learningPathComponentProgress.userId, userId),
        eq(learningPathComponentProgress.componentType, 'content'),
        eq(learningPathComponentProgress.componentId, String(contentId))
      )
    );

  const progressRecord = {
    userId,
    componentType: 'content' as const,
    componentId: String(contentId), // Convert to string to match schema
    progressPercentage: progressData.progressPercentage,
    watchTime: progressData.watchTime || 0,
    completed: progressData.completed || progressData.progressPercentage >= 100,
    lastAccessedAt: progressData.lastAccessedAt || new Date(),
    updatedAt: new Date(),
  };

  if (existingProgress) {
    // Update existing progress
    const [updated] = await db
      .update(learningPathComponentProgress)
      .set(progressRecord)
      .where(eq(learningPathComponentProgress.id, existingProgress.id))
      .returning();
    
    return updated;
  } else {
    // Create new progress record
    const [created] = await db
      .insert(learningPathComponentProgress)
      .values({
        ...progressRecord,
        createdAt: new Date(),
      })
      .returning();
    
    return created;
  }
}

// Helper function to update overall course progress based on content completion
async function updateCourseProgress(courseId: number, employeeId: string, userId: number) {
  const { db } = await import('../db');
  const { courseContent, learningPathComponentProgress, courseEnrollments } = await import('@shared/schema');
  const { eq, and } = await import('drizzle-orm');

  // Get all required content for the course
  const requiredContent = await db
    .select()
    .from(courseContent)
    .where(
      and(
        eq(courseContent.courseId, courseId),
        eq(courseContent.isRequired, true)
      )
    );

  if (requiredContent.length === 0) {
    // If no required content, don't update progress automatically
    return;
  }

  // Get progress for required content using userId
  const contentProgress = await Promise.all(
    requiredContent.map(async (content) => {
      const [progress] = await db
        .select()
        .from(learningPathComponentProgress)
        .where(
          and(
            eq(learningPathComponentProgress.userId, userId),
            eq(learningPathComponentProgress.componentType, 'content'),
            eq(learningPathComponentProgress.componentId, String(content.id))
          )
        );
      
      return progress?.progressPercentage || 0;
    })
  );

  // Calculate overall progress
  const totalProgress = contentProgress.reduce((sum, progress) => sum + progress, 0);
  const averageProgress = Math.round(totalProgress / requiredContent.length);

  // Check previous status to detect completion
  const [previousEnrollment] = await db
    .select()
    .from(courseEnrollments)
    .where(
      and(
        eq(courseEnrollments.courseId, courseId),
        eq(courseEnrollments.employeeId, employeeId)
      )
    );

  const wasCompleted = previousEnrollment?.status === 'completed';
  const isNowCompleted = averageProgress >= 100;

  // Update course enrollment progress
  await db
    .update(courseEnrollments)
    .set({
      progress: averageProgress,
      status: isNowCompleted ? 'completed' : 'in_progress',
      completedAt: isNowCompleted ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(courseEnrollments.courseId, courseId),
        eq(courseEnrollments.employeeId, employeeId)
      )
    );

  console.log(`Updated course ${courseId} progress for ${employeeId} (userId ${userId}): ${averageProgress}%`);

  // Create activity and update learning path progress when course is completed (only once)
  if (isNowCompleted && !wasCompleted) {
    try {
      // Get course details
      const course = await storage.getCourseById(courseId);
      if (course) {
        // Get user ID from employee
        const { users, learningPaths, learningPathAssignments } = await import('@shared/schema');
        const { sql } = await import('drizzle-orm');
        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.employeeId, employeeId));

        if (user) {
          // Create course completion activity
          await storage.createActivity({
            userId: user.id,
            activityType: 'course_completion',
            description: `Completed course: ${course.title}`,
            metadata: {
              courseId: courseId,
              courseTitle: course.title,
              category: course.category,
              difficulty: course.difficulty,
              skillIds: course.skillIds,
            },
            duration: course.estimatedDuration || 0,
            sourceSystem: 'LMS',
            isAIProcessed: false,
          });
          console.log(`✅ Created course completion activity for user ${user.id}, course ${courseId}`);

          // Update learning path component progress using reusable helper
          await updateLearningPathComponentCompletion('course', courseId, user.id, employeeId);
        }
      }
    } catch (error) {
      console.error('Error creating course completion activity or updating learning path progress:', error);
      // Don't fail the whole operation if activity creation fails
    }
  }
}

// Reusable helper function to update learning path component progress
export async function updateLearningPathComponentCompletion(
  componentType: 'course' | 'assessment' | 'webinar',
  componentId: number,
  userId: number,
  employeeId: string
) {
  try {
    const { db } = await import('../db');
    const { learningPaths, learningPathAssignments, learningPathComponentProgress } = await import('@shared/schema');
    const { eq, and } = await import('drizzle-orm');

    // Find all learning paths assigned to this user that contain this component
    const learningPathsWithComponent = await db
      .select()
      .from(learningPaths)
      .innerJoin(
        learningPathAssignments,
        eq(learningPaths.id, learningPathAssignments.learningPathId)
      )
      .where(eq(learningPathAssignments.employeeId, employeeId));

    for (const { learning_paths: path } of learningPathsWithComponent) {
      // Check if this component is in the learning path
      const components = path.components as any;
      if (components?.sequence && Array.isArray(components.sequence)) {
        const hasComponent = components.sequence.some(
          (comp: any) => comp.type === componentType && comp.componentId === componentId
        );

        if (hasComponent) {
          // Check if progress record exists
          const [existingProgress] = await db
            .select()
            .from(learningPathComponentProgress)
            .where(
              and(
                eq(learningPathComponentProgress.learningPathId, path.id),
                eq(learningPathComponentProgress.userId, userId),
                eq(learningPathComponentProgress.componentType, componentType),
                eq(learningPathComponentProgress.componentId, String(componentId))
              )
            );

          if (existingProgress) {
            // Update existing progress
            await db
              .update(learningPathComponentProgress)
              .set({
                completionStatus: 'completed',
                completedAt: new Date(),
                updatedAt: new Date(),
              })
              .where(eq(learningPathComponentProgress.id, existingProgress.id));
          } else {
            // Create new progress record
            await db
              .insert(learningPathComponentProgress)
              .values({
                learningPathId: path.id,
                userId: userId,
                componentType: componentType,
                componentId: String(componentId),
                completionStatus: 'completed',
                completedAt: new Date(),
                createdAt: new Date(),
                updatedAt: new Date(),
              });
          }
          console.log(`✅ Updated learning path ${path.id} component progress for ${componentType} ${componentId}`);
        }
      }
    }
  } catch (error) {
    console.error(`Error updating learning path progress for ${componentType} ${componentId}:`, error);
    // Don't throw - this is a secondary operation that shouldn't break the main flow
  }
}

export default router;