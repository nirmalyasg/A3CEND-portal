import express from 'express';
import { analyzeJobDescription } from '../services/openai-service';
import { uploadFileToS3, getFileContentFromS3, testBucketPath, testFolderCreation, testS3Connection, testUpload } from '../utils/s3';
import fileUpload from 'express-fileupload';
import { db } from '../db';
import { eq, and } from 'drizzle-orm';
import { roles, departments, skillFramework, competencyAreas, skills, detailedSkills } from '@shared/schema';
import { requireAuth, requireAdmin } from '../middleware/auth';

const router = express.Router();

// Middleware to handle file uploads
router.use(fileUpload({
  createParentPath: true,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  useTempFiles: true,
  tempFileDir: '/tmp/',
  debug: true
}));

// Upload JD document
router.post('/upload-jd', requireAuth, requireAdmin, async (req, res) => {
  try {
    console.log('Starting file upload process...');
    console.log('Request files:', req.files);
    console.log('Request body:', req.body);

    if (!req.files || !req.files.jdFile) {
      console.error('No file uploaded');
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    const file = req.files.jdFile as fileUpload.UploadedFile;
    console.log('File received:', {
      name: file.name,
      size: file.size,
      mimetype: file.mimetype
    });

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        error: 'File size must be less than 5MB'
      });
    }

    // Validate file type
    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
    if (!allowedTypes.includes(file.mimetype)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid file type. Please upload a PDF, DOC, DOCX, or TXT file'
      });
    }

    const username = req.user?.username || 'anonymous';
    let s3Response;

    try {
      // Upload to S3
      console.log('Attempting S3 upload...');
      s3Response = await uploadFileToS3(
        file.data,
        file.name,
        file.mimetype,
        username,
        req.user?.id || 0,
        file.name,
        'job-descriptions'
      );
      console.log('S3 upload successful:', s3Response);
    } catch (uploadError) {
      console.error('S3 upload error:', uploadError);
      return res.status(500).json({
        success: false,
        error: uploadError instanceof Error ? uploadError.message : 'Failed to upload file to S3'
      });
    }

    if (!s3Response?.fileKey) {
      return res.status(500).json({
        success: false,
        error: 'Failed to get file key from S3'
      });
    }

    try {
      // Get file content for analysis
      console.log('Retrieving file content from S3...');
      const fileContent = await getFileContentFromS3(s3Response.fileKey);
      console.log('File content retrieved successfully');

      // Analyze the content
      console.log('Starting job description analysis...');
      const analysis = await analyzeJobDescription(fileContent);
      console.log('Job description analysis completed');

      return res.json({
        success: true,
        fileKey: s3Response.fileKey,
        url: s3Response.url,
        analysis
      });
    } catch (analysisError) {
      // Even if analysis fails, we've successfully uploaded the file
      console.error('Error during content analysis:', analysisError);
      return res.json({
        success: true,
        fileKey: s3Response.fileKey,
        url: s3Response.url,
        error: 'File uploaded successfully, but analysis failed'
      });
    }
  } catch (error) {
    console.error('Error uploading JD:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to upload JD'
    });
  }
});

router.post('/roles/analyze-job-description', requireAuth, requireAdmin, async (req, res) => {
  // Set timeout to 2 minutes
  req.setTimeout(120000);

  try {
    const { jobDescription } = req.body;

    if (!jobDescription || typeof jobDescription !== 'string' || jobDescription.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Valid job description is required'
      });
    }

    // Handle request aborted
    req.on('close', () => {
      console.log('Request closed by client');
    });

    console.log('Starting job description analysis...');
    const analysis = await analyzeJobDescription(jobDescription);

    console.log('Analysis result:', analysis);
    return res.json({
      success: true,
      data: analysis
    });
  } catch (error) {
    console.error('Error analyzing job description:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to analyze job description'
    });
  }
});

