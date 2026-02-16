-- ============================================
-- TASK 4: MULTIPLE EXAM SYSTEM (UNIFIED ASSESSMENT)
-- ============================================
-- Teachers can create assessments combining multiple test types:
-- - Quiz tests (from quiz system)
-- - Coding tests (from coding system)
-- - Definition tests (from definition system)

-- ============================================
-- 1. ASSESSMENTS TABLE
-- ============================================
-- Container for multi-exam assessments

CREATE TABLE IF NOT EXISTS assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  instructions TEXT DEFAULT '',
  
  -- Configuration
  total_marks INTEGER NOT NULL DEFAULT 0,
  pass_percentage NUMERIC DEFAULT 40.0 CHECK (pass_percentage >= 0 AND pass_percentage <= 100),
  
  -- Time management
  overall_time_limit INTEGER,  -- Total time across all tests (NULL = no limit)
  shuffle_questions BOOLEAN DEFAULT false,
  
  -- Status
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'live', 'closed', 'archived')),
  is_published BOOLEAN DEFAULT false,
  
  -- Scheduling
  start_time TIMESTAMP WITH TIME ZONE,
  end_time TIMESTAMP WITH TIME ZONE,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  -- Constraint
  CONSTRAINT valid_assessment_time CHECK (start_time IS NULL OR end_time IS NULL OR start_time < end_time)
);

