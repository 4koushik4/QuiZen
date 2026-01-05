import type { VercelRequest, VercelResponse } from "@vercel/node";

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { topic, difficulty, numQuestions, type } = req.body;

    if (!topic || !difficulty || !numQuestions || !type) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const GROQ_API_KEY = process.env.GROQ_API_KEY;
    if (!GROQ_API_KEY) {
      return res.status(500).json({ error: "GROQ_API_KEY not set" });
    }

    const prompt = `
Generate exactly ${numQuestions} ${difficulty} multiple-choice questions about "${topic}".
Return ONLY a JSON array. No text, no markdown.
`;

    const groqResponse = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            { role: "system", content: "Return only valid JSON array." },
            { role: "user", content: prompt },
          ],
          temperature: 0.7,
        }),
      }
    );

    const data = await groqResponse.json();
    const content = data?.choices?.[0]?.message?.content;

    if (!content) {
      return res.status(500).json({ error: "Empty AI response" });
    }

    const match = content.match(/\[[\s\S]*\]/);
    if (!match) {
      return res.status(500).json({
        error: "AI did not return valid JSON",
        raw: content,
      });
    }

    const questions = JSON.parse(match[0]);
    return res.status(200).json(questions);

  } catch (err: any) {
    console.error("AI generation error:", err);
    return res.status(500).json({
      error: "Failed to generate quiz",
      details: err.message,
    });
  }
}
