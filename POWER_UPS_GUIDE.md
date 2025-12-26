# Power-ups System - Complete Guide

## Overview

A fully dynamic power-up system has been implemented in your QuiZen application! Quiz creators can select which power-ups to enable, and students can use them strategically to improve their performance.

## Available Power-ups (6 Types)

### 1. **2x Multiplier** 💥
- **What it does**: Doubles your points for a correct answer
- **How to use**: Activate before answering. If you answer correctly, your points are doubled!
- **Strategy**: Use on high-value questions or when you're confident
- **Example**: 10 points → 20 points with 2x multiplier

### 2. **50:50** 👁️
- **What it does**: Removes 2 wrong options from MCQ questions
- **How to use**: Click 50:50, then answer from the remaining 2 options
- **Limitation**: Only works for multiple choice questions
- **Strategy**: Use when unsure between options
- **Example**: 4 options → 2 options remain

### 3. **Time Freeze** ⏸️
- **What it does**: Pauses the timer for 5 seconds
- **How to use**: Click to activate immediately. Timer pauses for 5 seconds
- **Duration**: 5 seconds of frozen time
- **Strategy**: Use on difficult questions to think longer
- **Example**: 30-second timer → 35 seconds with 5-second freeze

### 4. **Second Chance** 🔄
- **What it does**: Retry a question you answered wrong
- **How to use**: After getting a question wrong, click Second Chance to re-answer
- **Limitation**: Can only be used once per question
- **Strategy**: Use on questions you almost got right
- **Example**: Wrong answer → Clear answer → Try again

### 5. **Accuracy Shield** 🛡️
- **What it does**: Protects you from negative marking on this question
- **How to use**: Activate before answering. If wrong, you lose 0 points instead of -1
- **Strategy**: Use on risky questions or unsure answers
- **Example**: Wrong answer: normally -1 point → 0 points with shield

### 6. **Streak Multiplier** 🔥
- **What it does**: Get 5 consecutive correct answers for a 50% score bonus
- **How it works**: 
  - Automatic - tracks your correct answers
  - Resets when you get a wrong answer
  - At 5 consecutive correct → 50% bonus on all following correct answers (until streak resets)
- **Strategy**: Build momentum and maintain streaks
- **Example**: 10 points on question 6 → 15 points (10 × 1.5 with streak bonus)

## For Quiz Creators

### Enabling Power-ups

1. **Create/Edit Quiz** (Manual Builder or AI Generator)
2. **Scroll to "Power-ups" section**
3. **Select which power-ups to enable**
   - Click each power-up card to toggle it
   - Selected power-ups show as "Enabled" with a badge
   - Can select 0-6 power-ups (no limit)

4. **Save your quiz** with power-up configuration
5. **Power-ups are saved to database** and available when students take the quiz

### Creator Tips

- **For Learning Quizzes**: Enable all 6 power-ups (encourages exploration)
- **For Competitive Quizzes**: Select 2-3 (50:50, Time Freeze, Streak)
- **For Easy Quizzes**: 2x, Accuracy Shield (confidence builders)
- **For Hard Quizzes**: 50:50, Time Freeze, Second Chance (assistance)
- **For Practice Mode**: All 6 power-ups (student exploration)
- **For Test Mode**: 2-3 selected (strategic gameplay)

## For Quiz Participants

### Using Power-ups During Quiz

1. **Power-up Bar** appears at top of quiz (if enabled)
2. **Shows all available power-ups** with icons
3. **Click a power-up to activate** its effect
4. **Effects apply immediately**
5. **Used count** shown as badge on power-up button

### Power-up Behavior

- **One-time use**: Most power-ups have unlimited uses (can use multiple times)
- **Per-question**: 2x, Accuracy Shield, 50:50 apply to current question
- **Effect**: Immediate when activated
- **Visibility**: Used count shows how many times you've used each

### Viewing Your Streak

- **Streak Counter** shows in top-right corner when streak > 0
- **Displays**: "Streak: Building" or "Streak: 3/5" or "Streak: 🔥 Hot!"
- **Resets**: When you answer incorrectly
- **Bonus**: Automatic 50% score increase at 5-correct streak

## Game Mechanics

### Scoring with Power-ups

```
Base Score = Question Points

If 2x Multiplier used AND correct:
  Score = (Base Score × 2)

If Streak Bonus active (5+ correct):
  Score = Score × 1.5

If Accuracy Shield used AND wrong:
  Score = 0 (instead of -negative marking)

Final Score = Sum of all question scores
```