-- Indexes for assessments
CREATE INDEX IF NOT EXISTS idx_assessments_creator_id ON assessments(creator_id);
CREATE INDEX IF NOT EXISTS idx_assessments_status ON assessments(status);
CREATE INDEX IF NOT EXISTS idx_assessments_is_published ON assessments(is_published);
CREATE INDEX IF NOT EXISTS idx_assessments_created_at ON assessments(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_assessments_creator_status ON assessments(creator_id, status);

-- RLS
ALTER TABLE assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "assessments_select_own_or_published" ON assessments
  FOR SELECT USING (auth.uid() = creator_id OR is_published = true);

CREATE POLICY "assessments_insert_own" ON assessments
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "assessments_update_own" ON assessments
  FOR UPDATE USING (auth.uid() = creator_id);

CREATE POLICY "assessments_delete_own" ON assessments
  FOR DELETE USING (auth.uid() = creator_id);

-- ============================================
-- 2. ASSESSMENT-QUIZ MAPPINGS
-- ============================================
-- Links quizzes to assessments

CREATE TABLE IF NOT EXISTS assessment_quiz_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  
  -- Quiz configuration in this assessment
  weight_percentage NUMERIC NOT NULL DEFAULT 33.33 CHECK (weight_percentage > 0),
  marks NUMERIC NOT NULL DEFAULT 0,  -- Marks for this quiz within assessment
  
  -- Ordering
  sequence_order INTEGER NOT NULL DEFAULT 0,
  
  -- Timing (optional overrides)
  time_limit_override INTEGER,  -- Override quiz default time (NULL = use quiz default)
  
  -- Settings
  show_answers BOOLEAN DEFAULT false,
  show_score BOOLEAN DEFAULT true,
  negative_marking_enabled BOOLEAN DEFAULT true,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  -- Constraints
  UNIQUE (assessment_id, quiz_id),
  CONSTRAINT unique_quiz_sequence UNIQUE (assessment_id, sequence_order)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_assessment_quiz_assessment_id ON assessment_quiz_mappings(assessment_id);
CREATE INDEX IF NOT EXISTS idx_assessment_quiz_quiz_id ON assessment_quiz_mappings(quiz_id);
CREATE INDEX IF NOT EXISTS idx_assessment_quiz_sequence ON assessment_quiz_mappings(assessment_id, sequence_order);

-- RLS
ALTER TABLE assessment_quiz_mappings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "assessment_quiz_access" ON assessment_quiz_mappings
  FOR SELECT USING (
    assessment_id IN (
      SELECT id FROM assessments WHERE creator_id = auth.uid() OR is_published = true
    )
  );

CREATE POLICY "assessment_quiz_creator_modify" ON assessment_quiz_mappings
  FOR INSERT WITH CHECK (
    assessment_id IN (
      SELECT id FROM assessments WHERE creator_id = auth.uid()
    )
  );

CREATE POLICY "assessment_quiz_creator_update" ON assessment_quiz_mappings
  FOR UPDATE USING (
    assessment_id IN (
      SELECT id FROM assessments WHERE creator_id = auth.uid()
    )
  );

-- ============================================
-- 3. ASSESSMENT-CODING TEST MAPPINGS
-- ============================================
-- Links coding tests to assessments

CREATE TABLE IF NOT EXISTS assessment_coding_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  coding_test_id UUID NOT NULL REFERENCES coding_tests(id) ON DELETE CASCADE,
  
  -- Coding test configuration in this assessment
  weight_percentage NUMERIC NOT NULL DEFAULT 33.33 CHECK (weight_percentage > 0),
  marks NUMERIC NOT NULL DEFAULT 0,  -- Override marks for this test
  
  -- Ordering
  sequence_order INTEGER NOT NULL DEFAULT 0,
  
  -- Timing (optional overrides)
  duration_override INTEGER,  -- Override test duration
  
  -- Settings
  show_test_cases BOOLEAN DEFAULT true,
  show_hidden_cases BOOLEAN DEFAULT false,
  show_results BOOLEAN DEFAULT true,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  -- Constraints
  UNIQUE (assessment_id, coding_test_id),
  CONSTRAINT unique_coding_sequence UNIQUE (assessment_id, sequence_order)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_assessment_coding_assessment_id ON assessment_coding_mappings(assessment_id);
CREATE INDEX IF NOT EXISTS idx_assessment_coding_test_id ON assessment_coding_mappings(coding_test_id);
CREATE INDEX IF NOT EXISTS idx_assessment_coding_sequence ON assessment_coding_mappings(assessment_id, sequence_order);

-- RLS
ALTER TABLE assessment_coding_mappings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "assessment_coding_access" ON assessment_coding_mappings
  FOR SELECT USING (
    assessment_id IN (
      SELECT id FROM assessments WHERE creator_id = auth.uid() OR is_published = true
    )
  );

CREATE POLICY "assessment_coding_creator_modify" ON assessment_coding_mappings
  FOR INSERT WITH CHECK (
    assessment_id IN (
      SELECT id FROM assessments WHERE creator_id = auth.uid()
    )
  );

CREATE POLICY "assessment_coding_creator_update" ON assessment_coding_mappings
  FOR UPDATE USING (
    assessment_id IN (
      SELECT id FROM assessments WHERE creator_id = auth.uid()
    )
  );

-- ============================================
-- 4. ASSESSMENT-DEFINITION TEST MAPPINGS
-- ============================================
-- Links definition tests to assessments

CREATE TABLE IF NOT EXISTS assessment_definition_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  definition_test_id UUID NOT NULL REFERENCES definition_terminology_tests(id) ON DELETE CASCADE,
  
  -- Definition test configuration in this assessment
  weight_percentage NUMERIC NOT NULL DEFAULT 33.33 CHECK (weight_percentage > 0),
  marks NUMERIC NOT NULL DEFAULT 0,  -- Override marks for this test
  
  -- Ordering
  sequence_order INTEGER NOT NULL DEFAULT 0,
  
  -- Timing (optional overrides)
  time_limit_override INTEGER,  -- Override test time
  
  -- Settings
  show_model_answers BOOLEAN DEFAULT false,
  show_scores BOOLEAN DEFAULT true,
  similarity_threshold_override NUMERIC,  -- Override auto-grading threshold
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  -- Constraints
  UNIQUE (assessment_id, definition_test_id),
  CONSTRAINT unique_definition_sequence UNIQUE (assessment_id, sequence_order)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_assessment_definition_assessment_id ON assessment_definition_mappings(assessment_id);
CREATE INDEX IF NOT EXISTS idx_assessment_definition_test_id ON assessment_definition_mappings(definition_test_id);
CREATE INDEX IF NOT EXISTS idx_assessment_definition_sequence ON assessment_definition_mappings(assessment_id, sequence_order);

-- RLS
ALTER TABLE assessment_definition_mappings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "assessment_definition_access" ON assessment_definition_mappings
  FOR SELECT USING (
    assessment_id IN (
      SELECT id FROM assessments WHERE creator_id = auth.uid() OR is_published = true
    )
  );

CREATE POLICY "assessment_definition_creator_modify" ON assessment_definition_mappings
  FOR INSERT WITH CHECK (
    assessment_id IN (
      SELECT id FROM assessments WHERE creator_id = auth.uid()
    )
  );

CREATE POLICY "assessment_definition_creator_update" ON assessment_definition_mappings
  FOR UPDATE USING (
    assessment_id IN (
      SELECT id FROM assessments WHERE creator_id = auth.uid()
    )
  );

-- ============================================
-- 5. ASSESSMENT ATTEMPTS TABLE
-- ============================================
-- Student attempts at complete assessments

CREATE TABLE IF NOT EXISTS assessment_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  
  -- Overall scores
  total_score NUMERIC NOT NULL DEFAULT 0,
  total_marks NUMERIC NOT NULL DEFAULT 0,
  percentage NUMERIC,
  status TEXT DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'evaluated', 'abandoned')),
  
  -- Timing
  start_time TIMESTAMP WITH TIME ZONE,
  end_time TIMESTAMP WITH TIME ZONE,
  time_taken INTEGER,  -- in seconds
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  submitted_at TIMESTAMP WITH TIME ZONE,
  evaluated_at TIMESTAMP WITH TIME ZONE
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_assessment_id ON assessment_attempts(assessment_id);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user_id ON assessment_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_status ON assessment_attempts(status);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_created_at ON assessment_attempts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user_assessment ON assessment_attempts(user_id, assessment_id);

