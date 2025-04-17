/**
 * Simple test script to check the API response from coach-learner-assignments endpoint
 * This helps debug the issue with the coach dashboard not showing assigned learners
 */
const { exec } = require('child_process');

// Run curl command to fetch coach profile
exec('curl -s http://localhost:3000/api/coach/profile', (error, profileOutput) => {
  if (error) {
    console.error('Error fetching coach profile:', error);
    return;
  }

  try {
    const profileData = JSON.parse(profileOutput);
    
    if (!profileData.success || !profileData.data) {
      console.error('Failed to fetch coach profile or no data returned:', profileData);
      return;
    }
    
    const coachId = profileData.data.id;
    console.log(`Testing assignments for coach ID: ${coachId}`);
    
    // Fetch assigned learners using the coach ID
    exec(`curl -s http://localhost:3000/api/coach-learner-assignments/coach/${coachId}`, (error, assignedOutput) => {
      if (error) {
        console.error('Error fetching assigned learners:', error);
        return;
      }
      
      try {
        const assignedData = JSON.parse(assignedOutput);
        console.log('API Response:', JSON.stringify(assignedData, null, 2));
        
        if (!assignedData.success) {
          console.error('API error:', assignedData.message);
          return;
        }
        
        console.log(`Found ${assignedData.data.length} assigned learners`);
        
        // Check if there's data but no learners are being mapped correctly
        if (assignedData.data.length > 0) {
          console.log('First assigned learner:', JSON.stringify(assignedData.data[0], null, 2));
          
          if (assignedData.data[0].learner) {
            console.log('Learner properties:', Object.keys(assignedData.data[0].learner));
          } else {
            console.log('No learner property found in the assignment!');
          }
        }
      } catch (parseError) {
        console.error('Error parsing assigned learners response:', parseError);
        console.log('Raw response:', assignedOutput);
      }
    });
  } catch (parseError) {
    console.error('Error parsing coach profile response:', parseError);
    console.log('Raw response:', profileOutput);
  }
});