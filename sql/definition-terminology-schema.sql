-- ============================================
-- Definition & Terminology Feature - SQL Schema
-- ============================================
-- This file contains all SQL commands needed to set up
-- the Definition & Terminology exam feature in Supabase (PostgreSQL)

-- ============================================
-- 1. EXTEND QUIZZES TABLE (if not already present)
-- ============================================
-- Add exam_format and definition_questions columns to existing quizzes table
-- Run these if the columns don't already exist

ALTER TABLE quizzes 
ADD COLUMN IF NOT EXISTS exam_format VARCHAR(50) DEFAULT 'quiz',
ADD COLUMN IF NOT EXISTS definition_questions JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS time_limit INTEGER DEFAULT 3600;

-- Add index for exam_format queries
CREATE INDEX IF NOT EXISTS idx_quizzes_exam_format ON quizzes(exam_format);
CREATE INDEX IF NOT EXISTS idx_quizzes_creator_exam_format ON quizzes(creator_id, exam_format);

-- ============================================
-- 2. CREATE DEFINITION_QUESTIONS TABLE (Optional - for normalization)
-- ============================================
-- Use this if you prefer storing questions in a separate table
-- Otherwise, JSONB in quizzes table works fine

CREATE TABLE IF NOT EXISTS definition_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  model_answer TEXT NOT NULL,
  keywords TEXT[] DEFAULT ARRAY[]::TEXT[],
  points DECIMAL(4,2) DEFAULT 0.5,
  difficulty VARCHAR(20) CHECK (difficulty IN ('easy', 'medium', 'hard')) DEFAULT 'medium',
  question_order INTEGER,
  reference_images TEXT[] DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for definition_questions
CREATE INDEX IF NOT EXISTS idx_definition_questions_quiz_id ON definition_questions(quiz_id);
CREATE INDEX IF NOT EXISTS idx_definition_questions_difficulty ON definition_questions(difficulty);
CREATE INDEX IF NOT EXISTS idx_definition_questions_order ON definition_questions(quiz_id, question_order);

-- ============================================
-- 3. EXTEND ATTEMPTS TABLE
-- ============================================
-- Add fields to support definition exam results

ALTER TABLE attempts
ADD COLUMN IF NOT EXISTS exam_format VARCHAR(50) DEFAULT 'quiz',
ADD COLUMN IF NOT EXISTS similarity_scores JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS response_details JSONB DEFAULT '{}';

-- Add indexes for attempts queries
CREATE INDEX IF NOT EXISTS idx_attempts_exam_format ON attempts(exam_format);
CREATE INDEX IF NOT EXISTS idx_attempts_quiz_exam_format ON attempts(quiz_id, exam_format);
CREATE INDEX IF NOT EXISTS idx_attempts_user_exam_format ON attempts(user_id, exam_format);

-- ============================================
-- 4. CREATE DEFINITION_TEST_RESULTS TABLE (Optional - for detailed analytics)
-- ============================================
-- Store detailed scoring information per question

CREATE TABLE IF NOT EXISTS definition_test_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES definition_questions(id) ON DELETE CASCADE,
  student_answer TEXT NOT NULL,
  model_answer TEXT NOT NULL,
  similarity_score DECIMAL(5,2),
  keywords_matched INTEGER,
  keywords_total INTEGER,
  marks_awarded DECIMAL(4,2),
  feedback TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for definition_test_results
CREATE INDEX IF NOT EXISTS idx_definition_test_results_attempt_id ON definition_test_results(attempt_id);
CREATE INDEX IF NOT EXISTS idx_definition_test_results_question_id ON definition_test_results(question_id);
CREATE INDEX IF NOT EXISTS idx_definition_test_results_similarity ON definition_test_results(similarity_score);

-- ============================================
-- 5. CREATE VIEW FOR DEFINITION EXAM ANALYTICS
-- ============================================
-- Get aggregated stats for definition exams

CREATE OR REPLACE VIEW definition_exam_analytics AS
SELECT
  q.id,
  q.title,
  q.description,
  q.creator_id,
  COUNT(DISTINCT a.id) as total_attempts,
  COUNT(DISTINCT a.user_id) as unique_students,
  AVG(a.score) as avg_score,
  MAX(a.score) as max_score,
  MIN(a.score) as min_score,
  AVG(EXTRACT(EPOCH FROM (a.completed_at - a.created_at))) as avg_time_seconds,
  q.created_at,
  q.is_active,
  q.is_published
