/**
 * Coding Test Utilities
 */

export type Language = "python" | "javascript" | "java" | "c" | "cpp";

// Starter code templates for each language
export const STARTER_CODE: Record<Language, string> = {
  python: `def solve():
    # Read input
    n = int(input())
    # Your code here
    
    # Print output
    print(result)

solve()`,

  javascript: `function solve() {
    // Read input
    const readline = require('readline');
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    
    // Your code here
}

solve();`,

  java: `import java.util.*;

public class Solution {
    public static void main(String[] args) {
        // Read input
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        
        // Your code here
        
        // Print output
    }
}`,

  c: `#include <stdio.h>
#include <stdlib.h>

int main() {
    // Read input
    int n;
    scanf("%d", &n);
    
    // Your code here
    
    // Print output
    
    return 0;
}`,

  cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    // Read input
    int n;
    cin >> n;
    
    // Your code here
    
    // Print output
    
    return 0;
}`,
};

// Syntax highlighting modes for each language
export const EDITOR_LANGUAGE_MAP: Record<Language, string> = {
  python: "python",
  javascript: "javascript",
  java: "java",
  c: "c_cpp",
  cpp: "c_cpp",
};

// Language display names
export const LANGUAGE_NAMES: Record<Language, string> = {
  python: "Python 3",
  javascript: "JavaScript (Node.js)",
  java: "Java",
  c: "C",
  cpp: "C++",
};

// Calculate score based on test case results
export function calculateScore(
  passedTestCases: number,
  totalTestCases: number,
  problemMarks: number,
): number {
  if (totalTestCases === 0) return 0;
  return (passedTestCases / totalTestCases) * problemMarks;
}

// Format time duration
export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

// Format score
export function formatScore(score: number): string {
  return Math.round(score * 100) / 100 + "";
}

// Get difficulty color
export function getDifficultyColor(
  difficulty: "easy" | "medium" | "hard",
): string {
  switch (difficulty) {
    case "easy":
      return "bg-green-100 text-green-800";
    case "medium":
      return "bg-yellow-100 text-yellow-800";
    case "hard":
      return "bg-red-100 text-red-800";
  }
}

// Get status color
export function getStatusColor(status: string): string {
  switch (status) {
    case "draft":
      return "bg-gray-100 text-gray-800";
    case "scheduled":
      return "bg-blue-100 text-blue-800";
    case "live":
      return "bg-green-100 text-green-800";
    case "paused":
      return "bg-yellow-100 text-yellow-800";
    case "completed":
      return "bg-purple-100 text-purple-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}

// Get test result status color
export function getTestResultColor(status: string): string {
  switch (status) {
    case "AC":
      return "text-green-600";
    case "WA":
      return "text-red-600";
    case "TLE":
      return "text-orange-600";
    case "MLE":
      return "text-red-600";
    case "RE":
      return "text-red-600";
    case "CE":
      return "text-red-600";
    default:
      return "text-gray-600";
  }
}

// Get test result label
export function getTestResultLabel(status: string): string {
  switch (status) {
    case "AC":
      return "Accepted";
    case "WA":
      return "Wrong Answer";
    case "TLE":
      return "Time Limit Exceeded";
    case "MLE":
      return "Memory Limit Exceeded";
    case "RE":
      return "Runtime Error";
    case "CE":
      return "Compilation Error";
    case "passed":
      return "Passed";
    case "failed":
      return "Failed";
    default:
      return status;
  }
}

// Format date and time
export function formatDateTime(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString();
}

// Calculate remaining time
export function getRemainingTime(endTime: string | Date): {
  remaining: number;
  isExpired: boolean;
} {
  const end = typeof endTime === "string" ? new Date(endTime) : endTime;
  const now = new Date();
  const remaining = Math.max(0, end.getTime() - now.getTime());
  return {
    remaining,
    isExpired: remaining === 0,
  };
}

// Format remaining time for display
export function formatRemainingTime(milliseconds: number): string {
  const seconds = Math.floor((milliseconds / 1000) % 60);
  const minutes = Math.floor((milliseconds / (1000 * 60)) % 60);
  const hours = Math.floor((milliseconds / (1000 * 60 * 60)) % 24);

  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  } else {
    return `${seconds}s`;
  }
}

// Validate join code format
export function isValidJoinCode(code: string): boolean {
  return /^[A-Z0-9]{6,8}$/i.test(code.trim());
}

// Format join code for display
export function formatJoinCode(code: string): string {
  return code.toUpperCase().trim();
}

// Check if test is active
export function isTestActive(status: string): boolean {
  return status === "live" || status === "paused";
}

// Detect tab switch
export function detectTabSwitch(): void {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      // User switched away from tab
      window.dispatchEvent(
        new CustomEvent("tabSwitch", { detail: { type: "blur" } }),
      );
    } else {
      // User came back to tab
      window.dispatchEvent(
        new CustomEvent("tabSwitch", { detail: { type: "focus" } }),
      );
    }
  });
}

// Detect copy-paste
export function detectCopyPaste(): void {
  document.addEventListener("copy", () => {
    window.dispatchEvent(new CustomEvent("copyDetected"));
  });

  document.addEventListener("paste", () => {
    window.dispatchEvent(new CustomEvent("pasteDetected"));
  });
}

// API call function with Supabase auth
// NOTE: This function automatically includes the Supabase auth token from the session.
// DO NOT pass userId or user credentials - authentication is handled via Supabase.
export async function callAPI(
  endpoint: string,
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH" = "GET",
  data?: any,
): Promise<any> {
  try {
    // Import Supabase client to get auth token
    const { supabase } = await import("@/lib/supabase");

    // Get current session - Supabase is the single source of truth for identity
    const {
      data: { session },
    } = await supabase.auth.getSession();

    const headers: HeadersInit = {
      "Content-Type": "application/json",
    };

    // Add auth token if available - this provides authentication to the API
    if (session?.access_token) {
      headers.Authorization = `Bearer ${session.access_token}`;
    }

    const options: RequestInit = {
      method,
      headers,
    };

    if (data) {
      options.body = JSON.stringify(data);
    }

    const url = new URL(endpoint, window.location.origin);
    const response = await fetch(url.toString(), options);

    // Handle non-OK responses
    if (!response.ok) {
      const contentType = response.headers.get("content-type");
      let errorMessage = `API Error: ${response.status} ${response.statusText}`;

      try {
        if (contentType && contentType.includes("application/json")) {
          const error = await response.json();
          errorMessage = error.error || error.message || errorMessage;
        } else {
          const text = await response.text();
          // If it's HTML, extract a meaningful message
          if (text.includes("<")) {
            errorMessage = `Server Error: ${response.status}. Check server logs.`;
          } else {
            errorMessage = text || errorMessage;
          }
        }
      } catch (parseError) {
        // Failed to parse error response, use default message
      }

      throw new Error(errorMessage);
    }

    // Parse successful response
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      return await response.json();
    } else {
      return await response.text();
    }
  } catch (error: any) {
    if (error instanceof SyntaxError) {
      throw new Error("Invalid server response. Please check your API.");
    }
    throw error;
  }
}

// Store user ID for testing (in real app, use Supabase auth)
export function setTestUserId(userId: string): void {
  localStorage.setItem("test-user-id", userId);
}

// Get test user ID
export function getTestUserId(): string | null {
  return localStorage.getItem("test-user-id");
}

// Generate problem order for display
export function getProblemOrder(index: number): string {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  return letters[index] || `P${index + 1}`;
}

// Check if code contains common syntax errors
export function checkForSyntaxHints(
  code: string,
  language: Language,
): string[] {
  const hints: string[] = [];

  if (language === "python") {
    if (!code.includes("input()") && !code.includes("stdin")) {
      hints.push("Remember to read input using input() or sys.stdin");
    }
    if (!code.includes("print")) {
      hints.push("Remember to print the output");
    }
  } else if (language === "java") {
    if (!code.includes("Scanner")) {
      hints.push("Use Scanner class to read input");
    }
    if (!code.includes("System.out.println")) {
      hints.push("Use System.out.println() to print output");
    }
  } else if (language === "cpp" || language === "c") {
    if (!code.includes("scanf")) {
      hints.push("Use scanf() or cin to read input");
    }
    if (!code.includes("printf")) {
      hints.push("Use printf() or cout to print output");
    }
  } else if (language === "javascript") {
    if (!code.includes("input") && !code.includes("readline")) {
      hints.push("Remember to read input from stdin");
    }
    if (!code.includes("console.log") && !code.includes("print")) {
      hints.push("Use console.log() to print output");
    }
  }

  return hints;
}
