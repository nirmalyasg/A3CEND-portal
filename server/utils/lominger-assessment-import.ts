/**
 * Utility to import Lominger competency assessment questions from CSV files
 */
import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import { db } from '../db';
import { assessments, assessmentTypes } from '../../shared/schema';
import { eq } from 'drizzle-orm';

interface LomingerQuestion {
  competency: string;
  question: string;
}

/**
 * Parses CSV file content into an array of LomingerQuestion objects
 */
function parseQuestionsCsv(csvContent: string): LomingerQuestion[] {
  const records = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  return records.map((record: any) => ({
    competency: record.Competency,
    question: record.Question,
  }));
}

/**
 * Creates a 360 assessment template with questions from Lominger competency framework
 */
export async function create360AssessmentTemplate() {
  try {
    // Check if default 360 assessment type exists
    const existingType = await db.query.assessmentTypes.findFirst({
      where: eq(assessmentTypes.name, '360 Feedback')
    });

    // Create assessment type if it doesn't exist
    if (!existingType) {
      await db.insert(assessmentTypes).values({
        name: '360 Feedback',
        description: 'Multi-rater feedback assessment based on Lominger competencies',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }

    const selfCsvPath = path.resolve(__dirname, '../../attached_assets/360_Self_Final_50.csv');
    const othersCsvPath = path.resolve(__dirname, '../../attached_assets/360_Others_Final_50.csv');

    if (!fs.existsSync(selfCsvPath) || !fs.existsSync(othersCsvPath)) {
      console.error('CSV assessment files not found');
      return { success: false, error: 'Assessment CSV files not found' };
    }

    const selfCsvContent = fs.readFileSync(selfCsvPath, 'utf-8');
    const othersCsvContent = fs.readFileSync(othersCsvPath, 'utf-8');

    const selfQuestions = parseQuestionsCsv(selfCsvContent);
    const othersQuestions = parseQuestionsCsv(othersCsvContent);

    // Check if the default template already exists
    const existingTemplate = await db.query.assessments.findFirst({
      where: eq(assessments.title, 'Lominger Competencies 360 Assessment')
    });

    if (existingTemplate) {
      console.log('Default Lominger assessment template already exists');
      return { success: true, data: existingTemplate };
    }

    // Prepare questions in the format expected by the database
    const formattedQuestions = selfQuestions.map((sq, index) => {
      const othersQ = othersQuestions.find(oq => oq.competency === sq.competency) || othersQuestions[index];
      
      return {
        id: index + 1,
        question: sq.question,
        type: 'likert-scale' as const,
        options: ['1 - Never Demonstrates', '2 - Rarely Demonstrates', '3 - Sometimes Demonstrates', '4 - Often Demonstrates', '5 - Always Demonstrates'],
        points: 5,
        category: sq.competency,
        metadata: {
          selfVersion: sq.question,
          othersVersion: othersQ ? othersQ.question : '',
        }
      };
    });

    // Create the template assessment
    const newAssessment = await db.insert(assessments).values({
      title: 'Lominger Competencies 360 Assessment',
      description: 'A comprehensive 360-degree feedback assessment based on Lominger competencies',
      type: '360-feedback',
      skillIds: [],
      duration: null, // No time limit
      passingScore: 0, // N/A for feedback assessments
      questions: formattedQuestions,
      isActive: true,
      is360Assessment: true,
      maxRespondents: 10,
      responseDeadline: null, // Set when assigned
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();

    console.log('Created default Lominger assessment template');
    return { success: true, data: newAssessment[0] };
  } catch (error) {
    console.error('Error creating 360 assessment template:', error);
    return { success: false, error: 'Failed to create assessment template' };
  }
}

/**
 * Gets a list of all Lominger competencies from the CSV files
 */
export async function getLomingerCompetencies(): Promise<string[]> {
  try {
    const selfCsvPath = path.resolve(__dirname, '../../attached_assets/360_Self_Final_50.csv');
    
    if (!fs.existsSync(selfCsvPath)) {
      console.error('CSV assessment file not found');
      return [];
    }

    const selfCsvContent = fs.readFileSync(selfCsvPath, 'utf-8');
    const selfQuestions = parseQuestionsCsv(selfCsvContent);
    
    // Extract unique competencies
    const competencies = Array.from(new Set(selfQuestions.map(q => q.competency)));
    return competencies;
  } catch (error) {
    console.error('Error getting Lominger competencies:', error);
    return [];
  }
}