/**
 * Script to create user accounts for all coaches in the coaches table
 * This will create accounts with:
 * - username: coach's email (before @)
 * - password: coach@123
 * - email: coach's email from coaches table
 * - displayName: coach's name from coaches table
 * - userType: 'coach'
 * 
 * It will also update the user_id in the coaches table to link to the new user
 */

import bcrypt from 'bcrypt';
import { db, pool } from './server/db.js';
import { eq } from 'drizzle-orm';
import { coaches, users } from './shared/schema.js';

// We'll use the existing pool from db.js rather than creating a new one

async function createCoachUsers() {
  console.log('Starting coach user creation process...');
  
  try {
    // Get all coaches from the coaches table
    const allCoaches = await db.query.coaches.findMany();
    console.log(`Found ${allCoaches.length} coaches in the database`);
    
    // Process each coach
    for (const coach of allCoaches) {
      console.log(`Processing coach: ${coach.name} (ID: ${coach.id})`);
      
      if (!coach.email) {
        console.log(`⚠️ Coach ID ${coach.id} has no email, skipping`);
        continue;
      }
      
      // Generate username from email (part before @)
      const emailParts = coach.email.split('@');
      let username = emailParts[0];
      
      // Check if username already exists
      const existingUserByUsername = await db.query.users.findFirst({
        where: eq(users.username, username)
      });
      
      if (existingUserByUsername) {
        // Append coach ID to make username unique
        username = `${username}_${coach.id}`;
        console.log(`Username ${emailParts[0]} already exists, using ${username} instead`);
      }
      
      // Check if a user with this email already exists
      const existingUserByEmail = await db.query.users.findFirst({
        where: eq(users.email, coach.email)
      });
      
      if (existingUserByEmail) {
        console.log(`⚠️ User with email ${coach.email} already exists (ID: ${existingUserByEmail.id})`);
        
        // Update this user to be a coach if not already
        if (existingUserByEmail.user_type !== 'coach') {
          await db.update(users)
            .set({ user_type: 'coach' })
            .where(eq(users.id, existingUserByEmail.id));
          console.log(`✓ Updated user ${existingUserByEmail.id} to have userType 'coach'`);
        }
        
        // Update coach record to link to this user if not already
        if (coach.user_id !== existingUserByEmail.id) {
          await db.update(coaches)
            .set({ user_id: existingUserByEmail.id })
            .where(eq(coaches.id, coach.id));
          console.log(`✓ Updated coach ${coach.id} to link to user ${existingUserByEmail.id}`);
        }
        
        continue;
      }
      
      // Create password hash
      const password = 'coach@123';
      const saltRounds = 10;
      const passwordHash = await bcrypt.hash(password, saltRounds);
      
      // Create new user
      const newUser = {
        username,
        password: passwordHash,
        email: coach.email,
        display_name: coach.name,
        user_type: 'coach',
        is_admin: false,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      };
      
      // Insert user using pool for direct SQL execution
      const userResult = await pool.query(
        `INSERT INTO users (
          username, password, email, display_name, user_type, 
          is_admin, is_active, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9
        ) RETURNING id`,
        [
          newUser.username,
          newUser.password,
          newUser.email,
          newUser.display_name,
          newUser.user_type,
          newUser.is_admin,
          newUser.is_active,
          newUser.created_at,
          newUser.updated_at
        ]
      );
      
      const newUserId = userResult.rows[0].id;
      console.log(`✓ Created new user ${newUserId} for coach ${coach.name}`);
      
      // Update coach user_id to link to new user
      await db.update(coaches)
        .set({ user_id: newUserId })
        .where(eq(coaches.id, coach.id));
      console.log(`✓ Updated coach ${coach.id} to link to user ${newUserId}`);
    }
    
    console.log('✅ Coach user creation process completed successfully');
  } catch (error) {
    console.error('❌ Error creating coach users:', error);
  } finally {
    // Close pool connection
    pool.end();
  }
}

// Run the function
createCoachUsers();