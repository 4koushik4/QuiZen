-- ============================================
-- TASK 2: COMPLETE CODING TEST SYSTEM SCHEMA
-- ============================================
-- FRESH REWRITE: All tables for coding test system
-- Complete with relationships, constraints, indexes, and RLS

-- ============================================
-- 1. CODING TESTS TABLE (Main Test Container)
-- ============================================
-- Stores individual coding tests created by teachers

CREATE TABLE IF NOT EXISTS coding_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  total_marks INTEGER NOT NULL DEFAULT 0,
  start_time TIMESTAMP WITH TIME ZONE NOT NULL,
  end_time TIMESTAMP WITH TIME ZONE NOT NULL,
  attempt_limit INTEGER DEFAULT 1 CHECK (attempt_limit > 0),
  join_code TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'live', 'closed')),
  
  -- Security settings
  copy_paste_restricted BOOLEAN DEFAULT false,
  tab_switch_detection BOOLEAN DEFAULT true,
  lock_after_start BOOLEAN DEFAULT true,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  -- Constraints
  CONSTRAINT valid_time_range CHECK (start_time < end_time)
);

-- Indexes for coding_tests
CREATE INDEX IF NOT EXISTS idx_coding_tests_creator_id ON coding_tests(creator_id);
CREATE INDEX IF NOT EXISTS idx_coding_tests_join_code ON coding_tests(join_code);
CREATE INDEX IF NOT EXISTS idx_coding_tests_status ON coding_tests(status);
CREATE INDEX IF NOT EXISTS idx_coding_tests_created_at ON coding_tests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_coding_tests_creator_status ON coding_tests(creator_id, status);

-- RLS: Enable Row Level Security
ALTER TABLE coding_tests ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Teachers can view/manage their own tests
CREATE POLICY "coding_tests_creator_select" ON coding_tests
  FOR SELECT USING (auth.uid() = creator_id);

CREATE POLICY "coding_tests_creator_insert" ON coding_tests
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "coding_tests_creator_update" ON coding_tests
  FOR UPDATE USING (auth.uid() = creator_id);

CREATE POLICY "coding_tests_creator_delete" ON coding_tests
  FOR DELETE USING (auth.uid() = creator_id);

-- RLS Policy: Public view of live tests by join code (unauthenticated access)
CREATE POLICY "coding_tests_public_live" ON coding_tests
  FOR SELECT USING (status = 'live');

-- ============================================
-- 2. CODING PROBLEMS TABLE
-- ============================================
-- Problems within a coding test

CREATE TABLE IF NOT EXISTS coding_problems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES coding_tests(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  problem_statement TEXT NOT NULL,
  
  -- Constraints and examples
  input_format TEXT DEFAULT '',
  output_format TEXT DEFAULT '',
  sample_input TEXT DEFAULT '',
  sample_output TEXT DEFAULT '',
  constraints TEXT DEFAULT '',
  
  -- Scoring
  marks INTEGER NOT NULL DEFAULT 10 CHECK (marks > 0),
  difficulty TEXT DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  
  -- Ordering
  problem_order INTEGER NOT NULL DEFAULT 0,
  
  -- Languages supported (JSON array)
  supported_languages JSONB DEFAULT '["python", "javascript", "cpp", "java"]'::jsonb,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  -- Constraints
  CONSTRAINT unique_problem_order UNIQUE (test_id, problem_order)
);

-- Indexes for coding_problems
CREATE INDEX IF NOT EXISTS idx_coding_problems_test_id ON coding_problems(test_id);
CREATE INDEX IF NOT EXISTS idx_coding_problems_difficulty ON coding_problems(difficulty);
CREATE INDEX IF NOT EXISTS idx_coding_problems_order ON coding_problems(test_id, problem_order);

-- RLS: Enable Row Level Security
ALTER TABLE coding_problems ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Access through parent test
CREATE POLICY "coding_problems_test_access" ON coding_problems
  FOR SELECT USING (
    test_id IN (
      SELECT id FROM coding_tests 
      WHERE auth.uid() = creator_id OR status = 'live'
    )
  );

