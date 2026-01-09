import { Question, Option } from "@shared/api";
import { nanoid } from "nanoid";

export interface TextParseOptions {
  delimiter?: "|" | "\t" | ","; // Default: pipe (|)
  questionPerLine?: boolean; // If true, each line is: question|option1|option2|...|correct_option
}

/**
 * Parse text content (from copy-paste) into quiz questions
 *
 * Supported formats:
 * 1. Pipe-delimited (default):
 *    Question text|Option 1|Option 2|Option 3|Option 4|Correct option
 *    Multiple questions, one per line
 *
 * 2. Indented/multiline:
 *    Question text
 *    A) Option 1
 *    B) Option 2
 *    C) Option 3
 *    D) Option 4
 *    Correct: C
 *
 *    Question text 2
 *    A) Option 1
 *    ...
 *
 * @param text Text content to parse
 * @param options Parsing options
 * @returns Parsed questions or error message
 */
export function parseTextQuestions(
  text: string,
  options?: TextParseOptions,
): { questions: Question[]; error?: string } {
  try {
    if (!text || !text.trim()) {
      return { questions: [], error: "No text provided" };
    }

    text = text.trim();

    // Try to detect format
    const questions: Question[] = [];
    let error: string | undefined;

    // Try pipe-delimited format first
    if (text.includes("|")) {
      const result = parsePipeDelimited(text);
      if (result.questions.length > 0) {
        return result;
      }
      error = result.error;
    }

    // Try multiline format
    if (text.includes("\n") && text.match(/^\s*[A-D]\)|a\)|1\)|True|False/m)) {
      const result = parseMultilineFormat(text);
      if (result.questions.length > 0) {
        return result;
      }
      error = result.error;
    }

    // If no format worked, try pipe as fallback
    const result = parsePipeDelimited(text);
    if (result.questions.length > 0) {
      return result;
    }

    return {
      questions: [],
      error:
        error ||
        'Could not parse questions. Please ensure format is either:\n\n1. Pipe-delimited: Question|Option1|Option2|Option3|Option4|Correct option\n2. Or formatted with options like "A) Option 1" per line',
    };
  } catch (error: any) {
    return { questions: [], error: `Failed to parse text: ${error.message}` };
  }
}

/**
 * Parse pipe-delimited format: Question|Option1|Option2|Option3|Option4|Correct option
 */
function parsePipeDelimited(text: string): {
  questions: Question[];
  error?: string;
} {
  const lines = text.split("\n").filter((line) => line.trim());
  const questions: Question[] = [];
  const errors: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const parts = line
      .split("|")
      .map((p) => p.trim())
      .filter((p) => p);

    if (parts.length < 3) {
      errors.push(
        `Line ${i + 1}: Expected at least Question, 2 options, and correct answer`,
      );
      continue;
    }

    const questionText = parts[0];
    const correctOptionInput = parts[parts.length - 1]; // Last part is correct option
    const optionTexts = parts.slice(1, -1); // Middle parts are options

    // Find the correct option text
    let correctAnswerText = "";

    // Try by index (1-based)
    const asNumber = parseInt(correctOptionInput, 10);
    if (!isNaN(asNumber) && asNumber > 0 && asNumber <= optionTexts.length) {
      correctAnswerText = optionTexts[asNumber - 1];
    } else if (optionTexts.includes(correctOptionInput)) {
      correctAnswerText = correctOptionInput;
    } else {
      // Try to match partially (case-insensitive)
      const matched = optionTexts.find(
        (opt) =>
          opt.toLowerCase().includes(correctOptionInput.toLowerCase()) ||
          correctOptionInput.toLowerCase().includes(opt.toLowerCase()),
      );
      if (matched) {
        correctAnswerText = matched;
      } else {
        errors.push(
          `Line ${i + 1}: Correct option "${correctOptionInput}" not found in options`,
        );
        continue;
      }
    }

    // Detect type
    let type: "mcq" | "true_false" | "fill_in_blanks" = "mcq";
    if (
      optionTexts.length === 2 &&
      (optionTexts[0].toLowerCase() === "true" ||
        optionTexts[0].toLowerCase() === "false") &&
      (optionTexts[1].toLowerCase() === "true" ||
        optionTexts[1].toLowerCase() === "false")
    ) {
      type = "true_false";
    }

    // Create Option objects for MCQ
    const options: Option[] = [];
    let correctAnswerId = "";

    if (type !== "fill_in_blanks") {
      for (const text of optionTexts) {
        const optionId = nanoid(9);
        options.push({ id: optionId, text });
        if (text === correctAnswerText) {
          correctAnswerId = optionId;
        }
      }
    }

    // Determine final correct answer based on type
    let correctAnswer: string | string[];
    if (type === "fill_in_blanks") {
      correctAnswer = correctAnswerText;
    } else if (type === "true_false") {
      correctAnswer =
        correctAnswerText.toLowerCase() === "true" ? "True" : "False";
    } else {
      // MCQ - use option ID
      correctAnswer = correctAnswerId;
    }

    questions.push({
      id: nanoid(9),
      type,
      text: questionText,
      options,
      correctAnswer,
      points: 1,
      negativeMarking: 0,
      difficulty: "medium",
    });
  }

  return {
    questions,
    error: errors.length > 0 ? errors.join("\n") : undefined,
  };
}

