/**
 * Calculate text similarity between two strings
 * Returns a percentage (0-100) indicating how similar the texts are
 * Uses a combination of:
 * 1. Keyword matching
 * 2. Levenshtein distance (edit distance)
 * 3. Cosine similarity of word vectors
 */

/**
 * Calculate Levenshtein distance between two strings
 * Lower distance = more similar
 */
function levenshteinDistance(str1: string, str2: string): number {
  const track = Array(str2.length + 1)
    .fill(null)
    .map(() => Array(str1.length + 1).fill(0));

  for (let i = 0; i <= str1.length; i += 1) {
    track[0][i] = i;
  }
  for (let j = 0; j <= str2.length; j += 1) {
    track[j][0] = j;
  }

  for (let j = 1; j <= str2.length; j += 1) {
    for (let i = 1; i <= str1.length; i += 1) {
      const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
      track[j][i] = Math.min(
        track[j][i - 1] + 1, // deletion
        track[j - 1][i] + 1, // insertion
        track[j - 1][i - 1] + indicator, // substitution
      );
    }
  }

  return track[str2.length][str1.length];
}

/**
 * Convert text to word vector (simple bag of words)
 */
function getWordVector(text: string): Map<string, number> {
  const words = text
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2); // Filter out small words

  const vector = new Map<string, number>();
  words.forEach((word) => {
    vector.set(word, (vector.get(word) || 0) + 1);
  });

  return vector;
}

/**
 * Calculate cosine similarity between two word vectors
 */
function cosineSimilarity(
  vec1: Map<string, number>,
  vec2: Map<string, number>,
): number {
  let dotProduct = 0;
  let magnitude1 = 0;
  let magnitude2 = 0;

  // Calculate dot product and magnitudes
  const allWords = new Set([...vec1.keys(), ...vec2.keys()]);

  allWords.forEach((word) => {
    const val1 = vec1.get(word) || 0;
    const val2 = vec2.get(word) || 0;

    dotProduct += val1 * val2;
    magnitude1 += val1 * val1;
    magnitude2 += val2 * val2;
  });

  magnitude1 = Math.sqrt(magnitude1);
  magnitude2 = Math.sqrt(magnitude2);

  if (magnitude1 === 0 || magnitude2 === 0) {
    return 0;
  }

  return dotProduct / (magnitude1 * magnitude2);
}

/**
 * Calculate keyword match percentage
 */
function keywordMatchPercentage(
  studentAnswer: string,
  keywords: string[],
): number {
  if (keywords.length === 0) return 0;

  const answerLower = studentAnswer.toLowerCase();
  const matchedCount = keywords.filter((kw) =>
    answerLower.includes(kw.toLowerCase()),
  ).length;

  return (matchedCount / keywords.length) * 100;
}

/**
 * Main function: Calculate text similarity score
 * @param studentAnswer - Student's answer
 * @param modelAnswer - Teacher's model answer
 * @param keywords - Keywords that should appear in the answer
 * @returns Similarity percentage (0-100)
 */
export function calculateSimilarity(
  studentAnswer: string,
  modelAnswer: string,
  keywords?: string[],
): number {
  if (!studentAnswer || !modelAnswer) {
    return 0;
  }

  const normalizedStudent = studentAnswer.trim();
  const normalizedModel = modelAnswer.trim();

  // If answers are identical, return 100
  if (normalizedStudent.toLowerCase() === normalizedModel.toLowerCase()) {
    return 100;
  }

  // Calculate different similarity metrics
  let totalScore = 0;
  let weights = 0;

  // 1. Levenshtein similarity (40% weight)
  const maxLen = Math.max(normalizedStudent.length, normalizedModel.length);
  const distance = levenshteinDistance(normalizedStudent, normalizedModel);
  const levenshteinScore = Math.max(0, 100 - (distance / maxLen) * 100);
  totalScore += levenshteinScore * 0.4;
  weights += 0.4;

  // 2. Cosine similarity (30% weight)
  const vec1 = getWordVector(normalizedStudent);
  const vec2 = getWordVector(normalizedModel);
  const cosineScore = cosineSimilarity(vec1, vec2) * 100;
  totalScore += cosineScore * 0.3;
  weights += 0.3;

  // 3. Keyword matching (30% weight) if keywords provided
  if (keywords && keywords.length > 0) {
    const keywordScore = keywordMatchPercentage(normalizedStudent, keywords);
    totalScore += keywordScore * 0.3;
    weights += 0.3;
  } else {
    weights += 0.3; // Still include the weight even if no keywords
  }

  const finalScore = weights > 0 ? totalScore / weights : 0;
  return Math.round(finalScore);
}

/**
 * Determine if student answer meets the threshold for marking
 * @param similarity - Similarity percentage
 * @param threshold - Threshold percentage (default 17%)
 * @returns true if similarity >= threshold
 */
export function meetsThreshold(
  similarity: number,
  threshold: number = 17,
): boolean {
  return similarity >= threshold;
}
