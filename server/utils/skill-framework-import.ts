import { parse } from 'csv-parse/sync';
import { readFileSync } from 'fs';
import { db } from '../db';
import {
  departments,
  roles,
  competencyAreas,
  skills,
  skillFramework,
  detailedSkills,
} from '@shared/schema';
import { and, eq } from 'drizzle-orm';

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
  try {
    // Read CSV file synchronously
    const fileContent = readFileSync(filePath, 'utf-8');
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    }) as SkillFrameworkRow[];

    console.log('Successfully parsed records:', records.length);
    console.log('Sample record:', records[0]);

    // Process departments
    const uniqueDepartments = Array.from(new Set(records.map(r => r.Department)));
    const departmentMap = new Map<string, number>();

    for (const deptName of uniqueDepartments) {
      let dept = await db.select().from(departments).where(eq(departments.name, deptName)).limit(1);

      if (dept.length === 0) {
        const [newDept] = await db.insert(departments).values({
          name: deptName,
          description: `Department of ${deptName}`,
        }).returning();
        departmentMap.set(deptName, newDept.id);
        console.log('Created new department:', newDept);
      } else {
        departmentMap.set(deptName, dept[0].id);
        console.log('Found existing department:', dept[0]);
      }
    }

    console.log('Processed departments:', departmentMap.size);

    // Process roles
    const uniqueRoleKeys = Array.from(new Set(records.map(r => `${r.Department}:${r.Role}`)));
    const roleMap = new Map<string, number>();

    for (const roleKey of uniqueRoleKeys) {
      const [deptName, roleName] = roleKey.split(':');
      const deptId = departmentMap.get(deptName);
      if (!deptId) {
        console.error('Department not found for role:', deptName, roleName);
        continue;
      }

      let role = await db.select()
        .from(roles)
        .where(and(
          eq(roles.name, roleName),
          eq(roles.departmentId, deptId)
        ))
        .limit(1);

      if (role.length === 0) {
        const [newRole] = await db.insert(roles).values({
          name: roleName,
          departmentId: deptId,
          description: `${roleName} role in ${deptName}`,
        }).returning();
        roleMap.set(roleKey, newRole.id);
        console.log('Created new role:', { roleName, departmentId: deptId, roleId: newRole.id });
      } else {
        roleMap.set(roleKey, role[0].id);
        console.log('Found existing role:', { roleName, departmentId: deptId, roleId: role[0].id });
      }
    }

    console.log('Processed roles:', roleMap.size);

    // Process competency areas
    const uniqueCompetencies = Array.from(new Set(records.map(r => r['Competency Area'])));
    const competencyMap = new Map<string, number>();

    for (const compName of uniqueCompetencies) {
      let comp = await db.select()
        .from(competencyAreas)
        .where(eq(competencyAreas.name, compName))
        .limit(1);

      if (comp.length === 0) {
        const [newComp] = await db.insert(competencyAreas).values({
          name: compName,
          description: `${compName} competency area`,
        }).returning();
        competencyMap.set(compName, newComp.id);
        console.log('Created new competency area:', newComp);
      } else {
        competencyMap.set(compName, comp[0].id);
        console.log('Found existing competency area:', comp[0]);
      }
    }

    console.log('Processed competencies:', competencyMap.size);

    // Process skills
    const uniqueSkillKeys = Array.from(new Set(records.map(r => `${r.Skill}___${r['Skill Definition']}`)));
    const skillMap = new Map<string, number>();

    for (const skillKey of uniqueSkillKeys) {
      const [name, definition] = skillKey.split('___');

      let skill = await db.select()
        .from(skills)
        .where(eq(skills.name, name))
        .limit(1);

      if (skill.length === 0) {
        const [newSkill] = await db.insert(skills).values({
          name,
          description: name,
          definition,
          level: 1,
          prerequisites: [],
          learningOutcomes: [],
          assessmentCriteria: {
            criteria: [],
            minimumScore: 0,
            evaluationMethods: [],
          },
        }).returning();
        skillMap.set(name, newSkill.id);
        console.log('Created new skill:', newSkill);
      } else {
        skillMap.set(name, skill[0].id);
        console.log('Found existing skill:', skill[0]);
      }
    }

    console.log('Processed skills:', skillMap.size);

    // Create skill framework entries
    const frameworkEntries = [];
    for (const record of records) {
      const deptId = departmentMap.get(record.Department);
      const roleId = roleMap.get(`${record.Department}:${record.Role}`);
      const competencyId = competencyMap.get(record['Competency Area']);
      const skillId = skillMap.get(record.Skill);

      if (!deptId || !roleId || !competencyId || !skillId) {
        console.warn('Skipping record due to missing IDs:', record);
        continue;
      }

      let existing = await db.select()
        .from(skillFramework)
        .where(and(
          eq(skillFramework.departmentId, deptId),
          eq(skillFramework.roleId, roleId),
          eq(skillFramework.competencyAreaId, competencyId),
          eq(skillFramework.skillId, skillId)
        ))
        .limit(1);

      if (existing.length === 0) {
        frameworkEntries.push({
          departmentId: deptId,
          roleId: roleId,
          competencyAreaId: competencyId,
          skillId: skillId,
          proficiencyLevel: record['Proficiency Level (FIAT)'],
          assessmentCriteria: record['Assessment Criteria'],
        });
      }
    }

    console.log('Framework entries to insert:', frameworkEntries.length);

    if (frameworkEntries.length > 0) {
      await db.insert(skillFramework).values(frameworkEntries);
      console.log('Framework entries inserted successfully.');
    }

    return {
      departments: uniqueDepartments.length,
      roles: uniqueRoleKeys.length,
      competencies: uniqueCompetencies.length,
      skills: uniqueSkillKeys.length,
      frameworks: frameworkEntries.length,
    };
  } catch (error) {
    console.error('Error in importSkillFramework:', error);
    throw error;
  }
}

