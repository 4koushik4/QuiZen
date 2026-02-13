# QuiZen Table Independence and Isolation Strategy

## Overview

Each assessment feature in QuiZen has its own **completely independent database tables**. Changes in one feature's tables will NOT affect another feature. This document outlines the table structure for each assessment type.

## Assessment Features & Their Tables

### 1. Quiz Feature
**Purpose**: Multiple choice, true/false, and fill-in-the-blanks assessments

**Independent Tables**:
- `quizzes` - Main quiz metadata
- `questions` - Quiz questions
- `options` - Answer options for MCQ questions
- `quiz_attempts` - Student quiz attempts
- `quiz_submissions` - Student answers
- `quiz_analytics` - Question performance metrics

**Views**:
- `quizzes_summary` - Test summaries with statistics

**Frontend Routes**:
- Dashboard: `/exam-dashboard/quiz`
- Queries: `quizzes` table only

### 2. Definition & Terminology Feature
**Purpose**: Text-based answers with keyword matching

**Independent Tables**:
- `definition_tests` - Main test metadata
- `definition_questions` - Definition questions
- `definition_attempts` - Student sessions
- `definition_submissions` - Student answers
- `definition_submission_analytics` - Question stats
- `definition_session_logs` - Event logs
- `definition_tests_audit` - Change audit trail

**Views**:
- `definition_tests_summary` - Test summaries with question counts
- `definition_attempts_results` - Detailed attempt results
- `definition_question_performance` - Question analytics
- `user_definition_progress` - Student progress tracking

**Frontend Routes**:
- Dashboard: `/exam-dashboard/definition`
- Queries: `definition_tests_summary` view only (never queries `quizzes`)

### 3. Coding Tests Feature
**Purpose**: Programming challenges with automated evaluation

**Independent Tables**:
- `coding_tests` - Main test metadata
- `coding_problems` - Coding problems/challenges
- `coding_test_cases` - Test cases for validation
- `coding_attempts` - Student attempts
- `coding_submissions` - Code submissions

**Views**:
- `coding_tests_summary` - Test summaries with stats

**Frontend Routes**:
- Dashboard: Uses `coding_tests` table (NOT `quizzes`)
- Queries: `coding_tests` table only

### 4. Multiple Test Exam Feature
**Purpose**: Combined assessments with multiple test types

**Independent Tables**:
- `multiple_tests` - Main test metadata
- `multiple_test_sections` - Test sections
- `multiple_test_attempts` - Student attempts

**Views**:
- `multiple_tests_summary` - Test summaries with stats

**Frontend Routes**:
- Dashboard: Uses `multiple_tests` table (NOT `quizzes`)
- Queries: `multiple_tests` table only

## Data Isolation Strategy

### Query Isolation

Each dashboard component queries ONLY its own table:

```
QuizExamDashboard        → FROM quizzes
DefinitionExamDashboard  → FROM definition_tests_summary
CodeExamDashboard        → FROM coding_tests (NOT quizzes)
MultipleTestExamDashboard → FROM multiple_tests (NOT quizzes)
```

### RLS Policy Isolation

Each table has independent Row Level Security (RLS) policies:
- Cannot accidentally access another feature's data
- Creator-based access control per table
- Student can only see their own attempts

### Shared Columns
The following columns are **consistent across ALL assessment tables** for uniformity:
- `id` (UUID PK)
- `creator_id` (FK to auth.users)
- `title` (VARCHAR)
- `description` (TEXT)
- `code` (VARCHAR, unique join code)
- `is_published` (BOOLEAN)
- `is_global` (BOOLEAN)
- `is_active` (BOOLEAN)
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)

These columns are **not shared between tables** - each table has its own independent copy.

## API Isolation

### Current Implementation
Each feature has its own database queries in components:

```typescript
// Quiz - CORRECT
const { data } = await supabase.from("quizzes").select(...)

// Definition - CORRECT
const { data } = await supabase.from("definition_tests").select(...)

// Coding - CORRECT
const { data } = await supabase.from("coding_tests").select(...)

// Multiple - CORRECT
const { data } = await supabase.from("multiple_tests").select(...)
```

### What to AVOID
```typescript
// WRONG - Mixing tables
const { data } = await supabase.from("quizzes").select(...)
  .eq("type", "coding"); // Don't do this!

// WRONG - Assuming shared structure
const codingTest = quizzesData.find(q => q.type === "coding");
```