### Streak System

```
Correct Answer → +1 to streak counter
Wrong Answer → Reset streak to 0

Streak Levels:
- 0: No streak
- 1-2: "Building"
- 3-4: "3/5" or "4/5"
- 5+: "🔥 Hot!" (50% score bonus active)
```

### Example Scenario

```
Question 1: 10 points - CORRECT
  Streak: 1, Score: 10

Question 2: 10 points - CORRECT
  Streak: 2, Score: 10

Question 3: 10 points - CORRECT (with 2x)
  Streak: 3, Score: 20 (10 × 2)

Question 4: 10 points - CORRECT
  Streak: 4, Score: 10

Question 5: 10 points - CORRECT (Streak reaches 5!)
  Streak: 5, Score: 15 (10 × 1.5 bonus starts)

Question 6: 10 points - CORRECT (Streak bonus active)
  Streak: 6, Score: 15 (10 × 1.5)

Question 7: 10 points - WRONG
  Streak: 0 (resets), Score: -2 (negative marking)

Total: 90 points
```

## Files Modified/Created

### New Files
- `client/hooks/use-power-ups.tsx` - Power-up state management hook
- `client/components/quiz/PowerUpSelector.tsx` - Creator UI for selecting power-ups
- `client/components/quiz/PowerUpBar.tsx` - Student UI for using power-ups
- `POWER_UPS_GUIDE.md` - This guide

### Updated Files
- `shared/api.ts` - Added PowerUpConfig and PowerUpType types
- `client/pages/ManualQuizBuilder.tsx` - Added PowerUpSelector component
- `client/pages/AIQuizGenerator.tsx` - Added PowerUpSelector component
- `client/pages/QuizPlayer.tsx` - Integrated all power-up mechanics

## Database Schema Update

The `quizzes` table now stores:
```sql
power_ups JSONB -- Configuration of enabled power-ups
```

Example structure:
```json
{
  "powerUps": [
    {
      "type": "2x",
      "enabled": true,
      "description": "..."
    },
    {
      "type": "50:50",
      "enabled": true,
      "description": "..."
    }
    // ... more power-ups
  ]
}
```

## User Experience Flow

### For Creators
1. Create quiz → Fill details → **NEW: Select power-ups** → Add questions → Publish

### For Students
1. Join quiz → See power-ups bar (if enabled) → **NEW: Use power-ups strategically** → Answer questions → See score with power-up effects applied

## Technical Implementation

### State Management
- `usePowerUps()` hook manages: used counts, active power-up, streak counter
- Power-up effects tracked in quiz response: `2x_questionId`, `shield_questionId`, etc.

### Scoring Logic
- Applied during `handleFinish()` in QuizPlayer
- 2x multiplier multiplies final score by 2 if correct
- Accuracy Shield prevents negative marking on wrong answers
- Streak bonus applies 1.5x multiplier to all scores when active

### Real-time Features
- Streak counter updates after each question
- Timer freeze pauses countdown for 5 seconds
- 50:50 removes options immediately
- All effects are reversible (second chance clears answer)

## Future Enhancement Possibilities

1. **Limited Uses**: Allow creators to set max uses per power-up
2. **Power-up Cost**: Currency system (earn points to unlock power-ups)
3. **Power-up Categories**: Different power-up sets per quiz type
4. **Analytics**: Track which power-ups students use most
5. **Achievements**: Unlock power-ups by reaching milestones
6. **Difficulty Scaling**: Different power-ups for different difficulty levels
7. **Sound Effects**: Audio feedback when using power-ups
8. **Animations**: Enhanced visual effects for power-up activations

## Troubleshooting

### Power-ups Not Showing
- Verify creator enabled them when creating quiz
- Check that quiz is saved with power-ups

### Power-up Not Working
- Ensure question type is compatible (50:50 only for MCQ)
- Check if power-up was already used (check badge count)

### Streak Not Increasing
- Ensure answer is 100% correct
- Streak resets on any wrong answer (even with Accuracy Shield)

### Score Calculation Seems Off
- 2x only applies if you answer correctly
- Streak bonus applies after streak reaches 5
- Accuracy Shield doesn't add points, prevents loss

## Support & Contact

For issues or suggestions about the power-up system, please contact support with:
- Quiz ID
- Power-ups enabled
- Question number where issue occurred
- Expected vs actual behavior
