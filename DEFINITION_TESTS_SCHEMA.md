# Definition & Terminology Tests Database Schema

Complete SQL schema documentation for the Definition & Terminology assessment system in QuiZen.

## Overview

The Definition & Terminology (DT) system allows teachers to create text-based answer tests where students provide definitions, explanations, or descriptive answers. The system automatically grades responses by matching keywords and semantic similarity.

## Tables

### 1. `definition_tests` (Main Test Table)
Stores the main definition test metadata and configuration.

**Columns:**
- `id` (UUID, PK) - Unique identifier
- `creator_id` (UUID, FK) - Reference to the teacher who created the test
- `title` (VARCHAR 255) - Test title
- `description` (TEXT) - Test description
- `code` (VARCHAR 10, UNIQUE) - Unique code for students to join
- `is_published` (BOOLEAN) - Whether test is published
- `is_global` (BOOLEAN) - Whether test is accessible to all users
- `is_active` (BOOLEAN) - Whether test accepts new attempts
- `duration_minutes` (INTEGER) - Time limit in minutes
- `pass_percentage` (INTEGER) - Minimum percentage to pass (default: 50)
- `created_at` (TIMESTAMP) - Creation timestamp
- `updated_at` (TIMESTAMP) - Last update timestamp

**Indexes:**
- `creator_id` - For querying teacher's tests
- `code` - For joining by code
- `is_active` - For filtering active tests

### 2. `definition_questions` (Questions)
Stores individual questions within a test.

**Columns:**
- `id` (UUID, PK) - Unique identifier
- `test_id` (UUID, FK) - Reference to parent test
- `question_text` (TEXT) - The question/prompt
- `question_number` (INTEGER) - Order within test
- `answer_keywords` (JSONB) - Array of keywords expected in answer
- `sample_answer` (TEXT) - Optional teacher-provided answer
- `marks` (INTEGER) - Points for this question (default: 1)
- `difficulty` (VARCHAR 20) - 'easy', 'medium', 'hard'
- `created_at` (TIMESTAMP) - Creation timestamp

**Example:**
```json
{
  "answer_keywords": ["photosynthesis", "light energy", "glucose", "chlorophyll"],
  "question_text": "Define photosynthesis and explain its importance",
  "marks": 5,
  "difficulty": "medium"
}
```

**Constraints:**
- Unique constraint on (test_id, question_number)

### 3. `definition_attempts` (Student Sessions)
Tracks student attempts at a test - one record per test attempt per student.

**Columns:**
- `id` (UUID, PK) - Unique identifier
- `test_id` (UUID, FK) - Reference to the test
- `user_id` (UUID, FK) - Reference to the student
- `status` (VARCHAR 20) - 'in_progress', 'completed', 'abandoned'
- `score` (INTEGER) - Total points earned
- `total_marks` (INTEGER) - Total possible marks
- `percentage` (DECIMAL 5,2) - Score as percentage
- `started_at` (TIMESTAMP) - When attempt started
- `submitted_at` (TIMESTAMP) - When attempt was submitted
- `time_taken_seconds` (INTEGER) - Duration in seconds
- `created_at` (TIMESTAMP) - Creation timestamp
- `updated_at` (TIMESTAMP) - Last update timestamp

**Indexes:**
- `test_id` - For querying test attempts
- `user_id` - For querying student attempts

### 4. `definition_submissions` (Question Answers)
Stores individual answers submitted by students for each question.

**Columns:**
- `id` (UUID, PK) - Unique identifier
- `attempt_id` (UUID, FK) - Reference to the attempt
- `question_id` (UUID, FK) - Reference to the question
- `user_answer` (TEXT) - The answer provided by student
- `is_correct` (BOOLEAN) - Whether answer passed keyword threshold
- `score` (INTEGER) - Points awarded (0 or question.marks)
- `max_score` (INTEGER) - Maximum possible points
- `keyword_matches` (JSONB) - Array of keywords that matched
- `match_percentage` (DECIMAL 5,2) - % of keywords found (0-100)
- `submitted_at` (TIMESTAMP) - When answer was submitted
- `created_at` (TIMESTAMP) - Creation timestamp