## Preventing Accidental Cross-Contamination

### Rules

1. **Each Dashboard Only Queries Its Table**
   - ✅ QuizExamDashboard queries `quizzes`
   - ✅ DefinitionExamDashboard queries `definition_tests`
   - ✅ CodeExamDashboard queries `coding_tests`
   - ✅ MultipleTestExamDashboard queries `multiple_tests`

2. **Never Add Type Discriminators**
   - ❌ DON'T add a `type` column to `quizzes` to distinguish coding tests
   - ✅ DO use separate `coding_tests` table instead

3. **Create Separate Tables, Not Columns**
   - ❌ DON'T add `coding_config`, `definition_config` columns to one table
   - ✅ DO create independent `coding_tests` and `definition_tests` tables

4. **Use Separate Views**
   - ✅ `quizzes_summary` - for quiz statistics
   - ✅ `definition_tests_summary` - for definition statistics
   - ✅ `coding_tests_summary` - for coding statistics
   - ❌ DON'T create one `all_tests` view that mixes them

5. **Independent RLS Policies**
   - Each table has its own RLS policies
   - Changes to one table's RLS don't affect another
   - Creator-based access control per table

## Migration Checklist for New Features

When adding a new assessment feature:

- [ ] Create new `feature_xyz` table (never add column to existing table)
- [ ] Create `feature_xyz_*` supporting tables as needed
- [ ] Add separate RLS policies for all tables
- [ ] Create `feature_xyz_summary` view if needed
- [ ] Create new dashboard component that queries only this table
- [ ] Update Dashboard.tsx to add new box with route to new dashboard
- [ ] Add new exam dashboard route to `/exam-dashboard/xyz`
- [ ] Document the feature in this guide
- [ ] Test that changes in this feature don't affect other features

## Testing Data Isolation

### Verification Steps

1. **Create a quiz** - should NOT appear in Definition tests
2. **Create a definition test** - should NOT appear in Coding tests
3. **Create a coding test** - should NOT appear in Multiple tests
4. **Delete a quiz** - should NOT affect definition/coding/multiple tests
5. **Toggle quiz active status** - should NOT affect other features' data

### Example Test Script

```typescript
// Test: Creating quiz doesn't affect definition tests count
const quizzesBefore = await queryTable("quizzes");
const defsBefore = await queryTable("definition_tests");

await createQuiz("Test Quiz");

const quizzesAfter = await queryTable("quizzes");
const defsAfter = await queryTable("definition_tests");

assert(quizzesAfter.length === quizzesBefore.length + 1);
assert(defsAfter.length === defsBefore.length); // No change
```

## Current Table Structure Summary

| Feature | Main Table | Questions | Attempts | Submissions | Total Tables |
|---------|-----------|-----------|----------|------------|--------------|
| Quiz | quizzes | questions | quiz_attempts | quiz_submissions | 6 |
| Definition | definition_tests | definition_questions | definition_attempts | definition_submissions | 7 |
| Coding | coding_tests | coding_problems | coding_attempts | coding_submissions | 5 |
| Multiple | multiple_tests | (via sections) | multiple_test_attempts | - | 3 |

## Frontend Component Structure

```
Dashboard
├── QuizExamDashboard (queries: quizzes)
├── DefinitionExamDashboard (queries: definition_tests)
├── CodeExamDashboard (queries: coding_tests)
└── MultipleTestExamDashboard (queries: multiple_tests)
```

Each component is **100% independent** and can be modified without affecting others.

## Common Mistakes to Avoid

### ❌ WRONG
```typescript
// Sharing the quizzes table for multiple features
const { data } = await supabase.from("quizzes").select(...)
// Used for: quiz, coding tests, multiple exams
```

### ✅ CORRECT
```typescript
// Each feature has its own table
await supabase.from("quizzes").select(...)        // Quiz only
await supabase.from("coding_tests").select(...)    // Coding only
await supabase.from("multiple_tests").select(...) // Multiple only
```

## Conclusion

By maintaining **complete table isolation**, QuiZen ensures:
- ✅ Changes in one feature don't break others
- ✅ Independent scaling per feature
- ✅ Clearer data model
- ✅ Easier debugging
- ✅ Better RLS policy management
- ✅ Future feature additions are isolated
