import * as XLSX from "xlsx";
import { Problem } from "@/pages/teacher/CreateCodingTest";

export interface TestCase {
  input: string;
  expected_output: string;
  time_limit_ms?: number;
  memory_limit_mb?: number;
}

export interface CodingExcelRow {
  "Problem Title"?: string;
  "Problem Statement"?: string;
  "Input Format"?: string;
  "Output Format"?: string;
  Constraints?: string;
  "Sample Input"?: string;
  "Sample Output"?: string;
  Difficulty?: string;
  Marks?: number | string;
  "Allowed Languages"?: string;
  "Public Test Cases"?: string; // JSON array of test cases
  "Hidden Test Cases"?: string; // JSON array of test cases
}

/**
 * Parse Excel file and extract coding problems
 */
export async function parseExcelCodingProblems(
  file: File,
): Promise<{ problems: Problem[]; error?: string }> {
  try {
    // Validate file type
    if (
      !file.name.endsWith(".xlsx") &&
      !file.name.endsWith(".xls") &&
      !file.type.includes("spreadsheet")
    ) {
      return {
        problems: [],
        error: "Please upload a valid Excel file (.xlsx or .xls)",
      };
    }

    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: "array" });

    if (!workbook.SheetNames.length) {
      return { problems: [], error: "Excel file is empty" };
    }

    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json<CodingExcelRow>(worksheet, {
      defval: "",
    });

    if (!Array.isArray(data) || data.length === 0) {
      return { problems: [], error: "No data found in Excel sheet" };
    }

    const problems: Problem[] = [];
    const errors: string[] = [];

    for (let i = 0; i < data.length; i++) {
      const row = data[i];

      try {
        const parsed = parseCodingExcelRow(row, i + 2); // +2 because row 1 is header
        if (parsed.error) {
          errors.push(`Row ${i + 2}: ${parsed.error}`);
        } else if (parsed.problem) {
          problems.push(parsed.problem);
        }
      } catch (error: any) {
        errors.push(`Row ${i + 2}: ${error.message}`);
      }
    }

    if (problems.length === 0) {
      return {
        problems: [],
        error: `Failed to parse any problems. Errors:\n${errors.join("\n")}`,
      };
    }

    if (errors.length > 0) {
      console.warn("Some rows had errors:", errors);
    }

    return { problems };
  } catch (error: any) {
    return {
      problems: [],
      error: `Failed to parse Excel file: ${error.message}`,
    };
  }
}

/**
 * Parse test cases from JSON string
 */
export function parseTestCases(jsonStr: string): TestCase[] {
  if (!jsonStr || !jsonStr.trim()) {
    return [];
  }

  try {
    const parsed = JSON.parse(jsonStr);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.map((tc: any) => ({
      input: String(tc.input || "").trim(),
      expected_output: String(tc.expected_output || "").trim(),
      time_limit_ms: tc.time_limit_ms || 2000,
      memory_limit_mb: tc.memory_limit_mb || 256,
    }));
  } catch (error) {
    console.error("Failed to parse test cases JSON:", error);
    return [];
  }
}

/**
 * Parse a single row from Excel
 */
export function parseCodingExcelRow(
  row: CodingExcelRow,
  rowNumber: number,
): { problem?: Problem & { public_test_cases?: TestCase[]; hidden_test_cases?: TestCase[] }; error?: string } {
  const title = String(row["Problem Title"] || "").trim();
  const problemStatement = String(row["Problem Statement"] || "").trim();
  const inputFormat = String(row["Input Format"] || "").trim();
  const outputFormat = String(row["Output Format"] || "").trim();
  const constraints = String(row["Constraints"] || "").trim();
  const sampleInput = String(row["Sample Input"] || "").trim();
  const sampleOutput = String(row["Sample Output"] || "").trim();

  // Validation
  if (!title) {
    return { error: "Problem Title is required" };
  }

  if (!problemStatement) {
    return { error: "Problem Statement is required" };
  }

  if (!sampleInput || !sampleOutput) {
    return { error: "Sample Input and Sample Output are required" };
  }

  // Parse difficulty
  const difficultyStr = String(row.Difficulty || "medium").toLowerCase();
  const difficulty =
    (difficultyStr as "easy" | "medium" | "hard") || "medium";

  if (!["easy", "medium", "hard"].includes(difficulty)) {
    return { error: `Invalid difficulty: ${difficultyStr}. Use easy, medium, or hard` };
  }

  // Parse marks
  const marksStr = String(row.Marks || "10").trim();
  const marks = parseInt(marksStr, 10);
  if (isNaN(marks) || marks <= 0) {
    return { error: `Invalid marks: ${marksStr}. Must be a positive number` };
  }

  // Parse allowed languages
  let allowedLanguages: string[] = [
    "python",
    "javascript",
    "java",
    "c",
    "cpp",
  ]; // default
  const languagesStr = String(row["Allowed Languages"] || "").trim();
  if (languagesStr) {
    allowedLanguages = languagesStr
      .split(",")
      .map((lang) => lang.trim().toLowerCase())
      .filter((lang) => lang);
  }

  // Parse test cases
  const publicTestCases = parseTestCases(String(row["Public Test Cases"] || ""));
  const hiddenTestCases = parseTestCases(String(row["Hidden Test Cases"] || ""));

  const problem: Problem & { public_test_cases?: TestCase[]; hidden_test_cases?: TestCase[] } = {
    title,
    problem_statement: problemStatement,
    input_format: inputFormat,
    output_format: outputFormat,
    constraints,
    sample_input: sampleInput,
    sample_output: sampleOutput,
    difficulty,
    marks,
    allowed_languages: allowedLanguages,
  };

  if (publicTestCases.length > 0) {
    problem.public_test_cases = publicTestCases;
  }

  if (hiddenTestCases.length > 0) {
    problem.hidden_test_cases = hiddenTestCases;
  }

  return { problem };
}

