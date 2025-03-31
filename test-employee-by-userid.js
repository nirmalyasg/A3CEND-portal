/**
 * Small script to test the getEmployeeByUserId method
 */
import { storage } from './server/storage.js';

async function testEmployeeByUserId() {
  try {
    // Test with a known user ID (admin user with ID 1)
    const employee = await storage.getEmployeeByUserId(1);
    console.log("Employee found by user ID 1:", employee);
    
    // Test with a non-admin user (testuser with ID 4)
    const employee2 = await storage.getEmployeeByUserId(4);
    console.log("Employee found by user ID 4:", employee2);
    
    // Test with a non-existent user ID
    const employee3 = await storage.getEmployeeByUserId(999);
    console.log("Employee found by user ID 999:", employee3);
    
  } catch (error) {
    console.error("Test failed:", error);
  }
}

testEmployeeByUserId();