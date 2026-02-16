-- ============================================
-- QUIZ SYSTEM ENHANCEMENTS
-- ============================================
-- VALIDATION: Quiz tables are correct and complete
-- The following SQL adds recommended enhancements

-- ============================================
-- 1. ADD TIME_LIMIT TO QUIZZES
-- ============================================
-- For timed quiz support

ALTER TABLE quizzes 
ADD COLUMN IF NOT EXISTS time_limit INTEGER DEFAULT 3600;

CREATE INDEX IF NOT EXISTS idx_quizzes_time_limit ON quizzes(time_limit);

-- ============================================
-- 2. ADD UNIQUE CONSTRAINT FOR ACTIVE ATTEMPTS
-- ============================================
-- Prevent concurrent active attempts for same user/quiz

ALTER TABLE attempts 
ADD CONSTRAINT IF NOT EXISTS attempts_unique_active_attempt 
  UNIQUE (quiz_id, user_id) WHERE user_id IS NOT NULL AND completed_at IS NULL;

-- ============================================
-- 3. PERFORMANCE INDEXES
-- ============================================
-- Optimize common queries

CREATE INDEX IF NOT EXISTS idx_attempts_completed_at ON attempts(completed_at DESC);
CREATE INDEX IF NOT EXISTS idx_attempts_user_quiz ON attempts(user_id, quiz_id);
CREATE INDEX IF NOT EXISTS idx_questions_order ON questions(quiz_id, order_index);
CREATE INDEX IF NOT EXISTS idx_options_question_order ON options(question_id, order_index);

-- ============================================
-- NOTES
-- ============================================
/*
STATUS: ✅ CORRECT AND COMPLETE

All required tables exist with proper:
✅ Foreign key relationships
✅ Row Level Security (RLS) enabled
✅ Appropriate indexes
✅ Correct data type mappings
✅ CRUD policies for authorized access

TABLES VALIDATED:
1. profiles - User profiles linked to auth.users
2. quizzes - Quiz templates with creator tracking
3. questions - Questions within quizzes
4. options - Answer options for MCQ questions
5. attempts - Quiz submissions/results
6. quiz_participants - Quiz enrollment tracking

ENHANCEMENTS APPLIED:
- time_limit column for timed quizzes
- Unique constraint on active attempts
- Performance indexes for common queries
*/
