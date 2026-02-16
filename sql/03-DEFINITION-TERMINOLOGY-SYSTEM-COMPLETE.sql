-- ============================================
-- TASK 3: DEFINITION/TERMINOLOGY TEST SYSTEM
-- ============================================
-- FRESH REWRITE: Complete independent system for definition tests
-- Completely separate from quiz and coding test systems

-- ============================================
-- 1. DEFINITION TERMINOLOGY TESTS TABLE
-- ============================================
-- Main container for definition/terminology tests

CREATE TABLE IF NOT EXISTS definition_terminology_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  instructions TEXT DEFAULT '',
  
  -- Test configuration
  time_limit INTEGER NOT NULL DEFAULT 3600 CHECK (time_limit > 0), -- seconds
  total_points NUMERIC NOT NULL DEFAULT 5.0 CHECK (total_points > 0),
  
  -- Similarity threshold for auto-grading
  similarity_threshold NUMERIC DEFAULT 17.0 CHECK (similarity_threshold >= 0 AND similarity_threshold <= 100),
  
  -- Publication and activation
  is_published BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  
  -- Questions stored as JSONB array
  questions JSONB DEFAULT '[]'::jsonb, -- Array of DefinitionQuestion objects
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for definition_terminology_tests
CREATE INDEX IF NOT EXISTS idx_definition_tests_creator_id ON definition_terminology_tests(creator_id);
CREATE INDEX IF NOT EXISTS idx_definition_tests_is_published ON definition_terminology_tests(is_published);
CREATE INDEX IF NOT EXISTS idx_definition_tests_is_active ON definition_terminology_tests(is_active);
CREATE INDEX IF NOT EXISTS idx_definition_tests_created_at ON definition_terminology_tests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_definition_tests_creator_published ON definition_terminology_tests(creator_id, is_published);

-- RLS: Enable Row Level Security
ALTER TABLE definition_terminology_tests ENABLE ROW LEVEL SECURITY;

-- RLS Policies for definition_terminology_tests
CREATE POLICY "definition_tests_select_published_or_own" ON definition_terminology_tests
  FOR SELECT USING (is_published = true OR auth.uid() = creator_id);

CREATE POLICY "definition_tests_insert_own" ON definition_terminology_tests
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "definition_tests_update_own" ON definition_terminology_tests
  FOR UPDATE USING (auth.uid() = creator_id);

CREATE POLICY "definition_tests_delete_own" ON definition_terminology_tests
  FOR DELETE USING (auth.uid() = creator_id);

-- ============================================
-- 2. DEFINITION QUESTIONS TABLE (Normalized)
-- ============================================
-- Optional: Use if you prefer separate table over JSONB
-- Provides better query capability for complex filtering

CREATE TABLE IF NOT EXISTS definition_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES definition_terminology_tests(id) ON DELETE CASCADE,
  
  text TEXT NOT NULL,
  model_answer TEXT NOT NULL,
  
  -- Keywords for matching
  keywords TEXT[] DEFAULT ARRAY[]::TEXT[],
  
  -- Scoring
  points NUMERIC NOT NULL DEFAULT 0.5 CHECK (points > 0),
  
  -- Difficulty level
  difficulty TEXT DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  
  -- Question order in test
  question_order INTEGER NOT NULL DEFAULT 0,
  
  -- Additional resources
  reference_images TEXT[] DEFAULT ARRAY[]::TEXT[],
  reference_links TEXT[] DEFAULT ARRAY[]::TEXT[],
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  -- Constraints
  CONSTRAINT unique_question_order UNIQUE (test_id, question_order)
);

-- Indexes for definition_questions
CREATE INDEX IF NOT EXISTS idx_definition_questions_test_id ON definition_questions(test_id);
CREATE INDEX IF NOT EXISTS idx_definition_questions_difficulty ON definition_questions(difficulty);
CREATE INDEX IF NOT EXISTS idx_definition_questions_order ON definition_questions(test_id, question_order);
CREATE INDEX IF NOT EXISTS idx_definition_questions_keywords ON definition_questions USING GIN (keywords);

-- Enable pg_trgm for fuzzy string matching on answers
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- RLS
ALTER TABLE definition_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "definition_questions_creator_select" ON definition_questions
  FOR SELECT USING (
    test_id IN (
      SELECT id FROM definition_terminology_tests WHERE creator_id = auth.uid() OR is_published = true
    )
  );