CREATE POLICY "coding_problems_creator_modify" ON coding_problems
  FOR INSERT WITH CHECK (
    test_id IN (
      SELECT id FROM coding_tests WHERE auth.uid() = creator_id
    )
  );

CREATE POLICY "coding_problems_creator_update" ON coding_problems
  FOR UPDATE USING (
    test_id IN (
      SELECT id FROM coding_tests WHERE auth.uid() = creator_id
    )
  );

-- ============================================
-- 3. PUBLIC TEST CASES TABLE
-- ============================================
-- Public test cases visible to students

CREATE TABLE IF NOT EXISTS public_test_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  problem_id UUID NOT NULL REFERENCES coding_problems(id) ON DELETE CASCADE,
  input TEXT NOT NULL,
  expected_output TEXT NOT NULL,
  explanation TEXT DEFAULT '',
  test_case_order INTEGER NOT NULL DEFAULT 0,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  CONSTRAINT unique_public_test_order UNIQUE (problem_id, test_case_order)
);

-- Indexes for public_test_cases
CREATE INDEX IF NOT EXISTS idx_public_test_cases_problem_id ON public_test_cases(problem_id);
CREATE INDEX IF NOT EXISTS idx_public_test_cases_order ON public_test_cases(problem_id, test_case_order);

-- RLS
ALTER TABLE public_test_cases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public_test_cases_access" ON public_test_cases
  FOR SELECT USING (
    problem_id IN (
      SELECT id FROM coding_problems 
      JOIN coding_tests ON coding_problems.test_id = coding_tests.id
      WHERE coding_tests.creator_id = auth.uid() OR coding_tests.status = 'live'
    )
  );

-- ============================================
-- 4. HIDDEN TEST CASES TABLE
-- ============================================
-- Hidden test cases for validation (only creators/backend see results)

CREATE TABLE IF NOT EXISTS hidden_test_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  problem_id UUID NOT NULL REFERENCES coding_problems(id) ON DELETE CASCADE,
  input TEXT NOT NULL,
  expected_output TEXT NOT NULL,
  test_case_order INTEGER NOT NULL DEFAULT 0,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  CONSTRAINT unique_hidden_test_order UNIQUE (problem_id, test_case_order)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_hidden_test_cases_problem_id ON hidden_test_cases(problem_id);

-- RLS: Only creators can see hidden test cases
ALTER TABLE hidden_test_cases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "hidden_test_cases_creator_only" ON hidden_test_cases
  FOR SELECT USING (
    problem_id IN (
      SELECT id FROM coding_problems 
      JOIN coding_tests ON coding_problems.test_id = coding_tests.id
      WHERE coding_tests.creator_id = auth.uid()
    )
  );

-- ============================================
-- 5. TEST PARTICIPANTS TABLE
-- ============================================
-- Students/participants joining the test