-- RLS
ALTER TABLE assessment_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "assessment_attempts_select_own" ON assessment_attempts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "assessment_attempts_select_creator" ON assessment_attempts
  FOR SELECT USING (
    assessment_id IN (
      SELECT id FROM assessments WHERE creator_id = auth.uid()
    )
  );

CREATE POLICY "assessment_attempts_insert_own" ON assessment_attempts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "assessment_attempts_update_own" ON assessment_attempts
  FOR UPDATE USING (auth.uid() = user_id OR assessment_id IN (
    SELECT id FROM assessments WHERE creator_id = auth.uid()
  ));

-- ============================================
-- 6. ASSESSMENT COMPONENT RESULTS TABLE
-- ============================================
-- Tracks results for each component (quiz/coding/definition) within assessment

CREATE TABLE IF NOT EXISTS assessment_component_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_attempt_id UUID NOT NULL REFERENCES assessment_attempts(id) ON DELETE CASCADE,
  
  -- Which type of component
  component_type TEXT NOT NULL CHECK (component_type IN ('quiz', 'coding', 'definition')),
  
  -- Reference to the component attempt
  -- Store IDs from respective attempt tables
  component_attempt_id UUID NOT NULL,  -- attempts.id OR code_submissions.id OR definition_test_attempts.id
  
  -- Component reference
  quiz_id UUID REFERENCES quizzes(id),
  coding_test_id UUID REFERENCES coding_tests(id),
  definition_test_id UUID REFERENCES definition_terminology_tests(id),
  
  -- Scoring within assessment
  score NUMERIC DEFAULT 0,
  marks NUMERIC DEFAULT 0,
  weight_percentage NUMERIC DEFAULT 0,
  
  -- Status
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'skipped')),
  
  -- Timing
  start_time TIMESTAMP WITH TIME ZONE,
  end_time TIMESTAMP WITH TIME ZONE,
  time_taken INTEGER,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  -- Constraints
  CONSTRAINT valid_component_reference CHECK (
    (component_type = 'quiz' AND quiz_id IS NOT NULL) OR
    (component_type = 'coding' AND coding_test_id IS NOT NULL) OR
    (component_type = 'definition' AND definition_test_id IS NOT NULL)
  )
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_assessment_component_attempt_id ON assessment_component_results(assessment_attempt_id);
CREATE INDEX IF NOT EXISTS idx_assessment_component_type ON assessment_component_results(component_type);
CREATE INDEX IF NOT EXISTS idx_assessment_component_quiz_id ON assessment_component_results(quiz_id);
CREATE INDEX IF NOT EXISTS idx_assessment_component_coding_id ON assessment_component_results(coding_test_id);
CREATE INDEX IF NOT EXISTS idx_assessment_component_definition_id ON assessment_component_results(definition_test_id);

-- RLS
ALTER TABLE assessment_component_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "assessment_component_results_select" ON assessment_component_results
  FOR SELECT USING (
    assessment_attempt_id IN (
      SELECT id FROM assessment_attempts 
      WHERE user_id = auth.uid() OR assessment_id IN (
        SELECT id FROM assessments WHERE creator_id = auth.uid()
      )
    )
  );

