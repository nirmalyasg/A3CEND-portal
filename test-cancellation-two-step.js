/**
 * Test script to verify the two-step cancellation process for coaching sessions
 * 
 * This script simulates:
 * 1. Initial cancellation request (status="cancelled")
 * 2. Server responding with requiresConfirmation=true
 * 3. Second cancellation request with confirmCancellation=true 
 * 4. Final deletion of the session
 */

const fetch = require('node-fetch');

async function simulateTwoStepCancellation() {
  try {
    console.log('Starting two-step cancellation test...');

    // Step 1: Initialize cancellation process
    console.log('\nSTEP 1: Initial cancellation request (setting status="cancelled")');
    const initialResponse = await fetch('http://localhost:5000/api/coaching-sessions/40', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': 'connect.sid=your_session_cookie' // Add your own session cookie if needed
      },
      body: JSON.stringify({
        status: 'cancelled'
      })
    });

    const initialJson = await initialResponse.json();
    console.log('\nInitial cancellation response:');
    console.log(JSON.stringify(initialJson, null, 2));

    // Check if the response contains requiresConfirmation flag
    if (initialJson.requiresConfirmation) {
      console.log('\n✅ Server correctly returned requiresConfirmation=true');
      
      // Step 2: Send confirmation request
      console.log('\nSTEP 2: Sending confirmation request with confirmCancellation=true');
      const confirmationResponse = await fetch(`http://localhost:5000/api/coaching-sessions/40?confirmCancellation=true`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Cookie': 'connect.sid=your_session_cookie' // Add your own session cookie if needed
        },
        body: JSON.stringify({
          status: 'cancelled',
          confirmCancellation: true
        })
      });

      const confirmationJson = await confirmationResponse.json();
      console.log('\nConfirmation response:');
      console.log(JSON.stringify(confirmationJson, null, 2));

      // Check if the session was deleted
      if (confirmationJson.deleted) {
        console.log('\n✅ Server correctly deleted the session after confirmation');
      } else {
        console.log('\n❌ Session was not deleted after confirmation');
      }
    } else {
      console.log('\n❌ Server did not return requiresConfirmation=true');
    }

    // Final check: Try to fetch the session to confirm it's gone
    console.log('\nSTEP 3: Verifying session is deleted by attempting to fetch it');
    const verificationResponse = await fetch('http://localhost:5000/api/coaching-sessions/40', {
      method: 'GET',
      headers: {
        'Cookie': 'connect.sid=your_session_cookie' // Add your own session cookie if needed
      }
    });

    if (verificationResponse.status === 404) {
      console.log('\n✅ Session was completely removed from the database (404 Not Found)');
    } else {
      const verificationJson = await verificationResponse.json();
      console.log('\n❌ Session still exists in the database:');
      console.log(JSON.stringify(verificationJson, null, 2));
    }

  } catch (error) {
    console.error('Error during two-step cancellation test:', error);
  }
}

simulateTwoStepCancellation();