const axios = require('axios');

/**
 * This script initializes a 360-degree assessment template
 * by calling the API endpoint
 */
async function initialize360Template() {
  try {
    console.log('Initializing 360-degree assessment template...');
    
    const response = await axios.post('http://localhost:3000/api/assessments-360/init-template', {}, {
      withCredentials: true
    });
    
    if (response.data.success) {
      console.log('Successfully created 360-degree assessment template:', response.data.data);
    } else {
      console.error('Failed to create template:', response.data.error);
    }
  } catch (error) {
    console.error('Error creating 360-degree assessment template:', error.response?.data || error.message);
  }
}

initialize360Template();