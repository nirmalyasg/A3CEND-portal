/**
 * Direct test script for the improved cancellation flow
 * This script tests:
 * 1. Initial cancellation that should return requiresConfirmation: true
 * 2. Confirming the cancellation which should delete the session entirely
 */

const sessionId = 41; // Change this to an actual session ID in your database
const baseUrl = "http://localhost:5000"; // Use the correct port for your server

async function testCancellationFlow() {
  console.log(`\n🧪 Testing improved cancellation flow for session ID: ${sessionId}\n`);
  
  // Step 1: Initial cancellation (just mark as cancelled)
  console.log("Step 1: Initial cancellation request");
  try {
    const response = await fetch(`${baseUrl}/api/coaching-sessions/${sessionId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ status: 'cancelled' })
    });
    
    const result = await response.json();
    console.log("Initial cancellation response:", result);
    
    if (result.requiresConfirmation !== true) {
      console.error("❌ ERROR: API did not return requiresConfirmation=true as expected!");
      return;
    }
    
    console.log("✅ Initial cancellation successful! Server requires confirmation as expected.\n");
    
    // Step 2: Confirm the cancellation (should delete the session)
    console.log("Step 2: Confirming cancellation");
    const confirmResponse = await fetch(`${baseUrl}/api/coaching-sessions/${sessionId}?confirmCancellation=true`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        status: 'cancelled',
        confirmCancellation: true
      })
    });
    
    const confirmResult = await confirmResponse.json();
    console.log("Confirmation response:", confirmResult);
    
    if (confirmResult.deleted !== true) {
      console.error("❌ ERROR: API did not return deleted=true as expected!");
      return;
    }
    
    console.log("✅ Confirmation successful! Session was deleted as expected.");
    
    // Step 3: Verify deletion by trying to fetch the session
    console.log("\nStep 3: Verifying session was deleted");
    const verifyResponse = await fetch(`${baseUrl}/api/coaching-sessions/${sessionId}`);
    const verifyResult = await verifyResponse.json();
    
    console.log("Verification response:", verifyResult);
    
    if (verifyResponse.ok) {
      console.error("❌ ERROR: Session still exists after deletion!");
    } else {
      console.log("✅ Session deletion verified! Session no longer exists.");
    }
    
  } catch (error) {
    console.error("Error during test:", error);
  }
}

// Execute the test
testCancellationFlow();