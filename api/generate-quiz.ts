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

    const systemPrompt = `You are an expert quiz creator. Your job is to generate high-quality multiple-choice questions.

CRITICAL: You MUST respond with ONLY a valid JSON array. No markdown, no code blocks, no explanations.

The JSON structure MUST be:
[
  {
    "id": "q1",
    "type": "mcq",
    "text": "Clear, well-formed question text here?",
    "options": ["Option A text", "Option B text", "Option C text", "Option D text"],
    "correctAnswer": "Option A text",
    "points": 1,
    "negativeMarking": 0,
    "difficulty": "medium"
  }
]

REQUIREMENTS:
- Each "text" field MUST be a complete, grammatically correct question
- Each "options" array MUST have exactly 4 distinct strings
- The "correctAnswer" MUST be one of the options (the exact text)
- All fields must be present and non-empty`;

    const userPrompt = `Generate exactly ${numQuestions} ${difficulty} multiple-choice quiz questions about "${topic}".
${type === "interview" ? "These should be job interview questions testing practical knowledge." : "These should be educational/learning assessment questions."}

IMPORTANT:
- Each question text must be clear and complete
- All 4 options must be filled with meaningful text
- The correctAnswer must match one of the option texts exactly
- Generate a valid JSON array with NO additional text`;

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
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          temperature: 0.7,
          max_tokens: 4000,
        }),
      }
    );

    if (!groqResponse.ok) {
      const errorText = await groqResponse.text();
      console.error("Groq API error:", groqResponse.status, errorText);
      return res.status(500).json({
        error: `Groq API failed: ${groqResponse.status}`,
        details: errorText.substring(0, 200),
      });
    }

    const responseData = await groqResponse.json();
    const content = responseData?.choices?.[0]?.message?.content;

    if (!content) {
      console.error("Empty AI response:", responseData);
      return res.status(500).json({ error: "Empty AI response" });
    }

    // Log raw AI response for debugging
    console.log("🤖 AI RESPONSE:", content.substring(0, 500));

    // Extract JSON from response
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      console.error("Failed to extract JSON from:", content.substring(0, 300));
      return res.status(500).json({
        error: "Invalid JSON format from AI",
        hint: "AI response should start with [ and end with ]",
      });
    }

    let questions;
    try {
      questions = JSON.parse(jsonMatch[0]);
    } catch (parseErr) {
      console.error("JSON parse error:", parseErr);
      return res.status(500).json({
        error: "Failed to parse AI response as JSON",
        details: (parseErr as Error).message,
      });
    }

    if (!Array.isArray(questions)) {
      return res.status(500).json({ error: "AI response is not an array" });
    }

    // Validate and fix questions
    const validQuestions = questions.map((q: any, idx: number) => {
      // Ensure text field is present and non-empty
      const text =
        (typeof q.text === "string" && q.text.trim().length > 0
          ? q.text
          : null) ||
        (typeof q.question === "string" && q.question.trim().length > 0
          ? q.question
          : null) ||
        `Question ${idx + 1}`;

      // Ensure options are valid
      let options = [];
      if (Array.isArray(q.options) && q.options.length >= 4) {
        options = q.options
          .slice(0, 4)
          .map((o: any) => (typeof o === "string" ? o.trim() : String(o)))
          .filter((o: string) => o.length > 0);
      }

      // Fallback options if needed
      if (options.length < 4) {
        options = [
          "Option A",
          "Option B",
          "Option C",
          "Option D",
        ];
      }

      // Ensure correctAnswer is valid
      let correctAnswer = q.correctAnswer;
      if (typeof correctAnswer === "string") {
        correctAnswer = correctAnswer.trim();
      }

      // If correctAnswer doesn't match an option, use first option
      if (!options.includes(correctAnswer)) {
        correctAnswer = options[0];
      }

      return {
        id: q.id || `q${idx + 1}`,
        type: "mcq",
        text: text || `Question ${idx + 1}`,
        options,
        correctAnswer,
        points: Number(q.points) || 1,
        negativeMarking: Number(q.negativeMarking) || 0,
        difficulty: q.difficulty || difficulty,
      };
    });

    console.log(`✅ Generated ${validQuestions.length} questions`);
    return res.status(200).json(validQuestions);
  } catch (err: any) {
    console.error("AI generation error:", err);
    return res.status(500).json({
      error: "Failed to generate quiz",
      details: err.message,
    });
  }
}
