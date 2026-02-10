# Definition & Terminology - Database Mapping Guide

## Quick SQL Setup

### Option 1: Run All at Once

Copy the entire contents of `sql/definition-terminology-schema.sql` and execute in your Supabase SQL editor.

### Option 2: Minimal Setup (If tables already exist)

```sql
-- Step 1: Add columns to existing quizzes table
ALTER TABLE quizzes
ADD COLUMN IF NOT EXISTS exam_format VARCHAR(50) DEFAULT 'quiz',
ADD COLUMN IF NOT EXISTS definition_questions JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS time_limit INTEGER DEFAULT 3600;

-- Step 2: Add columns to existing attempts table
ALTER TABLE attempts
ADD COLUMN IF NOT EXISTS exam_format VARCHAR(50) DEFAULT 'quiz',
ADD COLUMN IF NOT EXISTS similarity_scores JSONB DEFAULT '{}';

-- Step 3: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_quizzes_exam_format ON quizzes(exam_format);
CREATE INDEX IF NOT EXISTS idx_attempts_exam_format ON attempts(exam_format);
```

---

## Data Structure Mappings

### 1. **Creating a Definition Test** (Teacher)

#### TypeScript Data (client/pages/CreateDefinitionTest.tsx):

```typescript
interface TestData {
  title: string;
  description: string;
  time_limit?: number; // in minutes
}

interface DefinitionQuestion {
  id: string;
  type: "definition_terminology";
  text: string;
  modelAnswer?: string;
  keywords?: string[];
  points: number;
  difficulty: "easy" | "medium" | "hard";
  referenceImages?: string[];
}
```

#### Maps to Database Query:

```sql
INSERT INTO quizzes (
  title,
  description,
  creator_id,
  exam_format,
  type,
  mode,
  definition_questions,
  time_limit,
  is_published,
  is_active
) VALUES (
  'Biology Basics Quiz',
  'Test your knowledge of biology',
  'uuid-of-logged-in-teacher',
  'definition_terminology',
  'test',
  'live',
  '[
    {
      "id": "temp_1234567890",
      "type": "definition_terminology",
      "text": "What is photosynthesis?",
      "modelAnswer": "Photosynthesis is the process...",
      "keywords": ["photosynthesis", "light energy", "glucose"],
      "points": 0.5,
      "difficulty": "medium"
    }
  ]'::jsonb,
  3600,
  false,
  true
);
```

#### Frontend Code (from CreateDefinitionTest.tsx):

```typescript
const { data: newTest, error } = await supabase
  .from("quizzes")
  .insert([
    {
      title: data.title,
      description: data.description,
      exam_format: "definition_terminology",
      definition_questions: questions, // Array of DefinitionQuestion
      time_limit: data.time_limit || 3600,
      creator_id: user?.id,
      type: "test",
      mode: "live",
      is_published: false,
      is_active: true,
    },
  ])
  .select("id")
  .single();
```

---

### 2. **Student Taking Definition Test** (Player)

#### TypeScript Data (client/pages/DefinitionExamPlayer.tsx):

```typescript
interface SimilarityScores {
  [questionId: string]: number; // e.g., { "q1": 85, "q2": 92 }
}

interface AttemptData {
  quiz_id: string;
  user_id: string;
  user_name: string;
  score: number; // e.g., 2.5 (0.5 × 5 questions passed)
  total_points: number; // 5 (10 questions × 0.5 each)
  time_taken: number; // seconds
  responses: Record<string, string>; // { "q1": "student answer...", "q2": "..." }
  similarity_scores: SimilarityScores;
  exam_format: "definition_terminology";
}
```

#### Maps to Database Query:

