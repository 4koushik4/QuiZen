/**
 * Generate a unique, human-friendly join code for exams
 * Format: 6 characters (uppercase alphanumeric, excluding confusing chars like O, I, l)
 */
export function generateJoinCode(): string {
  // Use characters that are easy to distinguish
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * Validate if a string is a valid join code format
 */
export function isValidJoinCode(code: string): boolean {
  // Valid format: 6-8 alphanumeric characters, no special characters
  return /^[A-Z0-9]{6,8}$/.test(code.toUpperCase().trim());
}

/**
 * Format a join code for display
 */
export function formatJoinCode(code: string): string {
  return code.toUpperCase().trim();
}
