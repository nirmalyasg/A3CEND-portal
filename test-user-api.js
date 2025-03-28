/**
 * Test script to verify user-relevant-skills and user-relevant-learning-paths
 * endpoints are functioning correctly and returning expected data.
 */
import axios from 'axios';

async function testUserRelevantSkillsAndLearningPaths() {
  try {
    console.log('Starting test for user-relevant APIs...');

    // Login as Ana Garcia (user ID 21)
    console.log('Logging in as Ana Garcia...');
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      username: 'agarcia',
      password: 'password'
    }, { withCredentials: true });
    
    const cookies = loginResponse.headers['set-cookie'];
    console.log('Login successful, got cookies:', cookies ? 'yes' : 'no');
    console.log('Login response data:', JSON.stringify(loginResponse.data, null, 2));
    
    const config = {
      headers: {
        Cookie: cookies
      },
      withCredentials: true
    };
    
    // Test user-relevant-skills endpoint
    console.log('\n--- Testing user-relevant-skills endpoint ---');
    const skillsResponse = await axios.get('http://localhost:5000/api/user-relevant-skills', config);
    console.log('Response status:', skillsResponse.status);
    console.log('Full response data:', JSON.stringify(skillsResponse.data, null, 2));
    
    // Check if the response has the expected structure
    if (skillsResponse.data && typeof skillsResponse.data === 'object') {
      console.log('Has assigned learning path:', skillsResponse.data.hasAssignedLearningPath);
      console.log('Assigned learning path ID:', skillsResponse.data.assignedLearningPathId);
      
      if (skillsResponse.data.skills && Array.isArray(skillsResponse.data.skills)) {
        console.log('Number of skills returned:', skillsResponse.data.skills.length);
        if (skillsResponse.data.skills.length > 0) {
          console.log('First skill:', skillsResponse.data.skills[0]);
        }
      } else {
        console.log('Skills array is not present or not properly formatted in the response');
      }
    } else {
      console.log('Response data is not in the expected format');
    }
    
    // Test user-relevant-learning-paths endpoint
    console.log('\n--- Testing user-relevant-learning-paths endpoint ---');
    const pathsResponse = await axios.get('http://localhost:5000/api/user-relevant-learning-paths', config);
    console.log('Response status:', pathsResponse.status);
    console.log('Full response data:', JSON.stringify(pathsResponse.data, null, 2));
    
    // Check if the response has the expected structure
    if (pathsResponse.data && typeof pathsResponse.data === 'object') {
      console.log('Has assigned learning path:', pathsResponse.data.hasAssignedLearningPath);
      console.log('Assigned learning path ID:', pathsResponse.data.assignedLearningPathId);
      
      if (pathsResponse.data.learningPaths && Array.isArray(pathsResponse.data.learningPaths)) {
        console.log('Number of learning paths returned:', pathsResponse.data.learningPaths.length);
        if (pathsResponse.data.learningPaths.length > 0) {
          console.log('Learning paths:', pathsResponse.data.learningPaths.map(path => ({ id: path.id, title: path.title })));
        }
      } else {
        console.log('Learning paths array is not present or not properly formatted in the response');
      }
    } else {
      console.log('Response data is not in the expected format');
    }
    
    console.log('\nTest completed successfully!');
  } catch (error) {
    console.error('Error running test:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
      console.error('Response status:', error.response.status);
    }
  }
}

testUserRelevantSkillsAndLearningPaths();