```sql
INSERT INTO attempts (
  quiz_id,
  user_id,
  user_name,
  score,
  total_points,
  time_taken,
  responses,
  similarity_scores,
  exam_format
) VALUES (
  'quiz-uuid-12345',
  'student-uuid-67890',
  'John Doe',
  2.5,
  5.0,
  1847,
  {
    "q1": "Photosynthesis is the process where plants use light...",
    "q2": "Mitosis creates identical cells while meiosis...",
    ...
  }::jsonb,
  {
    "q1": 85,
    "q2": 92,
    "q3": 45,
    "q4": 78,
    ...
  }::jsonb,
  'definition_terminology'
);
```

#### Frontend Code (from DefinitionExamPlayer.tsx):

```typescript
// Calculate similarity for each question
exam.definitionQuestions?.forEach((q) => {
  const studentAnswer = responses[q.id] || "";
  const similarity = calculateSimilarity(
    studentAnswer,
    q.modelAnswer || "",
    q.keywords,
  );

  if (meetsThreshold(similarity, 17)) {
    score += 0.5; // Award marks
  }
});

// Save attempt
const { data, error } = await supabase
  .from("attempts")
  .insert([
    {
      quiz_id: exam.id,
      user_id: user.id,
      user_name: user.name,
      score: Math.round(score * 100) / 100,
      total_points: totalPoints,
      time_taken: Math.floor((Date.now() - startTime) / 1000),
      responses,
      similarity_scores: similarityScores,
      exam_format: "definition_terminology",
    },
  ])
  .select("id")
  .single();
```

---

### 3. **Fetching Test Data** (Teacher Dashboard)

#### SQL Query:

```sql
SELECT
  id,
  title,
  description,
  creator_id,
  exam_format,
  definition_questions,
  time_limit,
  is_published,
  is_active,
  created_at
FROM quizzes
WHERE creator_id = 'teacher-uuid'
  AND exam_format = 'definition_terminology'
ORDER BY created_at DESC;
```

#### Frontend Code (from DefinitionExamDashboard.tsx):

```typescript
const { data, error } = await supabase
  .from("quizzes")
  .select("*")
  .eq("creator_id", user?.id)
  .eq("exam_format", "definition_terminology")
  .order("created_at", { ascending: false });

// Maps to Quiz type with definitionQuestions
const mappedExam: Quiz = {
  ...data,
  creatorId: data.creator_id,
  isPublished: data.is_published,
  definitionQuestions: data.definition_questions || [],
  examFormat: "definition_terminology",
};
```

---

### 4. **Student Results** (Results Page)

#### SQL Query:

```sql
SELECT
  id,
  quiz_id,
  user_id,
  user_name,
  score,
  total_points,
  time_taken,
  responses,
  similarity_scores,
  completed_at,
  exam_format
FROM attempts
WHERE id = 'attempt-uuid'
  AND exam_format = 'definition_terminology';
```

#### Frontend Code:

```typescript
const { data: attemptData } = await supabase
  .from("attempts")
  .select("*, quizzes(*)")
  .eq("id", id)
  .eq("exam_format", "definition_terminology")
  .single();

// Display results with similarity scores
attemptData.similarity_scores.forEach((score, questionId) => {
  // Show resemblance bar with score
  <ResemblanceBar similarity={score} threshold={17} />
});
```

---

### 5. **Analytics View** (Teacher Analytics)

#### SQL Query (Using View):

```sql
-- View: definition_exam_analytics
SELECT * FROM definition_exam_analytics
WHERE creator_id = 'teacher-uuid'
ORDER BY created_at DESC;

-- Results:
-- id | title | total_attempts | unique_students | avg_score | max_score | avg_time_seconds
-- ...
```

#### Or Raw Query:

```sql
SELECT
  q.id,
  q.title,
  COUNT(DISTINCT a.id) as total_attempts,
  COUNT(DISTINCT a.user_id) as unique_students,
  AVG(a.score) as avg_score,
  MAX(a.score) as max_score,
  ROUND(AVG(EXTRACT(EPOCH FROM (a.completed_at - a.created_at)))) as avg_time_seconds
FROM quizzes q
LEFT JOIN attempts a ON q.id = a.quiz_id
  AND a.exam_format = 'definition_terminology'
WHERE q.exam_format = 'definition_terminology'
  AND q.creator_id = 'teacher-uuid'
GROUP BY q.id, q.title;
```

