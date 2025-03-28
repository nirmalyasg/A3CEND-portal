/**
 * A very simple test for the assessment insights API
 * to diagnose issues with the 360-degree assessment data
 */
import OpenAI from 'openai';

// Initialize OpenAI client with a smaller/faster model
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

async function testSimple360Insights() {
  try {
    // Test data for a mock 360 assessment
    const mockResponses = [
      // Self assessment
      {
        id: 1,
        isSelfAssessment: true,
        responseData: {
          answers: [
            { questionId: 1, category: "Leadership", question: "Strategic Vision", answer: 4 },
            { questionId: 2, category: "Leadership", question: "Inspiring Others", answer: 3 },
            { questionId: 3, category: "Communication", question: "Active Listening", answer: 5 },
            { questionId: 4, category: "Communication", question: "Clear Messaging", answer: 4 },
            { questionId: 5, category: "Technical Skills", question: "Problem Solving", answer: 5 }
          ]
        }
      },
      // Other assessments
      {
        id: 2,
        isSelfAssessment: false,
        responseData: {
          answers: [
            { questionId: 1, category: "Leadership", question: "Strategic Vision", answer: 3 },
            { questionId: 2, category: "Leadership", question: "Inspiring Others", answer: 2 },
            { questionId: 3, category: "Communication", question: "Active Listening", answer: 4 },
            { questionId: 4, category: "Communication", question: "Clear Messaging", answer: 3 },
            { questionId: 5, category: "Technical Skills", question: "Problem Solving", answer: 5 }
          ]
        }
      },
      {
        id: 3,
        isSelfAssessment: false,
        responseData: {
          answers: [
            { questionId: 1, category: "Leadership", question: "Strategic Vision", answer: 2 },
            { questionId: 2, category: "Leadership", question: "Inspiring Others", answer: 2 },
            { questionId: 3, category: "Communication", question: "Active Listening", answer: 4 },
            { questionId: 4, category: "Communication", question: "Clear Messaging", answer: 3 },
            { questionId: 5, category: "Technical Skills", question: "Problem Solving", answer: 4 }
          ]
        }
      }
    ];

    console.log("Test data created for 360 assessment analysis");
    console.log(`Self assessment: Present`);
    console.log(`Other responses: 2`);

    // Format assessment data for analysis
    const formattedData = formatAssessmentData(mockResponses);
    
    console.log('Formatted data prepared:', formattedData);
    
    // Call OpenAI with a simplified prompt and using a faster model
    console.log('Calling OpenAI for quick assessment analysis...');
    
    const prompt = `
    Analyze the following 360 assessment data:
    ${JSON.stringify(formattedData, null, 2)}
    
    Provide a brief analysis with:
    1. A short summary (max 2 sentences)
    2. 3 key strengths
    3. 3 key development areas
    4. If self assessment exists, identify blind spots (where self-rating > others) and hidden strengths (where others > self-rating)
    
    Format as JSON with these fields: summary, strengths, developmentAreas, blindSpots, hiddenStrengths
    `;
    
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo", // Using a faster model for testing
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: 
            "You are a brief assessment analyst. Provide concise insights in JSON format."
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.3,
      max_tokens: 800
    });
    
    // Get the response content
    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response content received from OpenAI");
    }
    
    console.log('OpenAI analysis received:');
    
    // Parse the JSON response
    const result = JSON.parse(content);
    
    // Display the results
    console.log(JSON.stringify(result, null, 2));
    
  } catch (error) {
    console.error('Error in test:', error);
  }
}

// Helper function to format assessment data for analysis - simplified version
function formatAssessmentData(responses) {
  const selfResponse = responses.find(r => r.isSelfAssessment);
  const otherResponses = responses.filter(r => !r.isSelfAssessment);
  
  // Extract self assessment scores
  const selfScores = {};
  selfResponse?.responseData?.answers?.forEach(answer => {
    if (typeof answer.answer === 'number') {
      const key = answer.category ? `${answer.category}: ${answer.question}` : answer.question || `Question ${answer.questionId}`;
      selfScores[key] = answer.answer;
    }
  });
  
  // Extract and average others' scores
  const otherScoresSum = {};
  const otherScoresCount = {};
  
  otherResponses.forEach(response => {
    response.responseData?.answers?.forEach(answer => {
      if (typeof answer.answer === 'number') {
        const key = answer.category ? `${answer.category}: ${answer.question}` : answer.question || `Question ${answer.questionId}`;
        
        if (!otherScoresSum[key]) {
          otherScoresSum[key] = 0;
          otherScoresCount[key] = 0;
        }
        
        otherScoresSum[key] += answer.answer;
        otherScoresCount[key]++;
      }
    });
  });
  
  // Calculate averages
  const otherScores = {};
  Object.keys(otherScoresSum).forEach(key => {
    if (otherScoresCount[key] > 0) {
      otherScores[key] = parseFloat((otherScoresSum[key] / otherScoresCount[key]).toFixed(2));
    }
  });
  
  // Calculate gaps between self and others
  const gaps = [];
  
  Object.keys(selfScores).forEach(key => {
    if (otherScores[key] !== undefined) {
      const parts = key.split(': ');
      const category = parts.length > 1 ? parts[0] : 'Uncategorized';
      const competency = parts.length > 1 ? parts[1] : key;
      
      const selfRating = selfScores[key];
      const othersRating = otherScores[key];
      const gap = parseFloat((selfRating - othersRating).toFixed(2));
      
      gaps.push({
        competency,
        category,
        selfRating,
        othersRating,
        gap,
        absoluteGap: Math.abs(gap)
      });
    }
  });
  
  // Sort gaps by absolute gap size (largest first)
  gaps.sort((a, b) => b.absoluteGap - a.absoluteGap);
  
  return {
    hasSelfAssessment: Object.keys(selfScores).length > 0,
    hasOtherAssessments: Object.keys(otherScores).length > 0,
    selfScores,
    otherScores,
    competencyGaps: gaps.slice(0, 5), // Top 5 gaps by size
    metadata: {
      totalResponses: responses.length,
      selfAssessmentPresent: !!selfResponse,
      otherAssessmentsCount: otherResponses.length
    }
  };
}

// Run the test
testSimple360Insights();