-- =========================================================
-- MIGRATION: Fix RLS Policies for Guest Quiz Access
-- Run this in your Supabase SQL Editor
-- =========================================================

-- Drop old conflicting policy (if it exists)
drop policy if exists "Quizzes: select published or own" on quizzes;

-- Drop new policies we created (to recreate them cleanly)
drop policy if exists "Quizzes: guest select published" on quizzes;
drop policy if exists "Quizzes: authenticated select published or own" on quizzes;

-- ✅ GUEST: Allow unauthenticated users to view published quizzes
create policy "Quizzes: guest select published"
on quizzes
for select
using (is_published = true and auth.uid() is null);

-- ✅ AUTHENTICATED: View published OR own quizzes
create policy "Quizzes: authenticated select published or own"
on quizzes
for select
using (is_published = true or (auth.uid() is not null and auth.uid() = creator_id));

-- Verify RLS is enabled
alter table quizzes enable row level security;

-- =========================================================
-- VERIFY: Run these queries to test
-- =========================================================
-- As guest (unauthenticated), this should work:
-- SELECT id, title, code FROM quizzes WHERE is_published = true AND code = 'AW015Y';

-- As logged-in user, this should work:
-- SELECT id, title, code FROM quizzes WHERE is_published = true OR creator_id = auth.uid();