CREATE POLICY "definition_questions_creator_modify" ON definition_questions
  FOR INSERT WITH CHECK (
    test_id IN (
      SELECT id FROM definition_terminology_tests WHERE creator_id = auth.uid()
    )
  );

CREATE POLICY "definition_questions_creator_update" ON definition_questions
  FOR UPDATE USING (
    test_id IN (
      SELECT id FROM definition_terminology_tests WHERE creator_id = auth.uid()
    )
  );

-- ============================================
-- 3. DEFINITION TEST ATTEMPTS TABLE
-- ============================================
-- Student attempts at definition tests

CREATE TABLE IF NOT EXISTS definition_test_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES definition_terminology_tests(id) ON DELETE CASCADE,
  
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  
  -- Responses: question_id -> student_answer mapping
  responses JSONB DEFAULT '{}'::jsonb,
  
  -- Similarity scores: question_id -> similarity_percentage mapping
  similarity_scores JSONB DEFAULT '{}'::jsonb,
  
  -- Keyword matches: question_id -> keywords_matched_count mapping
  keyword_matches JSONB DEFAULT '{}'::jsonb,
  
  -- Scoring
  score NUMERIC NOT NULL DEFAULT 0,
  total_points NUMERIC NOT NULL DEFAULT 5,
  
  -- Timing
  time_taken INTEGER DEFAULT 0, -- in seconds
  completed_at TIMESTAMP WITH TIME ZONE,
  
  -- Status
  status TEXT DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'evaluated', 'abandoned')),
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for definition_test_attempts
CREATE INDEX IF NOT EXISTS idx_definition_attempts_test_id ON definition_test_attempts(test_id);
CREATE INDEX IF NOT EXISTS idx_definition_attempts_user_id ON definition_test_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_definition_attempts_status ON definition_test_attempts(status);
CREATE INDEX IF NOT EXISTS idx_definition_attempts_created_at ON definition_test_attempts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_definition_attempts_completed_at ON definition_test_attempts(completed_at DESC);
CREATE INDEX IF NOT EXISTS idx_definition_attempts_test_user ON definition_test_attempts(test_id, user_id);

-- RLS
ALTER TABLE definition_test_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "definition_attempts_select_own" ON definition_test_attempts
  FOR SELECT USING (
    auth.uid() = user_id
    OR
    test_id IN (
      SELECT id FROM definition_terminology_tests WHERE creator_id = auth.uid()
    )
  );

CREATE POLICY "definition_attempts_insert_own" ON definition_test_attempts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "definition_attempts_update_own" ON definition_test_attempts
  FOR UPDATE USING (auth.uid() = user_id OR test_id IN (
    SELECT id FROM definition_terminology_tests WHERE creator_id = auth.uid()
  ));

-- ============================================
-- 4. DETAILED TEST RESULTS TABLE
-- ============================================
-- Per-question results for analytics and feedback

CREATE TABLE IF NOT EXISTS definition_test_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES definition_test_attempts(id) ON DELETE CASCADE,
  question_id UUID,  -- Can be UUID or NULL if using JSONB questions
  
  question_text TEXT NOT NULL,
  model_answer TEXT NOT NULL,
  student_answer TEXT NOT NULL,
  
  -- Evaluation metrics
  similarity_score NUMERIC CHECK (similarity_score >= 0 AND similarity_score <= 100),
  keywords_total INTEGER DEFAULT 0,
  keywords_matched INTEGER DEFAULT 0,
  
  -- Scoring
  marks_awarded NUMERIC DEFAULT 0,
  marks_possible NUMERIC NOT NULL DEFAULT 0.5,
  
  -- Feedback
  feedback TEXT,
  evaluator_notes TEXT,
  
  -- Status
  status TEXT DEFAULT 'evaluated' CHECK (status IN ('pending', 'auto_evaluated', 'manual_review', 'evaluated')),
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for definition_test_results
CREATE INDEX IF NOT EXISTS idx_definition_results_attempt_id ON definition_test_results(attempt_id);
CREATE INDEX IF NOT EXISTS idx_definition_results_question_id ON definition_test_results(question_id);
CREATE INDEX IF NOT EXISTS idx_definition_results_similarity ON definition_test_results(similarity_score);
CREATE INDEX IF NOT EXISTS idx_definition_results_status ON definition_test_results(status);