### 5. `definition_submission_analytics` (Question Statistics)
Aggregated analytics for each question across all attempts.

**Columns:**
- `id` (UUID, PK) - Unique identifier
- `test_id` (UUID, FK) - Reference to test
- `question_id` (UUID, FK) - Reference to question
- `total_submissions` (INTEGER) - How many times answered
- `correct_submissions` (INTEGER) - How many were correct
- `average_match_percentage` (DECIMAL) - Average keyword match %
- `most_common_mistakes` (JSONB) - Top incorrect answers
- `updated_at` (TIMESTAMP) - Last update timestamp

### 6. `definition_session_logs` (Event Logs)
Detailed event logs for each student session for debugging and analytics.

**Columns:**
- `id` (UUID, PK) - Unique identifier
- `attempt_id` (UUID, FK) - Reference to attempt
- `event_type` (VARCHAR 50) - 'started', 'answered', 'submitted', 'abandoned'
- `question_id` (UUID, FK) - Reference to question (if applicable)
- `event_data` (JSONB) - Additional event context
- `created_at` (TIMESTAMP) - When event occurred

### 7. `definition_tests_audit` (Audit Trail)
Audit log for tracking changes to tests.

**Columns:**
- `id` (UUID, PK) - Unique identifier
- `test_id` (UUID, FK) - Reference to test
- `changed_by` (UUID, FK) - User who made the change
- `change_type` (VARCHAR 20) - 'created', 'updated', 'deleted'
- `changes` (JSONB) - Object containing changed fields
- `changed_at` (TIMESTAMP) - When change occurred

## Views

### 1. `definition_tests_summary`
Provides overview statistics for each test.

**Returns:**
- Test details + question_count, total_marks, attempt_count, average_score

### 2. `definition_attempts_results`
Detailed results for each student attempt.

**Returns:**
- Attempt details + test title, result (PASS/FAIL), submission counts

### 3. `definition_question_performance`
Statistics for each question across all attempts.

**Returns:**
- Question details + total_attempts, success_rate, average_match_percentage

### 4. `user_definition_progress`
Student progress tracking across all tests.

**Returns:**
- user_id, total_attempts, completed_attempts, average_percentage, etc.

## Row Level Security (RLS) Policies

All tables have RLS enabled with the following policies:

### definition_tests
- **INSERT**: Only authenticated users can insert tests
- **SELECT**: Creators see all their tests; others see published/global tests
- **UPDATE**: Only creators can update their tests
- **DELETE**: Only creators can delete their tests

### definition_questions
- **SELECT**: Questions viewable if test is published/global or user is creator
- **INSERT/UPDATE/DELETE**: Only test creator can manage questions

### definition_attempts
- **SELECT**: Students see their own attempts; teachers see attempts for their tests
- **INSERT**: Students can only create attempts for active tests
- **UPDATE**: Students can only update their own attempts

### definition_submissions
- **SELECT**: Students see their own submissions; teachers see submissions for their tests
- **INSERT/UPDATE**: Students can only submit for their own attempts

## Functions

### Grading & Scoring

**`calculate_keyword_match(user_answer TEXT, answer_keywords JSONB)`**
- Returns: DECIMAL (0-100)
- Calculates percentage of keywords found in user's answer

**`grade_definition_submission(p_submission_id UUID, p_match_threshold DECIMAL)`**
- Automatically grades a submission
- Marks correct if match_percentage >= threshold (default 70%)
- Updates submission with score and matched keywords

**`calculate_attempt_score(p_attempt_id UUID)`**
- Recalculates total score for an entire attempt
- Updates attempt record with score, total_marks, and percentage

