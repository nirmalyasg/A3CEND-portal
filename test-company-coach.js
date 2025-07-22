// Test script to verify company coach assignment
import { storage } from './server/storage.js';

async function testCompanyCoachAssignment() {
  try {
    // Test for user ID 103 (nirmpharma)
    const userId = 103;
    
    console.log(`Testing company assignment for user ID: ${userId}`);
    
    // Check if coach is assigned to company
    const isAssigned = await storage.isCoachAssignedToCompany(userId);
    console.log(`Is assigned to company: ${isAssigned}`);
    
    // Get coach record
    const coach = await storage.getCoachByUserId(userId);
    console.log(`Coach record:`, coach ? { id: coach.id, name: coach.name, userId: coach.userId } : 'Not found');
    
    if (coach) {
      // Get company assignments
      const assignments = await storage.getCoachCompanyAssignments(coach.id);
      console.log(`Company assignments:`, assignments);
      
      // Get coach engagements
      const engagements = await storage.getCoachEngagements(coach.id);
      console.log(`Coach engagements count: ${engagements.length}`);
      console.log(`Coach engagements:`, engagements.map(e => ({ id: e.id, title: e.title, type: e.type })));
      
      // Get coach clients
      const clients = await storage.getCoachClients(coach.id);
      console.log(`Coach clients count: ${clients.length}`);
      console.log(`Coach clients:`, clients.map(c => ({ id: c.id, userId: c.userId, role: c.role, engagement: c.engagement })));
    }
    
  } catch (error) {
    console.error('Error testing company coach assignment:', error);
  } finally {
    process.exit(0);
  }
}

testCompanyCoachAssignment();