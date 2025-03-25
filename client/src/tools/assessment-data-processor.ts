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
export function prepare360AssessmentData(csvText: string, learningPathIds: number[] = [1]) {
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