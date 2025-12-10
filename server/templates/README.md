# Micro Assessment Templates

This directory contains JSON templates for creating new micro assessments with framework-specific dimensions.

## Quick Start

1. Copy `micro-assessment-template.json` as your starting point
2. Fill in your framework details, dimensions, and questions
3. Use the import API to create all database records in one operation

## Template Structure

### Framework Section
```json
{
  "framework": {
    "name": "Your Framework Name",
    "description": "What this framework measures",
    "category": "team_dynamics | leadership | personality | resilience",
    "keyDimensions": ["Dimension 1", "Dimension 2"],
    "referenceSource": "Academic citation",
    "scoringGuidelines": { ... }
  }
}
```

### Dimensions Section
Each dimension needs:
- `name`: Full dimension name
- `shortCode`: Short identifier (used in question mappings)
- `description`: What this dimension measures
- `minScore` / `maxScore`: Score range (typically 1-5)
- `interpretationGuidelines`: What low/medium/high scores mean

```json
{
  "dimensions": [
    {
      "name": "Trust",
      "shortCode": "TRUST",
      "description": "Team members' willingness to be vulnerable",
      "minScore": 1,
      "maxScore": 5,
      "interpretationGuidelines": {
        "low": { "range": [1, 2.5], "description": "...", "recommendations": [...] },
        "medium": { "range": [2.5, 3.5], "description": "...", "recommendations": [...] },
        "high": { "range": [3.5, 5], "description": "...", "recommendations": [...] }
      }
    }
  ]
}
```

### Questions Section
Each question can use one of three scoring modes:

#### Traditional (Likert Scale)
Each question maps to one dimension:
```json
{
  "questionIndex": 0,
  "text": "I trust my team members",
  "dimensionId": "TRUST",
  "responseOptions": {
    "type": "likert_5",
    "options": [
      { "value": 1, "label": "Strongly Disagree" },
      { "value": 2, "label": "Disagree" },
      { "value": 3, "label": "Neutral" },
      { "value": 4, "label": "Agree" },
      { "value": 5, "label": "Strongly Agree" }
    ]
  }
}
```

#### Dimension Mapping
Each response option maps to a different dimension:
```json
{
  "questionIndex": 0,
  "text": "When facing a team challenge, I typically...",
  "responseOptions": {
    "type": "dimension_mapped",
    "options": [
      { "value": 3, "label": "A", "description": "Focus on building trust first", "dimensionId": "TRUST" },
      { "value": 3, "label": "B", "description": "Encourage open debate", "dimensionId": "CONFLICT" },
      { "value": 3, "label": "C", "description": "Push for a decision", "dimensionId": "COMMIT" }
    ]
  }
}
```

## API Endpoints

### Import Template
**POST** `/api/micro-assessment/import-template`

Send your template JSON as the request body. This creates:
- Psychological framework
- All dimensions
- Assessment record
- Micro assessment config
- Question mappings

Example response:
```json
{
  "success": true,
  "message": "Successfully imported micro assessment: Five Dysfunctions of a Team Assessment",
  "data": {
    "frameworkId": 5,
    "assessmentId": 42,
    "configId": 15,
    "dimensionCount": 5,
    "questionCount": 15
  }
}
```

### List Available Templates
**GET** `/api/micro-assessment/available-templates`

Returns a list of JSON template files in this directory.

## Example Templates

- `five-dysfunctions-of-team.json` - Patrick Lencioni's team model
- `micro-assessment-template.json` - Empty template with documentation

## Scoring Modes

| Mode | Use Case | How It Works |
|------|----------|--------------|
| `traditional` | Likert scale surveys | Each question has one dimension, responses are averaged |
| `dimension_mapping` | Scenario-based | Each response option maps to a specific dimension with a score |
| `style_preference` | Style assessments | Selected option indicates preference for that style/dimension |

## Tips

1. **Short Codes**: Use consistent, short identifiers (3-6 chars) for dimensions
2. **Interpretation Guidelines**: Provide actionable recommendations for each score level
3. **Analysis Prompt**: Include placeholders like `{{userName}}`, `{{dimensionScores}}` for AI analysis
4. **Reverse Coding**: Set `isReverseCoded: true` for negatively worded questions
5. **Weights**: Adjust question weights to emphasize certain questions (default: 1.0)
