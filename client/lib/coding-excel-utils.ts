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

export interface TestConfig {
  title: string;
  description: string;
  duration_minutes: number;
  start_time: string;
  end_time: string;
  attempt_limit: number;
  lock_after_start: boolean;
  tab_switch_detection: boolean;
  copy_paste_restricted: boolean;
}

export interface ParsedExcelData {
  testConfig?: TestConfig;
  problems: Problem[];
  error?: string;
}

/**
 * Parse test configuration from Excel sheet
 */
export function parseTestConfigSheet(data: any[]): { config?: TestConfig; error?: string } {
  if (!data || data.length === 0) {
    return { error: "Test Configuration sheet is empty" };
  }

  const row = data[0]; // Should have only one row

  const title = String(row["Test Title"] || "").trim();
  const description = String(row["Description"] || "").trim();
  const durationStr = String(row["Duration (minutes)"] || "120").trim();
  const startTimeStr = String(row["Start Time"] || "").trim();
  const endTimeStr = String(row["End Time"] || "").trim();
  const attemptLimitStr = String(row["Attempt Limit"] || "1").trim();

  // Validation
  if (!title) {
    return { error: "Test Title is required in Test Config sheet" };
  }

  const duration = parseInt(durationStr, 10);
  if (isNaN(duration) || duration <= 0) {
    return { error: "Duration must be a positive number" };
  }

  if (!startTimeStr || !endTimeStr) {
    return { error: "Start Time and End Time are required" };
  }

  const attemptLimit = parseInt(attemptLimitStr, 10);
  if (isNaN(attemptLimit) || attemptLimit <= 0) {
    return { error: "Attempt Limit must be a positive number" };
  }

  // Parse boolean fields
  const lockAfterStart = String(row["Lock After Start"] || "No").toLowerCase() === "yes";
  const tabSwitchDetection = String(row["Tab Switch Detection"] || "Yes").toLowerCase() === "yes";
  const copyPasteRestricted = String(row["Copy Paste Restricted"] || "No").toLowerCase() === "yes";

  const config: TestConfig = {
    title,
    description,
    duration_minutes: duration,
    start_time: startTimeStr,
    end_time: endTimeStr,
    attempt_limit: attemptLimit,
    lock_after_start: lockAfterStart,
    tab_switch_detection: tabSwitchDetection,
    copy_paste_restricted: copyPasteRestricted,
  };

  return { config };
}

/**
 * Parse Excel file and extract test configuration + coding problems from single sheet
 */
export async function parseExcelCodingProblems(
  file: File,
): Promise<ParsedExcelData> {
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

    // Read the first sheet (should be "Coding Exam" or similar)
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json<CodingExcelRow>(sheet, {
      defval: "",
    });

    if (!Array.isArray(data) || data.length === 0) {
      return { problems: [], error: "No data found in Excel sheet" };
    }

    let testConfig: TestConfig | undefined;
    const problems: Problem[] = [];
    const errors: string[] = [];

    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      const rowNumber = i + 2; // +2 because row 1 is header

      // Check if this is the test config row (first row with data)
      if (
        i === 0 &&
        String(row["Problem Title"] || "").includes("TEST CONFIG ROW")
      ) {
        // Parse test configuration
        const { config, error: configError } = parseTestConfigSheet([row]);
        if (configError) {
          errors.push(`Test Config Row: ${configError}`);
        }
        if (config) {
          testConfig = config;
        }
        continue; // Skip to next row
      }

      // Skip empty separator row
      if (!row["Problem Title"] || String(row["Problem Title"]).trim() === "") {
        continue;
      }

      // Skip the "PROBLEMS" header row
      if (String(row["Problem Title"] || "").includes("PROBLEMS")) {
        continue;
      }

      // Parse as problem
      try {
        const parsed = parseCodingExcelRow(row, rowNumber);
        if (parsed.error) {
          errors.push(`Row ${rowNumber}: ${parsed.error}`);
        } else if (parsed.problem) {
          problems.push(parsed.problem);
        }
      } catch (error: any) {
        errors.push(`Row ${rowNumber}: ${error.message}`);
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

    return { testConfig, problems };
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
 * Download an Excel template for coding problems with test configuration in single sheet
 */
export function downloadCodingTemplate() {
  const startTime = new Date(Date.now() + 86400000).toISOString().slice(0, 16);
  const endTime = new Date(Date.now() + 86400000 + 7200000).toISOString().slice(0, 16);

  const templateData = [
    // Header section with test configuration
    {
      "Test Title": "Data Structures Assessment",
      "Description": "Comprehensive assessment covering arrays, linked lists, and trees",
      "Duration (minutes)": 120,
      "Start Time": startTime,
      "End Time": endTime,
      "Attempt Limit": 1,
      "Lock After Start": "Yes",
      "Tab Switch Detection": "Yes",
      "Copy Paste Restricted": "No",
      "Problem Title": "TEST CONFIG ROW - Fill this row with your test settings",
      "Problem Statement": "",
      "Input Format": "",
      "Output Format": "",
      "Constraints": "",
      "Sample Input": "",
      "Sample Output": "",
      "Difficulty": "",
      "Marks": "",
      "Allowed Languages": "",
      "Public Test Cases": "",
      "Hidden Test Cases": "",
    },
    // Empty row for separation
    {
      "Test Title": "",
      "Description": "",
      "Duration (minutes)": "",
      "Start Time": "",
      "End Time": "",
      "Attempt Limit": "",
      "Lock After Start": "",
      "Tab Switch Detection": "",
      "Copy Paste Restricted": "",
      "Problem Title": "PROBLEMS - Fill from here below",
      "Problem Statement": "",
      "Input Format": "",
      "Output Format": "",
      "Constraints": "",
      "Sample Input": "",
      "Sample Output": "",
      "Difficulty": "",
      "Marks": "",
      "Allowed Languages": "",
      "Public Test Cases": "",
      "Hidden Test Cases": "",
    },
    // Example Problem 1
    {
      "Test Title": "",
      "Description": "",
      "Duration (minutes)": "",
      "Start Time": "",
      "End Time": "",
      "Attempt Limit": "",
      "Lock After Start": "",
      "Tab Switch Detection": "",
      "Copy Paste Restricted": "",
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
    // Example Problem 2
    {
      "Test Title": "",
      "Description": "",
      "Duration (minutes)": "",
      "Start Time": "",
      "End Time": "",
      "Attempt Limit": "",
      "Lock After Start": "",
      "Tab Switch Detection": "",
      "Copy Paste Restricted": "",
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
    // Example Problem 3
    {
      "Test Title": "",
      "Description": "",
      "Duration (minutes)": "",
      "Start Time": "",
      "End Time": "",
      "Attempt Limit": "",
      "Lock After Start": "",
      "Tab Switch Detection": "",
      "Copy Paste Restricted": "",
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
    { wch: 20 }, // Test Title
    { wch: 50 }, // Description
    { wch: 18 }, // Duration
    { wch: 20 }, // Start Time
    { wch: 20 }, // End Time
    { wch: 15 }, // Attempt Limit
    { wch: 18 }, // Lock After Start
    { wch: 18 }, // Tab Switch Detection
    { wch: 20 }, // Copy Paste Restricted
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
  XLSX.utils.book_append_sheet(workbook, worksheet, "Coding Exam");

  XLSX.writeFile(workbook, "coding-exam-template.xlsx");
}