/**
 * Parse multiline format:
 * Question text
 * A) Option 1
 * B) Option 2
 * C) Option 3
 * D) Option 4
 * Correct: C
 */
function parseMultilineFormat(text: string): {
  questions: Question[];
  error?: string;
} {
  const questions: Question[] = [];
  const blocks = text.split(/\n\s*\n/).filter((block) => block.trim());
  const errors: string[] = [];

  for (let blockIdx = 0; blockIdx < blocks.length; blockIdx++) {
    const block = blocks[blockIdx].trim();

    // Skip comment/header lines
    if (
      block.startsWith("---") ||
      block.match(/^(PIPE-DELIMITED|MULTILINE|Paste)/i)
    ) {
      continue;
    }

    const lines = block.split("\n");

    if (lines.length < 3) {
      continue; // Skip blocks with too few lines silently
    }

    const questionText = lines[0].trim();

    // Skip if question text looks like a header/instruction
    if (
      questionText.match(/^(---|\[|Example|Format|Note)/i) ||
      questionText.length < 5
    ) {
      continue;
    }

    const optionTexts: string[] = [];
    let correctOptionLabel = "";
    let optionIndex = -1;

    // Parse options and find correct answer
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();

      // Skip empty lines and comments
      if (!line || line.startsWith("---") || line.startsWith("[")) {
        continue;
      }

      // Match correct answer first (Correct: A, Correct: B, etc.)
      if (line.toLowerCase().startsWith("correct")) {
        const match = line.match(/^Correct\s*[:=]?\s*(.+)$/i);
        if (match) {
          correctOptionLabel = match[1].trim();
        }
        continue;
      }

      // Match option format: A) text, 1) text, a) text, True, False
      const optMatch = line.match(
        /^([A-D]|[a-d]|[1-4]|[Tt]rue|[Ff]alse)\s*[):.\-]?\s*(.+)$/,
      );
      if (optMatch) {
        optionTexts.push(optMatch[2].trim());
      }
    }

    // Skip blocks without proper structure
    if (optionTexts.length < 2) {
      continue;
    }

    if (!correctOptionLabel) {
      errors.push(`Block "${questionText}": No correct answer specified`);
      continue;
    }

    // Resolve correct answer text
    let correctAnswerText = "";
    const corrLower = correctOptionLabel.toLowerCase();

    // Try by index/letter
    if (/^[A-D]$/i.test(correctOptionLabel)) {
      const idx = correctOptionLabel.toUpperCase().charCodeAt(0) - 65;
      if (idx < optionTexts.length) {
        correctAnswerText = optionTexts[idx];
      }
    } else if (/^[1-4]$/.test(correctOptionLabel)) {
      const idx = parseInt(correctOptionLabel, 10) - 1;
      if (idx >= 0 && idx < optionTexts.length) {
        correctAnswerText = optionTexts[idx];
      }
    } else if (optionTexts.includes(correctOptionLabel)) {
      correctAnswerText = correctOptionLabel;
    } else {
      // Try to find by partial match
      const matched = optionTexts.find(
        (opt) =>
          opt.toLowerCase().includes(corrLower) ||
          corrLower.includes(opt.toLowerCase()),
      );
      if (matched) {
        correctAnswerText = matched;
      }
    }

    if (!correctAnswerText) {
      errors.push(
        `Block ${blockIdx + 1}: Could not resolve correct answer "${correctOptionLabel}"`,
      );
      continue;
    }

    // Detect type
    let type: "mcq" | "true_false" | "fill_in_blanks" = "mcq";
    if (
      optionTexts.length === 2 &&
      (optionTexts[0].toLowerCase() === "true" ||
        optionTexts[0].toLowerCase() === "false") &&
      (optionTexts[1].toLowerCase() === "true" ||
        optionTexts[1].toLowerCase() === "false")
    ) {
      type = "true_false";
    }

    // Create Option objects for MCQ
    const options: Option[] = [];
    let correctAnswerId = "";

    if (type !== "fill_in_blanks") {
      for (const text of optionTexts) {
        const optionId = nanoid(9);
        options.push({ id: optionId, text });
        if (text === correctAnswerText) {
          correctAnswerId = optionId;
        }
      }
    }

    // Determine final correct answer based on type
    let correctAnswer: string | string[];
    if (type === "fill_in_blanks") {
      correctAnswer = correctAnswerText;
    } else if (type === "true_false") {
      correctAnswer =
        correctAnswerText.toLowerCase() === "true" ? "True" : "False";
    } else {
      // MCQ - use option ID
      correctAnswer = correctAnswerId;
    }

    questions.push({
      id: nanoid(9),
      type,
      text: questionText,
      options,
      correctAnswer,
      points: 1,
      negativeMarking: 0,
      difficulty: "medium",
    });
  }

  return {
    questions,
    error: errors.length > 0 ? errors.join("\n") : undefined,
  };
}

/**
 * Get example format for users
 */
export function getTextFormatExample(): string {
  return `Paste your questions using one of these formats:

--- PIPE-DELIMITED (one per line) ---
What is the capital of France?|London|Berlin|Paris|Madrid|Paris
The Earth is round.|True|False|True
Water boils at ___________.|100 degrees Celsius

--- MULTILINE FORMAT ---
What is the capital of France?
A) London
B) Berlin
C) Paris
D) Madrid
Correct: C

The Earth is round.
A) True
B) False
Correct: A

The process of water changing to gas is called ___________.
Correct: Evaporation`;
}
