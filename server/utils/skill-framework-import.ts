import { parse } from 'csv-parse';
import { createReadStream } from 'fs';
import { db } from '../db';
import {
  departments,
  roles,
  competencyAreas,
  skills,
  skillFramework,
} from '@shared/schema';
import { eq } from 'drizzle-orm';

interface SkillFrameworkRow {
  Department: string;
  Role: string;
  'Competency Area': string;
  Skill: string;
  'Skill Definition': string;
  'Proficiency Level (FIAT)': string;
  'Assessment Criteria': string;
}

export async function importSkillFramework(filePath: string) {
  const records: SkillFrameworkRow[] = [];

  // Read and parse CSV file
  const parser = createReadStream(filePath).pipe(
    parse({
      columns: true,
      skip_empty_lines: true,
    })
  );

  for await (const record of parser) {
    records.push(record as SkillFrameworkRow);
  }

  // Process departments
  const uniqueDepartments = Array.from(new Set(records.map(r => r.Department)));
  const departmentMap = new Map<string, number>();

  for (const deptName of uniqueDepartments) {
    const existing = await db.select().from(departments).where(eq(departments.name, deptName)).limit(1);

    if (existing.length === 0) {
      const [dept] = await db.insert(departments).values({
        name: deptName,
        description: `Department of ${deptName}`,
      }).returning();
      departmentMap.set(deptName, dept.id);
    } else {
      departmentMap.set(deptName, existing[0].id);
    }
  }

  // Process roles
  const uniqueRoles = Array.from(new Set(records.map(r => JSON.stringify({
    name: r.Role,
    department: r.Department
  }))).map(str => JSON.parse(str)));

  const roleMap = new Map<string, number>();

  for (const { name: roleName, department: deptName } of uniqueRoles) {
    const deptId = departmentMap.get(deptName);
    if (!deptId) continue;

    const existing = await db.select()
      .from(roles)
      .where(eq(roles.name, roleName))
      .limit(1);

    if (existing.length === 0) {
      const [role] = await db.insert(roles).values({
        name: roleName,
        departmentId: deptId,
        description: `${roleName} role in ${deptName}`,
      }).returning();
      roleMap.set(`${deptName}-${roleName}`, role.id);
    } else {
      roleMap.set(`${deptName}-${roleName}`, existing[0].id);
    }
  }

  // Process competency areas
  const uniqueCompetencies = Array.from(new Set(records.map(r => r['Competency Area'])));
  const competencyMap = new Map<string, number>();

  for (const compName of uniqueCompetencies) {
    const existing = await db.select()
      .from(competencyAreas)
      .where(eq(competencyAreas.name, compName))
      .limit(1);

    if (existing.length === 0) {
      const [comp] = await db.insert(competencyAreas).values({
        name: compName,
        description: `${compName} competency area`,
      }).returning();
      competencyMap.set(compName, comp.id);
    } else {
      competencyMap.set(compName, existing[0].id);
    }
  }

  // Process skills
  const uniqueSkills = Array.from(new Set(records.map(r => JSON.stringify({
    name: r.Skill,
    definition: r['Skill Definition']
  }))).map(str => JSON.parse(str)));

  const skillMap = new Map<string, number>();

  for (const { name: skillName, definition } of uniqueSkills) {
    const existing = await db.select()
      .from(skills)
      .where(eq(skills.name, skillName))
      .limit(1);

    if (existing.length === 0) {
      const [skill] = await db.insert(skills).values({
        name: skillName,
        description: skillName,
        definition: definition,
        level: 1, // Default level
        prerequisites: [],
        learningOutcomes: [],
        assessmentCriteria: {
          criteria: [],
          minimumScore: 0,
          evaluationMethods: [],
        },
      }).returning();
      skillMap.set(skillName, skill.id);
    } else {
      skillMap.set(skillName, existing[0].id);
    }
  }

  // Create skill framework entries
  for (const record of records) {
    const deptId = departmentMap.get(record.Department);
    const roleId = roleMap.get(`${record.Department}-${record.Role}`);
    const competencyId = competencyMap.get(record['Competency Area']);
    const skillId = skillMap.get(record.Skill);

    if (!deptId || !roleId || !competencyId || !skillId) continue;

    const existing = await db.select()
      .from(skillFramework)
      .where(
        eq(skillFramework.departmentId, deptId),
        eq(skillFramework.roleId, roleId),
        eq(skillFramework.competencyAreaId, competencyId),
        eq(skillFramework.skillId, skillId)
      )
      .limit(1);

    if (existing.length === 0) {
      await db.insert(skillFramework).values({
        departmentId: deptId,
        roleId: roleId,
        competencyAreaId: competencyId,
        skillId: skillId,
        proficiencyLevel: record['Proficiency Level (FIAT)'],
        assessmentCriteria: record['Assessment Criteria'],
      });
    }
  }

  return {
    departments: uniqueDepartments.length,
    roles: uniqueRoles.length,
    competencies: uniqueCompetencies.length,
    skills: uniqueSkills.length,
    frameworks: records.length,
  };
}