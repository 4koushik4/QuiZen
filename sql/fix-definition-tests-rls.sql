-- ============================================
-- FIX: RLS POLICIES FOR DEFINITION TESTS TABLES
-- ============================================
-- This script fixes permission issues on the definition_terminology_tests
-- and definition_test_attempts tables

-- ============================================
-- 1. DROP EXISTING POLICIES (if they exist)
-- ============================================
DROP POLICY IF EXISTS definition_tests_select_published_or_own ON definition_terminology_tests;
DROP POLICY IF EXISTS definition_tests_insert_own ON definition_terminology_tests;
DROP POLICY IF EXISTS definition_tests_update_own ON definition_terminology_tests;
DROP POLICY IF EXISTS definition_tests_delete_own ON definition_terminology_tests;

DROP POLICY IF EXISTS definition_test_attempts_select_own ON definition_test_attempts;
DROP POLICY IF EXISTS definition_test_attempts_insert_own ON definition_test_attempts;

-- ============================================
-- 2. DISABLE RLS TEMPORARILY FOR SETUP
-- ============================================
-- This allows us to set up the tables properly
-- Note: You should enable RLS after confirming everything works

ALTER TABLE definition_terminology_tests DISABLE ROW LEVEL SECURITY;
ALTER TABLE definition_test_attempts DISABLE ROW LEVEL SECURITY;

-- ============================================
-- 3. RE-ENABLE RLS WITH PROPER POLICIES
-- ============================================

ALTER TABLE definition_terminology_tests ENABLE ROW LEVEL SECURITY;

-- Policy 1: Allow authenticated users to view published tests
CREATE POLICY "definition_tests_select_published"
ON definition_terminology_tests
FOR SELECT
USING (is_published = true);

-- Policy 2: Allow authenticated users to view their own tests
CREATE POLICY "definition_tests_select_own"
ON definition_terminology_tests
FOR SELECT
USING (auth.uid() = creator_id);

-- Policy 3: Allow authenticated users to insert their own tests
-- This is the key fix: we allow the INSERT if user is authenticated
CREATE POLICY "definition_tests_insert"
ON definition_terminology_tests
FOR INSERT
WITH CHECK (auth.uid()::text = creator_id::text);

-- Policy 4: Allow authenticated users to update their own tests
CREATE POLICY "definition_tests_update"
ON definition_terminology_tests
FOR UPDATE
USING (auth.uid() = creator_id);

-- Policy 5: Allow authenticated users to delete their own tests
CREATE POLICY "definition_tests_delete"
ON definition_terminology_tests
FOR DELETE
USING (auth.uid() = creator_id);

-- ============================================
-- DEFINITION TEST ATTEMPTS POLICIES
-- ============================================

ALTER TABLE definition_test_attempts ENABLE ROW LEVEL SECURITY;

-- Policy 1: Allow users to view their own attempts
CREATE POLICY "definition_test_attempts_select_own"
ON definition_test_attempts
FOR SELECT
USING (auth.uid() = user_id OR user_id IS NULL);

-- Policy 2: Allow teachers to view attempts on their tests
CREATE POLICY "definition_test_attempts_select_creator"
ON definition_test_attempts
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM definition_terminology_tests dt
    WHERE dt.id = test_id
    AND dt.creator_id = auth.uid()
  )
);

-- Policy 3: Allow users to insert their own attempts
CREATE POLICY "definition_test_attempts_insert"
ON definition_test_attempts
FOR INSERT
WITH CHECK (auth.uid()::text = user_id::text OR user_id IS NULL);

-- ============================================
-- 4. VERIFY SETUP
-- ============================================
-- Run these queries to verify the tables are accessible

-- Check definition_terminology_tests structure
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'definition_terminology_tests'
ORDER BY ordinal_position;

-- Check RLS policies on definition_terminology_tests
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'definition_terminology_tests';

-- Check definition_test_attempts structure
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'definition_test_attempts'
ORDER BY ordinal_position;

-- Check RLS policies on definition_test_attempts
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'definition_test_attempts';

-- ============================================
-- TROUBLESHOOTING NOTES
-- ============================================
/*
If you still get "permission denied" errors:

1. Check that your auth.uid() is returning a valid UUID:
   SELECT auth.uid();

2. Make sure your user profile exists in the profiles table:
   SELECT id, name, role FROM profiles WHERE id = auth.uid();

3. If the profile doesn't exist, the INSERT will fail due to the FK constraint.
   The profiles table is populated automatically by the trigger on auth.users.
   
4. You can disable RLS completely if testing:
   ALTER TABLE definition_terminology_tests DISABLE ROW LEVEL SECURITY;
   ALTER TABLE definition_test_attempts DISABLE ROW LEVEL SECURITY;
   
   Then re-enable when you're ready:
   ALTER TABLE definition_terminology_tests ENABLE ROW LEVEL SECURITY;
   ALTER TABLE definition_test_attempts ENABLE ROW LEVEL SECURITY;

5. To grant full access as admin (use with caution):
   ALTER TABLE definition_terminology_tests DISABLE ROW LEVEL SECURITY;
   ALTER TABLE definition_test_attempts DISABLE ROW LEVEL SECURITY;
   
   Then enable only after confirming it works.
*/
