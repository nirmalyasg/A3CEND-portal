/**
 * Script to set up test data for development paths functionality
 * - Creates skills if they don't exist
 * - Creates a learning path if it doesn't exist
 * - Associates skills with the learning path
 * - Assigns the learning path to user ID 21 (agarcia)
 */

import { sql } from 'drizzle-orm';
import { db } from './server/db.ts';

async function setupTestData() {
  try {
    console.log('Starting setup of test data for development paths...');
    
    // 1. Check if skills exist, create if they don't
    console.log('Checking for existing skills...');
    
    const skillsResult = await db.execute(
      sql`SELECT * FROM skills WHERE name IN ('JavaScript', 'TypeScript', 'React')`
    );
    
    const existingSkills = Array.isArray(skillsResult) ? skillsResult : [];
    console.log(`Found ${existingSkills.length} existing relevant skills`);
    
    // Create the skills if they don't exist
    const skillsToCreate = [
      { 
        name: 'JavaScript', 
        description: 'Programming language for web development', 
        definition: 'JavaScript is a scripting or programming language that allows you to implement complex features on web pages.', 
        category: 'Programming',
        level: 2, // Using integer for level (1=Beginner, 2=Intermediate, 3=Advanced)
        is_active: true 
      },
      { 
        name: 'TypeScript', 
        description: 'Typed superset of JavaScript', 
        definition: 'TypeScript is a strongly typed programming language that builds on JavaScript, giving you better tooling at any scale.', 
        category: 'Programming',
        level: 2, // Using integer for level
        is_active: true 
      },
      { 
        name: 'React', 
        description: 'JavaScript library for building user interfaces', 
        definition: 'React is a JavaScript library for building user interfaces, particularly single page applications where you need a fast user experience.', 
        category: 'Frontend',
        level: 2, // Using integer for level
        is_active: true 
      }
    ];
    
    // Filter out skills that already exist
    const existingSkillNames = existingSkills.map(skill => skill.name);
    const skillsToAdd = skillsToCreate.filter(skill => !existingSkillNames.includes(skill.name));
    
    // Add new skills
    const createdSkillIds = [];
    for (const skill of skillsToAdd) {
      console.log(`Creating skill: ${skill.name}`);
      const result = await db.execute(
        sql`INSERT INTO skills (name, description, definition, category, level, is_active, created_at, updated_at)
            VALUES (${skill.name}, ${skill.description}, ${skill.definition}, ${skill.category}, ${skill.level}, ${skill.is_active}, NOW(), NOW())
            RETURNING id`
      );
      
      if (result.rows && result.rows.length > 0) {
        createdSkillIds.push(result.rows[0].id);
        console.log(`Created skill ${skill.name} with ID ${result.rows[0].id}`);
      }
    }
    
    // Get all skill IDs (existing + newly created)
    const allSkillsResult = await db.execute(
      sql`SELECT id, name FROM skills WHERE name IN ('JavaScript', 'TypeScript', 'React')`
    );
    
    const allSkills = allSkillsResult.rows || [];
    const allSkillIds = allSkills.map(skill => skill.id);
    
    console.log('All skill IDs:', allSkillIds);
    
    // 2. Create or update the learning path
    console.log('Creating or updating learning path...');
    
    const learningPathName = 'Web Development Fundamentals';
    
    // Check if the learning path already exists
    const existingPathResult = await db.execute(
      sql`SELECT * FROM learning_paths WHERE title = ${learningPathName}`
    );
    
    const existingPath = existingPathResult.rows && existingPathResult.rows.length > 0 
      ? existingPathResult.rows[0] 
      : null;
    
    let learningPathId;
    
    if (existingPath) {
      // Update the existing path with the skill IDs
      console.log(`Updating existing learning path: ${learningPathName}`);
      await db.execute(
        sql`UPDATE learning_paths 
            SET skill_ids = ARRAY[${allSkillIds.join(',')}]::int[], 
                updated_at = NOW() 
            WHERE id = ${existingPath.id}`
      );
      learningPathId = existingPath.id;
    } else {
      // Create a new learning path
      console.log(`Creating new learning path: ${learningPathName}`);
      const createPathResult = await db.execute(
        sql`INSERT INTO learning_paths (
              title, 
              description, 
              skill_ids, 
              is_active, 
              created_at, 
              updated_at
            )
            VALUES (
              ${learningPathName}, 
              'Foundational skills for web development', 
              ARRAY[${allSkillIds.join(',')}]::int[], 
              true, 
              NOW(), 
              NOW()
            )
            RETURNING id`
      );
      
      if (createPathResult.rows && createPathResult.rows.length > 0) {
        learningPathId = createPathResult.rows[0].id;
        console.log(`Created learning path with ID: ${learningPathId}`);
      } else {
        throw new Error('Failed to create learning path');
      }
    }
    
    // 3. Assign the learning path to user 21 (agarcia)
    console.log('Assigning learning path to user ID 21 (agarcia)...');
    
    // First, check if the assignment already exists
    const existingAssignmentResult = await db.execute(
      sql`SELECT * FROM learning_path_assignments 
          WHERE employee_id = 21 AND learning_path_id = ${learningPathId}`
    );
    
    const existingAssignment = existingAssignmentResult.rows && existingAssignmentResult.rows.length > 0 
      ? existingAssignmentResult.rows[0] 
      : null;
    
    if (existingAssignment) {
      // Update existing assignment
      console.log('Updating existing learning path assignment');
      await db.execute(
        sql`UPDATE learning_path_assignments 
            SET status = 'in_progress', 
                updated_at = NOW() 
            WHERE employee_id = 21 AND learning_path_id = ${learningPathId}`
      );
    } else {
      // Create new assignment
      console.log('Creating new learning path assignment');
      await db.execute(
        sql`INSERT INTO learning_path_assignments (
              employee_id, 
              learning_path_id, 
              status, 
              assigned_at, 
              created_at, 
              updated_at
            )
            VALUES (
              21, 
              ${learningPathId}, 
              'in_progress', 
              NOW(), 
              NOW(), 
              NOW()
            )`
      );
    }
    
    console.log('Test data setup completed successfully!');
    console.log(`User ID 21 (agarcia) is now assigned to learning path '${learningPathName}' with ID ${learningPathId}`);
    console.log('The learning path contains the following skills:', allSkills.map(s => s.name).join(', '));
    
  } catch (error) {
    console.error('Error setting up test data:', error);
  } finally {
    process.exit(0);
  }
}

// Run the setup function
setupTestData();