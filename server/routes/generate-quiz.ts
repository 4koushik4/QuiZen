import { RequestHandler } from "express";
import { Question, QuestionType } from "@shared/api";

interface QuizGenerationRequest {
  topic: string;
  difficulty: "easy" | "medium" | "hard";
  numQuestions: number;
  type: string;
}

export const handleGenerateQuiz: RequestHandler = async (req, res) => {
  try {
    console.log("Generate quiz request received:", {
      body: req.body,
      headers: req.headers,
    });

    const { topic, difficulty, numQuestions, type }: QuizGenerationRequest =
      req.body;

    if (!topic || !difficulty || !numQuestions || !type) {
      console.error("Missing required fields:", {
        topic,
        difficulty,
        numQuestions,
        type,
      });
      return res.status(400).json({
        error: "Missing required fields",
        details: `Missing: ${!topic ? "topic " : ""}${!difficulty ? "difficulty " : ""}${!numQuestions ? "numQuestions " : ""}${!type ? "type" : ""}`,
      });
    }

    console.log(
      `Generating quiz: ${numQuestions} ${difficulty} questions about "${topic}" (${type})`,
    );

    // Get GROQ API key from environment variables
    const groqApiKey = process.env.GROQ_API_KEY;

    if (!groqApiKey || groqApiKey.trim() === "") {
      console.error(
        "GROQ_API_KEY environment variable is not set or is empty",
      );
      console.error("Available env vars:", {
        hasGroqApiKey: !!process.env.GROQ_API_KEY,
        hasGroqApiUrl: !!process.env.GROQ_API_URL,
        nodeEnv: process.env.NODE_ENV,
      });
      return res.status(500).json({
        error: "AI quiz generation is not configured",
        details:
          "GROQ_API_KEY environment variable must be set on the server. Please check Vercel/Netlify environment variables.",
      });
    }

    const prompt = `You are an expert quiz creator. Generate exactly ${numQuestions} high-quality multiple-choice quiz questions about "${topic}" with ${difficulty} difficulty level. The quiz type is ${type}.

IMPORTANT REQUIREMENTS:
- Each question must be unique, factually accurate, and well-structured
- Provide exactly 4 options per question (labeled A, B, C, D)
- Make options plausible and challenging - avoid obviously wrong answers
- For ${difficulty} difficulty: ${difficulty === "easy" ? "use basic concepts and straightforward questions" : difficulty === "medium" ? "include moderate complexity requiring some knowledge" : "create challenging questions requiring deep understanding"}
- For ${type} type: ${type === "interview" ? "focus on practical, job-relevant questions that test real-world knowledge" : "create educational questions suitable for learning and assessment"}

Return ONLY a valid JSON array (no markdown, no code blocks, no explanations) with this exact structure:
[
  {
    "id": "q1",
    "type": "mcq",
    "text": "Your question text here?",
    "options": ["First option text", "Second option text", "Third option text", "Fourth option text"],
    "correctAnswer": "A",
    "points": ${difficulty === "easy" ? 1 : difficulty === "medium" ? 2 : 3},
    "negativeMarking": 0,
    "difficulty": "${difficulty}"
  }
]

Generate ${numQuestions} questions now.`;

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${groqApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          // Using llama-3.3-70b-versatile (recommended replacement for decommissioned models)
          model: "llama-3.3-70b-versatile",
          messages: [
            {
              role: "system",
              content:
                "You are an expert quiz generator. You MUST respond with ONLY valid JSON array format. No markdown code blocks, no explanations, no additional text - just the raw JSON array.",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
          temperature: 0.8,
          max_tokens: 4000,
        }),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        "Groq API error:",
        response.status,
        response.statusText,
        errorText.substring(0, 500),
      );
      throw new Error(
        `Groq API error (${response.status} ${response.statusText}): ${errorText.substring(0, 300)}`,
      );
    }

    let data;
    const contentType = response.headers.get("content-type");

    try {
      // Verify content-type is JSON before parsing
      if (!contentType?.includes("application/json")) {
        const responseText = await response.text();
        console.error(
          `Expected JSON response from Groq, but got ${contentType || "unknown content-type"}:`,
          responseText.substring(0, 500),
        );
        throw new Error(
          `Groq API returned ${contentType || "non-JSON"} content instead of JSON. This typically indicates a server error or rate limiting.`,
        );
      }

      data = await response.json();
    } catch (jsonError) {
      if (jsonError instanceof SyntaxError) {
        console.error(
          "Failed to parse Groq API response as JSON - SyntaxError:",
          jsonError.message,
        );
        throw new Error(
          `Groq API returned invalid JSON: ${jsonError.message}. The API may be experiencing issues.`,
        );
      }
      // Re-throw non-parse errors
      throw jsonError;
    }

    console.log("Groq API response structure:", {
      hasChoices: !!data.choices,
      choicesLength: data.choices?.length,
      firstChoice: data.choices?.[0],
    });

    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      console.error(
        "No content in AI response:",
        JSON.stringify(data, null, 2),
      );
      throw new Error(
        "No content received from AI. Response: " + JSON.stringify(data),
      );
    }

    // Parse the AI response
    let questions: Question[];
    try {
      // Clean the content - remove markdown code blocks if present
      let cleanedContent = content.trim();

      // Remove markdown code blocks
      cleanedContent = cleanedContent
        .replace(/```json\s*/g, "")
        .replace(/```\s*/g, "");

      // Try to extract JSON array from the response
      const jsonMatch = cleanedContent.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        try {
          questions = JSON.parse(jsonMatch[0]);
        } catch (e) {
          console.error(
            "Failed to parse extracted JSON:",
            jsonMatch[0].substring(0, 500),
          );
          throw e;
        }
      } else {
        // Try parsing the whole content
        try {
          questions = JSON.parse(cleanedContent);
        } catch (e) {
          console.error(
            "Failed to parse full content:",
            cleanedContent.substring(0, 500),
          );
          throw new Error(
            `Could not find valid JSON in AI response. Content starts with: ${cleanedContent.substring(0, 100)}`,
          );
        }
      }

      // Validate it's an array
      if (!Array.isArray(questions)) {
        throw new Error("AI response is not an array of questions");
      }
    } catch (parseError) {
      console.error("Failed to parse AI response:", content.substring(0, 500));
      console.error("Parse error:", parseError);
      throw new Error(
        `Invalid response format from AI: ${parseError instanceof Error ? parseError.message : "Unknown error"}`,
      );
    }

    // Validate and format questions
    const formattedQuestions: Question[] = questions
      .filter((q) => q && q.text) // Filter out invalid questions
      .map((q, index) => {
        const questionText = q.text || `Question ${index + 1} about ${topic}`;
        const options =
          Array.isArray(q.options) && q.options.length === 4
            ? q.options.filter((opt) => opt && opt.trim() !== "") // Filter out empty options
            : ["Option A", "Option B", "Option C", "Option D"];

        // Ensure we have 4 options
        while (options.length < 4) {
          options.push(`Option ${String.fromCharCode(65 + options.length)}`);
        }

        // Convert letter-based correctAnswer (A, B, C, D) to actual option text
        let correctAnswer = q.correctAnswer || "A";
        if (
          typeof correctAnswer === "string" &&
          /^[A-D]$/i.test(correctAnswer)
        ) {
          const letterIndex = correctAnswer.toUpperCase().charCodeAt(0) - 65; // A=0, B=1, C=2, D=3
          if (
            letterIndex >= 0 &&
            letterIndex < options.length &&
            options[letterIndex]
          ) {
            correctAnswer = options[letterIndex];
          } else {
            correctAnswer = options[0] || "Option A";
          }
        }

        return {
          id: q.id || Math.random().toString(36).substr(2, 9),
          type: (q.type || "mcq") as QuestionType,
          text: questionText,
          options: options.slice(0, 4), // Ensure exactly 4 options
          correctAnswer: correctAnswer || options[0] || "Option A",
          points:
            q.points ||
            (difficulty === "easy" ? 1 : difficulty === "medium" ? 2 : 3),
          negativeMarking: q.negativeMarking || 0,
          difficulty: q.difficulty || difficulty,
        };
      });

    // Ensure we have the requested number of questions
    if (formattedQuestions.length === 0) {
      throw new Error("No valid questions were generated from the AI response");
    }

    if (formattedQuestions.length < numQuestions) {
      console.warn(
        `Generated ${formattedQuestions.length} questions, requested ${numQuestions}`,
      );
    }

    console.log(
      `Successfully generated ${formattedQuestions.length} questions`,
    );
    res.json(formattedQuestions);
  } catch (error) {
    console.error("Error in generate-quiz endpoint:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    console.error("Error details:", {
      message: errorMessage,
      stack: error instanceof Error ? error.stack : undefined,
    });
    res.status(500).json({
      error: "Failed to generate quiz questions",
      details: errorMessage,
    });
  }
};
