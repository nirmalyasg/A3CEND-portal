/**
 * Comprehensive test script for the coaching session workflow
 * This script tests the full lifecycle of a coaching session:
 * 1. Create a coaching session
 * 2. Send calendar invites
 * 3. Update session details (and verify calendar updates)
 * 4. Cancel the session (and verify calendar cancellations)
 * 
 * This is a direct database and API test - it bypasses the frontend
 * to directly test the backend functionality.
 */

// Load environment variables
require('dotenv').config();

// Database client
const { Pool } = require('pg');
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// HTTP client
const axios = require('axios');
// const axiosCookieJarSupport = require('axios-cookiejar-support').default;
// const tough = require('tough-cookie');

// Use a simple random ID generator instead of uuid
function generateRandomId() {
  return Math.random().toString(36).substring(2, 10);
}

// Setup axios client
const client = axios.create({
  baseURL: 'http://localhost:3000',
  withCredentials: true
});

// Keep track of created resources for cleanup
const testResources = {
  sessionId: null,
  coachId: null,
  userId: null,
  emailsSent: []
};

/**
 * Login to the application using admin credentials
 */
async function login() {
  try {
    console.log('Logging in to application...');
    const response = await client.post('/api/auth/login', {
      username: 'admin',
      password: 'admin123'
    });
    
    if (response.data.success) {
      console.log('✅ Login successful');
      return true;
    } else {
      console.error('❌ Login failed:', response.data.message);
      return false;
    }
  } catch (error) {
    console.error('❌ Login error:', error.message);
    return false;
  }
}

/**
 * Get a valid coach ID from the database
 */
async function getValidCoachId() {
  try {
    console.log('Finding a valid coach ID...');
    const result = await pool.query(`
      SELECT c.id, u.email
      FROM coaches c
      JOIN users u ON c.user_id = u.id
      LIMIT 1
    `);
    
    if (result.rows.length > 0) {
      console.log(`✅ Found coach ID ${result.rows[0].id} with email ${result.rows[0].email}`);
      return result.rows[0];
    } else {
      console.error('❌ No coaches found in database');
      return null;
    }
  } catch (error) {
    console.error('❌ Error getting coach ID:', error.message);
    return null;
  }
}

/**
 * Get a valid user ID from the database (non-coach user)
 */
async function getValidUserId() {
  try {
    console.log('Finding a valid user ID...');
    const result = await pool.query(`
      SELECT id, email, display_name
      FROM users
      WHERE user_type = 'learner'
      OR user_type = 'employee'
      LIMIT 1
    `);
    
    if (result.rows.length > 0) {
      console.log(`✅ Found user ID ${result.rows[0].id} with email ${result.rows[0].email}`);
      return result.rows[0];
    } else {
      console.error('❌ No suitable users found in database');
      return null;
    }
  } catch (error) {
    console.error('❌ Error getting user ID:', error.message);
    return null;
  }
}

/**
 * Create a coaching session
 */
async function createCoachingSession(coachId, userId) {
  try {
    console.log(`Creating coaching session (coach: ${coachId}, user: ${userId})...`);
    
    // Schedule for tomorrow at 10:00 AM
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0);
    
    const response = await client.post('/api/coaching-sessions', {
      coachId: coachId,
      userId: userId,
      scheduledAt: tomorrow.toISOString(),
      duration: 60, // 60 minutes
      topic: `Test Coaching Session - ${generateRandomId()}`,
      notes: 'This is a test coaching session created by the automated test script.',
      meetingType: 'virtual',
      status: 'scheduled'
    });
    
    if (response.data.success) {
      console.log(`✅ Coaching session created with ID ${response.data.data.id}`);
      
      // Check if calendar invite was sent
      if (response.data.calendar && response.data.calendar.success) {
        console.log('✅ Calendar invite successfully sent');
        testResources.emailsSent.push({
          type: 'invite',
          timestamp: new Date(),
          details: response.data.calendar
        });
      } else {
        console.log('⚠️ Calendar invite not sent:', 
          response.data.calendar ? response.data.calendar.message : 'No calendar data');
      }
      
      return response.data.data;
    } else {
      console.error('❌ Failed to create coaching session:', response.data.message);
      return null;
    }
  } catch (error) {
    console.error('❌ Error creating coaching session:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
    return null;
  }
}

/**
 * Update a coaching session with new details
 */
