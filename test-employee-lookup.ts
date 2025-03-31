// Test script to verify the getEmployeeByUserId functionality

import { storage } from './server/storage';

async function main() {
  try {
    // Test looking up an employee by user ID 4 (testuser)
    const employee = await storage.getEmployeeByUserId(4);
    
    console.log("Employee lookup test results:");
    console.log("----------------------------");
    console.log("Employee found:", employee ? "Yes" : "No");
    
    if (employee) {
      console.log("Employee ID:", employee.employeeId);
      console.log("Name:", `${employee.firstName} ${employee.lastName}`);
      console.log("Job Title:", employee.jobTitle);
      console.log("Department:", employee.department);
    }
    
    // Now let's test the enrollments API functionality
    const courseEnrollments = employee ? 
      await storage.getEmployeeCourseEnrollments(employee.employeeId) : [];
    
    const webinarEnrollments = employee ?
      await storage.getEmployeeWebinarEnrollments(employee.employeeId) : [];
    
    console.log("\nEnrollment counts:");
    console.log("----------------------------");
    console.log("Course enrollments:", courseEnrollments.length);
    console.log("Webinar enrollments:", webinarEnrollments.length);
    
    // Show enrollment details if any exist
    if (courseEnrollments.length > 0) {
      console.log("\nCourse Enrollment Details:");
      courseEnrollments.forEach((enrollment, index) => {
        console.log(`\nEnrollment #${index + 1}`);
        console.log(`Course ID: ${enrollment.courseId}`);
        console.log(`Status: ${enrollment.status}`);
        console.log(`Progress: ${enrollment.progress}%`);
        console.log(`Assigned By: ${enrollment.assignedBy}`);
        console.log(`Assigned At: ${enrollment.assignedAt}`);
      });
    }
    
    if (webinarEnrollments.length > 0) {
      console.log("\nWebinar Enrollment Details:");
      webinarEnrollments.forEach((enrollment, index) => {
        console.log(`\nEnrollment #${index + 1}`);
        console.log(`Webinar ID: ${enrollment.webinarId}`);
        console.log(`Status: ${enrollment.status}`);
        console.log(`Assigned By: ${enrollment.assignedBy}`);
        console.log(`Assigned At: ${enrollment.assignedAt}`);
      });
    }
    
  } catch (error) {
    console.error("Error during test:", error);
  }
}

main();