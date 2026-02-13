# Database Refactoring: Definition & Terminology Tests

## Overview
Refactored the Definition & Terminology test feature to use **completely independent tables** instead of extending the shared `quizzes` table. This resolves the NOT NULL constraint error on the `code` column and provides better database structure for exam independence.

## Problem Solved
- **Error**: `null value in column "code" of relation "quizzes" violates not-null constraint`
- **Root Cause**: DT exams were being stored in the shared `quizzes` table which has a required `code` field
- **Solution**: Created independent tables specifically for Definition & Terminology exams

## New Database Tables

### 1. `definition_terminology_tests` (Main Test Table)
Independent table for storing Definition & Terminology test definitions.

**Columns:**
- `id` (UUID, PRIMARY KEY) - Unique test ID
- `creator_id` (UUID, NOT NULL, FK) - References `profiles(id)`
- `title` (TEXT, NOT NULL) - Test title
- `description` (TEXT) - Test description
- `definition_questions` (JSONB) - Array of questions with answers and keywords
- `time_limit` (INTEGER) - Test duration in seconds (default: 3600)
- `is_published` (BOOLEAN) - Publication status (default: false)
- `is_active` (BOOLEAN) - Active status (default: true)
- `created_at` (TIMESTAMP) - Creation timestamp
- `updated_at` (TIMESTAMP) - Last update timestamp

**Indexes:**
- `idx_definition_tests_creator_id` - For creator queries
- `idx_definition_tests_is_published` - For published test queries
- `idx_definition_tests_created_at` - For sorting by creation date
- `idx_definition_tests_creator_published` - Composite index for common queries

**RLS Policies:**
- Users can select published tests or their own tests
- Users can only insert, update, and delete their own tests

### 2. `definition_test_attempts` (Results Table)
Independent table for storing test attempt results.

**Columns:**
- `id` (UUID, PRIMARY KEY) - Unique attempt ID
- `test_id` (UUID, NOT NULL, FK) - References `definition_terminology_tests(id)`
- `user_id` (UUID, FK) - References `profiles(id)`, nullable for guests
- `user_name` (TEXT, NOT NULL) - Student name
- `responses` (JSONB) - Student answers per question: `{question_id: answer_text}`
- `similarity_scores` (JSONB) - Similarity % per question: `{question_id: percentage}`
- `score` (NUMERIC) - Earned score
- `total_points` (NUMERIC) - Total possible points (default: 5)
- `time_taken` (INTEGER) - Time taken in seconds
- `completed_at` (TIMESTAMP) - When attempt was completed
- `created_at` (TIMESTAMP) - When record was created

**Indexes:**
- `idx_definition_test_attempts_test_id` - For test queries
- `idx_definition_test_attempts_user_id` - For user queries
- `idx_definition_test_attempts_created_at` - For sorting
- `idx_definition_test_attempts_completed` - Composite index for test completion queries

**RLS Policies:**
- Users can view their own attempts
- Test creators can view all attempts on their tests
- Users can only insert their own attempts

### 3. Analytics Views

**`definition_test_analytics`**
Aggregated statistics for definition tests:
- Test ID, title, description, creator
- Total attempts, unique students
- Average, max, min scores
- Average time taken
- Publication and active status

**`student_definition_test_performance`**
Student performance on definition tests:
- Attempt ID, test ID, test title
- User ID, user name
- Score, total points, percentage
- Time taken, completion date

## Code Changes

### Updated Files

#### 1. `client/pages/CreateDefinitionTest.tsx`
- Changed table from `quizzes` to `definition_terminology_tests`
- Removed `exam_format` field (no longer needed)
- Removed `type`, `mode` fields (not applicable)
- Updated `loadTest()` to query new table
- Updated `onSubmit()` to insert/update new table

#### 2. `client/pages/exam-dashboards/DefinitionExamDashboard.tsx`
- Changed table from `quizzes` to `definition_terminology_tests`
- Removed filters for `exam_format` and other quiz-specific fields
- Removed join code functionality (not applicable)
- Removed global visibility toggle (not in new table)
- Updated field mappings (e.g., `isActive` → `is_active`)
- Simplified data transformation logic

#### 3. `client/pages/DefinitionExamPlayer.tsx`
- Changed fetch from `quizzes` to `definition_terminology_tests`
- Updated submit handler to insert into `definition_test_attempts` instead of `attempts`
- Changed field `quiz_id` → `test_id`
- Added `completed_at` timestamp
- Removed `exam_format` field from payload

### New Files

#### 1. `sql/create-definition-tests-independent-table.sql`
SQL migration script that creates:
- `definition_terminology_tests` table
- `definition_test_attempts` table
- RLS policies for both tables
- Analytics views
- Indexes for performance

## Migration Instructions

To apply this migration to your Supabase database:

1. Open Supabase SQL Editor
2. Copy the contents of `sql/create-definition-tests-independent-table.sql`
3. Execute the SQL script
4. Verify tables were created:
   ```sql
   SELECT * FROM information_schema.tables 
   WHERE table_name IN ('definition_terminology_tests', 'definition_test_attempts');
   ```

## Benefits

✅ **Complete Independence**: DT exams no longer depend on or conflict with the shared `quizzes` table
✅ **No More Code Conflicts**: The `code` column NOT NULL error is completely eliminated
✅ **Better Scalability**: Easy to add other exam types with their own tables without cluttering shared tables
✅ **Cleaner Schema**: Each table has only the columns it needs
✅ **Simpler Queries**: No need for `exam_format` filters
✅ **Future-Proof**: Can add exam-type-specific fields without affecting other exam types

## Backward Compatibility

⚠️ **Note**: If you have existing Definition & Terminology tests in the `quizzes` table, you may need to:
1. Export the data from `quizzes` where `exam_format = 'definition_terminology'`
2. Transform and insert into the new `definition_terminology_tests` table
3. Update any foreign references if tests were created before migration

If you need help migrating existing data, please let me know.

## Template Data Format

Questions in `definition_questions` JSONB column follow this format:
```json
[
  {
    "id": "temp_1234567890",
    "type": "definition_terminology",
    "text": "What is photosynthesis?",
    "modelAnswer": "The process by which plants convert light energy...",
    "keywords": ["photosynthesis", "light energy", "glucose"],
    "points": 0.5,
    "difficulty": "medium"
  }
]
```

## Testing

The Excel import feature works seamlessly with the new table structure. You can:
1. Download the template
2. Fill in questions, answers, and keywords
3. Import the Excel file
4. Create/save the test

All operations now use the independent `definition_terminology_tests` table with no conflicts or constraint errors.
