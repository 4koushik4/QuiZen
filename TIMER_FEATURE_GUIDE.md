# Timer Feature Implementation Guide

## Overview
A comprehensive timer system has been added to the quiz creation and taking experience. Teachers/creators can now set time limits per question, with automatic progression when time expires.

## Features Implemented

### 1. Quiz Creation (Manual & AI)
- **Timer Toggle**: Enable/disable timer feature for your entire quiz
- **Per-Question Time**: Set individual time limits for each question (minimum 30 seconds)
- **Visual Indicator**: Clock icon shows which questions have timers

#### Manual Quiz Builder (`client/pages/ManualQuizBuilder.tsx`)
- Added timer toggle switch in "Quiz Details" section
- Timer input field appears for each question when enabled
- Minimum validation (30 seconds minimum)

#### AI Quiz Generator (`client/pages/AIQuizGenerator.tsx`)
- Same timer toggle and per-question settings
- Works seamlessly with AI-generated questions

### 2. Quiz Player (`client/pages/QuizPlayer.tsx`)
- **Real-time Timer Display**: Shows countdown in MM:SS format
- **Auto-Advance**: Automatically moves to the next question when timer expires
- **Final Question**: Submits quiz automatically if timer expires on last question
- **Visual Feedback**: Timer shown at top-right with highlight
- **No Timer**: If question has no timer, users can take their time

### 3. Question Editor (`client/components/quiz/QuestionEditor.tsx`)
- **New Timer Input**: Add time limits when creating/editing questions
- **Minimum Validation**: Prevents times less than 30 seconds
- **Conditional Display**: Timer field only shows when enabled for the quiz
- **Points & Difficulty**: Works alongside other question settings

## How It Works

### Creating a Quiz with Timers

#### Step 1: Create Quiz
1. Go to Create Quiz → Manual/AI
2. Fill in quiz details (title, description, type, mode)

#### Step 2: Enable Timer
1. Look for "Enable Timer for Questions" toggle
2. Click switch to enable timer functionality
3. All questions will now show a time input field

#### Step 3: Set Time per Question
1. For each question, enter time in seconds
2. Minimum is 30 seconds
3. Leave blank if you want no time limit for specific question

#### Step 4: Save Quiz
1. Save as draft or publish
2. Quiz settings including timers are saved to database

### Taking a Quiz with Timers

#### At Start
- Timer displays current question's time limit
- Countdown starts automatically
- MM:SS format shown at top-right

#### During Quiz
- Answer before timer expires
- When timer hits zero:
  - Current answer is recorded (if any)
  - Auto-advances to next question
  - Timer resets to next question's limit

#### On Last Question
- If timer expires on final question
- Quiz auto-submits
- Results calculated and displayed

## Data Structure

### Question Type (Updated)
```typescript
export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  options: Option[];
  correctAnswer: string | string[];
  points: number;
  negativeMarking: number;
  timer?: number;  // Time in seconds, optional
  difficulty: "easy" | "medium" | "hard";
}
```

### Database Schema
The `questions` table stores:
```sql
timer INTEGER -- Time in seconds for this question
```

## File Changes

### Modified Files
1. **client/components/quiz/QuestionEditor.tsx**
   - Added `showTimer` prop
   - Added clock icon and time input field
   - Minimum 30-second validation

2. **client/pages/ManualQuizBuilder.tsx**
   - Added `enableTimer` state
   - Added timer toggle switch UI
   - Pass `showTimer` prop to QuestionEditor

3. **client/pages/AIQuizGenerator.tsx**
   - Added `enableTimer` state
   - Added timer toggle switch UI
   - Pass `showTimer` prop to QuestionEditor

4. **client/pages/QuizPlayer.tsx**
   - Fixed timer auto-advance logic
   - Maintains countdown display
   - Auto-submits on timer expiry

## UI/UX Details

### Timer Display
- **Location**: Top-right corner of quiz player
- **Format**: MM:SS (e.g., 01:30)
- **Color**: Primary color highlight
- **Icon**: Clock icon from lucide-react

### Toggle Switch
- **Location**: Quiz Details section
- **Label**: "Enable Timer for Questions"
- **Description**: Explains minimum 30 seconds and auto-advance
- **Styling**: Muted background with primary icon

### Time Input
- **Placeholder**: "30" (suggested minimum)
- **Type**: Number input
- **Validation**: Live error message if < 30 seconds
- **Icon**: Clock icon for visual clarity

## Usage Examples

### Example 1: Practice Quiz (No Timers)
```
Quiz Type: Practice
Timer: OFF
Result: Students can take as long as needed
```

### Example 2: Timed Test
```
Quiz Type: Test
Timer: ON
Per-Question Times:
- Q1: 30 seconds
- Q2: 45 seconds  
- Q3: 60 seconds
Result: Auto-advance when time expires
```

### Example 3: Interview Prep
```
Quiz Type: Interview
Timer: ON
Per-Question Times:
- All questions: 90 seconds
Result: Realistic time constraints
```

## Browser Support
- Modern browsers with setTimeout/setInterval support
- Tested on Chrome, Firefox, Safari, Edge
- Mobile-responsive timer display

## Performance Considerations
- Timer runs client-side (efficient)
- Minimal server load
- No real-time sync needed
- Graceful fallback if timer disabled

## Future Enhancements (Optional)
- Sound alert when timer about to expire
- Pause/resume functionality
- Different timer types (overall quiz time)
- Visual progress bar for time remaining
- Accessibility improvements (screen reader announcements)

## Troubleshooting

### Timer Not Showing
- Verify "Enable Timer for Questions" toggle is ON
- Check that timer value is set (not blank)
- Refresh page if needed

### Auto-Advance Not Working
- Ensure timer value is > 0 and valid
- Check browser console for errors
- Verify quiz was saved with timer values

### Minimum 30 Seconds Error
- Timer field shows red error if < 30
- Change value to 30 or higher
- Reload to clear error display
