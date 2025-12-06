/**
 * Utility to process 360 assessment data from CSV for use in the UI
 */

/**
 * Parse CSV text data into structured objects
 * @param csvText Raw CSV text content 
 */
export function parseCSVText(csvText: string) {
  try {
    // Simple CSV parser
    const lines = csvText.split('\n');
    const headers = lines[0].split(',').map(h => h.trim());
    
    const results = [];
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].trim() === '') continue;
      
      const values = lines[i].split(',').map(v => v.trim());
      const row: Record<string, string> = {};
      
      headers.forEach((header, index) => {
        row[header] = values[index] || '';
      });
      
      results.push(row);
    }
    
    return results;
  } catch (error: any) {
    console.error(`Error parsing CSV text: ${error.message}`);
    return [];
  }
}

/**
 * Generate 360 assessment questions from parsed CSV data
 * @param parsedData Parsed CSV data
 * @param isMicroAssessment Whether this is a micro assessment (supports custom options)
 * @returns Assessment questions structured for API request
 */
export function generateAssessmentQuestions(parsedData: Record<string, string>[], isMicroAssessment: boolean = false) {
  if (!parsedData.length) {
    console.error('No questions found in CSV data');
    return [];
  }
  
  console.log(`Processing ${parsedData.length} questions from CSV data`);
  
  // Transform to assessment question format
  return parsedData.map((row, index) => {
    // For micro assessments, parse options from CSV if provided
    // Expected format: "Option A|Option B|Option C|Option D" or comma-separated
    let options: string[] | undefined;
    let questionType = "likert-scale";
    
    if (isMicroAssessment) {
      if (row.Options || row.options) {
        const optionsStr = row.Options || row.options;
        // Support both pipe and semicolon separators
        options = optionsStr.includes('|') 
          ? optionsStr.split('|').map(o => o.trim())
          : optionsStr.includes(';')
            ? optionsStr.split(';').map(o => o.trim())
            : [optionsStr.trim()];
        questionType = "multiple-choice";
      } else if (row.Type === "open-ended" || row.type === "open-ended") {
        questionType = "open-ended";
        options = undefined;
      } else {
        // Default to open-ended for micro assessments without options
        questionType = "open-ended";
        options = undefined;
      }
    } else {
      // 360 assessments default to Likert scale
      options = ["1", "2", "3", "4", "5"];
    }
    
    return {
      id: index + 1,
      competency: row.Competency || row.competency || row.SkillArea || row.skillArea,
      category: row.Competency || row.competency || row.SkillArea || row.skillArea || "General",
      skillArea: row.SkillArea || row.skillArea || row.Competency || row.competency,
      question: row.Question || row.question || row.Text || row.text,
      type: row.Type || row.type || questionType,
      options: options,
      correctAnswer: row.CorrectAnswer || row.correctAnswer,
      points: parseInt(row.Points || row.points) || 5
    };
  });
}

/**
 * Generate micro assessment questions from parsed CSV data
 * @param parsedData Parsed CSV data
 * @returns Assessment questions structured for micro assessment API request
 */
export function generateMicroAssessmentQuestions(parsedData: Record<string, string>[]) {
  return generateAssessmentQuestions(parsedData, true);
}

/**
 * Prepare complete assessment data from CSV content
 * @param csvText Raw CSV text content
 * @returns Complete assessment data for API request
 */
export function prepare360AssessmentData(csvText: string, learningPathIds: number[] = []) {
  const parsedData = parseCSVText(csvText);
  const questions = generateAssessmentQuestions(parsedData);
  
  // Group questions by competency (for informational purposes only)
  const competencyGroups: Record<string, string[]> = {};
  
  parsedData.forEach(row => {
    if (!competencyGroups[row.Competency]) {
      competencyGroups[row.Competency] = [];
    }
    competencyGroups[row.Competency].push(row.Question);
  });
  
  const uniqueCompetencies = Object.keys(competencyGroups);
  console.log(`Found ${uniqueCompetencies.length} unique competencies`);
  
  // Create assessment data
  return {
    title: "360 Competency Assessment",
    description: "A comprehensive assessment of key leadership competencies",
    type: "360-assessment",
    is360Assessment: true,
    maxRespondents: 5,
    responseDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days from now
    learningPathIds,
    questions
  };
}

/**
 * Process assessment insights to ensure consistent format
 * @param insights Raw insights object from document metadata
 * @returns Properly formatted insights object with all required fields
 */
export function processAssessmentInsights(insights: any) {
  if (!insights) {
    return {
      summary: "No insights available.",
      strengths: [],
      developmentAreas: [],
      recommendations: []
    };
  }
  
  // Ensure strengths is an array of objects with correct structure
  let strengths = [];
  try {
    if (Array.isArray(insights.strengths)) {
      strengths = insights.strengths.map((s: any) => {
        // Handle string items
        if (typeof s === 'string') {
          return { competency: s, description: s };
        }
        // Handle undefined or null
        if (!s) {
          return { competency: "Unnamed Strength", description: "No description available" };
        }
        // Handle object items with missing properties
        if (typeof s === 'object') {
          return {
            competency: s.competency || s.name || "Unnamed Strength",
            description: s.description || s.competency || s.name || "No description available"
          };
        }
        // Handle any other case
        return { competency: String(s), description: String(s) };
      });
    }
  } catch (error) {
    console.error("Error processing strengths:", error);
    strengths = [];
  }
    
  // Ensure developmentAreas is an array of objects with correct structure
  let developmentAreas = [];
  try {
    if (Array.isArray(insights.developmentAreas)) {
      developmentAreas = insights.developmentAreas.map((d: any) => {
        // Handle string items
        if (typeof d === 'string') {
          return { competency: d, description: d };
        }
        // Handle undefined or null
        if (!d) {
          return { competency: "Unnamed Development Area", description: "No description available" };
        }
        // Handle object items with missing properties
        if (typeof d === 'object') {
          return {
            competency: d.competency || d.name || "Unnamed Development Area",
            description: d.description || d.competency || d.name || "No description available"
          };
        }
        // Handle any other case
        return { competency: String(d), description: String(d) };
      });
    }
  } catch (error) {
    console.error("Error processing development areas:", error);
    developmentAreas = [];
  }
    
  // Ensure recommendations is an array of objects with correct structure
  let recommendations = [];
  try {
    if (Array.isArray(insights.recommendations)) {
      recommendations = insights.recommendations.map((r: any) => {
        // Handle string items
        if (typeof r === 'string') {
          return { text: r };
        }
        // Handle undefined or null
        if (!r) {
          return { text: "No recommendation text available" };
        }
        // Handle object items with missing properties
        if (typeof r === 'object') {
          return {
            text: r.text || r.recommendation || "No recommendation text available"
          };
        }
        // Handle any other case
        return { text: String(r) };
      });
    }
  } catch (error) {
    console.error("Error processing recommendations:", error);
    recommendations = [];
  }
  
  // Return sanitized object
  return {
    summary: insights.summary || "Assessment analysis complete.",
    strengths,
    developmentAreas,
    recommendations,
    processingMethod: insights.processingMethod || 'standard',
    textLength: insights.textLength || 0,
    chunkCount: insights.chunkCount || 0
  };
}