/**
 * Test script to verify the bug fix for 360 assessment draft submissions
 * This script tests the behavior when saving a draft multiple times
 */

import { db } from './server/db.js';
import { assessmentRespondents, assessmentResponses } from './shared/schema.js';
import { eq } from 'drizzle-orm';

async function testDraftSubmission() {
  console.log('Starting test for draft submission bug fix...');
  
  try {
    // 1. First, we'll create a test respondent
    const testRespondentId = 999; // Use a high ID to avoid conflicts
    const testAssignmentId = 998; // Use a high ID to avoid conflicts
    
    // Check if test respondent already exists (for repeat runs)
    const existingRespondent = await db
      .select()
      .from(assessmentRespondents)
      .where(eq(assessmentRespondents.id, testRespondentId));
      
    if (existingRespondent.length === 0) {
      console.log('Creating test respondent...');
      await db.insert(assessmentRespondents).values({
        id: testRespondentId,
        assessmentAssignmentId: testAssignmentId,
        email: 'test@example.com',
        name: 'Test Respondent',
        relationship: 'peer',
        status: 'in_progress',
        invitationToken: 'testtoken123',
        createdAt: new Date()
      });
      console.log('Test respondent created.');
    } else {
      console.log('Test respondent already exists, using existing record.');
      
      // Reset respondent status to in_progress to start fresh
      await db
        .update(assessmentRespondents)
        .set({ status: 'in_progress' })
        .where(eq(assessmentRespondents.id, testRespondentId));
      console.log('Reset respondent status to in_progress');
    }
    
    // 2. Delete any existing responses for this test
    await db
      .delete(assessmentResponses)
      .where(eq(assessmentResponses.respondentId, testRespondentId));
    console.log('Deleted any existing test responses');
    
    // 3. Create the first draft submission
    console.log('Creating first draft submission...');
    const [firstDraft] = await db.insert(assessmentResponses).values({
      assessmentAssignmentId: testAssignmentId,
      respondentId: testRespondentId,
      isSelfAssessment: false,
      responseData: {
        answers: [
          {
            questionId: 1,
            question: 'Test Question 1',
            answer: 4,
            category: 'Leadership'
          }
        ],
        timestamp: new Date().toISOString(),
        isDraft: true // First draft
      },
      submittedAt: null, // null for drafts
      createdAt: new Date()
    }).returning();
    
    console.log('First draft created:', {
      id: firstDraft.id,
      isDraft: firstDraft.responseData.isDraft,
      submittedAt: firstDraft.submittedAt
    });
    
    // 4. Get the respondent status after first draft
    const [statusAfterFirstDraft] = await db
      .select()
      .from(assessmentRespondents)
      .where(eq(assessmentRespondents.id, testRespondentId));
    
    console.log('Respondent status after first draft:', statusAfterFirstDraft.status);
    console.log('Expected status: in_progress');
    
    // 5. Update the response (simulate second draft submission)
    console.log('Creating second draft submission...');
    const [secondDraft] = await db
      .update(assessmentResponses)
      .set({
        responseData: {
          answers: [
            {
              questionId: 1,
              question: 'Test Question 1',
              answer: 5, // Changed answer
              category: 'Leadership'
            }
          ],
          timestamp: new Date().toISOString(),
          isDraft: true // Still a draft
        },
        updatedAt: new Date()
      })
      .where(eq(assessmentResponses.id, firstDraft.id))
      .returning();
    
    console.log('Second draft updated:', {
      id: secondDraft.id,
      isDraft: secondDraft.responseData.isDraft,
      submittedAt: secondDraft.submittedAt
    });
    
    // 6. Get the respondent status after second draft
    const [statusAfterSecondDraft] = await db
      .select()
      .from(assessmentRespondents)
      .where(eq(assessmentRespondents.id, testRespondentId));
    
    console.log('Respondent status after second draft:', statusAfterSecondDraft.status);
    console.log('Expected status: in_progress');
    
    // 7. Final submission (not a draft)
    console.log('Creating final submission...');
    const [finalSubmission] = await db
      .update(assessmentResponses)
      .set({
        responseData: {
          answers: [
            {
              questionId: 1,
              question: 'Test Question 1',
              answer: 5,
              category: 'Leadership'
            }
          ],
          timestamp: new Date().toISOString(),
          isDraft: false // Final submission
        },
        submittedAt: new Date(), // Set submission time for final
        updatedAt: new Date()
      })
      .where(eq(assessmentResponses.id, firstDraft.id))
      .returning();
    
    console.log('Final submission updated:', {
      id: finalSubmission.id,
      isDraft: finalSubmission.responseData.isDraft,
      submittedAt: finalSubmission.submittedAt
    });
    
    // 8. Get the respondent status after final submission
    const [statusAfterFinal] = await db
      .select()
      .from(assessmentRespondents)
      .where(eq(assessmentRespondents.id, testRespondentId));
    
    console.log('Respondent status after final:', statusAfterFinal.status);
    console.log('Expected status: completed');
    
    // 9. Run the test through the storage API
    const { storage } = await import('./server/storage.js');
    
    // Reset for API test
    await db
      .update(assessmentRespondents)
      .set({ status: 'in_progress' })
      .where(eq(assessmentRespondents.id, testRespondentId));
      
    await db
      .delete(assessmentResponses)
      .where(eq(assessmentResponses.respondentId, testRespondentId));
    
    console.log('\n--- Testing through storage API ---');
    
    // First draft through API
    console.log('Submitting first draft through API...');
    const apiFirstDraft = await storage.submitAssessmentResponse({
      assessmentAssignmentId: testAssignmentId,
      respondentId: testRespondentId,
      isSelfAssessment: false,
      responseData: {
        answers: [
          {
            questionId: 1,
            question: 'Test Question 1',
            answer: 4,
            category: 'Leadership'
          }
        ],
        timestamp: new Date().toISOString(),
        isDraft: true
      }
    });
    
    console.log('API first draft result:', {
      id: apiFirstDraft.id,
      isDraft: apiFirstDraft.responseData.isDraft,
      submittedAt: apiFirstDraft.submittedAt
    });
    
    // Get status after API first draft
    const [statusAfterApiFirstDraft] = await db
      .select()
      .from(assessmentRespondents)
      .where(eq(assessmentRespondents.id, testRespondentId));
    
    console.log('Respondent status after API first draft:', statusAfterApiFirstDraft.status);
    console.log('Expected status: in_progress');
    
    // Second draft through API
    console.log('Submitting second draft through API...');
    const apiSecondDraft = await storage.submitAssessmentResponse({
      assessmentAssignmentId: testAssignmentId,
      respondentId: testRespondentId,
      isSelfAssessment: false,
      responseData: {
        answers: [
          {
            questionId: 1,
            question: 'Test Question 1',
            answer: 5,
            category: 'Leadership'
          }
        ],
        timestamp: new Date().toISOString(),
        isDraft: true
      }
    });
    
    console.log('API second draft result:', {
      id: apiSecondDraft.id,
      isDraft: apiSecondDraft.responseData.isDraft,
      submittedAt: apiSecondDraft.submittedAt
    });
    
    // Get status after API second draft
    const [statusAfterApiSecondDraft] = await db
      .select()
      .from(assessmentRespondents)
      .where(eq(assessmentRespondents.id, testRespondentId));
    
    console.log('Respondent status after API second draft:', statusAfterApiSecondDraft.status);
    console.log('Expected status: in_progress');
    
    // Clean up test data
    console.log('\nCleaning up test data...');
    await db
      .delete(assessmentResponses)
      .where(eq(assessmentResponses.respondentId, testRespondentId));
      
    await db
      .delete(assessmentRespondents)
      .where(eq(assessmentRespondents.id, testRespondentId));
    
    console.log('Test data cleanup complete.');
    
    // Summary of test
    console.log('\n=== Test Summary ===');
    console.log(`Direct DB testing - multiple drafts kept status as "in_progress": ${statusAfterSecondDraft.status === 'in_progress' ? 'PASS' : 'FAIL'}`);
    console.log(`API testing - multiple drafts kept status as "in_progress": ${statusAfterApiSecondDraft.status === 'in_progress' ? 'PASS' : 'FAIL'}`);
    
    if (statusAfterSecondDraft.status === 'in_progress' && statusAfterApiSecondDraft.status === 'in_progress') {
      console.log('\n✅ Bug fix verification: PASSED - The fix is working correctly!');
    } else {
      console.log('\n❌ Bug fix verification: FAILED - The fix is not working correctly.');
    }
    
  } catch (error) {
    console.error('Error during test:', error);
  }
}

testDraftSubmission()
  .then(() => {
    console.log('Test completed');
    process.exit(0);
  })
  .catch(error => {
    console.error('Test failed with error:', error);
    process.exit(1);
  });