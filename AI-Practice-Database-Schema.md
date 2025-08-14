# AI Practice Feature - Database Schema Documentation

## Core Tables for AI Practice Feature

### 1. `scenarios` Table
**Purpose**: Stores practice scenarios for communication skill development

```sql
CREATE TABLE scenarios (
    id SERIAL PRIMARY KEY,
    skill_id INTEGER REFERENCES skills(id),
    name TEXT NOT NULL,
    description TEXT,
    context TEXT,
    instructions TEXT,
    difficulty TEXT DEFAULT 'STANDARD',
    knowledge_id TEXT,
    image TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP
);
```

**Key Fields**:
- `skill_id`: Links to the communication skill being practiced
- `name`: Scenario title (e.g., "Addressing Team Concerns")
- `description`: Detailed scenario explanation
- `context`: Background information for the conversation
- `instructions`: Specific guidance for the practice session
- `difficulty`: STANDARD, EASY, HARD, CUSTOM
- `knowledge_id`: Unique identifier for HeyGen avatar knowledge base
- `image`: Scenario thumbnail image path

### 2. `transcripts` Table
**Purpose**: Stores conversation transcripts from practice sessions

```sql
CREATE TABLE transcripts (
    id TEXT PRIMARY KEY,
    skill_id TEXT,
    knowledge_id TEXT,
    context TEXT,
    instructions TEXT,
    user_id INTEGER,
    streaming_sessions JSONB,
    messages JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);
```

**Key Fields**:
- `id`: Unique transcript identifier (format: `tr_timestamp_random`)
- `skill_id`: Associated communication skill
- `knowledge_id`: HeyGen scenario identifier
- `context`: Scenario background information
- `instructions`: Practice session guidelines
- `user_id`: Learner who conducted the session
- `streaming_sessions`: Session metadata and duration info
- `messages`: Array of conversation messages with timestamps

**Sample `messages` structure**:
```json
[
    {
        "speaker": "User",
        "text": "I need to discuss your recent performance",
        "timestamp": "2025-01-15T10:30:15Z"
    },
    {
        "speaker": "Avatar",
        "text": "I appreciate you bringing this up. What specific areas would you like to focus on?",
        "timestamp": "2025-01-15T10:30:25Z"
    }
]
```

### 3. `analysis_results` Table
**Purpose**: AI-generated performance analysis of practice sessions

```sql
CREATE TABLE analysis_results (
    id TEXT PRIMARY KEY,
    transcript_id TEXT REFERENCES transcripts(id),
    overall_rating INTEGER,
    key_strengths TEXT,
    development_areas TEXT,
    clarity_score INTEGER,
    professional_score INTEGER,
    information_score INTEGER,
    question_handling_score INTEGER,
    recommendations TEXT,
    full_analysis TEXT,
    user_id INTEGER,
    created_at TIMESTAMP DEFAULT NOW()
);
```

**Key Fields**:
- `transcript_id`: Links to the practice session transcript
- `overall_rating`: Performance score (1-10 scale)
- `key_strengths`: Primary communication strengths demonstrated
- `development_areas`: Areas needing improvement
- `clarity_score`: Communication clarity rating (1-5)
- `professional_score`: Professional demeanor rating (1-5)
- `information_score`: Information delivery effectiveness (1-5)
- `question_handling_score`: Question response quality (1-5)
- `recommendations`: Specific improvement suggestions
- `full_analysis`: Complete AI-generated feedback text

### 4. `skills` Table (Supporting Table)
**Purpose**: Communication skills that can be practiced

```sql
CREATE TABLE skills (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    definition TEXT NOT NULL,
    level INTEGER NOT NULL,
    parent_skill_id INTEGER,
    prerequisites INTEGER[] DEFAULT '{}',
    learning_outcomes TEXT[] DEFAULT '{}',
    category TEXT DEFAULT 'General',
    assessment_criteria JSONB,
    is_active BOOLEAN NOT NULL DEFAULT true,
    is_lominger_competency BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP
);
```

