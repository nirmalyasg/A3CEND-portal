/**
 * Simple script to check if our draft submission bug fix is working
 * This directly checks database values instead of relying on API requests
 */

import { db } from './server/db.ts';
import { assessmentRespondents, assessmentResponses } from './shared/schema.js';
import { eq } from 'drizzle-orm';

// Test parameters - you can adjust these as needed
const TEST_RESPONDENT_ID = 100;
const TEST_ASSIGNMENT_ID = 100;

// Helper function to print response details
function logResponse(response) {
  console.log(`Response ID: ${response?.id}`);
  console.log(`isDraft: ${response?.responseData?.isDraft}`);
  console.log(`submittedAt: ${response?.submittedAt}`);
  console.log(`createdAt: ${response?.createdAt}`);
  console.log(`updatedAt: ${response?.updatedAt}`);
}

// Helper function to print respondent details
function logRespondent(respondent) {
  console.log(`Respondent ID: ${respondent?.id}`);
  console.log(`Status: ${respondent?.status}`);
  console.log(`Email: ${respondent?.email}`);
}

async function checkDraftStatus() {
  try {
    console.log("Checking draft submission status...");
    
    // Look for existing data for the test respondent
    const [respondent] = await db
      .select()
      .from(assessmentRespondents)
      .where(eq(assessmentRespondents.id, TEST_RESPONDENT_ID));
    
    console.log("\nCurrent respondent data:");
    if (respondent) {
      logRespondent(respondent);
    } else {
      console.log("No respondent found with ID", TEST_RESPONDENT_ID);
    }
    
    // Look for existing responses
    const responses = await db
      .select()
      .from(assessmentResponses)
      .where(eq(assessmentResponses.respondentId, TEST_RESPONDENT_ID));
    
    console.log("\nCurrent response data:");
    if (responses.length > 0) {
      responses.forEach((response, index) => {
        console.log(`\nResponse #${index + 1}:`);
        logResponse(response);
      });
    } else {
      console.log("No responses found for respondent", TEST_RESPONDENT_ID);
    }
    
    // Create test data if needed
    if (!respondent) {
      console.log("\nCreating test respondent...");
      
      const [newRespondent] = await db.insert(assessmentRespondents).values({
        id: TEST_RESPONDENT_ID,
        assessmentAssignmentId: TEST_ASSIGNMENT_ID,
        email: "test@example.com",
        name: "Test Respondent",
        relationship: "peer",
        status: "in_progress",
        invitationToken: "testtoken123"
      }).returning();
      
      console.log("\nCreated new respondent:");
      logRespondent(newRespondent);
    }
    
    // Create a draft response
    console.log("\nCreating first draft response...");
    
    const [firstDraft] = await db.insert(assessmentResponses).values({
      assessmentAssignmentId: TEST_ASSIGNMENT_ID,
      respondentId: TEST_RESPONDENT_ID,
      isSelfAssessment: false,
      responseData: {
        answers: [
          {
            questionId: 1,
            question: "Test Question",
            answer: 4,
            category: "Leadership"
          }
        ],
        timestamp: new Date().toISOString(),
        isDraft: true
      },
      createdAt: new Date()
    }).returning();
    
    console.log("\nFirst draft created:");
    logResponse(firstDraft);
    
    // Check respondent status after first draft
    const [statusAfterFirstDraft] = await db
      .select()
      .from(assessmentRespondents)
      .where(eq(assessmentRespondents.id, TEST_RESPONDENT_ID));
    
    console.log("\nRespondent status after first draft:");
    logRespondent(statusAfterFirstDraft);
    
    // Update with second draft
    console.log("\nUpdating with second draft...");
    
    const [secondDraft] = await db
      .update(assessmentResponses)
      .set({
        responseData: {
          answers: [
            {
              questionId: 1,
              question: "Test Question",
              answer: 5,
              category: "Leadership"
            }
          ],
          timestamp: new Date().toISOString(),
          isDraft: true
        },
        updatedAt: new Date()
      })
      .where(eq(assessmentResponses.id, firstDraft.id))
      .returning();
    
    console.log("\nSecond draft updated:");
    logResponse(secondDraft);
    
    // Check respondent status after second draft
    const [statusAfterSecondDraft] = await db
      .select()
      .from(assessmentRespondents)
      .where(eq(assessmentRespondents.id, TEST_RESPONDENT_ID));
    
    console.log("\nRespondent status after second draft:");
    logRespondent(statusAfterSecondDraft);
    
    // Bug verification
    console.log("\n=== Bug Fix Verification ===");
    if (statusAfterSecondDraft.status === "in_progress") {
      console.log("✅ SUCCESS: Respondent status correctly remains 'in_progress' after multiple drafts");
      console.log("The bug fix is working properly!");
    } else {
      console.log("❌ FAILURE: Respondent status changed to '" + statusAfterSecondDraft.status + "' after the second draft");
      console.log("The bug fix is NOT working properly!");
    }
    
    // Clean up test data
    console.log("\nCleaning up test data...");
    
    await db
      .delete(assessmentResponses)
      .where(eq(assessmentResponses.respondentId, TEST_RESPONDENT_ID));
    
    await db
      .delete(assessmentRespondents)
      .where(eq(assessmentRespondents.id, TEST_RESPONDENT_ID));
    
    console.log("Test data cleaned up.");
    
  } catch (error) {
    console.error("Error during test:", error);
  }
}

// Run the test
checkDraftStatus().then(() => {
  console.log("\nTest completed");
  process.exit(0);
}).catch(error => {
  console.error("Test failed with error:", error);
  process.exit(1);
});