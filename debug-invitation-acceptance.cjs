const fs = require('fs');
const path = require('path');

// Test the invitation acceptance directly in the database
const { Pool } = require('pg');

async function testInvitationAcceptance() {
  // Database connection
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    console.log('Testing invitation acceptance...');
    
    // First, get the invitation details
    const inviteResult = await pool.query(
      'SELECT * FROM company_coach_invites WHERE invite_token = $1',
      ['f5450a3dfb13e83600aed00ca91ee9fbf3e2e3803182b757d91ef50f2380818e']
    );
    
    if (inviteResult.rows.length === 0) {
      console.log('❌ Invitation not found');
      return;
    }
    
    const invite = inviteResult.rows[0];
    console.log('✅ Invitation found:', {
      id: invite.id,
      companyId: invite.company_id,
      email: invite.email,
      name: invite.name,
      status: invite.status
    });
    
    // Check if coach exists
    const coachResult = await pool.query(
      'SELECT * FROM coaches WHERE email = $1',
      [invite.email]
    );
    
    if (coachResult.rows.length === 0) {
      console.log('❌ Coach not found with email:', invite.email);
      return;
    }
    
    const coach = coachResult.rows[0];
    console.log('✅ Coach found:', {
      id: coach.id,
      userId: coach.user_id,
      name: coach.name,
      email: coach.email
    });
    
    // Check if company-coach relationship already exists
    const relationshipResult = await pool.query(
      'SELECT * FROM company_coaches WHERE company_id = $1 AND coach_id = $2',
      [invite.company_id, coach.id]
    );
    
    if (relationshipResult.rows.length > 0) {
      console.log('⚠️  Company-coach relationship already exists');
      return;
    }
    
    // Simulate the acceptance process
    console.log('\n🔄 Simulating invitation acceptance...');
    
    // 1. Create company-coach relationship
    await pool.query(
      'INSERT INTO company_coaches (company_id, coach_id, invited_by_id, status) VALUES ($1, $2, $3, $4)',
      [invite.company_id, coach.id, invite.invited_by_id, 'accepted']
    );
    console.log('✅ Created company-coach relationship');
    
    // 2. Update invitation status
    await pool.query(
      'UPDATE company_coach_invites SET status = $1, accepted_at = NOW() WHERE id = $2',
      ['accepted', invite.id]
    );
    console.log('✅ Updated invitation status to accepted');
    
    // Verify the relationship was created
    const verifyResult = await pool.query(
      'SELECT cc.*, c.name as coach_name, comp.company_name FROM company_coaches cc ' +
      'JOIN coaches c ON cc.coach_id = c.id ' +
      'JOIN coaching_companies comp ON cc.company_id = comp.id ' +
      'WHERE cc.company_id = $1 AND cc.coach_id = $2',
      [invite.company_id, coach.id]
    );
    
    if (verifyResult.rows.length > 0) {
      console.log('✅ Verification successful - Coach mapped to company:', {
        coachName: verifyResult.rows[0].coach_name,
        companyName: verifyResult.rows[0].company_name,
        status: verifyResult.rows[0].status
      });
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await pool.end();
  }
}

testInvitationAcceptance();