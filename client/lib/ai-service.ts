import { Question, QuestionType } from "@shared/api";

export async function generateQuizWithAI(
  topic: string,
  difficulty: string,
  numQuestions: number,
  type: string,
): Promise<Question[]> {
  console.log(
    `Generating ${numQuestions} ${difficulty} questions for ${topic} (${type})...`,
  );

  try {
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

    if (!response.ok) {
      let errorMessage = `${response.status} ${response.statusText}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.details || errorData.error || errorMessage;
        console.error("API error response:", errorData);
      } catch {
        const errorText = await response.text();
        errorMessage = errorText || errorMessage;
        console.error("API error response (text):", errorText);
      }
      throw new Error(errorMessage);
    }

    const questions = await response.json();
    return questions;
  } catch (error) {
    console.error("Error generating quiz:", error);
    throw new Error(`Failed to generate quiz: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
