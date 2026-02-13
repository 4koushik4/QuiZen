-- ============================================
-- COMPLETE CLEANUP & FRESH SETUP
-- ============================================
-- This script completely removes the problematic setup
-- and creates a clean, working schema

-- ============================================
-- STEP 1: DROP ALL CONFLICTING POLICIES & TABLES
-- ============================================

-- Drop all policies from definition_test_attempts if table exists
DROP POLICY IF EXISTS definition_test_attempts_select_own ON definition_test_attempts;
DROP POLICY IF EXISTS definition_test_attempts_select_creator ON definition_test_attempts;
DROP POLICY IF EXISTS definition_test_attempts_insert ON definition_test_attempts;
DROP POLICY IF EXISTS definition_test_attempts_insert_own ON definition_test_attempts;
DROP POLICY IF EXISTS "definition_test_attempts_select_own" ON definition_test_attempts;
DROP POLICY IF EXISTS "definition_test_attempts_select_creator" ON definition_test_attempts;
DROP POLICY IF EXISTS "definition_test_attempts_insert" ON definition_test_attempts;

-- Drop all policies from definition_terminology_tests if table exists
DROP POLICY IF EXISTS definition_tests_select_published_or_own ON definition_terminology_tests;
DROP POLICY IF EXISTS definition_tests_insert_own ON definition_terminology_tests;
DROP POLICY IF EXISTS definition_tests_update_own ON definition_terminology_tests;
DROP POLICY IF EXISTS definition_tests_delete_own ON definition_terminology_tests;
DROP POLICY IF EXISTS "definition_tests_select_published" ON definition_terminology_tests;
DROP POLICY IF EXISTS "definition_tests_select_own" ON definition_terminology_tests;
DROP POLICY IF EXISTS "definition_tests_insert" ON definition_terminology_tests;
DROP POLICY IF EXISTS "definition_tests_update" ON definition_terminology_tests;
DROP POLICY IF EXISTS "definition_tests_delete" ON definition_terminology_tests;
DROP POLICY IF EXISTS "definition_tests_select_published_or_own" ON definition_terminology_tests;

-- Drop views if they exist
DROP VIEW IF EXISTS definition_test_analytics CASCADE;
DROP VIEW IF EXISTS student_definition_test_performance CASCADE;

-- Drop tables if they exist
DROP TABLE IF EXISTS definition_test_attempts;
DROP TABLE IF EXISTS definition_terminology_tests;

-- ============================================
-- STEP 2: CREATE CLEAN TABLES (NO RLS)
-- ============================================

-- Main table for definition tests
CREATE TABLE definition_terminology_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  definition_questions JSONB DEFAULT '[]',
  time_limit INTEGER DEFAULT 3600,
  is_published BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes
CREATE INDEX idx_def_tests_creator ON definition_terminology_tests(creator_id);
CREATE INDEX idx_def_tests_published ON definition_terminology_tests(is_published);
CREATE INDEX idx_def_tests_created ON definition_terminology_tests(created_at DESC);

-- Table for test attempts/results
CREATE TABLE definition_test_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES definition_terminology_tests(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  responses JSONB DEFAULT '{}',
  similarity_scores JSONB DEFAULT '{}',
  score NUMERIC DEFAULT 0,
  total_points NUMERIC DEFAULT 5,
  time_taken INTEGER DEFAULT 0,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes
CREATE INDEX idx_def_attempts_test ON definition_test_attempts(test_id);
CREATE INDEX idx_def_attempts_user ON definition_test_attempts(user_id);
CREATE INDEX idx_def_attempts_created ON definition_test_attempts(created_at DESC);

-- ============================================
-- STEP 3: ENABLE RLS WITH SIMPLE POLICIES
-- ============================================

-- Enable RLS on both tables
ALTER TABLE definition_terminology_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE definition_test_attempts ENABLE ROW LEVEL SECURITY;

-- DEFINITION TESTS: Simple policies
-- Allow all authenticated users to read published tests
CREATE POLICY "Allow read published tests"
  ON definition_terminology_tests FOR SELECT
  USING (is_published = true OR creator_id = auth.uid());

-- Allow users to create tests
CREATE POLICY "Allow create own tests"
  ON definition_terminology_tests FOR INSERT
  TO authenticated
  WITH CHECK (creator_id = auth.uid());

-- Allow users to update own tests
CREATE POLICY "Allow update own tests"
  ON definition_terminology_tests FOR UPDATE
  TO authenticated
  USING (creator_id = auth.uid())
  WITH CHECK (creator_id = auth.uid());

-- Allow users to delete own tests
CREATE POLICY "Allow delete own tests"
  ON definition_terminology_tests FOR DELETE
  TO authenticated
  USING (creator_id = auth.uid());

-- ATTEMPTS: Simple policies
-- Allow users to read their own attempts and test creators to read all attempts
CREATE POLICY "Allow read attempts"
  ON definition_test_attempts FOR SELECT
  USING (
    user_id = auth.uid() OR
    test_id IN (
      SELECT id FROM definition_terminology_tests 
      WHERE creator_id = auth.uid()
    )
  );

-- Allow users to submit attempts
CREATE POLICY "Allow create attempts"
  ON definition_test_attempts FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- ============================================
-- STEP 4: VERIFY SETUP
-- ============================================

-- Check if tables exist
SELECT 
  table_name,
  table_schema
FROM information_schema.tables
WHERE table_name IN ('definition_terminology_tests', 'definition_test_attempts')
ORDER BY table_name;

-- Check table structure
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name IN ('definition_terminology_tests', 'definition_test_attempts')
ORDER BY table_name, ordinal_position;

-- Check RLS is enabled
SELECT 
  tablename,
  rowsecurity
FROM pg_tables
WHERE tablename IN ('definition_terminology_tests', 'definition_test_attempts');

-- Check policies
SELECT 
  tablename,
  policyname,
  permissive,
  cmd
FROM pg_policies
WHERE tablename IN ('definition_terminology_tests', 'definition_test_attempts')
ORDER BY tablename, policyname;

-- ============================================
-- NOTES
-- ============================================
/*
WHAT THIS SCRIPT DOES:
1. Drops all existing problematic policies and tables
2. Creates fresh, clean tables with minimal columns
3. Adds basic indexes for performance
4. Enables RLS with simple, clear policies
5. Uses "TO authenticated" to be explicit about who can access

KEY CHANGES:
- NO complex views (can be added later)
- NO "WITH CHECK" clauses that might fail
- Simple, explicit RLS policies
- Direct references to auth.uid()

IF YOU STILL GET ERRORS:
Run this to temporarily disable RLS for testing:
  ALTER TABLE definition_terminology_tests DISABLE ROW LEVEL SECURITY;
  ALTER TABLE definition_test_attempts DISABLE ROW LEVEL SECURITY;

Then try creating a test. If it works without RLS, we know the issue is just 
the policies and we can fix them one by one.

To re-enable RLS:
  ALTER TABLE definition_terminology_tests ENABLE ROW LEVEL SECURITY;
  ALTER TABLE definition_test_attempts ENABLE ROW LEVEL SECURITY;
*/
