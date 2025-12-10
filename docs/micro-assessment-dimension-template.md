# Micro Assessment Dimension Mapping Template

This document provides a template for creating new micro assessments with proper dimension mapping for scoring and visualization.

## Overview

Each micro assessment should have:
1. **Framework** - The psychological framework being used (e.g., Lencioni's 5 Dysfunctions)
2. **Dimensions** - The measurable aspects within the framework (e.g., Trust, Healthy Conflict)
3. **Questions** - Scenario-based questions with response options
4. **Response Options** - Each option maps to a specific dimension with a score value

## Scoring Model

Use `dimension_mapping` mode when:
- Each response option represents a behavior aligned with a specific dimension
- The same question may have options that map to different dimensions
- You want to measure behavioral tendencies across multiple dimensions

### Score Values
- **Healthy/Positive behaviors**: Score 7-10 (high)
- **Mixed/Moderate behaviors**: Score 4-6 (moderate)
- **Dysfunctional/Negative behaviors**: Score 0-3 (low)

### Interpretation Bands
| Score Range | Normalized % | Interpretation | Description |
|-------------|-------------|----------------|-------------|
| 0-3         | 0-30%       | Low            | High dysfunction, needs improvement |
| 4-6         | 30-70%      | Medium         | Mixed behavior, inconsistent |
| 7-10        | 70-100%     | High           | Healthy, collaborative behavior |

---

## Example: Cross-Functional Collaboration Assessment

Based on Lencioni's 5 Dysfunctions of a Team framework.

### Step 1: Define Framework

```json
{
  "framework": {
    "name": "Lencioni's 5 Dysfunctions of a Team",
    "description": "Measures team collaboration patterns across trust, conflict, commitment, accountability, and results",
    "category": "Team Dynamics"
  }
}
```

### Step 2: Define Dimensions

Each dimension has:
- `id` - Unique identifier (auto-generated in database)
- `name` - Display name
- `description` - What it measures
- `minScore` - Minimum possible score (typically 0)
- `maxScore` - Maximum possible score (typically 10)
- `weight` - Relative weight in overall score (default 1.0 for equal weighting)

```json
{
  "dimensions": [
    {
      "name": "Trust",
      "description": "Openness, vulnerability, and information sharing with team members",
      "minScore": 0,
      "maxScore": 10,
      "displayOrder": 1,
      "shortCode": "D1"
    },
    {
      "name": "Healthy Conflict",
      "description": "Ability to engage in productive debates and constructive disagreement",
      "minScore": 0,
      "maxScore": 10,
      "displayOrder": 2,
      "shortCode": "D2"
    },
    {
      "name": "Commitment",
      "description": "Clarity, alignment, and decisive decision-making",
      "minScore": 0,
      "maxScore": 10,
      "displayOrder": 3,
      "shortCode": "D3"
    },
    {
      "name": "Accountability",
      "description": "Shared ownership and follow-through on commitments",
      "minScore": 0,
      "maxScore": 10,
      "displayOrder": 4,
      "shortCode": "D4"
    },
    {
      "name": "Shared Results",
      "description": "Team-first vs silo-first behavior, focus on collective outcomes",
      "minScore": 0,
      "maxScore": 10,
      "displayOrder": 5,
      "shortCode": "D5"
    }
  ]
}
```

### Step 3: Define Questions with Response Options

Each question has:
- `questionIndex` - Order of the question (0-based)
- `text` - The scenario text
- `responseOptions` - Object containing options array

Each response option has:
- `label` - Short identifier (A, B, C, D, E)
- `description` - The response text
- `value` - Score value (2 = dysfunctional, 9 = healthy)
- `dimensionId` - Which dimension this response measures

```json
{
  "questions": [
    {
      "questionIndex": 0,
      "text": "A cross-functional partner asks for data that impacts their deliverable. You have the information but worry it may make your team look slow. What do you do?",
      "responseOptions": {
        "options": [
          {
            "label": "A",
            "description": "Delay sharing the data until you clean it up. (Low Trust)",
            "value": 2,
            "dimensionId": 5
          },
          {
            "label": "B",
            "description": "Share full data transparently, including risks. (High Trust)",
            "value": 9,
            "dimensionId": 5
          },
          {
            "label": "C",
            "description": "Ask your manager whether to share it. (Low Accountability)",
            "value": 2,
            "dimensionId": 8
          },
          {
            "label": "D",
            "description": "Share only partial data to protect your team. (Inattention to Results)",
            "value": 2,
            "dimensionId": 9
          },
          {
            "label": "E",
            "description": "Ask the partner why they need it instead of sharing. (Fear of Conflict)",
            "value": 2,
            "dimensionId": 6
          }
        ]
      }
    },
    {
      "questionIndex": 1,
      "text": "Two teams disagree on approach, and meetings keep ending without decisions. What do you do?",
      "responseOptions": {
        "options": [
          {
            "label": "A",
            "description": "Avoid raising concerns to keep discussions smooth. (Fear of Conflict)",
            "value": 2,
            "dimensionId": 6
          },
          {
            "label": "B",
            "description": "Facilitate an open discussion about disagreements. (Healthy Conflict)",
            "value": 9,
            "dimensionId": 6
          },
          {
            "label": "C",
            "description": "Ask for leadership to decide for the group. (Low Commitment)",
            "value": 2,
            "dimensionId": 7
          },
          {
            "label": "D",
            "description": "Agree publicly but follow your own plan anyway. (Inattention to Results)",
            "value": 2,
            "dimensionId": 9
          },
          {
            "label": "E",
            "description": "Hold a separate 1:1 to influence privately. (Low Trust)",
            "value": 2,
            "dimensionId": 5
          }
        ]
      }
    }
  ]
}
```

### Step 4: Configuration Settings

```json
{
  "config": {
    "title": "Cross-Functional Collaboration Assessment",
    "description": "Based on Lencioni's 5 Dysfunctions of a Team framework, this assessment measures your collaboration style across Trust, Healthy Conflict, Commitment, Accountability, and Shared Results dimensions.",
    "estimatedTime": 15,
    "autoAnalyze": true,
    "evaluationModel": {
      "scoringMode": "dimension_mapping",
      "frameworkId": 4
    }
  }
}
```

---

## Quick Reference: Response Option Mapping

For each question, map response options to dimensions:

| Option Type | Score Value | Meaning |
|-------------|-------------|---------|
| Healthy behavior | 9 | Strong positive, high function |
| Dysfunctional behavior | 2 | Weak, dysfunction indicator |

### Dimension Reference (Cross-Functional Collaboration)

| Dimension ID | Name | Dysfunction | Healthy Behavior |
|--------------|------|-------------|------------------|
| 5 | Trust | Absence of Trust | High Trust |
| 6 | Healthy Conflict | Fear of Conflict | Constructive Debate |
| 7 | Commitment | Lack of Commitment | High Commitment |
| 8 | Accountability | Avoidance of Accountability | High Accountability |
| 9 | Shared Results | Inattention to Results | Shared Results |

---

## Complete Question Set for Cross-Functional Collaboration

### Scenario 1: Withholding Information
- A: Low Trust (2) → D5=Trust
- B: High Trust (9) → D5=Trust
- C: Low Accountability (2) → D8=Accountability
- D: Inattention to Results (2) → D9=Shared Results
- E: Fear of Conflict (2) → D6=Healthy Conflict

### Scenario 2: Meeting Avoidance
- A: Fear of Conflict (2) → D6
- B: Healthy Conflict (9) → D6
- C: Low Commitment (2) → D7
- D: Inattention to Results (2) → D9
- E: Low Trust (2) → D5

### Scenario 3: Post-Meeting Misalignment
- A: Low Accountability (2) → D8
- B: High Commitment (9) → D7
- C: Low Commitment (2) → D7
- D: Inattention to Results (2) → D9
- E: Fear of Conflict (2) → D6

### Scenario 4: Finger-Pointing
- A: Low Trust (2) → D5
- B: High Accountability (9) → D8
- C: Fear of Conflict (2) → D6
- D: Inattention to Results (2) → D9
- E: Low Accountability (2) → D8

### Scenario 5: Not Speaking Up
- A: Fear of Conflict (2) → D6
- B: Healthy Conflict (9) → D6
- C: Low Trust (2) → D5
- D: Inattention to Results (2) → D9
- E: Low Accountability (2) → D8

### Scenario 6: Competing Priorities
- A: Inattention to Results (2) → D9
- B: Shared Results (9) → D9
- C: Low Commitment (2) → D7
- D: Low Trust (2) → D5
- E: Fear of Conflict (2) → D6

### Scenario 7: Silent Disagreement
- A: Low Commitment (2) → D7
- B: High Commitment (9) → D7
- C: Low Accountability (2) → D8
- D: Inattention to Results (2) → D9
- E: Fear of Conflict (2) → D6

### Scenario 8: Protecting Department Interests
- A: Inattention to Results (2) → D9
- B: Shared Results (9) → D9
- C: Low Trust (2) → D5
- D: Fear of Conflict (2) → D6
- E: Low Commitment (2) → D7

### Scenario 9: Team Member Not Delivering
- A: Fear of Conflict (2) → D6
- B: High Accountability (9) → D8
- C: Low Accountability (2) → D8
- D: Low Trust (2) → D5
- E: Inattention to Results (2) → D9

### Scenario 10: Siloing
- A: Inattention to Results (2) → D9
- B: High Trust (9) → D5
- C: Low Commitment (2) → D7
- D: Low Accountability (2) → D8
- E: Low Trust (2) → D5

---

## Collaboration Archetypes (Output Profiles)

Based on dimension scores, users can be categorized into profiles:

| Profile Name | Pattern | Description |
|--------------|---------|-------------|
| Trusted Partner | High Trust + High Results | Reliable, transparent collaborator |
| Constructive Challenger | High Conflict + High Commitment | Pushes for clarity, healthy debate |
| Alignment Builder | High Commitment | Ensures clarity, decisions, direction |
| Accountability Driver | High Accountability | Holds teams to shared outcomes |
| Silo Breaker | High Shared Results | Prioritizes enterprise over function |
| Conflict Avoider | Low Conflict | Avoids tensions, reduces innovation speed |
| Silo Protector | Low Shared Results | Prioritizes functional over company goals |
| Low Trust Operator | Low Trust | Holds back info, reduces velocity |
| Unaligned Contributor | Low Commitment | Agrees in meetings, diverges outside |
| Support Without Execution | Low Accountability | Empathetic but not reliable |
