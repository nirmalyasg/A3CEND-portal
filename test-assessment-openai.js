import OpenAI from 'openai';

// Create OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

async function testOpenAI() {
  try {
    console.log('Testing OpenAI API...');
    if (!process.env.OPENAI_API_KEY) {
      console.error('OPENAI_API_KEY not set in environment variables');
      return;
    }
    
    // Simple test call
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: "You are a helpful assistant." },
        { role: "user", content: "Please respond with 'OpenAI API is working correctly.'" }
      ],
      max_tokens: 20
    });
    
    console.log('Response:', response.choices[0]?.message?.content);
    
    // Test report generation with a more detailed prompt
    console.log('\nTesting report generation...');
    const reportResponse = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { 
          role: "system", 
          content: "You are an expert in 360-degree assessments and professional development. Your task is to analyze assessment data and provide clear, actionable insights." 
        },
        { 
          role: "user", 
          content: `
Analyze this simple assessment data:
- Self-assessment in "Leadership": 4.8/5
- Others' assessment in "Leadership": 4.6/5
- Self-assessment in "Communication": 4.5/5
- Others' assessment in "Communication": 4.7/5
- Self-assessment in "Delegation": 3.9/5
- Others' assessment in "Delegation": 3.7/5

Based on this data, please provide:
1. Top strengths
2. Top development areas
3. Blind spots
4. Hidden strengths
5. Recommendations

Format as JSON with the following structure:
{
  "summary": {
    "topStrengths": ["Strength1", "Strength2"],
    "topDevelopmentAreas": ["Area1", "Area2"]
  },
  "insights": {
    "blindSpots": ["Blind1"],
    "hiddenStrengths": ["Hidden1"]
  },
  "recommendations": ["Rec1", "Rec2"]
}
`
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.5
    });
    
    const result = reportResponse.choices[0]?.message?.content;
    console.log('Report generation result:');
    console.log(JSON.stringify(JSON.parse(result), null, 2));
    
  } catch (error) {
    console.error('Error testing OpenAI:', error);
  }
}

testOpenAI();