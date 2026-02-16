-- ============================================
-- DEFINITION/TERMINOLOGY TEST SYSTEM (CORRECTED)
-- ============================================
-- Complete independent system with correct column names

-- ============================================
-- 1. DEFINITION TERMINOLOGY TESTS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS definition_terminology_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  
  -- Questions stored as JSONB array (CORRECT COLUMN NAME)
  definition_questions JSONB DEFAULT '[]'::jsonb,
  
  -- Test configuration
  time_limit INTEGER NOT NULL DEFAULT 3600 CHECK (time_limit > 0),
  total_points NUMERIC NOT NULL DEFAULT 5.0 CHECK (total_points > 0),
  similarity_threshold NUMERIC DEFAULT 17.0 CHECK (similarity_threshold >= 0 AND similarity_threshold <= 100),
  
  -- Publication and activation
  is_published BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  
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
CREATE POLICY IF NOT EXISTS definition_tests_select_published_or_own ON definition_terminology_tests
  FOR SELECT USING (is_published = true OR auth.uid() = creator_id);

CREATE POLICY IF NOT EXISTS definition_tests_insert_own ON definition_terminology_tests
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

CREATE POLICY IF NOT EXISTS definition_tests_update_own ON definition_terminology_tests
  FOR UPDATE USING (auth.uid() = creator_id);

CREATE POLICY IF NOT EXISTS definition_tests_delete_own ON definition_terminology_tests
  FOR DELETE USING (auth.uid() = creator_id);

-- ============================================
-- 2. DEFINITION TEST ATTEMPTS TABLE
-- ============================================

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
  time_taken INTEGER DEFAULT 0,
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

CREATE POLICY IF NOT EXISTS definition_attempts_select_own ON definition_test_attempts
  FOR SELECT USING (
    auth.uid() = user_id
    OR
    test_id IN (
      SELECT id FROM definition_terminology_tests WHERE creator_id = auth.uid()
    )
  );

CREATE POLICY IF NOT EXISTS definition_attempts_insert_own ON definition_test_attempts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS definition_attempts_update_own ON definition_test_attempts
  FOR UPDATE USING (auth.uid() = user_id OR test_id IN (
    SELECT id FROM definition_terminology_tests WHERE creator_id = auth.uid()
  ));

-- ============================================
-- 3. DEFINITION TEST RESULTS TABLE (Optional)
-- ============================================

CREATE TABLE IF NOT EXISTS definition_test_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES definition_test_attempts(id) ON DELETE CASCADE,
  question_id TEXT,
  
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
CREATE INDEX IF NOT EXISTS idx_definition_results_similarity ON definition_test_results(similarity_score);
CREATE INDEX IF NOT EXISTS idx_definition_results_status ON definition_test_results(status);

-- RLS
ALTER TABLE definition_test_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS definition_results_access ON definition_test_results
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
-- 4. DEFINITION TEST PARTICIPANTS TABLE
-- ============================================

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

CREATE POLICY IF NOT EXISTS definition_participants_view_own ON definition_test_participants
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS definition_participants_view_creator ON definition_test_participants
  FOR SELECT USING (
    test_id IN (
      SELECT id FROM definition_terminology_tests WHERE creator_id = auth.uid()
    )
  );

-- ============================================
-- 5. ANALYTICS VIEWS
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
  ROUND(MAX(a.time_taken)::NUMERIC, 0) as max_time_seconds,
  
  COUNT(CASE WHEN a.status = 'submitted' THEN 1 END) as submitted_count,
  COUNT(CASE WHEN a.status = 'in_progress' THEN 1 END) as in_progress_count,
  
  t.created_at,
  t.updated_at
FROM definition_terminology_tests t
LEFT JOIN definition_test_attempts a ON t.id = a.test_id
GROUP BY t.id, t.title, t.description, t.creator_id, t.is_published, t.is_active, t.created_at, t.updated_at;

CREATE OR REPLACE VIEW definition_student_performance AS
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
  
  t.created_at as test_created_at,
  t.is_published
FROM definition_test_attempts a
JOIN definition_terminology_tests t ON a.test_id = t.id
ORDER BY a.completed_at DESC;

-- ============================================
-- 6. REALTIME UPDATES
-- ============================================

ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS definition_terminology_tests;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS definition_test_attempts;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS definition_test_results;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS definition_test_participants;

-- ============================================
-- NOTES
-- ============================================
/*
CORRECT COLUMN STRUCTURE:
- definition_terminology_tests.definition_questions ← JSONB array of questions (THIS IS CORRECT)
- definition_test_attempts ← Student submissions

JSONB QUESTION STRUCTURE:
{
  "id": "q1",
  "type": "definition_terminology",
  "text": "What is photosynthesis?",
  "modelAnswer": "Process of converting light into chemical energy...",
  "keywords": ["light", "energy", "glucose"],
  "points": 0.5,
  "difficulty": "medium"
}

DATA STRUCTURE - Similarity Scores:
{
  "q1": 85.5,
  "q2": 92.0
}
*/