// Update the project role creation endpoint to handle analyzed job description data
router.post('/roles/project', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, description, departmentId, analyzedData } = req.body;

    if (!name || !description || !departmentId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    // Verify department exists
    const department = await db.query.departments.findFirst({
      where: eq(departments.id, departmentId)
    });

    if (!department) {
      return res.status(404).json({
        success: false,
        error: 'Department not found'
      });
    }

    // Start a transaction to ensure data consistency
    return await db.transaction(async (tx) => {
      // 1. Create the role
      const [newRole] = await tx.insert(roles).values({
        name,
        description,
        departmentId,
        isProjectRole: true
      }).returning();

      if (analyzedData) {
        // 2. Process skills and competency areas
        for (const [areaName, areaSkills] of Object.entries(analyzedData.competencyAreas || {})) {
          // Create or find competency area
          const [competencyArea] = await tx.insert(competencyAreas)
            .values({
              name: areaName,
              description: `${areaName} competency area for ${name}`
            })
            .onConflictDoUpdate({
              target: competencyAreas.name,
              set: { updatedAt: new Date() }
            })
            .returning();

          // Process each skill in the competency area
          for (const skillName of areaSkills) {
            // Create or find skill
            const [skill] = await tx.insert(skills)
              .values({
                name: skillName,
                description: `${skillName} required for ${name}`,
                definition: `${skillName} skill definition`,
                level: 1, // Default level
                category: areaName
              })
              .onConflictDoUpdate({
                target: skills.name,
                set: { updatedAt: new Date() }
              })
              .returning();

            // Create skill framework entry
            await tx.insert(skillFramework)
              .values({
                departmentId,
                roleId: newRole.id,
                competencyAreaId: competencyArea.id,
                skillId: skill.id,
                proficiencyLevel: analyzedData.skillLevels?.[skillName] || 'Intermediate',
                assessmentCriteria: 'Standard assessment criteria'
              })
              .onConflictDoNothing();

            // Create detailed skill entry if we have proficiency levels
            if (analyzedData.skillLevels?.[skillName]) {
              await tx.insert(detailedSkills)
                .values({
                  skillId: skill.id,
                  name: skillName,
                  description: `Detailed description for ${skillName}`,
                  proficiencyLevels: {
                    foundational: "Basic understanding and application",
                    intermediate: "Practical application and problem-solving",
                    advanced: "Deep expertise and leadership",
                    transformative: "Industry-leading expertise"
                  },
                  assessmentCriteria: {
                    foundational: ["Basic concepts understanding"],
                    intermediate: ["Practical application"],
                    advanced: ["Expert implementation"],
                    transformative: ["Innovation and leadership"]
                  }
                })
                .onConflictDoNothing();
            }
          }
        }
      }

      return res.json({
        success: true,
        data: newRole
      });
    });
  } catch (error) {
    console.error('Error creating project role:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create project role'
    });
  }
});

// Add endpoint to get role details
router.get('/roles/:id', requireAuth, async (req, res) => {
  try {
    const roleId = parseInt(req.params.id);

    if (isNaN(roleId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid role ID'
      });
    }

    // Get role with department
    const role = await db.query.roles.findFirst({
      where: eq(roles.id, roleId),
      with: {
        department: true
      }
    });

    if (!role) {
      return res.status(404).json({
        success: false,
        error: 'Role not found'
      });
    }

    // Get skill framework entries with related skills and competency areas
    const skillEntries = await db.query.skillFramework.findMany({
      where: eq(skillFramework.roleId, roleId),
      with: {
        skill: {
          columns: {
            id: true,
            name: true,
            definition: true,
            category: true
          }
        },
        competencyArea: {
          columns: {
            id: true,
            name: true
          }
        }
      }
    });

    // Get detailed skills for additional proficiency information
    const detailedSkillsData = await db.query.detailedSkills.findMany({
      where: and(eq(detailedSkills.skillId, skillFramework.skillId), eq(skillFramework.roleId, roleId)),
      columns: {
        skillId: true,
        proficiencyLevels: true
      }
    });

    // Create a map of detailed skills for quick lookup
    const detailedSkillsMap = new Map(
      detailedSkillsData.map(ds => [ds.skillId, ds.proficiencyLevels])
    );

    // Organize skills by competency area
    const skillsByCompetencyArea = skillEntries.reduce((acc, entry) => {
      if (!entry.competencyArea?.name || !entry.skill) return acc;

      const areaName = entry.competencyArea.name;
      if (!acc[areaName]) {
        acc[areaName] = [];
      }

      acc[areaName].push({
        skill: {
          id: entry.skill.id,
          name: entry.skill.name,
          definition: entry.skill.definition || `Skill definition for ${entry.skill.name}`,
          category: entry.skill.category || areaName
        },
        proficiencyLevel: entry.proficiencyLevel || 'Intermediate',
        proficiencyLevels: detailedSkillsMap.get(entry.skill.id)
      });

      return acc;
    }, {} as Record<string, Array<{
      skill: {
        id: number;
        name: string;
        definition: string;
        category: string;
      };
      proficiencyLevel: string;
      proficiencyLevels: any;
    }>>);

    console.log('Role details response:', {
      id: role.id,
      name: role.name,
      skillCount: Object.values(skillsByCompetencyArea).flat().length
    });

    return res.json({
      success: true,
      data: {
        ...role,
        skillsByCompetencyArea,
        employees: [] // Will be implemented when employee assignments are added
      }
    });
  } catch (error) {
    console.error('Error fetching role details:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch role details'
    });
  }
});

