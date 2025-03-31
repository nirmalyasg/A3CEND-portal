/**
 * Quick script to find a course by ID directly in the database
 * This will help us debug the issue with course enrollments not showing
 * in the learner dashboard
 */

import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import fs from 'fs';

// Initialize postgres client with the database URL
const client = postgres(process.env.DATABASE_URL);
const db = drizzle(client);

async function findCourseById(courseId) {
  try {
    // Import the schema directly
    import * as schema from './shared/schema.js';
    
    // Query the course by ID
    const course = await db.select().from(schema.courses).where(schema.eq(schema.courses.id, courseId));
    
    if (course && course.length > 0) {
      console.log(`Found course with ID ${courseId}:`, JSON.stringify(course[0], null, 2));
      return course[0];
    } else {
      console.log(`No course found with ID ${courseId}`);
      return null;
    }
  } catch (error) {
    console.error(`Error finding course with ID ${courseId}:`, error);
  }
}

async function findAllCourses() {
  try {
    // Import the schema directly since we're in a CommonJS environment
    const schema = require('./shared/schema.js');
    
    // Query all courses
    const courses = await db.select().from(schema.courses);
    
    if (courses && courses.length > 0) {
      console.log(`Found ${courses.length} courses:`, JSON.stringify(courses, null, 2));
      return courses;
    } else {
      console.log('No courses found');
      return [];
    }
  } catch (error) {
    console.error('Error finding all courses:', error);
  }
}

async function findAllEnrollments() {
  try {
    // Import the schema directly since we're in a CommonJS environment
    const schema = require('./shared/schema.js');
    
    // Query all course enrollments
    const enrollments = await db.select().from(schema.courseEnrollments);
    
    if (enrollments && enrollments.length > 0) {
      console.log(`Found ${enrollments.length} course enrollments:`, JSON.stringify(enrollments, null, 2));
      return enrollments;
    } else {
      console.log('No course enrollments found');
      return [];
    }
  } catch (error) {
    console.error('Error finding all course enrollments:', error);
  }
}

// Run the script for courses with IDs 1, 2, 3, and 4
async function main() {
  console.log('Looking up courses by ID...');
  await findCourseById(1);
  await findCourseById(4);
  
  console.log('\nLooking up all courses...');
  await findAllCourses();
  
  console.log('\nLooking up all course enrollments...');
  await findAllEnrollments();
  
  // Close the database connection
  await client.end();
}

main().catch(console.error);