/**
 * Download an Excel template for coding problems
 */
export function downloadCodingTemplate() {
  const templateData = [
    {
      "Problem Title": "Sum of Two Numbers",
      "Problem Statement":
        "Write a program that takes two integers as input and prints their sum.",
      "Input Format":
        "Two space-separated integers a and b (1 <= a, b <= 1000)",
      "Output Format": "A single integer representing the sum of a and b",
      "Constraints": "1 <= a, b <= 1000\nTime Limit: 1 second",
      "Sample Input": "5 3",
      "Sample Output": "8",
      "Difficulty": "easy",
      "Marks": 5,
      "Allowed Languages": "python,javascript,java,c,cpp",
      "Public Test Cases": '[{"input":"10 20","expected_output":"30"},{"input":"100 200","expected_output":"300"}]',
      "Hidden Test Cases": '[{"input":"1 1","expected_output":"2"}]',
    },
    {
      "Problem Title": "Fibonacci Sequence",
      "Problem Statement":
        "Write a program to find the nth Fibonacci number. The Fibonacci sequence starts with 0, 1 and each subsequent number is the sum of the previous two.",
      "Input Format": "A single integer n (1 <= n <= 50)",
      "Output Format": "The nth Fibonacci number",
      "Constraints":
        "1 <= n <= 50\nTime Limit: 1 second\nMemory Limit: 256 MB",
      "Sample Input": "6",
      "Sample Output": "8",
      "Difficulty": "medium",
      "Marks": 10,
      "Allowed Languages": "python,javascript,java,cpp",
      "Public Test Cases": '[{"input":"5","expected_output":"5"},{"input":"7","expected_output":"13"}]',
      "Hidden Test Cases": '[{"input":"10","expected_output":"55"}]',
    },
    {
      "Problem Title": "Reverse a String",
      "Problem Statement": "Write a program to reverse the given string.",
      "Input Format": "A single string s (1 <= length of s <= 10^5)",
      "Output Format": "The reversed string",
      "Constraints": "1 <= length <= 10^5\nNo spaces in the string",
      "Sample Input": "hello",
      "Sample Output": "olleh",
      "Difficulty": "easy",
      "Marks": 5,
      "Allowed Languages": "python,javascript,java",
      "Public Test Cases": '[{"input":"abc","expected_output":"cba"},{"input":"world","expected_output":"dlrow"}]',
      "Hidden Test Cases": '[{"input":"test","expected_output":"tset"}]',
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(templateData);

  // Set column widths for better readability
  worksheet["!cols"] = [
    { wch: 25 }, // Problem Title
    { wch: 50 }, // Problem Statement
    { wch: 40 }, // Input Format
    { wch: 40 }, // Output Format
    { wch: 40 }, // Constraints
    { wch: 25 }, // Sample Input
    { wch: 25 }, // Sample Output
    { wch: 12 }, // Difficulty
    { wch: 8 }, // Marks
    { wch: 30 }, // Allowed Languages
    { wch: 60 }, // Public Test Cases
    { wch: 60 }, // Hidden Test Cases
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Problems");

  XLSX.writeFile(workbook, "coding-problems-template.xlsx");
}