// Add new endpoint to get all available skills organized by competency area
router.get('/roles/available-skills', requireAuth, async (req, res) => {
  try {
    // Get all competency areas with their associated skills
    const skillsByArea = await db.query.competencyAreas.findMany({
      with: {
        skillFramework: {
          with: {
            skill: true
          }
        }
      }
    });

    // Organize the data
    const organizedSkills = skillsByArea.reduce((acc, area) => {
      const uniqueSkills = Array.from(
        new Set(
          area.skillFramework
            .map(sf => sf.skill)
            .filter(Boolean)
            .map(skill => ({
              id: skill.id,
              name: skill.name,
              definition: skill.definition,
              category: skill.category
            }))
        )
      );

      if (uniqueSkills.length > 0) {
        acc[area.name] = uniqueSkills;
      }

      return acc;
    }, {} as Record<string, Array<{
      id: number;
      name: string;
      definition: string;
      category: string;
    }>>);

    return res.json({
      success: true,
      data: organizedSkills
    });
  } catch (error) {
    console.error('Error fetching available skills:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch available skills'
    });
  }
});

// Add endpoint to assign skills to a role
router.post('/roles/:id/skills', requireAuth, requireAdmin, async (req, res) => {
  try {
    const roleId = parseInt(req.params.id);
    const { skills } = req.body as {
      skills: Array<{
        skillId: number;
        competencyAreaId: number;
        proficiencyLevel: string;
      }>;
    };

    if (isNaN(roleId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid role ID'
      });
    }

    // Verify role exists
    const role = await db.query.roles.findFirst({
      where: eq(roles.id, roleId)
    });

    if (!role) {
      return res.status(404).json({
        success: false,
        error: 'Role not found'
      });
    }

    // Start a transaction to ensure data consistency
    return await db.transaction(async (tx) => {
      // Remove existing skill assignments for this role
      await tx.delete(skillFramework)
        .where(eq(skillFramework.roleId, roleId));

      // Add new skill assignments
      if (skills && skills.length > 0) {
        await tx.insert(skillFramework)
          .values(skills.map(skill => ({
            roleId,
            skillId: skill.skillId,
            competencyAreaId: skill.competencyAreaId,
            proficiencyLevel: skill.proficiencyLevel,
            departmentId: role.departmentId,
            assessmentCriteria: 'Standard assessment criteria'
          })));
      }

      return res.json({
        success: true,
        message: 'Skills assigned successfully'
      });
    });
  } catch (error) {
    console.error('Error assigning skills to role:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to assign skills'
    });
  }
});

router.get('/test-s3-access', requireAuth, requireAdmin, async (req, res) => {
  try {
    console.log('Testing S3 access...');

    // Test basic connection first
    const connectionTest = await testS3Connection();
    console.log('Connection test result:', connectionTest);

    if (!connectionTest.success) {
      return res.status(500).json({
        success: false,
        error: 'Failed to connect to S3',
        details: connectionTest
      });
    }

    // Test content folder access
    const pathTest = await testBucketPath('content');
    console.log('Content path test result:', pathTest);

    // Test upload capability
    const uploadTest = await testUpload();
    console.log('Upload test result:', uploadTest);

    return res.json({
      success: true,
      connection: connectionTest,
      pathTest,
      uploadTest
    });

  } catch (error) {
    console.error('Error testing S3 access:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to test S3 access'
    });
  }
});


router.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error in role routes:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    details: err instanceof Error ? err.message : 'Unknown error'
  });
});

export default router;