**Common Skills for Practice**:
- Active Listening
- Conflict Resolution
- Feedback Delivery
- Team Communication
- Customer Service
- Performance Management

---

## Supporting Infrastructure Tables

### 1. `users` Table (Integration Point)
**Relevant Fields for AI Practice**:
```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    display_name TEXT,
    user_type TEXT DEFAULT 'learner',
    preferences JSONB,
    -- Enhanced learning preferences for AI-powered personalization
    -- preferences.learningStyle: "visual" | "auditory" | "kinesthetic" | "reading" | "mixed"
    -- preferences.preferredPace: "self-paced" | "structured" | "intensive" | "mixed"
    -- preferences.careerGoals: string[]
    -- preferences.contentFormat: ("video" | "text" | "interactive" | "audio")[]
    created_at TIMESTAMP DEFAULT NOW()
);
```

### 2. `meeting_transcripts` Table (Related Feature)
**Purpose**: Stores transcripts from coaching sessions (different from practice sessions)

```sql
CREATE TABLE meeting_transcripts (
    id SERIAL PRIMARY KEY,
    session_id INTEGER NOT NULL REFERENCES coaching_sessions(id),
    transcript_source_id TEXT,
    transcript_source TEXT DEFAULT 'jitsi',
    raw_transcript TEXT,
    formatted_transcript TEXT,
    summary TEXT,
    action_items JSONB DEFAULT '[]',
    key_points TEXT[] DEFAULT '{}',
    recorded_at TIMESTAMP,
    processed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);
```

---

## Data Relationships

### Primary Relationships
```
skills (1) ←→ (many) scenarios
users (1) ←→ (many) transcripts
transcripts (1) ←→ (1) analysis_results
scenarios (1) ←→ (many) transcripts (via knowledge_id)
```

### Relationship Diagram
```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   skills    │───▶│  scenarios  │───▶│ transcripts │
│             │    │             │    │             │
│ - id        │    │ - skill_id  │    │ - knowledge_│
│ - name      │    │ - knowledge_│    │   id        │
│ - category  │    │   id        │    │ - user_id   │
└─────────────┘    │ - context   │    │ - messages  │
                   └─────────────┘    └─────────────┘
                                             │
                                             ▼
                                    ┌─────────────┐
                                    │ analysis_   │
                                    │ results     │
                                    │             │
                                    │ - transcript│
                                    │   _id       │
                                    │ - scores    │
                                    │ - feedback  │
                                    └─────────────┘
```

---

## Indexes and Performance

### Recommended Indexes
```sql
-- Performance optimization indexes
CREATE INDEX idx_scenarios_skill_id ON scenarios(skill_id);
CREATE INDEX idx_transcripts_user_id ON transcripts(user_id);
CREATE INDEX idx_transcripts_knowledge_id ON transcripts(knowledge_id);
CREATE INDEX idx_analysis_results_transcript_id ON analysis_results(transcript_id);
CREATE INDEX idx_analysis_results_user_id ON analysis_results(user_id);

-- Composite indexes for common queries
CREATE INDEX idx_transcripts_user_skill ON transcripts(user_id, skill_id);
CREATE INDEX idx_scenarios_skill_difficulty ON scenarios(skill_id, difficulty);
```

---

## Data Storage Patterns

### Session Data Flow
1. **Session Start**: Record created in `transcripts` table
2. **Conversation**: `messages` JSONB field updated in real-time
3. **Session End**: `streaming_sessions` metadata finalized
4. **Analysis**: AI processing creates record in `analysis_results`

### JSONB Field Structures

#### `transcripts.messages`
```json
[
    {
        "speaker": "User|Avatar",
        "text": "conversation text",
        "timestamp": "ISO timestamp"
    }
]
```

#### `transcripts.streaming_sessions`
```json
[
    {
        "sessionId": "heygen_session_id",
        "duration": 180,
        "startTime": "ISO timestamp",
        "endTime": "ISO timestamp",
        "avatarId": "avatar_identifier"
    }
]
```

