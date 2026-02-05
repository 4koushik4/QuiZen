import { RequestHandler } from "express";
import { ProgrammingLanguage, TestCase } from "@shared/api";
import { exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs";
import * as path from "path";
import { nanoid } from "nanoid";

const execAsync = promisify(exec);
const writeFile = promisify(fs.writeFile);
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
  status: "AC" | "WA" | "TLE" | "MLE" | "RE" | "CE";
  timeTaken?: number;
  memoryUsed?: number;
  isHidden?: boolean;
}

export const handleExecuteCode: RequestHandler = async (req, res) => {
  const { code, language, testCases, questionId }: ExecuteCodeRequest =
    req.body;

  if (!code || !language || !testCases || !Array.isArray(testCases)) {
    return res.status(400).json({ error: "Invalid request" });
  }

  const results: TestResult[] = [];
  let passed = 0;

  const timestamp = Date.now();
  const requestId = nanoid(6);
  const fileExt = {
    python: ".py",
    javascript: ".js",
    java: ".java",
    c: ".c",
    cpp: ".cpp",
  }[language];

  // For Java, we MUST use Solution.java to match public class Solution
  const fileName =
    language === "java"
      ? `Solution_${requestId}.java`
      : `code_${requestId}${fileExt}`;
  const filePath = path.join(TEMP_DIR, fileName);
  const baseName = fileName.split(".")[0];

  try {
    // Write code to file
    await writeFile(filePath, code);

    // Compilation step (if needed)
    try {
      if (language === "java") {
        // We need to rename the file to Solution.java temporarily or change class name
        // For simplicity, let's assume class is Solution
        const renamedPath = path.join(TEMP_DIR, "Solution.java");
        await writeFile(renamedPath, code);
        await execAsync(`javac Solution.java`, { cwd: TEMP_DIR });
      } else if (language === "c") {
        await execAsync(`gcc "${fileName}" -o "${baseName}.out"`, {
          cwd: TEMP_DIR,
        });
      } else if (language === "cpp") {
        await execAsync(`g++ "${fileName}" -o "${baseName}.out"`, {
          cwd: TEMP_DIR,
        });
      }
    } catch (compileError: any) {
      return res.json({
        passed: 0,
        total: testCases.length,
        status: "CE",
        error: "Compilation Error: " + compileError.message,
        results: testCases.map((tc) => ({
          testCaseId: tc.id,
          passed: false,
          status: "CE",
          isHidden: tc.isHidden,
        })),
      });
    }

    // Execution step
    for (const testCase of testCases) {
      const timeLimit = testCase.timeLimit || 2000;
      let command = "";

      // Prepare stdin file to handle multiline input correctly
      const stdinPath = path.join(TEMP_DIR, `stdin_${requestId}.txt`);
      await writeFile(stdinPath, testCase.input);

      switch (language) {
        case "python":
          command = `python3 "${fileName}" < "stdin_${requestId}.txt"`;
          break;
        case "javascript":
          command = `node "${fileName}" < "stdin_${requestId}.txt"`;
          break;
        case "java":
          command = `java Solution < "stdin_${requestId}.txt"`;
          break;
        case "c":
        case "cpp":
          command = `./"${baseName}.out" < "stdin_${requestId}.txt"`;
          break;
      }

      const start = Date.now();
      try {
        const { stdout, stderr } = await execAsync(command, {
          cwd: TEMP_DIR,
          timeout: timeLimit,
          maxBuffer: 1024 * 1024 * 10, // 10MB buffer
        });

        const timeTaken = Date.now() - start;
        const actualOutput = stdout.trim();
        const expectedOutput = testCase.expectedOutput.trim();
        const isPassed = actualOutput === expectedOutput;

        if (isPassed) passed++;

        results.push({
          testCaseId: testCase.id,
          passed: isPassed,
          input: testCase.isHidden ? "[Hidden]" : testCase.input,
          expectedOutput: testCase.isHidden ? "[Hidden]" : expectedOutput,
          actualOutput: testCase.isHidden ? "[Hidden]" : actualOutput,
          error: stderr || undefined,
          status: isPassed ? "AC" : "WA",
          timeTaken,
          isHidden: testCase.isHidden,
        });
      } catch (execError: any) {
        const timeTaken = Date.now() - start;
        let status: TestResult["status"] = "RE";
        if (execError.killed && timeTaken >= timeLimit) {
          status = "TLE";
        }

        results.push({
          testCaseId: testCase.id,
          passed: false,
          input: testCase.isHidden ? "[Hidden]" : testCase.input,
          expectedOutput: testCase.isHidden
            ? "[Hidden]"
            : testCase.expectedOutput,
          status,
          error: execError.message,
          isHidden: testCase.isHidden,
        });
      }

      // Cleanup stdin
      try {
        await unlink(stdinPath);
      } catch (e) {}
    }

    // Cleanup files
    const cleanup = async () => {
      const files = [
        filePath,
        path.join(TEMP_DIR, `${baseName}.out`),
        path.join(TEMP_DIR, "Solution.class"),
        path.join(TEMP_DIR, "Solution.java"),
      ];
      for (const f of files) {
        try {
          if (fs.existsSync(f)) await unlink(f);
        } catch (e) {}
      }
    };
    await cleanup();

    return res.json({
      passed,
      total: testCases.length,
      results,
      language,
    });
  } catch (error: any) {
    console.error("Code execution error:", error);
    return res.status(500).json({ error: "Execution Engine Error" });
  }
};
