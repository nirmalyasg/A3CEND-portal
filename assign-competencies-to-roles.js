// Script to assign Lominger competencies to roles randomly
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function assignCompetenciesToRoles() {
  console.log("Starting to assign Lominger competencies to roles...");
  
  try {
    // Get all skills (Lominger competencies)
    const skillsResult = await pool.query('SELECT id, name, category FROM skills ORDER BY id');
    const skills = skillsResult.rows;
    console.log(`Found ${skills.length} skills (Lominger competencies)`);
    
    // Get all roles with their department_id
    const rolesResult = await pool.query('SELECT id, name, department_id FROM roles ORDER BY id');
    const roles = rolesResult.rows;
    console.log(`Found ${roles.length} roles`);
    
    // Get competency areas for mapping
    const competencyAreasResult = await pool.query('SELECT id, name FROM competency_areas');
    const competencyAreas = competencyAreasResult.rows;
    console.log(`Found ${competencyAreas.length} competency areas`);
    
    // Create a skill framework table entry for random skills for each role
    // Each role will get 3-7 random skills
    for (const role of roles) {
      // Delete existing skill framework entries for this role
      await pool.query('DELETE FROM skill_framework WHERE role_id = $1', [role.id]);
      
      // Randomly select 3-7 skills
      const numSkills = Math.floor(Math.random() * 5) + 3; // 3 to 7 skills
      const selectedSkills = [];
      
      // Random selection without duplicates
      while (selectedSkills.length < numSkills && selectedSkills.length < skills.length) {
        const randomIndex = Math.floor(Math.random() * skills.length);
        const skill = skills[randomIndex];
        
        if (!selectedSkills.some(s => s.id === skill.id)) {
          selectedSkills.push(skill);
          
          // Find a matching competency area (or use a random one)
          let competencyAreaId = null;
          if (competencyAreas.length > 0) {
            // Try to find a matching one first based on category or name similarity
            const matchingArea = competencyAreas.find(ca => 
              ca.name.toLowerCase().includes(skill.category?.toLowerCase() || '') ||
              skill.category?.toLowerCase().includes(ca.name.toLowerCase() || '')
            );
            
            if (matchingArea) {
              competencyAreaId = matchingArea.id;
            } else {
              // If no match, use a random one
              competencyAreaId = competencyAreas[Math.floor(Math.random() * competencyAreas.length)].id;
            }
          }
          
          // Add to skill framework table
          const proficiencyLevels = ['foundational', 'intermediate', 'advanced', 'transformative'];
          const randomProficiency = proficiencyLevels[Math.floor(Math.random() * proficiencyLevels.length)];
          const now = new Date();
          
          await pool.query(
            `INSERT INTO skill_framework (
              skill_id, role_id, department_id, competency_area_id, 
              proficiency_level, assessment_criteria, created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
              skill.id, 
              role.id,
              role.department_id,
              competencyAreaId,
              randomProficiency,
              `Example criteria for ${skill.name} at ${randomProficiency} level`,
              now,
              now
            ]
          );
          
          console.log(`Assigned skill ${skill.id} (${skill.name}) to role ${role.id} (${role.name}) at ${randomProficiency} level`);
        }
      }
    }
    
    console.log("Completed assigning competencies to roles!");
  } catch (error) {
    console.error("Error assigning competencies to roles:", error);
  } finally {
    await pool.end();
  }
}

assignCompetenciesToRoles();