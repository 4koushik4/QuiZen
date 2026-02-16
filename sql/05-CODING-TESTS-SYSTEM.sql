-- ============================================
-- CODING TESTS SYSTEM
-- ============================================
-- Complete schema for coding tests

-- ============================================
-- 1. CODING TESTS TABLE
-- ============================================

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
  
  CONSTRAINT valid_time_range CHECK (start_time < end_time)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_coding_tests_creator_id ON coding_tests(creator_id);
CREATE INDEX IF NOT EXISTS idx_coding_tests_join_code ON coding_tests(join_code);
CREATE INDEX IF NOT EXISTS idx_coding_tests_status ON coding_tests(status);
CREATE INDEX IF NOT EXISTS idx_coding_tests_created_at ON coding_tests(created_at DESC);

-- RLS
ALTER TABLE coding_tests ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS coding_tests_creator_select ON coding_tests
  FOR SELECT USING (auth.uid() = creator_id);

CREATE POLICY IF NOT EXISTS coding_tests_creator_insert ON coding_tests
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

CREATE POLICY IF NOT EXISTS coding_tests_creator_update ON coding_tests
  FOR UPDATE USING (auth.uid() = creator_id);

CREATE POLICY IF NOT EXISTS coding_tests_creator_delete ON coding_tests
  FOR DELETE USING (auth.uid() = creator_id);

CREATE POLICY IF NOT EXISTS coding_tests_public_live ON coding_tests
  FOR SELECT USING (status = 'live');

-- ============================================
-- 2. CODING PROBLEMS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS coding_problems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES coding_tests(id) ON DELETE CASCADE,
  
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  problem_statement TEXT NOT NULL,
  
  input_format TEXT DEFAULT '',
  output_format TEXT DEFAULT '',
  sample_input TEXT DEFAULT '',
  sample_output TEXT DEFAULT '',
  constraints TEXT DEFAULT '',
  
  marks INTEGER NOT NULL DEFAULT 10 CHECK (marks > 0),
  difficulty TEXT DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  
  problem_order INTEGER NOT NULL DEFAULT 0,
  
  supported_languages JSONB DEFAULT '["python", "javascript", "cpp", "java"]'::jsonb,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  CONSTRAINT unique_problem_order UNIQUE (test_id, problem_order)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_coding_problems_test_id ON coding_problems(test_id);
CREATE INDEX IF NOT EXISTS idx_coding_problems_difficulty ON coding_problems(difficulty);
CREATE INDEX IF NOT EXISTS idx_coding_problems_order ON coding_problems(test_id, problem_order);

-- RLS
ALTER TABLE coding_problems ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS coding_problems_test_access ON coding_problems
  FOR SELECT USING (
    test_id IN (
      SELECT id FROM coding_tests 
      WHERE auth.uid() = creator_id OR status = 'live'
    )
  );

CREATE POLICY IF NOT EXISTS coding_problems_creator_modify ON coding_problems
  FOR INSERT WITH CHECK (
    test_id IN (
      SELECT id FROM coding_tests WHERE auth.uid() = creator_id
    )
  );

CREATE POLICY IF NOT EXISTS coding_problems_creator_update ON coding_problems
  FOR UPDATE USING (
    test_id IN (
      SELECT id FROM coding_tests WHERE auth.uid() = creator_id
    )
  );

-- ============================================
-- 3. PUBLIC TEST CASES TABLE
-- ============================================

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

-- Indexes
CREATE INDEX IF NOT EXISTS idx_public_test_cases_problem_id ON public_test_cases(problem_id);
CREATE INDEX IF NOT EXISTS idx_public_test_cases_order ON public_test_cases(problem_id, test_case_order);

-- RLS
ALTER TABLE public_test_cases ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS public_test_cases_access ON public_test_cases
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

-- RLS
ALTER TABLE hidden_test_cases ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS hidden_test_cases_creator_only ON hidden_test_cases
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

CREATE TABLE IF NOT EXISTS test_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES coding_tests(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  join_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  start_time TIMESTAMP WITH TIME ZONE,
  end_time TIMESTAMP WITH TIME ZONE,
  status TEXT DEFAULT 'joined' CHECK (status IN ('joined', 'started', 'completed', 'abandoned')),
  
  ip_address INET,
  browser_info JSONB,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE (test_id, user_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_test_participants_test_id ON test_participants(test_id);
CREATE INDEX IF NOT EXISTS idx_test_participants_user_id ON test_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_test_participants_status ON test_participants(status);
CREATE INDEX IF NOT EXISTS idx_test_participants_test_user ON test_participants(test_id, user_id);

-- RLS
ALTER TABLE test_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS test_participants_own ON test_participants
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS test_participants_creator ON test_participants
  FOR SELECT USING (
    test_id IN (
      SELECT id FROM coding_tests WHERE creator_id = auth.uid()
    )
  );

CREATE POLICY IF NOT EXISTS test_participants_insert ON test_participants
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ============================================
-- 6. CODE SUBMISSIONS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS code_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  problem_id UUID NOT NULL REFERENCES coding_problems(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES test_participants(id) ON DELETE CASCADE,
  
  code TEXT NOT NULL,
  language TEXT NOT NULL,
  
  status TEXT DEFAULT 'submitted' CHECK (status IN ('submitted', 'compiling', 'running', 'completed', 'error')),
  
  total_tests_run INTEGER DEFAULT 0,
  tests_passed INTEGER DEFAULT 0,
  execution_time_ms INTEGER,
  memory_used_mb NUMERIC,
  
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

CREATE POLICY IF NOT EXISTS code_submissions_participant ON code_submissions
  FOR SELECT USING (
    participant_id IN (
      SELECT id FROM test_participants WHERE user_id = auth.uid()
    )
  );

CREATE POLICY IF NOT EXISTS code_submissions_creator ON code_submissions
  FOR SELECT USING (
    participant_id IN (
      SELECT tp.id FROM test_participants tp
      JOIN coding_tests ct ON tp.test_id = ct.id
      WHERE ct.creator_id = auth.uid()
    )
  );

CREATE POLICY IF NOT EXISTS code_submissions_insert ON code_submissions
  FOR INSERT WITH CHECK (
    participant_id IN (
      SELECT id FROM test_participants WHERE user_id = auth.uid()
    )
  );

-- ============================================
-- 7. TEST CASE RESULTS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS test_case_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES code_submissions(id) ON DELETE CASCADE,
  test_case_id UUID,
  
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

CREATE POLICY IF NOT EXISTS test_case_results_access ON test_case_results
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

CREATE POLICY IF NOT EXISTS execution_logs_access ON execution_logs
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

CREATE POLICY IF NOT EXISTS session_audit_creator ON session_audit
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

ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS coding_tests;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS test_participants;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS code_submissions;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS test_case_results;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS session_audit;