#### `analysis_results.full_analysis` Sample
```text
PERFORMANCE SUMMARY
- Overall Rating: 7/10
- Key Strength Demonstrated: Clear articulation of expectations
- Primary Development Area: Active listening during responses

COMMUNICATION SKILLS EVALUATION
- Clarity of Expression: 4/5
- Professional Demeanor: 4/5
- Information Delivery: 3/5
- Question Handling: 3/5

HIGHLIGHTED STRENGTHS
1. Opened conversation with clear purpose
2. Maintained professional tone throughout
3. Provided specific examples

IMPROVEMENT OPPORTUNITIES
1. Allow more time for avatar responses
2. Ask follow-up questions to show engagement
3. Summarize key points before closing

DEVELOPMENT RECOMMENDATIONS
- Immediate Focus: Practice active listening techniques
- Practice Point: Use reflective questioning
- Resource/Tool: Complete "Active Listening" learning module
```

---

## Data Volume Estimations

### Expected Data Growth
- **Scenarios**: ~100-500 records (relatively stable)
- **Skills**: ~50-200 records (grows slowly)
- **Transcripts**: High volume - 10-100 per user per month
- **Analysis Results**: 1:1 ratio with completed transcripts

### Storage Considerations
- **Text Fields**: Transcripts can be 1-10KB per session
- **JSONB Fields**: Messages array grows with conversation length
- **Analysis Text**: AI feedback typically 2-5KB per session

### Retention Policies
- **Active Data**: Keep all data for current and previous year
- **Archived Data**: Compress or summarize data older than 2 years
- **Analytics**: Maintain aggregate statistics indefinitely

---

## Security and Privacy

### Data Protection
```sql
-- Row Level Security example for transcripts
CREATE POLICY transcript_user_policy ON transcripts
    FOR ALL TO authenticated_users
    USING (user_id = current_user_id());

-- Ensure analysis results are only visible to the user
CREATE POLICY analysis_user_policy ON analysis_results
    FOR ALL TO authenticated_users
    USING (user_id = current_user_id());
```

### Sensitive Data Handling
- **Conversation Content**: Encrypted at rest and in transit
- **Performance Data**: Anonymized for aggregate reporting
- **User Identification**: Pseudonymized in analytics exports

---

## Integration Points

### API Data Structures

#### Scenario Retrieval
```json
{
    "id": 1,
    "skillId": 5,
    "name": "Addressing Team Concerns",
    "description": "Practice handling team member complaints",
    "context": "Your team member has raised concerns about workload",
    "instructions": "Listen actively and work toward solutions",
    "difficulty": "STANDARD",
    "knowledgeId": "team_concerns_001",
    "image": "/images/scenarios/team-concerns.png"
}
```

#### Analysis Results
```json
{
    "transcriptId": "tr_1234567890_abc123",
    "overallRating": 7,
    "scores": {
        "clarity": 4,
        "professional": 4,
        "information": 3,
        "questionHandling": 3
    },
    "feedback": {
        "strengths": ["Clear communication", "Professional tone"],
        "improvements": ["Active listening", "Follow-up questions"],
        "recommendations": "Practice reflective questioning techniques"
    }
}
```

---

## Maintenance and Operations

### Regular Maintenance Tasks
1. **Data Cleanup**: Remove incomplete sessions older than 24 hours
2. **Performance Analysis**: Monitor query performance on large transcript tables
3. **Storage Optimization**: Compress old transcript data
4. **Index Maintenance**: Rebuild indexes monthly for optimal performance

### Monitoring Metrics
- **Session Completion Rate**: Percentage of started sessions that complete
- **Analysis Processing Time**: Time from session end to feedback generation
- **Storage Growth**: Monthly data volume increases
- **Query Performance**: Average response times for key operations

This schema supports the complete AI Practice feature workflow from scenario selection through conversation practice to performance analysis and feedback delivery.