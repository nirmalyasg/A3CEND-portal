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
 * @returns Assessment questions structured for API request
 */
export function generateAssessmentQuestions(parsedData: Record<string, string>[]) {
  if (!parsedData.length) {
    console.error('No questions found in CSV data');
    return [];
  }
  
  console.log(`Processing ${parsedData.length} questions from CSV data`);
  
  // Transform to assessment question format
  return parsedData.map((row, index) => ({
    id: index + 1,
    competency: row.Competency,
    category: row.Competency, // Add category for compatibility with both interfaces
    question: row.Question,
    type: "likert-scale",
    options: ["1", "2", "3", "4", "5"],
    points: 5
  }));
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
  const strengths = Array.isArray(insights.strengths) 
    ? insights.strengths.map((s: any) => {
        // Handle string items
        if (typeof s === 'string') {
          return { competency: s, description: s };
        }
        // Handle object items with missing properties
        return {
          competency: s.competency || s.name || "Unnamed Strength",
          description: s.description || s.competency || s.name || "No description available"
        };
      })
    : [];
    
  // Ensure developmentAreas is an array of objects with correct structure
  const developmentAreas = Array.isArray(insights.developmentAreas)
    ? insights.developmentAreas.map((d: any) => {
        // Handle string items
        if (typeof d === 'string') {
          return { competency: d, description: d };
        }
        // Handle object items with missing properties
        return {
          competency: d.competency || d.name || "Unnamed Development Area",
          description: d.description || d.competency || d.name || "No description available"
        };
      })
    : [];
    
  // Ensure recommendations is an array of objects with correct structure
  const recommendations = Array.isArray(insights.recommendations)
    ? insights.recommendations.map((r: any) => {
        // Handle string items
        if (typeof r === 'string') {
          return { text: r };
        }
        // Handle object items with missing properties
        return {
          text: r.text || r.recommendation || "No recommendation text available"
        };
      })
    : [];
  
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