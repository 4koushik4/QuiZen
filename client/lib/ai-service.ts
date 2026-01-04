import { Question } from "@shared/api";

export async function generateQuizWithAI(
  topic: string,
  difficulty: string,
  numQuestions: number,
  type: string,
): Promise<Question[]> {
  console.log(
    `Generating ${numQuestions} ${difficulty} questions for ${topic} (${type})...`,
  );

  const response = await fetch("/api/generate-quiz", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      topic,
      difficulty,
      numQuestions,
      type,
    }),
  });

  // ✅ Safely read and parse response body
  let data;
  const contentType = response.headers.get("content-type");

  try {
    // Only attempt JSON parsing if content-type is JSON
    if (contentType?.includes("application/json")) {
      data = await response.json();
    } else {
      // If not JSON, read as text and provide detailed error
      const textContent = await response.text();
      console.error(`Non-JSON response (${contentType}):`, textContent.substring(0, 500));
      throw new Error(
        `Server returned ${contentType || "unknown content type"} instead of JSON. Status: ${response.status} ${response.statusText}`
      );
    }
  } catch (parseError) {
    // Handle JSON parse errors
    if (parseError instanceof SyntaxError) {
      console.error("Failed to parse JSON response:", parseError.message);
      throw new Error(
        `Invalid JSON response from server: ${parseError.message}. This may indicate a server error or network issue.`
      );
    }
    // Re-throw non-parse errors
    throw parseError;
  }

  // ❌ Handle error responses
  if (!response.ok) {
    const message =
      data?.details ||
      data?.error ||
      `${response.status} ${response.statusText}`;

    console.error("API error response:", data);
    throw new Error(message);
  }

  // ✅ Validate format
  if (!Array.isArray(data)) {
    console.error("Invalid AI response format:", data);
    throw new Error("Invalid AI response format: expected array of questions");
  }

  return data as Question[];
}
