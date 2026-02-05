// ==============================
// USER
// ==============================

export type UserRole = "student" | "teacher" | "official" | "admin";

export interface User {
  id: string;
  email?: string;
  name: string;
  role: UserRole;
  isGuest: boolean;
}

// ==============================
// QUESTION & OPTIONS
// ==============================

export type QuestionType = "mcq" | "true_false" | "fill_in_blanks" | "coding";
export type ProgrammingLanguage =
  | "python"
  | "javascript"
  | "java"
  | "c"
  | "cpp";

/**
 * Each option has a stable identity.
 * NEVER store option text directly as correctAnswer.
 */
export interface Option {
  id: string;
  text: string;
}

/**
 * Test case for coding questions
 */
export interface TestCase {
  id: string;
  input: string; // Input as string (will be passed to stdin)
  expectedOutput: string; // Expected output
  isHidden?: boolean; // True = shown to user but not executed, False = shown and executable
  timeLimit?: number; // ms
  memoryLimit?: number; // MB
}

/**
 * Coding question specific interface
 */
export interface CodingQuestion {
  language: ProgrammingLanguage;
  starterCode: string; // Template code provided to user
  testCases: TestCase[];
  timeLimit?: number; // seconds
  memoryLimit?: number; // MB
}

/**
 * Definition & Terminology question
 */
export interface DefinitionQuestion {
  id: string;
  type: "definition_terminology";
  text: string; // Question prompt
  modelAnswer?: string; // Teacher's model answer for reference
  keywords?: string[]; // Keywords to match in student answer
  points: number;
  difficulty: "easy" | "medium" | "hard";
  referenceImages?: string[];
}

/**
 * Advanced Coding Problem
 */
export interface CodingProblem {
  id: string;
  title: string;
  statement: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  sampleInput: string;
  sampleOutput: string;
  difficulty: "easy" | "medium" | "hard";
  marks: number;
  allowedLanguages: ProgrammingLanguage[];
  testCases: TestCase[];
}

/**
 * Advanced Coding Test
 */
export interface CodingTest {
  id: string;
  title: string;
  description: string;
  duration: number; // minutes
  totalMarks: number;
  startTime: string;
  endTime: string;
  attemptLimit: number;
  joinCode: string;
  creatorId: string;
  status: "draft" | "scheduled" | "live" | "paused" | "completed";
  problems: CodingProblem[];
  settings: {
    copyPasteRestricted: boolean;
    tabSwitchDetection: boolean;
    lockAfterStart: boolean;
  };
  createdAt: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  text: string;

  /**
   * MCQ only.
   * Empty array for true/false & fill-in-the-blanks
   */
  options: Option[];

  /**
   * MCQ:
   *  - single correct → string (option.id)
   *  - multiple correct → string[] (option.id[])
   *
   * True/False → "True" | "False"
   * Fill in blanks → exact answer string
   * Coding → not used (verification happens via test cases)
   */
  correctAnswer: string | string[];

  points: number;
  negativeMarking: number;
  timer?: number; // seconds
  difficulty: "easy" | "medium" | "hard";
  referenceImages?: string[]; // Base64 encoded images or image URLs for question context
  codingConfig?: CodingQuestion; // For coding type questions
}

// ==============================
// QUIZ
// ==============================

export type QuizType = "practice" | "test" | "interview";
export type QuizMode = "live" | "assignment";
export type ExamFormat =
  | "quiz"
  | "code"
  | "definition_terminology"
  | "multiple_test_exam";
export type MultiTestExamType = Array<
  "quiz" | "code" | "definition_terminology"
>;

export type PowerUpType =
  | "2x"
  | "50:50"
  | "time_freeze"
  | "second_chance"
  | "accuracy_shield"
  | "streak_multiplier";

export interface PowerUpConfig {
  type: PowerUpType;
  enabled: boolean;
  maxUses?: number; // null = unlimited
  description: string;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  type: QuizType;
  mode: QuizMode;
  examFormat: ExamFormat; // quiz, code, definition_terminology, multiple_test_exam
  creatorId: string;
  questions: Question[]; // For quiz and code exams
  definitionQuestions?: DefinitionQuestion[]; // For definition & terminology exams
  multiTestExamTypes?: MultiTestExamType; // For multiple test exams - which types included
  createdAt: string;
  isPublished: boolean;
  isActive?: boolean; // Runtime control: false = teacher stopped quiz
  isGlobal?: boolean; // Visible to all users automatically
  joinCode?: string; // Unique join code for students
  code?: string; // Deprecated: use joinCode instead
  powerUps?: PowerUpConfig[]; // Available power-ups for this quiz
}

// ==============================
// ATTEMPTS & RESPONSES
// ==============================

export interface CodeSubmission {
  code: string;
  language: ProgrammingLanguage;
  testResults?: {
    passed: number;
    total: number;
    results: Array<{
      testCaseId: string;
      passed: boolean;
      input: string;
      expectedOutput: string;
      actualOutput?: string;
      error?: string;
    }>;
  };
}

export interface Attempt {
  id: string;
  quizId: string;
  userId: string;
  userName: string;

  score: number;
  totalPoints: number;
  timeTaken: number; // seconds
  completedAt: string;

  /**
   * questionId -> answer
   * MCQ single → option.id
   * MCQ multiple → option.id[]
   * True/False → "True" | "False"
   * Fill blanks → string
   * Coding → JSON stringified CodeSubmission
   */
  responses: Record<string, string | string[]>;
  codeSubmissions?: Record<string, CodeSubmission>; // Coding question submissions
}

// ==============================
// ANALYTICS
// ==============================

export interface QuizStats {
  accuracy: number;
  timePerQuestion: number;
  difficultyAnalysis: Record<"easy" | "medium" | "hard", number>;
}
