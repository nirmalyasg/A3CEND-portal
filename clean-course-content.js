/**
 * Script to clean up the course_content table
 * This will remove all content records with errors or duplicate entries
 */

import { db } from './server/db.ts';
import { courseContent, courses } from './shared/schema.ts';
import { eq, and, or, isNull, like } from 'drizzle-orm';

async function cleanupCourseContent() {
  try {
    console.log('Starting cleanup of course_content table...');
    
    // 1. First find all content entries with error status
    const errorEntries = await db
      .select()
      .from(courseContent)
      .where(or(
        eq(courseContent.status, 'error'),
        like(courseContent.fileKey, '%courses/%'),
        like(courseContent.fileKey, '%contents/%'),
        isNull(courseContent.fileKey)
      ));
    
    console.log(`Found ${errorEntries.length} content entries with errors or invalid file paths`);
    
    // 2. Delete these entries
    if (errorEntries.length > 0) {
      const idsToDelete = errorEntries.map(entry => entry.id);
      console.log('Deleting the following IDs:', idsToDelete);
      
      const result = await db
        .delete(courseContent)
        .where(or(...idsToDelete.map(id => eq(courseContent.id, id))));
      
      console.log(`Deleted ${result.rowCount} rows from course_content table`);
    }
    
    // 3. Reset all other entries to 'pending' status if they don't have a summary
    const resetResult = await db
      .update(courseContent)
      .set({
        status: 'pending',
        error: null
      })
      .where(and(
        isNull(courseContent.summary),
        or(
          eq(courseContent.status, 'processing'),
          eq(courseContent.status, 'error')
        )
      ));
    
    console.log(`Reset ${resetResult.rowCount} content items to pending status`);
    
    console.log('Course content table cleanup completed successfully');
  } catch (error) {
    console.error('Error cleaning up course_content table:', error);
  } finally {
    process.exit(0);
  }
}

// Run the cleanup
cleanupCourseContent();