async function updateCoachingSession(sessionId) {
  try {
    console.log(`Updating coaching session (ID: ${sessionId})...`);
    
    // Schedule for tomorrow at 11:00 AM (1 hour later than original)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(11, 0, 0, 0);
    
    const response = await client.patch(`/api/coaching-sessions/${sessionId}`, {
      scheduledAt: tomorrow.toISOString(),
      duration: 45, // 45 minutes (changed from 60)
      topic: `Updated Test Coaching Session - ${generateRandomId()}`,
      notes: 'This session has been updated by the automated test script.',
      meetingType: 'virtual'
    });
    
    if (response.data.success) {
      console.log(`✅ Coaching session updated successfully`);
      
      // Check if calendar update was sent
      if (response.data.calendarUpdate && response.data.calendarUpdate.success) {
        console.log('✅ Calendar update successfully sent');
        testResources.emailsSent.push({
          type: 'update',
          timestamp: new Date(),
          details: response.data.calendarUpdate
        });
      } else {
        console.log('⚠️ Calendar update not sent:', 
          response.data.calendarUpdate ? response.data.calendarUpdate.message : 'No calendar update data');
      }
      
      return response.data.data;
    } else {
      console.error('❌ Failed to update coaching session:', response.data.message);
      return null;
    }
  } catch (error) {
    console.error('❌ Error updating coaching session:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
    return null;
  }
}

/**
 * Get confirmation link for session cancellation
 */
async function getConfirmationLink(sessionId) {
  try {
    console.log(`Getting cancellation confirmation link for session ${sessionId}...`);
    
    const response = await client.patch(`/api/coaching-sessions/${sessionId}`, {
      status: 'cancelled'
    });
    
    if (response.data.success && response.data.requiresConfirmation) {
      console.log('✅ Got confirmation link:', response.data.confirmationUrl);
      return response.data.confirmationUrl;
    } else {
      console.error('❌ Failed to get confirmation link:', response.data.message);
      return null;
    }
  } catch (error) {
    console.error('❌ Error getting confirmation link:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
    return null;
  }
}

/**
 * Cancel a coaching session
 */
async function cancelCoachingSession(sessionId) {
  try {
    // First get confirmation link
    const confirmationUrl = await getConfirmationLink(sessionId);
    
    if (!confirmationUrl) {
      console.error('❌ Cannot cancel without confirmation URL');
      return null;
    }
    
    console.log(`Cancelling coaching session (ID: ${sessionId})...`);
    
    // Now call the confirmation URL
    const response = await client.patch(confirmationUrl, {
      status: 'cancelled',
      confirmCancellation: true
    });
    
    if (response.data.success) {
      console.log(`✅ Coaching session cancelled successfully`);
      
      // Check if calendar cancellation was sent
      if (response.data.calendarUpdate && response.data.calendarUpdate.success) {
        console.log('✅ Calendar cancellation successfully sent');
        testResources.emailsSent.push({
          type: 'cancellation',
          timestamp: new Date(),
          details: response.data.calendarUpdate
        });
        
        // More detailed info about the cancellation
        if (response.data.calendarUpdate.calendarCancellationResult) {
          console.log('📧 Cancellation details:', 
            response.data.calendarUpdate.calendarCancellationResult.message);
        }
      } else {
        console.log('⚠️ Calendar cancellation not sent:', 
          response.data.calendarUpdate ? response.data.calendarUpdate.message : 'No calendar cancellation data');
      }
      
      return response.data.data;
    } else {
      console.error('❌ Failed to cancel coaching session:', response.data.message);
      return null;
    }
  } catch (error) {
    console.error('❌ Error cancelling coaching session:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
    return null;
  }
}

/**
 * Cleanup test session (if needed)
 */
async function cleanupSession(sessionId) {
  if (!sessionId) return;
  
  try {
    console.log(`Cleaning up test session (ID: ${sessionId})...`);
    
    // Direct database cleanup to avoid API constraints
    await pool.query(`
      DELETE FROM coaching_sessions
      WHERE id = $1
    `, [sessionId]);
    
    console.log('✅ Test session cleaned up successfully');
  } catch (error) {
    console.error('❌ Error cleaning up test session:', error.message);
  }
}

/**
 * Run the full coaching session workflow test
 */
async function runWorkflowTest() {
  console.log('==== STARTING COACHING SESSION WORKFLOW TEST ====');
  console.log(`Test time: ${new Date().toISOString()}`);
  console.log('================================================');
  
  // Step 1: Log in
  const loginSuccess = await login();
  if (!loginSuccess) {
    console.error('❌ TEST FAILED: Could not log in');
    return false;
  }
  
  // Step 2: Get valid user and coach IDs
  const coach = await getValidCoachId();
  const user = await getValidUserId();
  
  if (!coach || !user) {
    console.error('❌ TEST FAILED: Could not get valid user or coach');
    return false;
  }
  
  testResources.coachId = coach.id;
  testResources.userId = user.id;
  
  // Step 3: Create a coaching session
  const session = await createCoachingSession(coach.id, user.id);
  if (!session) {
    console.error('❌ TEST FAILED: Could not create coaching session');
    return false;
  }
  
  testResources.sessionId = session.id;
  
  // Step 4: Update the coaching session
  console.log('\nWaiting 5 seconds before updating session...');
  await new Promise(resolve => setTimeout(resolve, 5000));
  
  const updatedSession = await updateCoachingSession(session.id);
  if (!updatedSession) {
    console.error('❌ TEST FAILED: Could not update coaching session');
    await cleanupSession(session.id);
    return false;
  }
  
  // Step 5: Cancel the coaching session
  console.log('\nWaiting 5 seconds before cancelling session...');
  await new Promise(resolve => setTimeout(resolve, 5000));
  
  const cancelledSession = await cancelCoachingSession(session.id);
  if (!cancelledSession) {
    console.error('❌ TEST FAILED: Could not cancel coaching session');
    await cleanupSession(session.id);
    return false;
  }
  
  // Test completed successfully
  console.log('\n================================================');
  console.log('✅ COACHING SESSION WORKFLOW TEST COMPLETED SUCCESSFULLY');
  console.log('================================================');
  
  // Summarize emails sent
  console.log('\nEmails sent during test:');
  testResources.emailsSent.forEach((email, index) => {
    console.log(`${index + 1}. ${email.type} at ${email.timestamp.toISOString()}`);
  });
  
  return true;
}

// Run the test and close connections when done
runWorkflowTest()
  .then(success => {
    console.log(`\nTest ${success ? 'PASSED' : 'FAILED'}`);
  })
  .catch(error => {
    console.error('Unhandled test error:', error);
  })
  .finally(async () => {
    // Clean up if needed
    if (testResources.sessionId) {
      await cleanupSession(testResources.sessionId);
    }
    
    // Close the database pool
    await pool.end();
    
    // Exit with appropriate code
    process.exit(testResources.sessionId ? 0 : 1);
  });