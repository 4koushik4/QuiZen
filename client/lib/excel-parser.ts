import * as XLSX from "xlsx";
import { Question, Option } from "@shared/api";
import { nanoid } from "nanoid";

export interface ExcelQuestionRow {
  question: string;
  options: string[];
  correctOption: string | number; // option text or index (1-based)
  points?: number;
  negativeMarking?: number;
  difficulty?: "easy" | "medium" | "hard";
  timer?: number;
  type?: "mcq" | "true_false" | "fill_in_blanks";
}

/**
 * Parse Excel file and extract questions
 * Expected columns: Question, Option 1, Option 2, Option 3, Option 4, Correct Option, Points (optional), Negative Marking (optional), Difficulty (optional), Timer (optional)
 *
 * @param file Excel file to parse
 * @returns Array of parsed questions or error message
 */
export async function parseExcelFile(
  file: File,
): Promise<{ questions: Question[]; error?: string }> {
  try {
    // Validate file type
    if (
      !file.name.endsWith(".xlsx") &&
      !file.name.endsWith(".xls") &&
      !file.type.includes("spreadsheet")
    ) {
      return {
        questions: [],
        error: "Please upload a valid Excel file (.xlsx or .xls)",
      };
    }

    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: "array" });

    if (!workbook.SheetNames.length) {
      return { questions: [], error: "Excel file is empty" };
    }

    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

    if (!Array.isArray(data) || data.length === 0) {
      return { questions: [], error: "No data found in Excel sheet" };
    }

    const questions: Question[] = [];
    const errors: string[] = [];

    for (let i = 0; i < data.length; i++) {
      const row = data[i] as Record<string, any>;

      try {
        const parsed = parseExcelRow(row, i + 2); // +2 because row 1 is header, arrays are 0-indexed
        if (parsed.error) {
          errors.push(`Row ${i + 2}: ${parsed.error}`);
        } else if (parsed.question) {
          questions.push(parsed.question);
        }
      } catch (error: any) {
        errors.push(`Row ${i + 2}: ${error.message}`);
      }
    }

    if (questions.length === 0) {
      return {
        questions: [],
        error: `Failed to parse any questions. Errors:\n${errors.join("\n")}`,
      };
    }

    if (errors.length > 0) {
      console.warn("Some rows had errors:", errors);
    }

    return { questions };
  } catch (error: any) {
    return {
      questions: [],
      error: `Failed to parse Excel file: ${error.message}`,
    };
  }
}

/**
 * Parse a single row from Excel
 * Expected format:
 * - Question: string
 * - Option 1, Option 2, Option 3, Option 4: strings (or just first 2 for true/false)
 * - Correct Option: option text or number (1-based index)
 * - Points: number (optional, default 1)
 * - Negative Marking: number (optional, default 0)
 * - Difficulty: easy/medium/hard (optional, default medium)
 * - Timer: number in seconds (optional)
 * - Type: mcq/true_false/fill_in_blanks (optional, auto-detect from options)
 */