FROM quizzes q
LEFT JOIN attempts a ON q.id = a.quiz_id AND a.exam_format = 'definition_terminology'
WHERE q.exam_format = 'definition_terminology'
GROUP BY q.id, q.title, q.description, q.creator_id, q.created_at, q.is_active, q.is_published;

-- ============================================
-- 6. CREATE VIEW FOR STUDENT DEFINITION EXAM PERFORMANCE
-- ============================================
-- Get detailed student performance on definition exams

CREATE OR REPLACE VIEW student_definition_performance AS
SELECT
  a.id as attempt_id,
  a.quiz_id,
  q.title as quiz_title,
  a.user_id,
  a.user_name,
  a.score,
  q.definition_questions::jsonb->0->>'points' as total_questions,
  ROUND((a.score / (
    CASE 
      WHEN jsonb_array_length(q.definition_questions) > 0 
      THEN jsonb_array_length(q.definition_questions) * 0.5
      ELSE 1
    END
  )) * 100)::INTEGER as percentage,
  a.time_taken,
  a.completed_at,
  a.similarity_scores
FROM attempts a
JOIN quizzes q ON a.quiz_id = q.id
WHERE a.exam_format = 'definition_terminology'
ORDER BY a.completed_at DESC;

-- ============================================
-- 7. RLS POLICIES (Row Level Security)
-- ============================================
-- Enable RLS on new tables

ALTER TABLE definition_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE definition_test_results ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Teachers can only see their own definition questions
CREATE POLICY definition_questions_creator_select ON definition_questions
  FOR SELECT USING (
    quiz_id IN (
      SELECT id FROM quizzes WHERE creator_id = auth.uid()
    )
  );

CREATE POLICY definition_questions_creator_insert ON definition_questions
  FOR INSERT WITH CHECK (
    quiz_id IN (
      SELECT id FROM quizzes WHERE creator_id = auth.uid()
    )
  );

CREATE POLICY definition_questions_creator_update ON definition_questions
  FOR UPDATE USING (
    quiz_id IN (
      SELECT id FROM quizzes WHERE creator_id = auth.uid()
    )
  );

CREATE POLICY definition_questions_creator_delete ON definition_questions
  FOR DELETE USING (
    quiz_id IN (
      SELECT id FROM quizzes WHERE creator_id = auth.uid()
    )
  );

-- RLS Policy: Allow access to test results for teachers and students
CREATE POLICY definition_test_results_access ON definition_test_results
  FOR SELECT USING (
    attempt_id IN (
      SELECT id FROM attempts WHERE user_id = auth.uid()
    )
    OR
    question_id IN (
      SELECT id FROM definition_questions dq
      JOIN quizzes q ON dq.quiz_id = q.id
      WHERE q.creator_id = auth.uid()
    )
  );

-- ============================================
-- 8. SAMPLE DATA (Optional - for testing)
-- ============================================
-- Uncomment to insert sample definition test

/*
-- Insert sample quiz
INSERT INTO quizzes (
  title,
  description,
  creator_id,
  exam_format,
  type,
  mode,
  is_published,
  is_active,
  definition_questions,
  time_limit
) VALUES (
  'Biology Basics Quiz',
  'Test your knowledge of fundamental biology concepts',
  'user-id-here', -- Replace with actual user ID
  'definition_terminology',
  'test',
  'live',
  true,
  true,
  '[
    {
      "id": "q1",
      "type": "definition_terminology",
      "text": "What is photosynthesis?",
      "modelAnswer": "Photosynthesis is the process by which plants convert light energy into chemical energy stored in glucose, using water and carbon dioxide, releasing oxygen as a byproduct.",
      "keywords": ["photosynthesis", "light energy", "glucose", "carbon dioxide", "oxygen"],
      "points": 0.5,
      "difficulty": "medium"
    },
    {
      "id": "q2",
      "type": "definition_terminology",
      "text": "Explain the difference between mitosis and meiosis.",
      "modelAnswer": "Mitosis is a type of cell division that produces two identical daughter cells from one parent cell, used for growth and repair. Meiosis is a specialized cell division that produces four genetically diverse haploid cells (gametes) from one diploid cell, used for sexual reproduction.",
      "keywords": ["mitosis", "meiosis", "daughter cells", "gametes", "haploid", "diploid"],
      "points": 0.5,
      "difficulty": "hard"
    }
  ]'::jsonb,
  3600
);
*/

