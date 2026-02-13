-- ============================================
-- INDEPENDENT DEFINITION & TERMINOLOGY TESTS TABLE
-- ============================================
-- This creates a completely independent table for Definition & Terminology exams
-- NOT connected to the shared quizzes table

CREATE TABLE IF NOT EXISTS definition_terminology_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  definition_questions JSONB DEFAULT '[]', -- Array of questions with text, modelAnswer, keywords, difficulty
  time_limit INTEGER DEFAULT 3600, -- in seconds
  is_published BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_definition_tests_creator_id ON definition_terminology_tests(creator_id);
CREATE INDEX IF NOT EXISTS idx_definition_tests_is_published ON definition_terminology_tests(is_published);
CREATE INDEX IF NOT EXISTS idx_definition_tests_created_at ON definition_terminology_tests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_definition_tests_creator_published ON definition_terminology_tests(creator_id, is_published);

-- Enable Row Level Security
ALTER TABLE definition_terminology_tests ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Select published tests or own tests
CREATE POLICY definition_tests_select_published_or_own
ON definition_terminology_tests
FOR SELECT
USING (is_published = true OR auth.uid() = creator_id);

-- RLS Policy: Insert own tests
CREATE POLICY definition_tests_insert_own
ON definition_terminology_tests
FOR INSERT
WITH CHECK (auth.uid() = creator_id);

-- RLS Policy: Update own tests
CREATE POLICY definition_tests_update_own
ON definition_terminology_tests
FOR UPDATE
USING (auth.uid() = creator_id);

-- RLS Policy: Delete own tests
CREATE POLICY definition_tests_delete_own
ON definition_terminology_tests
FOR DELETE
USING (auth.uid() = creator_id);

-- ============================================
-- INDEPENDENT DEFINITION TEST ATTEMPTS TABLE
-- ============================================
-- Stores attempt results for definition tests

CREATE TABLE IF NOT EXISTS definition_test_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES definition_terminology_tests(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  responses JSONB DEFAULT '{}', -- question_id -> student_answer mapping
  similarity_scores JSONB DEFAULT '{}', -- question_id -> similarity_percentage mapping
  score NUMERIC DEFAULT 0,
  total_points NUMERIC DEFAULT 5, -- 10 questions * 0.5 marks each
  time_taken INTEGER DEFAULT 0, -- in seconds
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_definition_test_attempts_test_id ON definition_test_attempts(test_id);
CREATE INDEX IF NOT EXISTS idx_definition_test_attempts_user_id ON definition_test_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_definition_test_attempts_created_at ON definition_test_attempts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_definition_test_attempts_completed ON definition_test_attempts(test_id, completed_at);

-- Enable Row Level Security
ALTER TABLE definition_test_attempts ENABLE ROW LEVEL SECURITY;

-- RLS Policy: User can view own attempts
CREATE POLICY definition_test_attempts_select_own
ON definition_test_attempts
FOR SELECT
USING (auth.uid() = user_id OR auth.uid() IN (
  SELECT creator_id FROM definition_terminology_tests WHERE id = test_id
));

-- RLS Policy: User can insert own attempt
CREATE POLICY definition_test_attempts_insert_own
ON definition_test_attempts
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- ============================================
-- ANALYTICS VIEW FOR DEFINITION TESTS
-- ============================================

CREATE OR REPLACE VIEW definition_test_analytics AS
SELECT
  t.id as test_id,
  t.title,
  t.description,
  t.creator_id,
  t.is_published,
  t.is_active,
  COUNT(DISTINCT a.id) as total_attempts,
  COUNT(DISTINCT a.user_id) as unique_students,
  ROUND(AVG(a.score)::NUMERIC, 2) as avg_score,
  ROUND(MAX(a.score)::NUMERIC, 2) as max_score,
  ROUND(MIN(a.score)::NUMERIC, 2) as min_score,
  ROUND(AVG(a.time_taken)::NUMERIC, 0) as avg_time_seconds,
  t.created_at,
  t.updated_at
FROM definition_terminology_tests t
LEFT JOIN definition_test_attempts a ON t.id = a.test_id
GROUP BY t.id, t.title, t.description, t.creator_id, t.is_published, t.is_active, t.created_at, t.updated_at;

-- ============================================
-- STUDENT PERFORMANCE VIEW FOR DEFINITION TESTS
-- ============================================

CREATE OR REPLACE VIEW student_definition_test_performance AS
SELECT
  a.id as attempt_id,
  a.test_id,
  t.title as test_title,
  a.user_id,
  a.user_name,
  a.score,
  a.total_points,
  ROUND((a.score / NULLIF(a.total_points, 0) * 100)::NUMERIC, 2) as percentage,
  a.time_taken,
  a.completed_at,
  t.created_at as test_created_at
FROM definition_test_attempts a
JOIN definition_terminology_tests t ON a.test_id = t.id
ORDER BY a.completed_at DESC;

-- ============================================
-- NOTES
-- ============================================
/*
TABLE STRUCTURE:

definition_terminology_tests (Independent Test Table):
- id: UUID - Unique test ID
- creator_id: UUID - Teacher/Creator of the test
- title: TEXT - Test title
- description: TEXT - Test description
- definition_questions: JSONB - Array of questions
  Format:
  [
    {
      "id": "temp_1234567",
      "type": "definition_terminology",
      "text": "What is photosynthesis?",
      "modelAnswer": "The process...",
      "keywords": ["light", "energy", "glucose"],
      "points": 0.5,
      "difficulty": "medium"
    },
    ...
  ]
- time_limit: INTEGER - Test duration in seconds (default 3600)
- is_published: BOOLEAN - Whether test is published
- is_active: BOOLEAN - Whether test is active
- created_at, updated_at: TIMESTAMPS

definition_test_attempts (Independent Attempts Table):
- id: UUID - Unique attempt ID
- test_id: UUID - References definition_terminology_tests
- user_id: UUID - Student who took the test (nullable for guests)
- user_name: TEXT - Name of the student
- responses: JSONB - Student's answers per question
  Format:
  {
    "temp_1234567": "Student's answer text",
    "temp_1234568": "Another answer"
  }
- similarity_scores: JSONB - Similarity % per question
  Format:
  {
    "temp_1234567": 85.5,
    "temp_1234568": 92.0
  }
- score: NUMERIC - Total score
- total_points: NUMERIC - Total possible points (usually 5)
- time_taken: INTEGER - Time taken in seconds
- completed_at: TIMESTAMP - When attempt was completed
- created_at: TIMESTAMP - When attempt was created

COMPLETE INDEPENDENCE:
✓ No foreign key to shared 'quizzes' table
✓ Own independent attempt table
✓ Own independent analytics views
✓ Self-contained RLS policies
✓ Can be managed independently of other exam types
*/