export function parseExcelRow(
  row: Record<string, any>,
  rowNumber: number,
): { question?: Question; error?: string } {
  const question = String(row["Question"] || row["question"] || "").trim();

  if (!question) {
    return { error: "Question is required" };
  }

  // Extract options - support various column names
  const optionColumns = [
    ["Option 1", "option 1", "Option1", "option1"],
    ["Option 2", "option 2", "Option2", "option2"],
    ["Option 3", "option 3", "Option3", "option3"],
    ["Option 4", "option 4", "Option4", "option4"],
  ];

  const optionTexts: string[] = [];
  for (const aliases of optionColumns) {
    let value = "";
    for (const alias of aliases) {
      if (alias in row) {
        value = String(row[alias] || "").trim();
        break;
      }
    }
    if (value) {
      optionTexts.push(value);
    }
  }

  // Handle "Correct Option" - could be text or number
  let correctOptionInput =
    row["Correct Option"] ||
    row["correct option"] ||
    row["correctOption"] ||
    "";

  if (!correctOptionInput) {
    return { error: "Correct Option is required" };
  }

  correctOptionInput = String(correctOptionInput).trim();

  // Resolve correct answer text
  let correctAnswerText: string = "";

  // If it's a number, treat as 1-based index
  const asNumber = parseInt(correctOptionInput, 10);
  if (!isNaN(asNumber) && asNumber > 0 && asNumber <= optionTexts.length) {
    correctAnswerText = optionTexts[asNumber - 1];
  } else if (optionTexts.includes(correctOptionInput)) {
    // If it matches an option text
    correctAnswerText = correctOptionInput;
  } else {
    return {
      error: `Correct option "${correctOptionInput}" not found in options: ${optionTexts.join(", ")}`,
    };
  }

  // Detect question type if not provided
  let type: "mcq" | "true_false" | "fill_in_blanks" = "mcq";
  const typeInput = String(row["Type"] || row["type"] || "").toLowerCase();

  if (typeInput.includes("true") || typeInput.includes("false")) {
    type = "true_false";
  } else if (typeInput.includes("fill")) {
    type = "fill_in_blanks";
  } else if (optionTexts.length === 0) {
    type = "fill_in_blanks";
  } else if (
    optionTexts.length === 2 &&
    optionTexts.some((o) => o.toLowerCase() === "true") &&
    optionTexts.some((o) => o.toLowerCase() === "false")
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

  // Extract optional fields
  const points =
    parseInt(String(row["Points"] || row["points"] || "1"), 10) || 1;
  const negativeMarking =
    parseFloat(
      String(row["Negative Marking"] || row["negative marking"] || "0"),
    ) || 0;
  const difficulty = String(
    row["Difficulty"] || row["difficulty"] || "medium",
  ).toLowerCase() as "easy" | "medium" | "hard";
  const timer =
    row["Timer"] || row["timer"]
      ? parseInt(String(row["Timer"] || row["timer"]), 10)
      : undefined;

  // Determine final correct answer based on type
  let correctAnswer: string | string[];
  if (type === "fill_in_blanks") {
    correctAnswer = correctAnswerText;
  } else if (type === "true_false") {
    correctAnswer =
      correctAnswerText === "True" || correctAnswerText === "true"
        ? "True"
        : "False";
  } else {
    // MCQ - use option ID
    correctAnswer = correctAnswerId;
  }

  return {
    question: {
      id: nanoid(9),
      type,
      text: question,
      options,
      correctAnswer,
      points,
      negativeMarking,
      difficulty,
      timer,
    },
  };
}

/**
 * Download an Excel template for creating quizzes
 */
export function downloadExcelTemplate() {
  const templateData = [
    {
      Question: "What is the capital of France?",
      "Option 1": "London",
      "Option 2": "Berlin",
      "Option 3": "Paris",
      "Option 4": "Madrid",
      "Correct Option": "Paris",
      Type: "mcq",
      Points: 1,
      "Negative Marking": 0,
      Difficulty: "easy",
      Timer: "",
    },
    {
      Question: "True or False: The Earth is round.",
      "Option 1": "True",
      "Option 2": "False",
      "Option 3": "",
      "Option 4": "",
      "Correct Option": "True",
      Type: "true_false",
      Points: 1,
      "Negative Marking": 0,
      Difficulty: "easy",
      Timer: "",
    },
    {
      Question:
        "The process of water changing from liquid to gas is called ___________.",
      "Option 1": "",
      "Option 2": "",
      "Option 3": "",
      "Option 4": "",
      "Correct Option": "Evaporation",
      Type: "fill_in_blanks",
      Points: 1,
      "Negative Marking": 0,
      Difficulty: "medium",
      Timer: "",
    },
    {
      Question: "Which of the following is a renewable energy source?",
      "Option 1": "Coal",
      "Option 2": "Solar Power",
      "Option 3": "Natural Gas",
      "Option 4": "Oil",
      "Correct Option": "Solar Power",
      Type: "mcq",
      Points: 2,
      "Negative Marking": 0.5,
      Difficulty: "medium",
      Timer: "30",
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(templateData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Questions");

  // Set column widths
  worksheet["!cols"] = [
    { wch: 45 },
    { wch: 20 },
    { wch: 20 },
    { wch: 20 },
    { wch: 20 },
    { wch: 20 },
    { wch: 15 },
    { wch: 10 },
    { wch: 18 },
    { wch: 15 },
    { wch: 10 },
  ];

  XLSX.writeFile(workbook, "quiz-template.xlsx");
}
