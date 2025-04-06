/**
 * This script updates the users table, changing:
 * - password_reset_token to reset_token
 * - password_reset_expires to reset_token_expiry
 * Also adding passwordChangeRequired field if it doesn't exist
 */

const { sql, eq } = require('drizzle-orm');
const { drizzle } = require('drizzle-orm/postgres-js');
const postgres = require('postgres');
const dotenv = require('dotenv');

dotenv.config();

// Initialize the PostgreSQL client
const client = postgres(process.env.DATABASE_URL);
const db = drizzle(client);

async function updatePasswordResetColumns() {
  try {
    console.log('Starting database migration for password reset columns...');

    // Check if the columns exist
    const columnsQuery = await db.execute(sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' 
      AND (column_name = 'password_reset_token' OR column_name = 'password_reset_expires' OR column_name = 'reset_token' OR column_name = 'reset_token_expiry')
    `);

    const columns = columnsQuery.map(row => row.column_name);
    console.log('Found columns:', columns);

    // Column renaming transaction
    await db.transaction(async (tx) => {
      // Check and rename password_reset_token to reset_token if needed
      if (columns.includes('password_reset_token') && !columns.includes('reset_token')) {
        console.log('Renaming password_reset_token to reset_token...');
        await tx.execute(sql`
          ALTER TABLE users 
          RENAME COLUMN password_reset_token TO reset_token
        `);
      } else if (!columns.includes('reset_token') && !columns.includes('password_reset_token')) {
        console.log('Creating reset_token column...');
        await tx.execute(sql`
          ALTER TABLE users 
          ADD COLUMN reset_token TEXT
        `);
      }

      // Check and rename password_reset_expires to reset_token_expiry if needed
      if (columns.includes('password_reset_expires') && !columns.includes('reset_token_expiry')) {
        console.log('Renaming password_reset_expires to reset_token_expiry...');
        await tx.execute(sql`
          ALTER TABLE users 
          RENAME COLUMN password_reset_expires TO reset_token_expiry
        `);
      } else if (!columns.includes('reset_token_expiry') && !columns.includes('password_reset_expires')) {
        console.log('Creating reset_token_expiry column...');
        await tx.execute(sql`
          ALTER TABLE users 
          ADD COLUMN reset_token_expiry TIMESTAMP
        `);
      }

      // Check if password_change_required exists and add if needed
      const passwordChangeRequired = await tx.execute(sql`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'users' 
        AND column_name = 'password_change_required'
      `);

      if (passwordChangeRequired.length === 0) {
        console.log('Adding password_change_required column...');
        await tx.execute(sql`
          ALTER TABLE users 
          ADD COLUMN password_change_required BOOLEAN DEFAULT FALSE
        `);
      }
    });

    console.log('Database migration completed successfully!');
  } catch (error) {
    console.error('Error during migration:', error);
  } finally {
    // Close the database connection
    await client.end();
  }
}

// Run the migration
updatePasswordResetColumns();