**`is_attempt_complete(p_attempt_id UUID)`**
- Returns: BOOLEAN
- Checks if student has answered all questions

### Utilities

**`generate_definition_test_code()`**
- Returns: VARCHAR
- Generates unique 6-character join code for a test

**`get_definition_test_stats(p_creator_id UUID)`**
- Returns test count, published count, attempts, average score for a teacher

**`get_question_stats(p_question_id UUID)`**
- Returns attempt count, correct count, average match % for a question

**`get_common_mistakes(p_question_id UUID, p_limit INTEGER)`**
- Returns the most common incorrect answers for a question

**`export_test_results(p_test_id UUID)`**
- Exports detailed results for all attempts of a test

**`update_definition_analytics(p_question_id UUID)`**
- Recalculates and updates analytics for a question

**`get_definition_platform_stats()`**
- Returns overall platform statistics

## Triggers

### Automatic Timestamp Updates
- `trigger_definition_tests_updated_at` - Updates `updated_at` on test changes
- `trigger_definition_attempts_updated_at` - Updates `updated_at` on attempt changes

### Event Logging
- `trigger_log_submission` - Logs submission event to session_logs when answer is submitted

### Audit Trail
- `trigger_audit_test_updates` - Logs test modifications to audit table

## Grading Algorithm

The system uses keyword matching for automatic grading:

1. **Keyword Extraction**: Expected keywords defined by teacher in JSONB array
2. **Matching**: Case-insensitive substring matching on student answer
3. **Scoring**: 
   - match_percentage = (matched_keywords / total_keywords) * 100
   - is_correct = (match_percentage >= threshold)
   - score = question.marks if correct, else 0
4. **Threshold**: Default 70% keyword match required for correct answer

Example:
```
Question: "Define photosynthesis"
Keywords: ["photosynthesis", "light energy", "glucose"]

Student Answer: "Photosynthesis is the process where plants use light energy"
Matched Keywords: ["photosynthesis", "light energy"] 
Match Percentage: 66.7% (2 of 3)
Correct: NO (below 70% threshold)
```

## Usage Examples

### Creating a Test
```typescript
const test = await supabase.from('definition_tests').insert({
  creator_id: userId,
  title: 'Biology Definitions',
  code: 'BIO123',
  is_published: true,
  duration_minutes: 45,
  pass_percentage: 60
});
```

### Adding Questions
```typescript
await supabase.from('definition_questions').insert({
  test_id: testId,
  question_number: 1,
  question_text: 'Define mitochondria',
  answer_keywords: ['mitochondria', 'energy', 'ATP', 'powerhouse'],
  marks: 5,
  difficulty: 'easy'
});
```

### Starting an Attempt
```typescript
const attempt = await supabase.from('definition_attempts').insert({
  test_id: testId,
  user_id: studentId,
  status: 'in_progress'
});
```

### Submitting an Answer
```typescript
const submission = await supabase.from('definition_submissions').insert({
  attempt_id: attemptId,
  question_id: questionId,
  user_answer: studentAnswer
});

// Grade the submission
await supabase.rpc('grade_definition_submission', {
  p_submission_id: submissionId,
  p_match_threshold: 70
});
```

### Getting Results
```typescript
// View attempt results
const results = await supabase
  .from('definition_attempts_results')
  .select('*')
  .eq('attempt_id', attemptId);

// Get question performance
const questionStats = await supabase
  .from('definition_question_performance')
  .select('*')
  .eq('test_id', testId);
```

## Performance Considerations

1. **Indexing**: All foreign keys and frequently queried columns are indexed
2. **Aggregation**: Use analytics table for pre-computed stats rather than calculating on-the-fly
3. **Views**: Use views for complex multi-table queries
4. **Batching**: Bulk insert submissions when possible

## Security

- RLS policies enforce creator-based access control
- Students can only see their own attempts/submissions
- Teachers can see all data for their tests
- No public access to personal data without explicit sharing
