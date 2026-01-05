-- =========================================================
-- EXTENSIONS
-- =========================================================
create extension if not exists "pgcrypto";

-- =========================================================
-- PROFILES TABLE (AUTO-CREATED VIA TRIGGER)
-- =========================================================
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  role text not null check (role in ('student', 'teacher', 'official', 'admin')),
  avatar_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table profiles enable row level security;

-- View own profile
create policy "Profiles: select own"
on profiles
for select
using (auth.uid() = id);

-- Update own profile
create policy "Profiles: update own"
on profiles
for update
using (auth.uid() = id);

-- ❌ NO INSERT POLICY (DB trigger handles it)

-- =========================================================
-- AUTH → PROFILE TRIGGER (CRITICAL FOR PERFORMANCE)
-- =========================================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', 'User'),
    coalesce(new.raw_user_meta_data->>'role', 'student')
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

-- =========================================================
-- QUIZZES TABLE
-- =========================================================
create table if not exists quizzes (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  description text default '',
  type text not null check (type in ('practice', 'test', 'interview')) default 'practice',
  mode text not null check (mode in ('live', 'assignment')) default 'live',
  code text unique,
  is_published boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index idx_quizzes_creator_id on quizzes(creator_id);
create index idx_quizzes_code on quizzes(code);

alter table quizzes enable row level security;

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

-- Create quiz
create policy "Quizzes: insert own"
on quizzes
for insert
with check (auth.uid() = creator_id);

-- Update own quiz
create policy "Quizzes: update own"
on quizzes
for update
using (auth.uid() = creator_id);

-- Delete own quiz
create policy "Quizzes: delete own"
on quizzes
for delete
using (auth.uid() = creator_id);

-- =========================================================
-- QUESTIONS TABLE
-- =========================================================
create table if not exists questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references quizzes(id) on delete cascade,
  type text not null check (type in ('mcq', 'true_false', 'fill_in_blanks')) default 'mcq',
  text text not null,
  correct_answer jsonb,
  points numeric default 1,
  negative_marking numeric default 0,
  timer integer,
  difficulty text check (difficulty in ('easy', 'medium', 'hard')) default 'medium',
  order_index integer default 0,
  created_at timestamptz default now()
);

create index idx_questions_quiz_id on questions(quiz_id);

alter table questions enable row level security;

create policy "Questions: select published or creator"
on questions
for select
using (
  exists (
    select 1
    from quizzes q
    where q.id = quiz_id
      and (q.is_published = true or q.creator_id = auth.uid())
  )
);

-- =========================================================
-- OPTIONS TABLE
-- =========================================================
create table if not exists options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references questions(id) on delete cascade,
  text text not null,
  order_index integer default 0,
  created_at timestamptz default now()
);

create index idx_options_question_id on options(question_id);

alter table options enable row level security;

create policy "Options: select accessible"
on options
for select
using (
  exists (
    select 1
    from questions q
    join quizzes z on z.id = q.quiz_id
    where q.id = question_id
      and (z.is_published = true or z.creator_id = auth.uid())
  )
);

-- =========================================================
-- ATTEMPTS TABLE
-- =========================================================
create table if not exists attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references quizzes(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  user_name text not null,
  score numeric default 0,
  total_points numeric default 0,
  time_taken integer default 0,
  responses jsonb default '{}',
  completed_at timestamptz default now(),
  created_at timestamptz default now()
);

create index idx_attempts_quiz_id on attempts(quiz_id);
create index idx_attempts_user_id on attempts(user_id);

alter table attempts enable row level security;

-- ✅ AUTHENTICATED: View own attempts
create policy "Attempts: authenticated select own"
on attempts
for select
using (
  auth.uid() = user_id
);

-- ✅ AUTHENTICATED: View attempts of quizzes user created
create policy "Attempts: select creator quiz attempts"
on attempts
for select
using (
  auth.uid() in (select creator_id from quizzes where id = quiz_id)
);

-- ✅ AUTHENTICATED: Insert own attempt (authenticated users only)
create policy "Attempts: authenticated insert own"
on attempts
for insert
with check (auth.uid() = user_id);

-- ✅ GUEST: Allow unauthenticated users to insert attempts (user_id = NULL)
create policy "Attempts: guest insert"
on attempts
for insert
with check (user_id is null and auth.uid() is null);

-- =========================================================
-- QUIZ PARTICIPANTS
-- =========================================================
create table if not exists quiz_participants (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references quizzes(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  joined_at timestamptz default now(),
  unique (quiz_id, user_id)
);

create index idx_quiz_participants_quiz_id on quiz_participants(quiz_id);
create index idx_quiz_participants_user_id on quiz_participants(user_id);

alter table quiz_participants enable row level security;

create policy "Participants: view for creator"
on quiz_participants
for select
using (
  exists (
    select 1 from quizzes
    where id = quiz_id
      and creator_id = auth.uid()
  )
);

-- =========================================================
-- REALTIME
-- =========================================================
alter publication supabase_realtime add table profiles;
alter publication supabase_realtime add table quizzes;
alter publication supabase_realtime add table attempts;
