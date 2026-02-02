import path from "path";
import fs from "fs";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { handleGenerateQuiz } from "./routes/generate-quiz";
import { handleExecuteCode } from "./routes/execute-code";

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

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);
  app.post("/api/generate-quiz", handleGenerateQuiz);
  app.post("/api/execute-code", handleExecuteCode);

  return app;
}
