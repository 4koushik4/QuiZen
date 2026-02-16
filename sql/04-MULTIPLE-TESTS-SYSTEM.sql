-- ============================================
-- MULTIPLE TESTS SYSTEM
-- ============================================
-- Table name should be "multiple_tests" not "assessments"

-- ============================================
-- 1. MULTIPLE TESTS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS multiple_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  
  -- Configuration
  total_marks INTEGER NOT NULL DEFAULT 0,
  pass_percentage NUMERIC DEFAULT 40.0,
  
  -- Status
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'live', 'closed')),
  is_global BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  is_published BOOLEAN DEFAULT false,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_multiple_tests_creator_id ON multiple_tests(creator_id);
CREATE INDEX IF NOT EXISTS idx_multiple_tests_status ON multiple_tests(status);
CREATE INDEX IF NOT EXISTS idx_multiple_tests_is_published ON multiple_tests(is_published);
CREATE INDEX IF NOT EXISTS idx_multiple_tests_created_at ON multiple_tests(created_at DESC);

-- RLS
ALTER TABLE multiple_tests ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS multiple_tests_select_own_or_published ON multiple_tests
  FOR SELECT USING (auth.uid() = creator_id OR is_published = true);

CREATE POLICY IF NOT EXISTS multiple_tests_insert_own ON multiple_tests
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

CREATE POLICY IF NOT EXISTS multiple_tests_update_own ON multiple_tests
  FOR UPDATE USING (auth.uid() = creator_id);

CREATE POLICY IF NOT EXISTS multiple_tests_delete_own ON multiple_tests
  FOR DELETE USING (auth.uid() = creator_id);

-- ============================================
-- 2. MULTIPLE TEST PARTICIPANTS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS multiple_test_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES multiple_tests(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  status TEXT DEFAULT 'joined' CHECK (status IN ('joined', 'started', 'completed', 'dropped')),
  
  UNIQUE (test_id, user_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_multiple_test_participants_test_id ON multiple_test_participants(test_id);
CREATE INDEX IF NOT EXISTS idx_multiple_test_participants_user_id ON multiple_test_participants(user_id);

-- RLS
ALTER TABLE multiple_test_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS multiple_test_participants_view_own ON multiple_test_participants
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS multiple_test_participants_view_creator ON multiple_test_participants
  FOR SELECT USING (
    test_id IN (
      SELECT id FROM multiple_tests WHERE creator_id = auth.uid()
    )
  );

-- ============================================
-- 3. MULTIPLE TEST ATTEMPTS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS multiple_test_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES multiple_tests(id) ON DELETE CASCADE,
  
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  
  -- Scores
  score NUMERIC NOT NULL DEFAULT 0,
  total_marks NUMERIC NOT NULL DEFAULT 0,
  percentage NUMERIC,
  
  status TEXT DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'evaluated')),
  
  -- Timing
  start_time TIMESTAMP WITH TIME ZONE,
  end_time TIMESTAMP WITH TIME ZONE,
  time_taken INTEGER,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  submitted_at TIMESTAMP WITH TIME ZONE,
  evaluated_at TIMESTAMP WITH TIME ZONE
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_multiple_test_attempts_test_id ON multiple_test_attempts(test_id);
CREATE INDEX IF NOT EXISTS idx_multiple_test_attempts_user_id ON multiple_test_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_multiple_test_attempts_status ON multiple_test_attempts(status);
CREATE INDEX IF NOT EXISTS idx_multiple_test_attempts_created_at ON multiple_test_attempts(created_at DESC);

-- RLS
ALTER TABLE multiple_test_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS multiple_test_attempts_select_own ON multiple_test_attempts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS multiple_test_attempts_select_creator ON multiple_test_attempts
  FOR SELECT USING (
    test_id IN (
      SELECT id FROM multiple_tests WHERE creator_id = auth.uid()
    )
  );

CREATE POLICY IF NOT EXISTS multiple_test_attempts_insert_own ON multiple_test_attempts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ============================================
-- 4. ANALYTICS VIEW
-- ============================================

CREATE OR REPLACE VIEW multiple_test_analytics AS
SELECT
  t.id as test_id,
  t.title,
  t.creator_id,
  t.is_published,
  
  COUNT(DISTINCT a.id) as total_attempts,
  COUNT(DISTINCT a.user_id) as unique_students,
  
  ROUND(AVG(a.score)::NUMERIC, 2) as avg_score,
  ROUND(MAX(a.score)::NUMERIC, 2) as max_score,
  ROUND(MIN(a.score)::NUMERIC, 2) as min_score,
  
  ROUND(AVG(a.percentage)::NUMERIC, 2) as avg_percentage,
  
  COUNT(CASE WHEN a.status = 'submitted' THEN 1 END) as submitted_count,
  COUNT(CASE WHEN a.status = 'in_progress' THEN 1 END) as in_progress_count,
  
  t.created_at,
  t.updated_at
FROM multiple_tests t
LEFT JOIN multiple_test_attempts a ON t.id = a.test_id
GROUP BY t.id, t.title, t.creator_id, t.is_published, t.created_at, t.updated_at;

-- ============================================
-- 5. REALTIME UPDATES
-- ============================================

ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS multiple_tests;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS multiple_test_participants;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS multiple_test_attempts;

-- ============================================
-- NOTES
-- ============================================
/*
TABLE NAME: multiple_tests (not assessments)

This table is used by the frontend for:
- Creating multiple exam combinations
- Managing test status (draft, live, closed)
- Tracking global and active status
- Publishing/unpublishing tests

Fields expected by frontend:
- id, creator_id
- title, description
- total_marks, pass_percentage
- status, is_global, is_active, is_published
- created_at, updated_at
*/
