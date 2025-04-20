/**
 * Simple API test script for the two-step cancellation process
 * Uses Node.js built-in http module instead of fetch to avoid module issues
 */

const http = require('http');

// Configuration
const sessionId = 41; // Replace with actual session ID to test
const hostname = 'localhost';
const port = 5000;
const baseUrl = `http://${hostname}:${port}`;

// Helper function to make HTTP requests
function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname,
      port,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    const req = http.request(options, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        try {
          const parsedData = JSON.parse(responseData);
          resolve({
            statusCode: res.statusCode,
            data: parsedData
          });
        } catch (e) {
          resolve({
            statusCode: res.statusCode,
            data: responseData
          });
        }
      });
    });
    
    req.on('error', reject);
    
    if (data) {
      req.write(JSON.stringify(data));
    }
    
    req.end();
  });
}

// Test the cancellation flow
async function testCancellationFlow() {
  console.log(`\n🧪 Testing two-step cancellation flow for session ID: ${sessionId}\n`);
  
  try {
    // Step 1: Initial cancellation
    console.log(`STEP 1: Initiating cancellation for session ${sessionId}`);
    const initialResponse = await makeRequest(
      'PATCH', 
      `/api/coaching-sessions/${sessionId}`,
      { status: 'cancelled' }
    );
    
    console.log(`Status Code: ${initialResponse.statusCode}`);
    console.log('Response:', initialResponse.data);
    
    if (initialResponse.data.requiresConfirmation !== true) {
      console.error('❌ ERROR: API did not return requiresConfirmation=true!');
      return;
    }
    
    console.log('✅ Initial cancellation successful! Server requires confirmation as expected.\n');
    
    // Step 2: Confirm cancellation
    console.log(`STEP 2: Confirming cancellation for session ${sessionId}`);
    const confirmResponse = await makeRequest(
      'PATCH',
      `/api/coaching-sessions/${sessionId}?confirmCancellation=true`,
      { 
        status: 'cancelled',
        confirmCancellation: true
      }
    );
    
    console.log(`Status Code: ${confirmResponse.statusCode}`);
    console.log('Response:', confirmResponse.data);
    
    if (confirmResponse.data.deleted !== true) {
      console.error('❌ ERROR: API did not return deleted=true!');
      return;
    }
    
    console.log('✅ Confirmation successful! Session was deleted as expected.\n');
    
    // Step 3: Verify the session is gone
    console.log(`STEP 3: Verifying session ${sessionId} was deleted`);
    const verifyResponse = await makeRequest('GET', `/api/coaching-sessions/${sessionId}`);
    
    console.log(`Status Code: ${verifyResponse.statusCode}`);
    console.log('Response:', verifyResponse.data);
    
    if (verifyResponse.statusCode === 200 && verifyResponse.data.success) {
      console.error('❌ ERROR: Session still exists after deletion!');
    } else {
      console.log('✅ Session deletion verified! Session no longer exists.');
    }
    
  } catch (error) {
    console.error('Error during test:', error);
  }
}

// Run the test
testCancellationFlow();