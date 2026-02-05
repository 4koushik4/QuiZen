import path from "path";
import fs from "fs";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { handleGenerateQuiz } from "./routes/generate-quiz";
import { handleExecuteCode } from "./routes/execute-code";

// Coding tests routes
import {
  createCodingTest,
  getCodingTests,
  getCodingTest,
  getCodingTestByCode,
  updateCodingTest,
  updateTestStatus,
  deleteCodingTest,
} from "./routes/coding-tests";
import {
  createProblem,
  getProblems,
  getProblem,
  updateProblem,
  deleteProblem,
  createPublicTestCase,
  createHiddenTestCase,
  deleteTestCase,
} from "./routes/coding-problems";
import {
  submitCode,
  getSubmission,
  getUserSubmissions,
  getTestSubmissions,
  forceSubmitAll,
} from "./routes/submissions";
import {
  joinTest,
  getParticipants,
  getParticipantDetails,
  logSessionEvent,
  getSessionAudit,
  updateParticipantScore,
} from "./routes/participants";
import {
  getTestAnalytics,
  getRankings,
  getProblemAnalytics,
  exportResultsCSV,
  getStudentResults,
} from "./routes/analytics";

// Middleware to extract user ID from header or query params
const getUserIdMiddleware = (
  req: express.Request,
  _res: express.Response,
  next: express.NextFunction,
) => {
  // Extract from x-user-id header (set by frontend)
  const userIdFromHeader = req.headers["x-user-id"];
  if (userIdFromHeader) {
    // Header already set, keep it
    next();
    return;
  }

  // Extract from query params
  const userIdFromQuery = req.query.userId as string;
  if (userIdFromQuery) {
    req.headers["x-user-id"] = userIdFromQuery;
    next();
    return;
  }

  // Fallback to test user for development
  req.headers["x-user-id"] = "test-user";
  next();
};

export async function createServer() {
  // Load dotenv at runtime to avoid bundlers pulling it into ESM build step
  try {
    const envLocal = path.resolve(process.cwd(), ".env.local");
    const dotenv = await import("dotenv");
    if (fs.existsSync(envLocal)) {
      dotenv.config({ path: envLocal });
    } else {
      dotenv.config();
    }
  } catch (err) {
    // ignore dotenv load errors in environments where it's unnecessary
  }

  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(getUserIdMiddleware);

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);
  app.post("/api/generate-quiz", handleGenerateQuiz);
  app.post("/api/execute-code", handleExecuteCode);

  // ===== CODING TESTS ROUTES =====

  // Tests CRUD
  app.post("/api/coding-tests", createCodingTest);
  app.get("/api/coding-tests", getCodingTests);
  app.get("/api/coding-tests/:testId", getCodingTest);
  app.get("/api/coding-tests/code/:joinCode", getCodingTestByCode);
  app.put("/api/coding-tests/:testId", updateCodingTest);
  app.patch("/api/coding-tests/:testId/status", updateTestStatus);
  app.delete("/api/coding-tests/:testId", deleteCodingTest);

  // Problems
  app.post("/api/coding-tests/:testId/problems", createProblem);
  app.get("/api/coding-tests/:testId/problems", getProblems);
  app.get("/api/problems/:problemId", getProblem);
  app.put("/api/problems/:problemId", updateProblem);
  app.delete("/api/problems/:problemId", deleteProblem);

  // Test Cases
  app.post("/api/problems/:problemId/public-test-cases", createPublicTestCase);
  app.post("/api/problems/:problemId/hidden-test-cases", createHiddenTestCase);
  app.delete("/api/test-cases/:testCaseId/:caseType", deleteTestCase);

  // Submissions & Code Execution
  app.post("/api/submissions/execute", submitCode);
  app.get("/api/submissions/:submissionId", getSubmission);
  app.get("/api/problems/:problemId/submissions", getUserSubmissions);
  app.get("/api/coding-tests/:testId/submissions", getTestSubmissions);
  app.post("/api/coding-tests/:testId/force-submit", forceSubmitAll);

  // Participants
  app.post("/api/join-coding-test", joinTest);
  app.get("/api/coding-tests/:testId/participants", getParticipants);
  app.get("/api/participants/:participantId", getParticipantDetails);
  app.post("/api/participants/:participantId/session-event", logSessionEvent);
  app.get("/api/participants/:participantId/audit", getSessionAudit);
  app.patch("/api/participants/:participantId/score", updateParticipantScore);

  // Analytics
  app.get("/api/coding-tests/:testId/analytics", getTestAnalytics);
  app.get("/api/coding-tests/:testId/rankings", getRankings);
  app.get("/api/problems/:problemId/analytics", getProblemAnalytics);
  app.get("/api/coding-tests/:testId/export-csv", exportResultsCSV);
  app.get("/api/coding-tests/:testId/student-results", getStudentResults);

  return app;
}