CREATE TABLE IF NOT EXISTS test_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES coding_tests(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  join_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  start_time TIMESTAMP WITH TIME ZONE,
  end_time TIMESTAMP WITH TIME ZONE,
  status TEXT DEFAULT 'joined' CHECK (status IN ('joined', 'started', 'completed', 'abandoned')),
  
  -- Proctoring info
  ip_address INET,
  browser_info JSONB,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  -- Constraints
  UNIQUE (test_id, user_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_test_participants_test_id ON test_participants(test_id);
CREATE INDEX IF NOT EXISTS idx_test_participants_user_id ON test_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_test_participants_status ON test_participants(status);
CREATE INDEX IF NOT EXISTS idx_test_participants_test_user ON test_participants(test_id, user_id);

-- RLS
ALTER TABLE test_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "test_participants_own" ON test_participants
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "test_participants_creator" ON test_participants
  FOR SELECT USING (
    test_id IN (
      SELECT id FROM coding_tests WHERE creator_id = auth.uid()
    )
  );

CREATE POLICY "test_participants_insert" ON test_participants
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ============================================
-- 6. CODE SUBMISSIONS TABLE
-- ============================================
-- Individual code submissions from participants

CREATE TABLE IF NOT EXISTS code_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  problem_id UUID NOT NULL REFERENCES coding_problems(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES test_participants(id) ON DELETE CASCADE,
  
  code TEXT NOT NULL,
  language TEXT NOT NULL,
  
  -- Execution status
  status TEXT DEFAULT 'submitted' CHECK (status IN ('submitted', 'compiling', 'running', 'completed', 'error')),
  
  -- Results
  total_tests_run INTEGER DEFAULT 0,
  tests_passed INTEGER DEFAULT 0,
  execution_time_ms INTEGER,
  memory_used_mb NUMERIC,
  
  -- Error info
  compilation_error TEXT,
  runtime_error TEXT,
  
  submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_code_submissions_problem_id ON code_submissions(problem_id);
CREATE INDEX IF NOT EXISTS idx_code_submissions_participant_id ON code_submissions(participant_id);
CREATE INDEX IF NOT EXISTS idx_code_submissions_status ON code_submissions(status);
CREATE INDEX IF NOT EXISTS idx_code_submissions_submitted_at ON code_submissions(submitted_at DESC);

-- RLS
ALTER TABLE code_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "code_submissions_participant" ON code_submissions
  FOR SELECT USING (
    participant_id IN (
      SELECT id FROM test_participants WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "code_submissions_creator" ON code_submissions
  FOR SELECT USING (
    participant_id IN (
      SELECT tp.id FROM test_participants tp
      JOIN coding_tests ct ON tp.test_id = ct.id
      WHERE ct.creator_id = auth.uid()
    )
  );

CREATE POLICY "code_submissions_insert" ON code_submissions
  FOR INSERT WITH CHECK (
    participant_id IN (
      SELECT id FROM test_participants WHERE user_id = auth.uid()
    )
  );

-- ============================================
-- 7. TEST CASE RESULTS TABLE
-- ============================================
-- Results for each test case execution

CREATE TABLE IF NOT EXISTS test_case_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES code_submissions(id) ON DELETE CASCADE,
  test_case_id UUID,  -- Can reference public or hidden test case
  
  test_case_type TEXT NOT NULL CHECK (test_case_type IN ('public', 'hidden')),
  test_case_order INTEGER,
  
  input TEXT NOT NULL,
  expected_output TEXT NOT NULL,
  actual_output TEXT,
  
  status TEXT NOT NULL CHECK (status IN ('passed', 'failed', 'timeout', 'runtime_error', 'compilation_error')),
  execution_time_ms INTEGER,
  
  error_message TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_test_case_results_submission_id ON test_case_results(submission_id);
CREATE INDEX IF NOT EXISTS idx_test_case_results_status ON test_case_results(status);
CREATE INDEX IF NOT EXISTS idx_test_case_results_test_case_type ON test_case_results(test_case_type);

-- RLS
ALTER TABLE test_case_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "test_case_results_access" ON test_case_results
  FOR SELECT USING (
    submission_id IN (
      SELECT cs.id FROM code_submissions cs
      WHERE cs.participant_id IN (
        SELECT id FROM test_participants WHERE user_id = auth.uid()
      )
    )
    OR
    submission_id IN (
      SELECT cs.id FROM code_submissions cs
      JOIN test_participants tp ON cs.participant_id = tp.id
      JOIN coding_tests ct ON tp.test_id = ct.id
      WHERE ct.creator_id = auth.uid()
    )
  );

-- ============================================
-- 8. EXECUTION LOGS TABLE
-- ============================================
-- Detailed execution logs for debugging

CREATE TABLE IF NOT EXISTS execution_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES code_submissions(id) ON DELETE CASCADE,
  
  log_type TEXT NOT NULL CHECK (log_type IN ('compilation', 'execution', 'error', 'info')),
  message TEXT NOT NULL,
  
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_execution_logs_submission_id ON execution_logs(submission_id);
CREATE INDEX IF NOT EXISTS idx_execution_logs_log_type ON execution_logs(log_type);
CREATE INDEX IF NOT EXISTS idx_execution_logs_timestamp ON execution_logs(timestamp DESC);

-- RLS
ALTER TABLE execution_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "execution_logs_access" ON execution_logs
  FOR SELECT USING (
    submission_id IN (
      SELECT cs.id FROM code_submissions cs
      WHERE cs.participant_id IN (
        SELECT id FROM test_participants WHERE user_id = auth.uid()
      )
    )
    OR
    submission_id IN (
      SELECT cs.id FROM code_submissions cs
      JOIN test_participants tp ON cs.participant_id = tp.id
      JOIN coding_tests ct ON tp.test_id = ct.id
      WHERE ct.creator_id = auth.uid()
    )
  );

-- ============================================
-- 9. SESSION AUDIT TABLE
-- ============================================
-- Track suspicious activity

CREATE TABLE IF NOT EXISTS session_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES test_participants(id) ON DELETE CASCADE,
  
  event_type TEXT NOT NULL CHECK (event_type IN ('tab_switch', 'copy_paste', 'fullscreen_exit', 'idle_detected', 'multiple_monitors')),
  severity TEXT DEFAULT 'low' CHECK (severity IN ('low', 'medium', 'high')),
  
  description TEXT,
  event_data JSONB,
  
  event_timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_session_audit_participant_id ON session_audit(participant_id);
CREATE INDEX IF NOT EXISTS idx_session_audit_event_type ON session_audit(event_type);
CREATE INDEX IF NOT EXISTS idx_session_audit_severity ON session_audit(severity);
CREATE INDEX IF NOT EXISTS idx_session_audit_timestamp ON session_audit(event_timestamp DESC);

-- RLS
ALTER TABLE session_audit ENABLE ROW LEVEL SECURITY;

CREATE POLICY "session_audit_creator" ON session_audit
  FOR SELECT USING (
    participant_id IN (
      SELECT tp.id FROM test_participants tp
      JOIN coding_tests ct ON tp.test_id = ct.id
      WHERE ct.creator_id = auth.uid()
    )
  );

-- ============================================
-- 10. REALTIME UPDATES
-- ============================================
-- Enable realtime for live test monitoring

ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS coding_tests;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS test_participants;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS code_submissions;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS test_case_results;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS session_audit;

-- ============================================
-- 11. HELPER FUNCTION: Update submission status
-- ============================================

CREATE OR REPLACE FUNCTION update_submission_status()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE code_submissions
  SET status = 'completed',
      updated_at = CURRENT_TIMESTAMP
  WHERE id = NEW.submission_id
    AND status IN ('submitted', 'running');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_submission_complete
AFTER INSERT ON test_case_results
FOR EACH ROW
EXECUTE FUNCTION update_submission_status();

-- ============================================
-- NOTES & RELATIONSHIP MAP
-- ============================================
/*
TABLE RELATIONSHIPS:

coding_tests (Main container)
  └── creator_id → profiles.id
  └─ coding_problems (Problems in test)
      └── test_id → coding_tests.id
      ├─ public_test_cases
      ├─ hidden_test_cases
  └─ test_participants (Students taking test)
      └── test_id → coding_tests.id
      └── user_id → profiles.id
      └─ code_submissions (Student code)
          └── problem_id → coding_problems.id
          └── participant_id → test_participants.id
          ├─ test_case_results (Test outcomes)
          ├─ execution_logs (Detailed logs)
      └─ session_audit (Proctoring events)

KEY FEATURES:
✓ Complete isolation: coding tests independent from quiz system
✓ Hierarchical access: RLS policies follow test ownership
✓ Proctoring ready: session_audit table for monitoring
✓ Flexible grading: test_case_results separate for custom logic
✓ Realtime support: publication configured
✓ Performance: Strategic indexes on common query patterns
✓ Data integrity: Foreign keys with cascade deletes
*/
