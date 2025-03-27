import { db } from './server/db';
import OpenAI from 'openai';
import { 
  assessmentReports, 
  assessmentAssignments, 
  assessmentResponses, 
  assessmentRespondents, 
  assessments
} from './shared/schema';
import { eq } from 'drizzle-orm';

// Create OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

async function regenerateAssessmentReport() {
  try {
    console.log('Starting assessment report regeneration...');
    
    // Get the assessment report we want to regenerate (ID=1)
    const [report] = await db.select().from(assessmentReports).where(eq(assessmentReports.id, 1));
    
    if (!report) {
      console.error('No report found with ID 1');
      return;
    }
    
    const assignmentId = report.assessmentAssignmentId;
    console.log(`Found report for assignment ID: ${assignmentId}`);
    
    // Get the assignment details with the assessment
    const assignment = await db.query.assessmentAssignments.findFirst({
      where: eq(assessmentAssignments.id, assignmentId),
      with: {
        assessment: true
      }
    });
    
    if (!assignment) {
      console.error(`Assignment ${assignmentId} not found`);
      return;
    }
    
    // Get all responses for this assignment
    const responses = await db.select().from(assessmentResponses).where(eq(assessmentResponses.assessmentAssignmentId, assignmentId));
    
    if (responses.length === 0) {
      console.error(`No responses found for assignment ${assignmentId}`);
      return;
    }
    
    // Get respondent relationships
    const respondentData = await db.select().from(assessmentRespondents).where(eq(assessmentRespondents.assessmentAssignmentId, assignmentId));
    
    // Create map of respondent ID to relationship
    const respondentMap = new Map();
    respondentData.forEach(r => {
      respondentMap.set(r.id, {
        relationship: r.relationship,
        name: r.respondentName
      });
    });
    
    // Separate self and other responses
    const selfResponse = responses.find(r => r.isSelfAssessment);
    const otherResponses = responses.filter(r => !r.isSelfAssessment);
    
    if (!selfResponse) {
      console.error(`No self-assessment response found for assignment ${assignmentId}`);
      return;
    }
    
    if (otherResponses.length === 0) {
      console.error(`No other responses found for assignment ${assignmentId}`);
      return;
    }
    
    console.log(`Found ${responses.length} responses (${otherResponses.length} from others)`);
    
    // Get competency mapping from assessment questions
    const questionMap = new Map();
    if (assignment.assessment?.questions) {
      const questions = Array.isArray(assignment.assessment.questions) 
        ? assignment.assessment.questions
        : typeof assignment.assessment.questions === 'string'
          ? JSON.parse(assignment.assessment.questions)
          : [];
          
      questions.forEach((q) => {
        if (q.id) {
          questionMap.set(q.id.toString(), {
            question: q.question || '',
            competency: q.competency || q.category || '',
            category: q.category || ''
          });
        }
      });
    }
    
    // Format the responses for analysis
    // Format self-assessment answers with competency data
    const selfAnswers = selfResponse.responseData?.answers || [];
    const formattedSelfAnswers = selfAnswers.map((a) => {
      const qId = a.questionId?.toString();
      const questionData = questionMap.get(qId) || {};
      
      return {
        questionId: a.questionId,
        rating: a.answer,
        questionText: questionData.question || a.question || '',
        competency: questionData.competency || a.competency || '',
        category: questionData.category || a.category || ''
      };
    });
    
    // Format other responses with relationship information
    const formattedOtherResponses = otherResponses.map((response) => {
      // Get respondent relationship if available
      let relationship = 'other';
      if (response.respondentId) {
        const respondent = respondentMap.get(response.respondentId);
        if (respondent && respondent.relationship) {
          relationship = respondent.relationship;
        }
      }
      
      // Process answers
      const answers = response.responseData?.answers || [];
      const formattedAnswers = answers.map((a) => {
        const qId = a.questionId?.toString();
        const questionData = questionMap.get(qId) || {};
        
        return {
          questionId: a.questionId,
          rating: a.answer,
          questionText: questionData.question || a.question || '',
          competency: questionData.competency || a.competency || '',
          category: questionData.category || a.category || ''
        };
      });
      
      return {
        relationship,
        answers: formattedAnswers
      };
    });
    
    console.log('Formatted self-assessment answers:', formattedSelfAnswers.length);
    console.log('Formatted other responses:', formattedOtherResponses.length);
    
    // Compile the prompt for analysis
    const prompt = `
Analyze the following 360-degree assessment data. The assessment contains questions about different competencies.
Each question is rated on a scale from 1-5 (1 being lowest, 5 being highest).

Self-assessment ratings: ${JSON.stringify(formattedSelfAnswers)}

Feedback from others: ${JSON.stringify(formattedOtherResponses)}

Based on this data, please provide:
1. A concise summary of the overall assessment results
2. Key strengths (areas where self and others rate highly)
3. Development areas (areas where ratings are lower)
4. Blind spots (areas the person rates themselves higher than others do)
5. Hidden strengths (areas the person rates themselves lower than others do)
6. Specific, actionable recommendations for professional development

Format your response as a structured JSON with the following fields:
{
  "summary": {
    "overallScore": 4.2,
    "responseRate": 80,
    "completedResponses": 4,
    "pendingResponses": 1,
    "topStrengths": ["Strategic Thinking", "Communication", "Problem Solving"],
    "topDevelopmentAreas": ["Delegation", "Time Management", "Conflict Resolution"]
  },
  "categoryScores": [
    {
      "category": "Leadership",
      "selfScore": 4.1,
      "othersScore": 3.8,
      "gap": 0.3
    }
  ],
  "questionDetails": [
    {
      "questionId": 1,
      "question": "Takes ownership of responsibilities",
      "competency": "Accountability",
      "selfRating": 5,
      "averageRating": 4.5,
      "responseCounts": {"4": 2, "5": 3}
    }
  ],
  "comments": [
    {
      "questionId": 4,
      "questionText": "Communicates clearly",
      "comment": "Very effective at explaining complex ideas",
      "relationship": "peer"
    }
  ],
  "relationshipBreakdown": {
    "manager": { "averageScore": 4.3, "topStrength": "Strategic Thinking", "topDevelopmentArea": "Delegation" },
    "peer": { "averageScore": 3.9, "topStrength": "Communication", "topDevelopmentArea": "Time Management" },
    "direct_report": { "averageScore": 4.6, "topStrength": "Coaching", "topDevelopmentArea": "Work-Life Balance" }
  },
  "insights": {
    "strengths": ["Strategic Thinking", "Communication", "Problem Solving"],
    "developmentAreas": ["Delegation", "Time Management", "Conflict Resolution"],
    "blindSpots": ["Listening Skills", "Attention to Detail"],
    "hiddenStrengths": ["Creativity", "Adaptability"]
  },
  "recommendations": [
    "Delegate more routine tasks to develop team members and free up time for strategic work",
    "Implement a structured time management system to prioritize effectively",
    "Practice active listening techniques during meetings and one-on-ones"
  ]
}

Make sure to thoroughly analyze patterns in the ratings to identify clear strengths, development areas, blind spots and hidden strengths.
`;

    console.log('Calling OpenAI for analysis...');
    
    // Call OpenAI
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo-0125",
      messages: [
        { 
          role: "system", 
          content: "You are an expert in 360-degree assessments and professional development. Your task is to analyze assessment data and provide clear, actionable insights." 
        },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.5
    });
    
    // Parse the AI response
    const analysisResult = response.choices[0]?.message?.content || "{}";
    const analysisData = JSON.parse(analysisResult);
    console.log(`Analysis complete, got ${Object.keys(analysisData).length} keys in result`);
    console.log('Response structure:', JSON.stringify(Object.keys(analysisData), null, 2));
    
    // Check that we have the key fields
    if (!analysisData.summary || !analysisData.insights) {
      console.error('Missing expected fields in the analysis result');
      console.log('Analysis data:', JSON.stringify(analysisData, null, 2));
      return;
    }
    
    console.log('Top strengths:', analysisData.summary.topStrengths);
    console.log('Development areas:', analysisData.summary.topDevelopmentAreas);
    console.log('Insights strengths:', analysisData.insights.strengths);
    console.log('Insights development areas:', analysisData.insights.developmentAreas);
    
    // Update the report with the new analysis
    await db.update(assessmentReports)
      .set({ 
        reportData: analysisData,
        generatedAt: new Date()
      })
      .where(eq(assessmentReports.id, 1));
    
    console.log('Assessment report updated successfully!');
    
  } catch (error) {
    console.error('Error regenerating assessment report:', error);
  } finally {
    process.exit(0);
  }
}

regenerateAssessmentReport();