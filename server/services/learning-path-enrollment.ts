import { storage } from "../storage";

/**
 * Auto-enrollment service for learning path components
 * Automatically enrolls learners in courses when they're assigned to learning paths
 */

interface LearningPathComponent {
  type: string;
  componentId: number;
  componentTitle?: string;
  requiredForCompletion?: boolean;
}

/**
 * Auto-enrolls a learner in all courses from their assigned learning paths
 */
export async function autoEnrollLearnerInPathCourses(
  employeeId: string,
  learningPathId?: number // Optional: only process specific learning path
): Promise<{
  enrolled: number;
  skipped: number;
  errors: string[];
}> {
  let enrolled = 0;
  let skipped = 0;
  const errors: string[] = [];

  try {
    console.log(`[Auto-Enrollment] Processing auto-enrollment for employee ${employeeId}`);

    // Get employee info to find user ID for assignment tracking
    const employee = await storage.getEmployeeById(employeeId);
    if (!employee) {
      throw new Error(`Employee ${employeeId} not found`);
    }

    // Get assigned learning paths (filter by specific path if provided)
    const { db } = await import('../db');
    const { learningPaths, learningPathAssignments } = await import('@shared/schema');
    const { eq, and } = await import('drizzle-orm');

    const query = db
      .select({
        pathId: learningPaths.id,
        pathTitle: learningPaths.title,
        components: learningPaths.components
      })
      .from(learningPaths)
      .innerJoin(learningPathAssignments, eq(learningPaths.id, learningPathAssignments.learningPathId))
      .where(eq(learningPathAssignments.employeeId, employeeId));

    if (learningPathId) {
      query.where(and(
        eq(learningPathAssignments.employeeId, employeeId),
        eq(learningPaths.id, learningPathId)
      ));
    }

    const assignedPaths = await query;

    console.log(`[Auto-Enrollment] Found ${assignedPaths.length} assigned learning paths for ${employeeId}`);

    // Extract all course component IDs
    const courseIds = new Set<number>();
    
    for (const path of assignedPaths) {
      if (path.components && path.components.sequence) {
        const components = path.components.sequence as LearningPathComponent[];
        
        for (const component of components) {
          if (component.type === 'course' && component.componentId) {
            courseIds.add(component.componentId);
          }
        }
      }
    }

    console.log(`[Auto-Enrollment] Found ${courseIds.size} unique courses to check for enrollment`);

    // Check existing enrollments
    const existingEnrollments = await storage.getEmployeeCourseEnrollments(employeeId);
    const enrolledCourseIds = new Set(existingEnrollments.map(e => e.courseId));

    // Enroll in missing courses
    for (const courseId of courseIds) {
      if (enrolledCourseIds.has(courseId)) {
        skipped++;
        console.log(`[Auto-Enrollment] Skipping course ${courseId} - already enrolled`);
        continue;
      }

      try {
        // Verify course exists
        const course = await storage.getCourseById(courseId);
        if (!course) {
          errors.push(`Course ${courseId} not found`);
          continue;
        }

        // Create enrollment
        const enrollmentData = {
          courseId,
          employeeId,
          status: 'assigned' as const,
          assignedBy: employee.userId || 1, // Use employee's user ID, fallback to system
          progress: 0,
        };

        await storage.createCourseEnrollment(enrollmentData);
        enrolled++;
        
        console.log(`[Auto-Enrollment] Successfully enrolled ${employeeId} in course ${courseId} (${course.title})`);

      } catch (error) {
        const errorMsg = `Failed to enroll in course ${courseId}: ${error instanceof Error ? error.message : 'Unknown error'}`;
        errors.push(errorMsg);
        console.error(`[Auto-Enrollment] ${errorMsg}`);
      }
    }

    console.log(`[Auto-Enrollment] Completed: ${enrolled} enrolled, ${skipped} skipped, ${errors.length} errors`);

    return { enrolled, skipped, errors };

  } catch (error) {
    console.error(`[Auto-Enrollment] Error processing auto-enrollment for ${employeeId}:`, error);
    errors.push(`Auto-enrollment failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return { enrolled, skipped, errors };
  }
}

/**
 * Processes auto-enrollment when a new learning path assignment is created
 */
export async function handleNewLearningPathAssignment(
  employeeId: string,
  learningPathId: number
): Promise<void> {
  try {
    console.log(`[Auto-Enrollment] New learning path assignment: employee ${employeeId}, path ${learningPathId}`);
    
    const result = await autoEnrollLearnerInPathCourses(employeeId, learningPathId);
    
    if (result.enrolled > 0) {
      console.log(`[Auto-Enrollment] Auto-enrolled learner in ${result.enrolled} courses from learning path ${learningPathId}`);
    }
    
    if (result.errors.length > 0) {
      console.warn(`[Auto-Enrollment] Errors during auto-enrollment:`, result.errors);
    }

  } catch (error) {
    console.error(`[Auto-Enrollment] Failed to handle new learning path assignment:`, error);
  }
}

/**
 * Bulk process auto-enrollment for all learners (useful for retroactive fixes)
 */
export async function bulkAutoEnrollAllLearners(): Promise<{
  processed: number;
  totalEnrolled: number;
  totalErrors: number;
}> {
  let processed = 0;
  let totalEnrolled = 0;
  let totalErrors = 0;

  try {
    console.log(`[Auto-Enrollment] Starting bulk auto-enrollment for all learners`);

    // Get all employees with learning path assignments
    const { db } = await import('../db');
    const { learningPathAssignments } = await import('@shared/schema');
    const { eq } = await import('drizzle-orm');

    const employeesWithPaths = await db
      .select({ employeeId: learningPathAssignments.employeeId })
      .from(learningPathAssignments)
      .groupBy(learningPathAssignments.employeeId);

    console.log(`[Auto-Enrollment] Found ${employeesWithPaths.length} employees with learning path assignments`);

    for (const { employeeId } of employeesWithPaths) {
      try {
        const result = await autoEnrollLearnerInPathCourses(employeeId);
        processed++;
        totalEnrolled += result.enrolled;
        totalErrors += result.errors.length;

        if (result.enrolled > 0) {
          console.log(`[Auto-Enrollment] Employee ${employeeId}: ${result.enrolled} new enrollments`);
        }

      } catch (error) {
        totalErrors++;
        console.error(`[Auto-Enrollment] Failed to process employee ${employeeId}:`, error);
      }
    }

    console.log(`[Auto-Enrollment] Bulk processing completed: ${processed} learners processed, ${totalEnrolled} total enrollments, ${totalErrors} total errors`);

    return { processed, totalEnrolled, totalErrors };

  } catch (error) {
    console.error(`[Auto-Enrollment] Bulk auto-enrollment failed:`, error);
    throw error;
  }
}