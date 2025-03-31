// Test script to check Ana Garcia (user ID 21) employee data

import { storage } from './server/storage';

async function main() {
  try {
    // Check Ana Garcia's user ID 21 -> employee ID EMP004
    const employee = await storage.getEmployeeByUserId(21);
    
    console.log("Employee lookup test results:");
    console.log("----------------------------");
    console.log("Employee found:", employee ? "Yes" : "No");
    
    if (employee) {
      console.log("Employee ID:", employee.employeeId);
      console.log("Name:", `${employee.firstName} ${employee.lastName}`);
      console.log("Job Title:", employee.jobTitle);
      console.log("Department:", employee.department);
      
      // Now let's directly test enrollments for Ana
      const courseEnrollments = await storage.getEmployeeCourseEnrollments(employee.employeeId);
      console.log("\nCourse enrollments count:", courseEnrollments.length);
      
      if (courseEnrollments.length > 0) {
        console.log("First course enrollment:", courseEnrollments[0]);
      }
    }
    
    process.exit(0);
  } catch (error) {
    console.error("Error during test:", error);
    process.exit(1);
  }
}

main();