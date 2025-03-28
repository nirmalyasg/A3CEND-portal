/**
 * Script to set up test data for development paths functionality
 * - Creates skills if they don't exist
 * - Creates a learning path if it doesn't exist
 * - Associates skills with the learning path
 * - Assigns the learning path to user ID 21 (agarcia)
 */

const { Pool, neonConfig } = require('@neondatabase/serverless');
const ws = require('ws');

// Set up the database connection
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set");
}

// Configure WebSocket for Neon
neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function setupTestData() {
  try {
    console.log('Starting setup of test data for development paths...');
    
    // 1. Check if skills exist, create if they don't
    console.log('Checking for existing skills...');
    
    const skillsResult = await pool.query(
      `SELECT * FROM skills WHERE name IN ('JavaScript', 'TypeScript', 'React')`
    );
    
    const existingSkills = skillsResult.rows || [];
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
      const result = await pool.query(
        `INSERT INTO skills (name, description, definition, category, level, is_active, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
        RETURNING id`,
        [skill.name, skill.description, skill.definition, skill.category, skill.level, skill.is_active]
      );
      
      if (result.rows && result.rows.length > 0) {
        createdSkillIds.push(result.rows[0].id);
        console.log(`Created skill ${skill.name} with ID ${result.rows[0].id}`);
      }
    }
    
    // Get all skill IDs (existing + newly created)
    const allSkillsResult = await pool.query(
      `SELECT id, name FROM skills WHERE name IN ('JavaScript', 'TypeScript', 'React')`
    );
    
    const allSkills = allSkillsResult.rows || [];
    const allSkillIds = allSkills.map(skill => skill.id);
    
    console.log('All skill IDs:', allSkillIds);
    
    // 2. Create or update the learning path
    console.log('Creating or updating learning path...');
    
    const learningPathName = 'Web Development Fundamentals';
    
    // Check if the learning path already exists
    const existingPathResult = await pool.query(
      `SELECT * FROM learning_paths WHERE title = $1`,
      [learningPathName]
    );
    
    const existingPath = existingPathResult.rows && existingPathResult.rows.length > 0 
      ? existingPathResult.rows[0] 
      : null;
    
    let learningPathId;
    
    if (existingPath) {
      // Update the existing path with the skill IDs
      console.log(`Updating existing learning path: ${learningPathName}`);
      await pool.query(
        `UPDATE learning_paths 
        SET skill_ids = $1, 
            updated_at = NOW() 
        WHERE id = $2`,
        [allSkillIds, existingPath.id]
      );
      learningPathId = existingPath.id;
    } else {
      // Create a new learning path
      console.log(`Creating new learning path: ${learningPathName}`);
      const createPathResult = await pool.query(
        `INSERT INTO learning_paths (
          title, 
          description, 
          skill_ids, 
          is_active,
          target_audience,
          status,
          created_at, 
          updated_at
        )
        VALUES (
          $1, 
          $2, 
          $3, 
          $4,
          $5,
          $6,
          NOW(), 
          NOW()
        )
        RETURNING id`,
        [
          learningPathName, 
          'Foundational skills for web development', 
          allSkillIds, 
          true, 
          'Entry-level web developers',
          'draft'
        ]
      );
      
      if (createPathResult.rows && createPathResult.rows.length > 0) {
        learningPathId = createPathResult.rows[0].id;
        console.log(`Created learning path with ID: ${learningPathId}`);
      } else {
        throw new Error('Failed to create learning path');
      }
    }
    
    // 3. Assign the learning path to user ID 21 (agarcia)
    console.log('Assigning learning path to user ID 21 (agarcia)...');
    
    // First, get the employee_id for user ID 21 (Ana Garcia)
    const employeeResult = await pool.query(
      `SELECT employee_id FROM hrms_profiles WHERE user_id = 21`
    );
    
    if (!employeeResult.rows || employeeResult.rows.length === 0) {
      throw new Error('Could not find employee_id for user ID 21 (Ana Garcia)');
    }
    
    const employeeId = employeeResult.rows[0].employee_id;
    console.log(`Found employee_id ${employeeId} for user ID 21 (Ana Garcia)`);
    
    // Check if the assignment already exists
    const existingAssignmentResult = await pool.query(
      `SELECT * FROM learning_path_assignments 
      WHERE employee_id = $1 AND learning_path_id = $2`,
      [employeeId, learningPathId]
    );
    
    const existingAssignment = existingAssignmentResult.rows && existingAssignmentResult.rows.length > 0 
      ? existingAssignmentResult.rows[0] 
      : null;
    
    if (existingAssignment) {
      // Update existing assignment
      console.log('Updating existing learning path assignment');
      await pool.query(
        `UPDATE learning_path_assignments 
        SET status = 'in_progress'
        WHERE employee_id = $1 AND learning_path_id = $2`,
        [employeeId, learningPathId]
      );
    } else {
      // Create new assignment
      console.log('Creating new learning path assignment');
      await pool.query(
        `INSERT INTO learning_path_assignments (
          employee_id, 
          learning_path_id, 
          status, 
          assigned_at,
          progress
        )
        VALUES (
          $1, 
          $2, 
          'in_progress', 
          NOW(),
          0
        )`,
        [employeeId, learningPathId]
      );
    }
    
    console.log('Test data setup completed successfully!');
    console.log(`User ID 21 (agarcia) is now assigned to learning path '${learningPathName}' with ID ${learningPathId}`);
    console.log('The learning path contains the following skills:', allSkills.map(s => s.name).join(', '));
    
  } catch (error) {
    console.error('Error setting up test data:', error);
  } finally {
    // Close the pool connection
    await pool.end();
    process.exit(0);
  }
}

// Run the setup function
setupTestData();