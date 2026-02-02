import { RequestHandler } from "express";
import { Question, QuestionType, Option } from "@shared/api";
import { nanoid } from "nanoid";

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
      console.error("GROQ_API_KEY environment variable is not set or is empty");
      return res.status(500).json({
        error: "AI quiz generation is not configured",
        details: "GROQ_API_KEY environment variable must be set on the server",
      });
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

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${groqApiKey}`,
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
      if (!contentType?.includes("application/json")) {
        const responseText = await response.text();
        console.error(
          `Expected JSON response from Groq, but got ${contentType || "unknown content-type"}:`,
          responseText.substring(0, 500),
        );
        throw new Error(
          `Groq API returned ${contentType || "non-JSON"} content instead of JSON`,
        );
      }

      data = await response.json();
    } catch (jsonError) {
      if (jsonError instanceof SyntaxError) {
        console.error(
          "Failed to parse Groq API response as JSON - SyntaxError:",
          jsonError.message,
        );
        throw new Error(`Groq API returned invalid JSON: ${jsonError.message}`);
      }
      throw jsonError;
    }

    console.log("Groq API response structure:", {
      hasChoices: !!data.choices,
      choicesLength: data.choices?.length,
    });

    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      console.error(
        "No content in AI response:",
        JSON.stringify(data, null, 2),
      );
      throw new Error("No content received from AI");
    }

    // Log raw AI response for debugging
    console.log("🤖 AI RESPONSE (first 500 chars):", content.substring(0, 500));

    // Parse the AI response
    let questions: any[];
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
            `Could not find valid JSON in AI response. Content: ${cleanedContent.substring(0, 200)}`,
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
    const formattedQuestions: Question[] = questions.map((q, index) => {
      // Ensure text field is present and non-empty
      const text =
        (typeof q.text === "string" && q.text.trim().length > 0
          ? q.text
          : null) ||
        (typeof q.question === "string" && q.question.trim().length > 0
          ? q.question
          : null) ||
        `Question ${index + 1}`;

      // Ensure options are valid (as strings first)
      let optionTexts: string[] = [];
      if (Array.isArray(q.options) && q.options.length >= 4) {
        optionTexts = q.options
          .slice(0, 4)
          .map((o: any) => (typeof o === "string" ? o.trim() : String(o)))
          .filter((o: string) => o.length > 0);
      }

      // Fallback options if needed
      if (optionTexts.length < 4) {
        optionTexts = ["Option A", "Option B", "Option C", "Option D"];
      }

      // Convert string options to Option objects with IDs
      const optionObjects: Option[] = optionTexts.map((text) => ({
        id: nanoid(9),
        text,
      }));

      // Ensure correctAnswer is valid
      let correctAnswer = q.correctAnswer;
      if (typeof correctAnswer === "string") {
        correctAnswer = correctAnswer.trim();
      }

      // Find the matching option ID (if correctAnswer matches option text, use that option's ID)
      let correctAnswerId = optionObjects[0].id;
      const matchingOption = optionObjects.find(
        (opt) => opt.text === correctAnswer,
      );
      if (matchingOption) {
        correctAnswerId = matchingOption.id;
      }

      return {
        id: q.id || `q${index + 1}`,
        type: "mcq" as QuestionType,
        text: text || `Question ${index + 1}`,
        options: optionObjects,
        correctAnswer: correctAnswerId,
        points: Number(q.points) || 1,
        negativeMarking: Number(q.negativeMarking) || 0,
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
      `✅ Successfully generated ${formattedQuestions.length} questions`,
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