export async function initializeDetailedSkills() {
  try {
    // Get all skills
    const allSkills = await db.select().from(skills);

    for (const mainSkill of allSkills) {
      let detailedSkillsData = [];

      switch (mainSkill.name) {
        case 'Data Analysis':
          detailedSkillsData = [
            {
              name: 'Statistical Analysis Methods',
              description: 'Apply statistical methods to analyze data',
              proficiencyLevels: {
                foundational: 'Basic understanding of descriptive statistics',
                intermediate: 'Apply inferential statistics and hypothesis testing',
                advanced: 'Advanced statistical modeling and analysis',
                transformative: 'Innovative statistical approaches and methodologies'
              },
              assessmentCriteria: {
                foundational: ['Can calculate basic statistics', 'Understands data distributions'],
                intermediate: ['Can perform hypothesis testing', 'Understands confidence intervals'],
                advanced: ['Can build complex statistical models', 'Advanced regression analysis'],
                transformative: ['Creates new statistical methodologies', 'Leads statistical initiatives']
              }
            },
            {
              name: 'Data Cleaning and Preparation',
              description: 'Clean and prepare data for analysis',
              proficiencyLevels: {
                foundational: 'Basic data cleaning techniques',
                intermediate: 'Advanced data preparation methods',
                advanced: 'Complex data transformation',
                transformative: 'Automated data cleaning pipelines'
              },
              assessmentCriteria: {
                foundational: ['Can identify data quality issues', 'Basic data cleaning'],
                intermediate: ['Handles missing data appropriately', 'Data validation'],
                advanced: ['Creates data cleaning workflows', 'Complex transformations'],
                transformative: ['Designs automated cleaning systems', 'Sets data quality standards']
              }
            }
          ];
          break;

        case 'Data Visualization':
          detailedSkillsData = [
            {
              name: 'Chart Creation and Design',
              description: 'Create effective visual representations of data',
              proficiencyLevels: {
                foundational: 'Create basic charts and graphs',
                intermediate: 'Design interactive visualizations',
                advanced: 'Build complex dashboards',
                transformative: 'Develop innovative visualization techniques'
              },
              assessmentCriteria: {
                foundational: ['Can create basic charts', 'Understands data visualization principles'],
                intermediate: ['Creates interactive charts', 'Applies visualization best practices'],
                advanced: ['Builds complex dashboards', 'Optimizes visualization performance'],
                transformative: ['Innovates visualization methods', 'Sets visualization standards']
              }
            },
            {
              name: 'Data Storytelling',
              description: 'Communicate insights through visual narratives',
              proficiencyLevels: {
                foundational: 'Basic data presentation skills',
                intermediate: 'Create compelling data stories',
                advanced: 'Advanced narrative techniques',
                transformative: 'Innovative storytelling approaches'
              },
              assessmentCriteria: {
                foundational: ['Can present basic findings', 'Creates simple narratives'],
                intermediate: ['Develops engaging presentations', 'Crafts data stories'],
                advanced: ['Masters advanced storytelling', 'Leads data presentations'],
                transformative: ['Pioneers storytelling methods', 'Influences industry standards']
              }
            }
          ];
          break;

        case 'Statistical Analysis':
          detailedSkillsData = [
            {
              name: 'Hypothesis Testing',
              description: 'Apply statistical tests to validate hypotheses',
              proficiencyLevels: {
                foundational: 'Understand basic statistical tests',
                intermediate: 'Apply various statistical methods',
                advanced: 'Design complex statistical experiments',
                transformative: 'Develop new statistical methodologies'
              },
              assessmentCriteria: {
                foundational: ['Can perform t-tests', 'Understands p-values'],
                intermediate: ['Applies ANOVA', 'Uses multiple testing corrections'],
                advanced: ['Designs experiments', 'Develops testing frameworks'],
                transformative: ['Creates new methods', 'Leads statistical initiatives']
              }
            },
            {
              name: 'Regression Analysis',
              description: 'Perform various types of regression analysis',
              proficiencyLevels: {
                foundational: 'Basic linear regression',
                intermediate: 'Multiple regression techniques',
                advanced: 'Advanced regression models',
                transformative: 'Innovative regression approaches'
              },
              assessmentCriteria: {
                foundational: ['Understands linear regression', 'Basic model fitting'],
                intermediate: ['Multiple regression analysis', 'Model diagnostics'],
                advanced: ['Complex regression models', 'Model optimization'],
                transformative: ['Develops new methods', 'Sets industry standards']
              }
            }
          ];
          break;
        case 'Data Governance':
          detailedSkillsData = [
            {
              name: 'Data Quality Management',
              description: 'Ensure and maintain data quality standards',
              proficiencyLevels: {
                foundational: 'Basic data quality concepts',
                intermediate: 'Quality monitoring and reporting',
                advanced: 'Quality framework implementation',
                transformative: 'Enterprise data quality strategy'
              },
              assessmentCriteria: {
                foundational: ['Understands data quality dimensions', 'Basic quality checks'],
                intermediate: ['Implements quality metrics', 'Creates quality reports'],
                advanced: ['Develops quality frameworks', 'Leads quality initiatives'],
                transformative: ['Designs enterprise solutions', 'Sets industry standards']
              }
            },
            {
              name: 'Data Security and Compliance',
              description: 'Manage data security and regulatory compliance',
              proficiencyLevels: {
                foundational: 'Basic security principles',
                intermediate: 'Security implementation',
                advanced: 'Security architecture',
                transformative: 'Security innovation'
              },
              assessmentCriteria: {
                foundational: ['Understands security basics', 'Follows protocols'],
                intermediate: ['Implements security measures', 'Monitors compliance'],
                advanced: ['Designs security systems', 'Leads compliance'],
                transformative: ['Innovates security solutions', 'Sets security standards']
              }
            }
          ];
          break;
        case 'Business Intelligence':
          detailedSkillsData = [
            {
              name: 'BI Tool Expertise',
              description: 'Utilize BI tools for data analysis and reporting',
              proficiencyLevels: {
                foundational: 'Basic BI tool usage',
                intermediate: 'Advanced reporting',
                advanced: 'Complex dashboard creation',
                transformative: 'BI architecture design'
              },
              assessmentCriteria: {
                foundational: ['Creates basic reports', 'Uses standard features'],
                intermediate: ['Builds complex reports', 'Creates dashboards'],
                advanced: ['Develops enterprise solutions', 'Optimizes performance'],
                transformative: ['Architects BI solutions', 'Sets best practices']
              }
            },
            {
              name: 'KPI Development',
              description: 'Design and implement key performance indicators',
              proficiencyLevels: {
                foundational: 'Basic KPI concepts',
                intermediate: 'KPI development',
                advanced: 'Strategic KPI design',
                transformative: 'Enterprise KPI framework'
              },
              assessmentCriteria: {
                foundational: ['Understands KPI basics', 'Tracks metrics'],
                intermediate: ['Develops KPIs', 'Creates scorecards'],
                advanced: ['Designs KPI strategies', 'Leads implementation'],
                transformative: ['Innovates measurement systems', 'Sets standards']
              }
            }
          ];
          break;
        case 'Communication':
          detailedSkillsData = [
            {
              name: 'Written Communication',
              description: 'Clearly and concisely communicate information in writing',
              proficiencyLevels: {
                foundational: 'Basic writing skills',
                intermediate: 'Clear and concise writing',
                advanced: 'Persuasive writing',
                transformative: 'Exceptional written communication'
              },
              assessmentCriteria: {
                foundational: ['Writes grammatically correct sentences', 'Conveys basic information'],
                intermediate: ['Writes clear and concise reports', 'Adapts writing style to audience'],
                advanced: ['Writes persuasive and impactful content', 'Creates compelling narratives'],
                transformative: ['Masterful writer', 'Shapes communication standards']
              }
            },
            {
              name: 'Verbal Communication',
              description: 'Effectively communicate information verbally',
              proficiencyLevels: {
                foundational: 'Basic verbal communication skills',
                intermediate: 'Clear and concise speaking',
                advanced: 'Engaging and persuasive speaking',
                transformative: 'Exceptional verbal communication'
              },
              assessmentCriteria: {
                foundational: ['Speaks clearly and audibly', 'Conveys basic information'],
                intermediate: ['Presents information effectively', 'Adapts speaking style to audience'],
                advanced: ['Delivers engaging and persuasive presentations', 'Commands attention'],
                transformative: ['Masterful speaker', 'Shapes communication standards']
              }
            }
          ];
          break;
        case 'Machine Learning':
          detailedSkillsData = [
            {
              name: 'Model Development',
              description: 'Develop and train machine learning models',
              proficiencyLevels: {
                foundational: 'Basic ML concepts',
                intermediate: 'Model implementation',
                advanced: 'Complex model development',
                transformative: 'Novel algorithm design'
              },
              assessmentCriteria: {
                foundational: ['Understands ML basics', 'Uses standard models'],
                intermediate: ['Implements ML models', 'Tunes parameters'],
                advanced: ['Develops custom models', 'Optimizes performance'],
                transformative: ['Creates new algorithms', 'Advances ML field']
              }
            },
            {
              name: 'Feature Engineering',
              description: 'Create and select features for ML models',
              proficiencyLevels: {
                foundational: 'Basic feature concepts',
                intermediate: 'Feature development',
                advanced: 'Advanced feature engineering',
                transformative: 'Innovative feature design'
              },
              assessmentCriteria: {
                foundational: ['Creates basic features', 'Understands importance'],
                intermediate: ['Develops complex features', 'Selection methods'],
                advanced: ['Designs feature systems', 'Optimization'],
                transformative: ['Innovates techniques', 'Sets standards']
              }
            }
          ];
          break;
        case 'Predictive Analytics':
          detailedSkillsData = [
            {
              name: 'Predictive Modeling',
              description: 'Build models to predict future outcomes',
              proficiencyLevels: {
                foundational: 'Basic predictive modeling concepts',
                intermediate: 'Model implementation and evaluation',
                advanced: 'Advanced predictive modeling techniques',
                transformative: 'Develop novel prediction methods'
              },
              assessmentCriteria: {
                foundational: ['Understands basic prediction methods', 'Builds simple models'],
                intermediate: ['Implements predictive models', 'Evaluates model performance'],
                advanced: ['Develops complex models', 'Optimizes model accuracy'],
                transformative: ['Creates new prediction methods', 'Advances field']
              }
            },
            {
              name: 'Forecasting Techniques',
              description: 'Apply time series analysis and forecasting methods',
              proficiencyLevels: {
                foundational: 'Basic forecasting methods',
                intermediate: 'Time series analysis',
                advanced: 'Advanced forecasting techniques',
                transformative: 'Develop innovative forecasting methods'
              },
              assessmentCriteria: {
                foundational: ['Understands forecasting basics', 'Applies simple methods'],
                intermediate: ['Performs time series analysis', 'Evaluates forecast accuracy'],
                advanced: ['Develops complex forecast models', 'Optimizes forecast accuracy'],
                transformative: ['Creates new forecasting methods', 'Advances field']
              }
            }
          ];
          break;
        case 'Demand Forecasting':
          detailedSkillsData = [
            {
              name: 'Demand Pattern Analysis',
              description: 'Analyze historical demand data to identify patterns',
              proficiencyLevels: {
                foundational: 'Basic demand pattern identification',
                intermediate: 'Demand pattern analysis techniques',
                advanced: 'Advanced demand pattern analysis',
                transformative: 'Develop new demand pattern analysis methods'
              },
              assessmentCriteria: {
                foundational: ['Identifies basic demand patterns', 'Uses simple methods'],
                intermediate: ['Applies demand analysis techniques', 'Interprets results'],
                advanced: ['Develops complex demand analysis methods', 'Optimizes accuracy'],
                transformative: ['Creates new analysis methods', 'Advances field']
              }
            },
            {
              name: 'Forecasting Model Selection',
              description: 'Select appropriate forecasting models for demand prediction',
              proficiencyLevels: {
                foundational: 'Basic forecasting model selection',
                intermediate: 'Model selection techniques',
                advanced: 'Advanced forecasting model selection',
                transformative: 'Develop new model selection methods'
              },
              assessmentCriteria: {
                foundational: ['Selects simple forecasting models', 'Understands limitations'],
                intermediate: ['Applies model selection techniques', 'Justifies choice'],
                advanced: ['Develops advanced model selection methods', 'Optimizes selection'],
                transformative: ['Creates new selection methods', 'Advances field']
              }
            }
          ];
          break;

        // Add more cases for other skills...
      }

      // Insert detailed skills for this main skill
      for (const detailedSkill of detailedSkillsData) {
        const existingSkill = await db
          .select()
          .from(detailedSkills)
          .where(and(
            eq(detailedSkills.skillId, mainSkill.id),
            eq(detailedSkills.name, detailedSkill.name)
          ));

        if (existingSkill.length === 0) {
          await db.insert(detailedSkills).values({
            skillId: mainSkill.id,
            name: detailedSkill.name,
            description: detailedSkill.description,
            proficiencyLevels: detailedSkill.proficiencyLevels,
            assessmentCriteria: detailedSkill.assessmentCriteria,
          });
          console.log(`Added detailed skill: ${detailedSkill.name} for ${mainSkill.name}`);
        }
      }
    }

    return {
      success: true,
      message: 'Detailed skills initialized successfully for all main skills',
    };
  } catch (error) {
    console.error('Error initializing detailed skills:', error);
    throw error;
  }
}