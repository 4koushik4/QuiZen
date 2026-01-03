import type { VercelRequest, VercelResponse } from "@vercel/node";
import { handleGenerateQuiz } from "../server/routes/generate-quiz";

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  return handleGenerateQuiz(req as any, res as any);
}