-- ============================================
-- 9. MIGRATION: Update existing quizzes (if needed)
-- ============================================
-- Set exam_format for existing quizzes

UPDATE quizzes 
SET exam_format = 'quiz' 
WHERE exam_format IS NULL OR exam_format = '';

-- ============================================
-- 10. STORED FUNCTIONS (Optional - for backend operations)
-- ============================================

-- Function to calculate similarity score between two texts
-- Note: PostgreSQL has limited built-in string similarity
-- Consider using pg_trgm extension for better performance

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Function to check if answer meets similarity threshold
CREATE OR REPLACE FUNCTION check_answer_similarity(
  student_answer TEXT,
  model_answer TEXT,
  threshold DECIMAL DEFAULT 17.0
) RETURNS BOOLEAN AS $$
BEGIN
  -- Using simple string similarity (0-1)
  -- Returns true if similarity >= threshold/100
  RETURN similarity(student_answer, model_answer) >= (threshold / 100.0);
END;
$$ LANGUAGE plpgsql;

-- Function to award marks based on similarity
CREATE OR REPLACE FUNCTION calculate_definition_marks(
  student_answer TEXT,
  model_answer TEXT,
  marks_per_question DECIMAL DEFAULT 0.5,
  threshold DECIMAL DEFAULT 17.0
) RETURNS DECIMAL AS $$
BEGIN
  IF check_answer_similarity(student_answer, model_answer, threshold) THEN
    RETURN marks_per_question;
  ELSE
    RETURN 0;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 11. VERIFICATION QUERIES
-- ============================================
-- Run these to verify the schema is set up correctly

-- Check if quizzes table has required columns
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'quizzes' 
AND column_name IN ('exam_format', 'definition_questions', 'time_limit');

-- Check if definition_questions table exists
SELECT EXISTS(
  SELECT 1 
  FROM information_schema.tables 
  WHERE table_name = 'definition_questions'
);

-- Check if attempts table has required columns
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'attempts' 
AND column_name IN ('exam_format', 'similarity_scores');

-- Count definition exams
SELECT COUNT(*) as definition_exam_count 
FROM quizzes 
WHERE exam_format = 'definition_terminology';

-- ============================================
-- NOTES FOR IMPLEMENTATION
-- ============================================
/*
1. COLUMN MAPPING:
   - quizzes.definition_questions (JSONB) ← Stores array of DefinitionQuestion objects
   - quizzes.exam_format = 'definition_terminology' ← Marks as definition exam
   - quizzes.time_limit ← Total test duration in seconds
   - attempts.similarity_scores (JSONB) ← Stores questionId -> similarity% mapping
   - attempts.exam_format = 'definition_terminology' ← Marks attempt type

2. DATA STRUCTURE - DefinitionQuestion (stored in JSONB):
   {
     "id": "q1",
     "type": "definition_terminology",
     "text": "Question text here",
     "modelAnswer": "Expected answer",
     "keywords": ["keyword1", "keyword2"],
     "points": 0.5,
     "difficulty": "medium",
     "referenceImages": ["url1", "url2"]
   }

3. DATA STRUCTURE - Similarity Scores (stored in JSONB):
   {
     "q1": 85,
     "q2": 92,
     "q3": 45
   }

4. TYPESCRIPT MAPPING:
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

5. PERFORMANCE CONSIDERATIONS:
   - Use definition_questions separate table for complex filtering
   - Use JSONB in quizzes for simpler access patterns
   - Indexes on creator_id, exam_format optimize teacher queries
   - Views simplify analytics queries
   - pg_trgm extension enables fuzzy string matching

6. SUPABASE-SPECIFIC:
   - RLS policies automatically enforced
   - Real-time subscriptions work with these tables
   - Use supabase client to query these tables
   - auth.uid() function returns current user ID
*/
