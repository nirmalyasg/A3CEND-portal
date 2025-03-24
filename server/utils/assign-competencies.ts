/**
 * Script to assign Lominger competencies to roles randomly
 */
import { Pool } from 'pg';
import { db } from '../db';
import { skills, roles, competencyAreas, skillFramework } from '../../shared/schema';
import { eq } from 'drizzle-orm';

export async function assignCompetenciesToRoles() {
  console.log("Starting to assign Lominger competencies to roles...");
  
  try {
    // Get all skills (Lominger competencies)
    const lomingerSkills = await db.select().from(skills).where(eq(skills.isLomingerCompetency, true));
    console.log(`Found ${lomingerSkills.length} Lominger competencies`);
    
    // Get all roles with their department_id
    const allRoles = await db.select().from(roles);
    console.log(`Found ${allRoles.length} roles`);
    
    // Get competency areas for mapping
    const allCompetencyAreas = await db.select().from(competencyAreas);
    console.log(`Found ${allCompetencyAreas.length} competency areas`);
    
    // Create a skill framework table entry for random skills for each role
    // Each role will get 3-7 random skills
    let assignmentsCreated = 0;
    
    for (const role of allRoles) {
      // Delete existing skill framework entries for this role
      await db.delete(skillFramework).where(eq(skillFramework.roleId, role.id));
      
      // Randomly select 3-7 skills
      const numSkills = Math.floor(Math.random() * 5) + 3; // 3 to 7 skills
      const selectedSkills: typeof lomingerSkills = [];
      
      // Random selection without duplicates
      while (selectedSkills.length < numSkills && selectedSkills.length < lomingerSkills.length) {
        const randomIndex = Math.floor(Math.random() * lomingerSkills.length);
        const skill = lomingerSkills[randomIndex];
        
        if (!selectedSkills.some(s => s.id === skill.id)) {
          selectedSkills.push(skill);
          
          // Find a matching competency area (or use a random one)
          let competencyAreaId = null;
          if (allCompetencyAreas.length > 0) {
            // Try to find a matching one first based on category or name similarity
            const matchingArea = allCompetencyAreas.find(ca => 
              ca.name?.toLowerCase().includes(skill.category?.toLowerCase() || '') ||
              skill.category?.toLowerCase().includes(ca.name?.toLowerCase() || '')
            );
            
            if (matchingArea) {
              competencyAreaId = matchingArea.id;
            } else {
              // If no match, use a random one
              competencyAreaId = allCompetencyAreas[Math.floor(Math.random() * allCompetencyAreas.length)].id;
            }
          }
          
          // Add to skill framework table
          const proficiencyLevels = ['foundational', 'intermediate', 'advanced', 'transformative'];
          const randomProficiency = proficiencyLevels[Math.floor(Math.random() * proficiencyLevels.length)];
          const now = new Date();
          
          await db.insert(skillFramework).values({
            skill_id: skill.id,
            role_id: role.id,
            department_id: role.departmentId,
            competency_area_id: competencyAreaId || undefined,
            proficiency_level: randomProficiency,
            assessment_criteria: `Example criteria for ${skill.name} at ${randomProficiency} level`,
            created_at: now,
            updated_at: now
          });
          
          assignmentsCreated++;
          console.log(`Assigned skill ${skill.id} (${skill.name}) to role ${role.id} (${role.name}) at ${randomProficiency} level`);
        }
      }
    }
    
    console.log(`Completed assigning ${assignmentsCreated} competencies to ${allRoles.length} roles!`);
    return {
      success: true,
      rolesProcessed: allRoles.length,
      assignmentsCreated: assignmentsCreated
    };
  } catch (error: any) {
    console.error("Error assigning competencies to roles:", error);
    return {
      success: false,
      error: error.message || "Unknown error occurred"
    };
  }
}