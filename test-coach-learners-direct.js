/**
 * Simple test script to check the API response from coach-learner-assignments endpoint
 * This helps debug the issue with the coach dashboard not showing assigned learners
 */
import fetch from 'node-fetch';

async function testCoachLearnerAssignments() {
  try {
    // First, get the coach profile to get the coach ID
    const profileResponse = await fetch('/api/coach/profile');
    const profileData = await profileResponse.json();
    
    if (!profileData.success || !profileData.data) {
      console.error('Failed to fetch coach profile or no data returned');
      return;
    }
    
    const coachId = profileData.data.id;
    console.log(`Testing assignments for coach ID: ${coachId}`);
    
    // Fetch assigned learners
    const assignedResponse = await fetch(`/api/coach-learner-assignments/coach/${coachId}`);
    const assignedData = await assignedResponse.json();
    
    console.log('API Response:', JSON.stringify(assignedData, null, 2));
    
    if (!assignedData.success) {
      console.error('API error:', assignedData.message);
      return;
    }
    
    console.log(`Found ${assignedData.data.length} assigned learners`);
    
    // Check if there's data but no learners are being mapped correctly
    if (assignedData.data.length > 0) {
      console.log('First assigned learner:', assignedData.data[0]);
      
      if (assignedData.data[0].learner) {
        console.log('Learner properties:', Object.keys(assignedData.data[0].learner));
      } else {
        console.log('No learner property found in the assignment!');
      }
    }
  } catch (error) {
    console.error('Error running test:', error);
  }
}

testCoachLearnerAssignments();