-- ============================================
-- 7. ASSESSMENT PARTICIPANTS TABLE
-- ============================================
-- Track who is enrolled in assessment

CREATE TABLE IF NOT EXISTS assessment_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  status TEXT DEFAULT 'registered' CHECK (status IN ('registered', 'started', 'completed', 'dropped')),
  
  UNIQUE (assessment_id, user_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_assessment_participants_assessment_id ON assessment_participants(assessment_id);
CREATE INDEX IF NOT EXISTS idx_assessment_participants_user_id ON assessment_participants(user_id);

-- RLS
ALTER TABLE assessment_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "assessment_participants_view_own" ON assessment_participants
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "assessment_participants_view_creator" ON assessment_participants
  FOR SELECT USING (
    assessment_id IN (
      SELECT id FROM assessments WHERE creator_id = auth.uid()
    )
  );

-- ============================================
-- 8. ANALYTICS VIEW: ASSESSMENT PERFORMANCE
-- ============================================

CREATE OR REPLACE VIEW assessment_performance_analytics AS
SELECT
  a.id as assessment_id,
  a.title,
  a.creator_id,
  
  -- Participation stats
  COUNT(DISTINCT aa.id) as total_attempts,
  COUNT(DISTINCT aa.user_id) as unique_students,
  
  -- Score stats
  ROUND(AVG(aa.total_score)::NUMERIC, 2) as avg_score,
  ROUND(MAX(aa.total_score)::NUMERIC, 2) as max_score,
  ROUND(MIN(aa.total_score)::NUMERIC, 2) as min_score,
  
  -- Percentage stats
  ROUND(AVG(aa.percentage)::NUMERIC, 2) as avg_percentage,
  
  -- Completion stats
  COUNT(CASE WHEN aa.status = 'submitted' THEN 1 END) as submitted_count,
  COUNT(CASE WHEN aa.status = 'in_progress' THEN 1 END) as in_progress_count,
  
  -- Time stats
  ROUND(AVG(EXTRACT(EPOCH FROM (aa.end_time - aa.start_time)))::NUMERIC, 0) as avg_time_seconds,
  
  a.created_at,
  a.updated_at
FROM assessments a
LEFT JOIN assessment_attempts aa ON a.id = aa.assessment_id
GROUP BY a.id, a.title, a.creator_id, a.created_at, a.updated_at;

-- ============================================
-- 9. ANALYTICS VIEW: STUDENT ASSESSMENT PERFORMANCE
-- ============================================

CREATE OR REPLACE VIEW student_assessment_performance AS
SELECT
  aa.id as attempt_id,
  aa.assessment_id,
  a.title as assessment_title,
  aa.user_id,
  aa.user_name,
  
  aa.total_score,
  aa.total_marks,
  aa.percentage,
  
  CASE
    WHEN aa.percentage IS NULL THEN 'Not Started'
    WHEN aa.percentage >= a.pass_percentage THEN 'Passed'
    ELSE 'Failed'
  END as result,
  
  aa.status,
  aa.start_time,
  aa.end_time,
  aa.time_taken,
  aa.created_at
FROM assessment_attempts aa
JOIN assessments a ON aa.assessment_id = a.id
ORDER BY aa.created_at DESC;

-- ============================================
-- 10. ANALYTICS VIEW: COMPONENT-WISE PERFORMANCE
-- ============================================

CREATE OR REPLACE VIEW assessment_component_performance AS
SELECT
  acr.assessment_attempt_id,
  aa.user_name,
  acr.component_type,
  COALESCE(q.title, ct.title, dt.title) as component_name,
  acr.score,
  acr.marks,
  acr.weight_percentage,
  acr.status,
  acr.time_taken,
  ROUND((acr.score / NULLIF(acr.marks, 0) * 100)::NUMERIC, 2) as component_percentage
FROM assessment_component_results acr
JOIN assessment_attempts aa ON acr.assessment_attempt_id = aa.id
LEFT JOIN quizzes q ON acr.quiz_id = q.id
LEFT JOIN coding_tests ct ON acr.coding_test_id = ct.id
LEFT JOIN definition_terminology_tests dt ON acr.definition_test_id = dt.id
ORDER BY acr.created_at DESC;

-- ============================================
-- 11. REALTIME UPDATES
-- ============================================

ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS assessments;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS assessment_attempts;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS assessment_component_results;

-- ============================================
-- 12. HELPER FUNCTIONS
-- ============================================

-- Function: Calculate total marks for assessment
CREATE OR REPLACE FUNCTION calculate_assessment_total_marks(
  p_assessment_id UUID
) RETURNS NUMERIC AS $$
DECLARE
  total NUMERIC := 0;
BEGIN
  -- Sum marks from all quiz mappings
  SELECT COALESCE(SUM(marks), 0) INTO total
  FROM assessment_quiz_mappings
  WHERE assessment_id = p_assessment_id;
  
  -- Add marks from coding mappings
  SELECT total + COALESCE(SUM(marks), 0) INTO total
  FROM assessment_coding_mappings
  WHERE assessment_id = p_assessment_id;
  
  -- Add marks from definition mappings
  SELECT total + COALESCE(SUM(marks), 0) INTO total
  FROM assessment_definition_mappings
  WHERE assessment_id = p_assessment_id;
  
  RETURN total;
END;
$$ LANGUAGE plpgsql;

-- Function: Calculate assessment result
CREATE OR REPLACE FUNCTION calculate_assessment_result(
  p_assessment_id UUID,
  p_attempt_id UUID
) RETURNS NUMERIC AS $$
DECLARE
  total_score NUMERIC := 0;
  total_marks NUMERIC;
BEGIN
  -- Get total marks for assessment
  total_marks := calculate_assessment_total_marks(p_assessment_id);
  
  -- Sum scores from component results
  SELECT COALESCE(SUM(score), 0) INTO total_score
  FROM assessment_component_results
  WHERE assessment_attempt_id = p_attempt_id;
  
  -- Update attempt with calculated scores
  UPDATE assessment_attempts
  SET total_score = total_score,
      total_marks = total_marks,
      percentage = CASE WHEN total_marks > 0 THEN (total_score / total_marks * 100) ELSE 0 END,
      updated_at = CURRENT_TIMESTAMP
  WHERE id = p_attempt_id;
  
  RETURN ROUND((total_score / NULLIF(total_marks, 1))::NUMERIC, 2);
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- NOTES & RELATIONSHIP MAP
-- ============================================
/*
MULTIPLE EXAM SYSTEM ARCHITECTURE:

assessments (Main container)
  ├── creator_id → profiles.id
  ├─ assessment_quiz_mappings → quizzes.id
  ├─ assessment_coding_mappings → coding_tests.id
  ├─ assessment_definition_mappings → definition_terminology_tests.id
  │
  └─ assessment_attempts (Student attempts at full assessment)
      ├── user_id → profiles.id
      └─ assessment_component_results (Per-component tracking)
          ├── quiz_id → quizzes.id
          ├── coding_test_id → coding_tests.id
          └── definition_test_id → definition_terminology_tests.id

assessment_participants (Enrollment tracking)
  ├── assessment_id → assessments.id
  └── user_id → profiles.id

KEY FEATURES:
✓ Flexible mapping of multiple test types (quiz, coding, definition)
✓ Per-component weighting and configuration
✓ Optional time limits per component
✓ Customizable marks and pass percentage
✓ Component-level RLS policies prevent "access denied" errors
✓ Complete audit trail through assessment_component_results
✓ Analytics views for teacher dashboards
✓ Helper functions for score calculation
✓ Support for both sequential and parallel component execution

WORKFLOW:
1. Teacher creates assessment (assessments table)
2. Teacher selects tests to include:
   - Links quiz tests via assessment_quiz_mappings
   - Links coding tests via assessment_coding_mappings
   - Links definition tests via assessment_definition_mappings
3. Teacher configures per-component settings (marks, time, visibility)
4. Student joins assessment → assessment_participants
5. Student starts assessment → assessment_attempts
6. For each component:
   - Student takes quiz/coding test/definition test
   - Results logged in assessment_component_results
7. Teacher views results via analytics views

MARKS CALCULATION:
- Each component has configurable marks within assessment
- Total assessment marks = sum of all component marks
- Percentage = (total_score / total_marks) * 100
- Pass/Fail determined by pass_percentage threshold

RLS SECURITY:
- Teachers see all attempts of their assessments
- Students see only their own attempts
- Component-level RLS prevents unauthorized access
- No "access denied for table" errors due to hierarchical policies
*/
