import { Router } from "express";
import { getEmployeeSkillMatches } from "../services/skill-matching";
import { storage } from "../storage";

const router = Router();

// Existing routes remain unchanged

// New endpoint to get employees in role and skill matches
router.get("/:id/employee-matches", async (req, res) => {
  try {
    const roleId = parseInt(req.params.id);
    
    // Get role details with skills
    const role = await storage.roles.findById(roleId);
    if (!role) {
      return res.status(404).json({ error: "Role not found" });
    }

    // Get role skills
    const roleSkills = await storage.roleSkills.findByRoleId(roleId);
    
    // Get all employees
    const employees = await storage.employees.findAll();
    
    // Get employees currently in this role
    const employeesInRole = employees.filter(emp => emp.roleId === roleId);
    
    // Calculate skill matches for all other employees
    const otherEmployees = employees.filter(emp => emp.roleId !== roleId);
    const skillMatches = await getEmployeeSkillMatches(
      roleId,
      roleSkills,
      otherEmployees
    );

    // Combine employee data with match percentages
    const matchesWithDetails = await Promise.all(
      skillMatches.map(async (match) => {
        const employee = employees.find(emp => emp.id === match.employeeId);
        return {
          employee,
          matchPercentage: match.matchPercentage,
        };
      })
    );

    res.json({
      employeesInRole,
      potentialMatches: matchesWithDetails,
    });
  } catch (error) {
    console.error("Error getting employee matches:", error);
    res.status(500).json({ error: "Failed to get employee matches" });
  }
});

export default router;
