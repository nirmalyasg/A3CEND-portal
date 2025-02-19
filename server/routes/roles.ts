import { Router } from "express";
import { getEmployeeSkillMatches } from "../services/skill-matching";
import { storage } from "../storage";

const router = Router();

// Get employees in role and skill matches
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
    const employeesInRole = await storage.employees.findByRoleId(roleId);

    // Calculate skill matches for all other employees not in this role
    const otherEmployees = employees.filter(emp => 
      !employeesInRole.some(empInRole => empInRole.id === emp.id)
    );
    const skillMatches = await getEmployeeSkillMatches(
      roleId,
      roleSkills,
      otherEmployees
    );

    // Format potential matches with employee details and match percentages
    const potentialMatches = await Promise.all(
      skillMatches.map(async (match) => {
        const employee = employees.find(emp => emp.id === match.employeeId);
        if (!employee) return null;
        return {
          employee: {
            id: employee.id,
            name: `${employee.firstName} ${employee.lastName}`,
            email: employee.email,
            skills: employee.skills || [],
          },
          matchPercentage: match.matchPercentage,
        };
      })
    );

    res.json({
      employeesInRole,
      potentialMatches: potentialMatches.filter(Boolean).sort((a, b) => b.matchPercentage - a.matchPercentage),
    });
  } catch (error) {
    console.error("Error getting employee matches:", error);
    res.status(500).json({ error: "Failed to get employee matches" });
  }
});

export default router;