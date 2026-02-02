import { RequestHandler } from "express";
import { ProgrammingLanguage, TestCase } from "@shared/api";
import { exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs";
import * as path from "path";

const execAsync = promisify(exec);
const writeFile = promisify(fs.writeFile);
const readFile = promisify(fs.readFile);
const unlink = promisify(fs.unlink);

// Temporary directory for code execution
const TEMP_DIR = path.join(process.cwd(), "temp-code-execution");

// Create temp directory if it doesn't exist
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

interface ExecuteCodeRequest {
  code: string;
  language: ProgrammingLanguage;
  testCases: TestCase[];
  questionId: string;
}

interface TestResult {
  testCaseId: string;
  passed: boolean;
  input: string;
  expectedOutput: string;
  actualOutput?: string;
  error?: string;
}

export const handleExecuteCode: RequestHandler = async (req, res) => {
  const { code, language, testCases, questionId }: ExecuteCodeRequest =
    req.body;

  // Validation
  if (!code || !language || !testCases || !Array.isArray(testCases)) {
    return res.status(400).json({
      error: "Invalid request",
      details: "code, language, and testCases are required",
    });
  }

  const results: TestResult[] = [];
  let passed = 0;
  const total = testCases.length;

  try {
    // Generate unique filename
    const timestamp = Date.now();
    const fileExt = {
      python: ".py",
      javascript: ".js",
      java: ".java",
      c: ".c",
      cpp: ".cpp",
    }[language];

    const fileName = `code_${questionId}_${timestamp}${fileExt}`;
    const filePath = path.join(TEMP_DIR, fileName);

    // Write code to file
    await writeFile(filePath, code);

    // Execute for each test case
    for (const testCase of testCases) {
      try {
        let command = "";
        let timeout = 10000; // 10 seconds

        switch (language) {
          case "python":
            command = `echo "${testCase.input}" | python3 "${filePath}"`;
            break;

          case "javascript":
            command = `echo "${testCase.input}" | node "${filePath}"`;
            break;

          case "java":
            // Compile first
            const className = "Main";
            const javaFilePath = filePath.replace(".java", ".java");
            const compiledPath = path.join(TEMP_DIR, `${className}.class`);
            await execAsync(`javac "${javaFilePath}"`, { cwd: TEMP_DIR });
            command = `echo "${testCase.input}" | java -cp "${TEMP_DIR}" ${className}`;
            break;

          case "c":
            const cExe = filePath.replace(".c", "");
            await execAsync(`gcc "${filePath}" -o "${cExe}"`);
            command = `echo "${testCase.input}" | "${cExe}"`;
            break;

          case "cpp":
            const cppExe = filePath.replace(".cpp", "");
            await execAsync(`g++ "${filePath}" -o "${cppExe}"`);
            command = `echo "${testCase.input}" | "${cppExe}"`;
            break;
        }

        // Execute with timeout
        const { stdout, stderr } = await execAsync(command, { timeout });
        const actualOutput = stdout.trim();
        const expectedOutput = testCase.expectedOutput.trim();

        const testPassed = actualOutput === expectedOutput;

        if (testPassed) {
          passed++;
        }

        results.push({
          testCaseId: testCase.id,
          passed: testPassed,
          input: testCase.input,
          expectedOutput,
          actualOutput,
          error: stderr || undefined,
        });
      } catch (execError: any) {
        results.push({
          testCaseId: testCase.id,
          passed: false,
          input: testCase.input,
          expectedOutput: testCase.expectedOutput,
          error:
            execError.message || "Execution failed (timeout or runtime error)",
        });
      }
    }

    // Cleanup
    try {
      await unlink(filePath);
    } catch (e) {
      // Ignore cleanup errors
    }

    return res.json({
      passed,
      total,
      results,
      language,
    });
  } catch (error: any) {
    console.error("Code execution error:", error);
    return res.status(500).json({
      error: "Code execution failed",
      details: error.message || "Unknown error",
    });
  }
};