---

## Complete Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│ TEACHER: Create Definition Test                             │
├─────────────────────────────────────────────────────────────┤
│ 1. Fill form (title, description, time_limit)               │
│ 2. Add 10 questions with answers & keywords                 │
│ 3. Click "Save" → INSERT INTO quizzes                       │
│    - exam_format = 'definition_terminology'                 │
│    - definition_questions = JSONB array                     │
│    - creator_id = logged-in user                            │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ STUDENT: Join & Take Test                                   │
├─────────────────────────────────────────────────────────────┤
│ 1. Enter join code → Fetch quizzes WHERE code = 'ABC123'    │
│ 2. Get definition_questions from JSONB                      │
│ 3. Answer each question                                     │
│ 4. Resemblance bar updates with similarity score            │
│ 5. Click "Submit" → INSERT INTO attempts                    │
│    - responses = {q1: "answer", q2: "answer", ...}          │
│    - similarity_scores = {q1: 85, q2: 92, ...}              │
│    - score = 2.5 (number of questions ≥ 17% match)          │
│    - exam_format = 'definition_terminology'                 │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ RESULTS: Display Score & Feedback                           │
├─────────────────────────────────────────────────────────────┤
│ 1. Fetch attempt from database                              │
│ 2. Calculate percentage: (score / total_points) × 100       │
│ 3. Show similarity_scores as visual bars                    │
│ 4. Display which questions passed (≥17%) / failed           │
└─────────────────────────────────────────────────────────────┘
```

---

## Key Query Examples

### Get All Definition Exams for a Teacher

```sql
SELECT * FROM quizzes
WHERE creator_id = $1
  AND exam_format = 'definition_terminology'
ORDER BY created_at DESC;
```

### Get Student's Definition Test Attempts

```sql
SELECT a.*, q.title, q.definition_questions
FROM attempts a
JOIN quizzes q ON a.quiz_id = q.id
WHERE a.user_id = $1
  AND a.exam_format = 'definition_terminology'
ORDER BY a.completed_at DESC;
```

### Get Average Similarity Score for a Question

```sql
SELECT
  (similarity_scores->>'q1')::NUMERIC as q1_avg_similarity
FROM attempts
WHERE quiz_id = $1 AND exam_format = 'definition_terminology'
GROUP BY quiz_id;
```

### Find Students Who Passed (Score ≥ 17%)

```sql
SELECT COUNT(DISTINCT user_id) as passed_students
FROM attempts
WHERE quiz_id = $1
  AND exam_format = 'definition_terminology'
  AND score >= (total_points * 0.17);
```

---

## Important Notes

1. **JSONB Storage**: definition_questions stored as JSONB allows flexible schema
2. **Points System**: Each question = 0.5 marks, 10 questions = 5 total
3. **Threshold**: 17% similarity required to pass (matches business requirement)
4. **Similarity Scores**: Stored as JSONB for quick access in results
5. **RLS Policies**: Teachers can only edit their own tests
6. **Indexes**: Added for performance on common queries (exam_format, creator_id)

---

## Testing the Schema

```sql
-- Test 1: Create a definition test
INSERT INTO quizzes (...) VALUES (...);

-- Test 2: Verify test was created
SELECT * FROM quizzes WHERE exam_format = 'definition_terminology';

-- Test 3: Create an attempt
INSERT INTO attempts (...) VALUES (...);

-- Test 4: Verify similarity scores were stored
SELECT similarity_scores FROM attempts WHERE exam_format = 'definition_terminology';

-- Test 5: View analytics
SELECT * FROM definition_exam_analytics;
```