-- RLS
ALTER TABLE definition_test_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "definition_results_access" ON definition_test_results
  FOR SELECT USING (
    attempt_id IN (
      SELECT id FROM definition_test_attempts WHERE user_id = auth.uid()
    )
    OR
    attempt_id IN (
      SELECT dta.id FROM definition_test_attempts dta
      JOIN definition_terminology_tests dt ON dta.test_id = dt.id
      WHERE dt.creator_id = auth.uid()
    )
  );

-- ============================================
-- 5. DEFINITION TEST PARTICIPANTS TABLE
-- ============================================
-- Track who is enrolled in which tests

CREATE TABLE IF NOT EXISTS definition_test_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES definition_terminology_tests(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  status TEXT DEFAULT 'joined' CHECK (status IN ('joined', 'started', 'completed', 'dropped')),
  
  UNIQUE (test_id, user_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_definition_participants_test_id ON definition_test_participants(test_id);
CREATE INDEX IF NOT EXISTS idx_definition_participants_user_id ON definition_test_participants(user_id);

-- RLS
ALTER TABLE definition_test_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "definition_participants_view_own" ON definition_test_participants
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "definition_participants_view_creator" ON definition_test_participants
  FOR SELECT USING (
    test_id IN (
      SELECT id FROM definition_terminology_tests WHERE creator_id = auth.uid()
    )
  );

-- ============================================
-- 6. ANALYTICS VIEW: TEST-LEVEL STATS
-- ============================================

CREATE OR REPLACE VIEW definition_test_analytics AS
SELECT
  t.id as test_id,
  t.title,
  t.description,
  t.creator_id,
  t.is_published,
  t.is_active,
  
  -- Participation stats
  COUNT(DISTINCT a.id) as total_attempts,
  COUNT(DISTINCT a.user_id) as unique_students,
  
  -- Score stats
  ROUND(AVG(a.score)::NUMERIC, 2) as avg_score,
  ROUND(MAX(a.score)::NUMERIC, 2) as max_score,
  ROUND(MIN(a.score)::NUMERIC, 2) as min_score,
  
  -- Time stats
  ROUND(AVG(a.time_taken)::NUMERIC, 0) as avg_time_seconds,
  ROUND(MAX(a.time_taken)::NUMERIC, 0) as max_time_seconds,
  
  -- Completion stats
  COUNT(CASE WHEN a.status = 'submitted' THEN 1 END) as submitted_count,
  COUNT(CASE WHEN a.status = 'in_progress' THEN 1 END) as in_progress_count,
  
  t.created_at,
  t.updated_at
FROM definition_terminology_tests t
LEFT JOIN definition_test_attempts a ON t.id = a.test_id
GROUP BY t.id, t.title, t.description, t.creator_id, t.is_published, t.is_active, t.created_at, t.updated_at;

-- ============================================
-- 7. ANALYTICS VIEW: STUDENT-LEVEL PERFORMANCE
-- ============================================

CREATE OR REPLACE VIEW definition_student_performance AS
SELECT
  a.id as attempt_id,
  a.test_id,
  t.title as test_title,
  a.user_id,
  a.user_name,
  
  -- Score info
  a.score,
  a.total_points,
  ROUND((a.score / NULLIF(a.total_points, 0) * 100)::NUMERIC, 2) as percentage,
  
  -- Performance category
  CASE
    WHEN (a.score / NULLIF(a.total_points, 0) * 100) >= 80 THEN 'Excellent'
    WHEN (a.score / NULLIF(a.total_points, 0) * 100) >= 60 THEN 'Good'
    WHEN (a.score / NULLIF(a.total_points, 0) * 100) >= 40 THEN 'Average'
    ELSE 'Needs Improvement'
  END as performance_level,
  
  -- Time info
  a.time_taken,
  a.completed_at,
  
  -- Test info
  t.created_at as test_created_at,
  t.is_published
FROM definition_test_attempts a
JOIN definition_terminology_tests t ON a.test_id = t.id
ORDER BY a.completed_at DESC;

-- ============================================
-- 8. ANALYTICS VIEW: QUESTION-LEVEL PERFORMANCE
-- ============================================

CREATE OR REPLACE VIEW definition_question_analytics AS
SELECT
  q.id as question_id,
  q.test_id,
  q.question_order,
  q.text,
  q.points,
  q.difficulty,
  
  -- Attempt stats
  COUNT(DISTINCT r.attempt_id) as total_attempts,
  
  -- Score stats
  ROUND(AVG(r.similarity_score)::NUMERIC, 2) as avg_similarity,
  ROUND(AVG(r.marks_awarded)::NUMERIC, 2) as avg_marks,
  COUNT(CASE WHEN r.marks_awarded >= r.marks_possible * 0.8 THEN 1 END) as correct_count,
  
  -- Keyword matching
  ROUND(AVG(r.keywords_matched::NUMERIC / NULLIF(r.keywords_total, 0))::NUMERIC, 2) as avg_keyword_match_rate
FROM definition_questions q
LEFT JOIN definition_test_results r ON q.id = r.question_id
GROUP BY q.id, q.test_id, q.question_order, q.text, q.points, q.difficulty;

-- ============================================
-- 9. REALTIME UPDATES
-- ============================================

ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS definition_terminology_tests;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS definition_test_attempts;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS definition_test_results;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS definition_test_participants;

-- ============================================
-- 10. HELPER FUNCTIONS FOR AUTO-GRADING
-- ============================================

-- Function: Calculate string similarity using trigram method
CREATE OR REPLACE FUNCTION calculate_similarity(
  text1 TEXT,
  text2 TEXT
) RETURNS NUMERIC AS $$
BEGIN
  -- Returns 0-1 similarity score using pg_trgm similarity
  RETURN COALESCE(similarity(LOWER(text1), LOWER(text2)), 0)::NUMERIC;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function: Count matching keywords
CREATE OR REPLACE FUNCTION count_matching_keywords(
  student_answer TEXT,
  keywords TEXT[]
) RETURNS INTEGER AS $$
DECLARE
  matched_count INTEGER := 0;
  keyword TEXT;
BEGIN
  FOREACH keyword IN ARRAY keywords LOOP
    IF LOWER(student_answer) LIKE LOWER('%' || keyword || '%') THEN
      matched_count := matched_count + 1;
    END IF;
  END LOOP;
  RETURN matched_count;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function: Auto-evaluate definition answer
CREATE OR REPLACE FUNCTION auto_evaluate_definition_answer(
  student_answer TEXT,
  model_answer TEXT,
  keywords TEXT[],
  similarity_threshold NUMERIC DEFAULT 17.0,
  marks_per_question NUMERIC DEFAULT 0.5
) RETURNS NUMERIC AS $$
DECLARE
  sim_score NUMERIC;
  keyword_count INTEGER;
  awarded_marks NUMERIC := 0;
BEGIN
  -- Calculate similarity
  sim_score := calculate_similarity(student_answer, model_answer) * 100;
  
  -- Count matching keywords
  keyword_count := count_matching_keywords(student_answer, keywords);
  
  -- Award marks if similarity meets threshold
  IF sim_score >= similarity_threshold THEN
    -- Bonus for keyword matches: +10% per keyword (max 100%)
    awarded_marks := LEAST(
      marks_per_question,
      marks_per_question * (sim_score / 100.0) + (keyword_count * 0.1)
    );
  END IF;
  
  RETURN ROUND(awarded_marks::NUMERIC, 2);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- ============================================
-- NOTES & DATA STRUCTURES
-- ============================================
/*
TABLE STRUCTURE & INDEPENDENCE:

definition_terminology_tests (Independent)
  ├── creator_id → profiles.id
  ├── questions (JSONB array OR use definition_questions table)
  └─ definition_test_attempts (Responses)
      └── user_id → profiles.id
      ├─ definition_test_results (Per-question evaluation)
  └─ definition_test_participants (Enrollment tracking)

KEY FEATURES:
✓ Completely independent from quiz and coding systems
✓ JSONB questions array OR normalized definition_questions table (choose one)
✓ Auto-grading with similarity scoring
✓ Keyword matching for answer validation
✓ Detailed analytics views
✓ RLS policies for data isolation
✓ Performance indexes on common queries
✓ Realtime support enabled
✓ Helper functions for evaluation logic

JSONB QUESTION STRUCTURE (stored in definition_terminology_tests.questions):
{
  "id": "q1",
  "text": "What is photosynthesis?",
  "modelAnswer": "Process of converting light into chemical energy...",
  "keywords": ["light", "energy", "glucose", "oxygen"],
  "points": 0.5,
  "difficulty": "medium",
  "referenceImages": ["url1", "url2"],
  "referenceLinks": ["url3"]
}

JSONB SIMILARITY SCORES (stored in definition_test_attempts.similarity_scores):
{
  "q1": 85.5,
  "q2": 92.0,
  "q3": 45.0
}

RLS SECURITY MODEL:
- Students see only their own attempts
- Teachers see all attempts of their tests
- Questions visible based on test publication status
*/
