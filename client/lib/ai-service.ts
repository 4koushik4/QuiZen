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

  // ✅ READ BODY EXACTLY ONCE
  const data = await response.json();

  // ❌ handle error AFTER reading once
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
    throw new Error("Invalid AI response format");
  }

  return data as Question[];
}
