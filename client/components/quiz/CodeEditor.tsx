import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProgrammingLanguage, TestCase } from "@shared/api";
import { Play, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";

interface CodeEditorProps {
  questionId: string;
  language: ProgrammingLanguage;
  starterCode: string;
  testCases: TestCase[];
  onCodeChange: (code: string) => void;
  onSubmit: (code: string, language: ProgrammingLanguage) => Promise<void>;
  isSubmitting?: boolean;
}

const LANGUAGE_TEMPLATES: Record<ProgrammingLanguage, string> = {
  python: `def solution():
    # Write your code here
    pass

if __name__ == "__main__":
    solution()`,
  javascript: `function solution() {
  // Write your code here
}

// Uncomment to test
// console.log(solution());`,
  java: `public class Solution {
    public static void main(String[] args) {
        // Write your code here
    }
}`,
  c: `#include <stdio.h>

int main() {
    // Write your code here
    return 0;
}`,
  cpp: `#include <iostream>
using namespace std;

int main() {
    // Write your code here
    return 0;
}`,
};

const LANGUAGE_NAMES: Record<ProgrammingLanguage, string> = {
  python: "Python 3",
  javascript: "JavaScript",
  java: "Java",
  c: "C",
  cpp: "C++",
};

export function CodeEditor({
  questionId,
  language,
  starterCode,
  testCases,
  onCodeChange,
  onSubmit,
  isSubmitting = false,
}: CodeEditorProps) {
  const codeRef = useRef<HTMLTextAreaElement>(null);
  const [currentCode, setCurrentCode] = useState(
    starterCode || LANGUAGE_TEMPLATES[language],
  );
  const [isRunning, setIsRunning] = useState(false);
  const [testResults, setTestResults] = useState<any>(null);
  const [selectedLanguage, setSelectedLanguage] =
    useState<ProgrammingLanguage>(language);

  const handleCodeChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newCode = e.target.value;
    setCurrentCode(newCode);
    onCodeChange(newCode);
  };

  const handleLanguageChange = (lang: ProgrammingLanguage) => {
    setSelectedLanguage(lang);
  };

  const handleRunTests = async () => {
    if (!currentCode.trim()) {
      toast.error("Please write some code first");
      return;
    }

    setIsRunning(true);
    try {
      const response = await fetch("/api/execute-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: currentCode,
          language: selectedLanguage,
          testCases: testCases.filter((tc) => !tc.isHidden),
          questionId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || "Code execution failed");
        return;
      }

      setTestResults(data);
      toast.success(`Tests completed: ${data.passed}/${data.total} passed`);
    } catch (error) {
      toast.error("Failed to execute code");
      console.error(error);
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!currentCode.trim()) {
      toast.error("Please write some code first");
      return;
    }

    await onSubmit(currentCode, selectedLanguage);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Editor Panel */}
      <div className="lg:col-span-2 space-y-4">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle>Code Editor</CardTitle>
              <Select
                value={selectedLanguage}
                onValueChange={handleLanguageChange}
              >
                <SelectTrigger className="w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(LANGUAGE_NAMES) as ProgrammingLanguage[]).map(
                    (lang) => (
                      <SelectItem key={lang} value={lang}>
                        {LANGUAGE_NAMES[lang]}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border rounded-lg overflow-hidden bg-slate-900">
              <textarea
                ref={codeRef}
                value={currentCode}
                onChange={handleCodeChange}
                placeholder="Write your code here..."
                className="w-full h-96 p-4 font-mono text-sm bg-slate-900 text-white border-0 focus:outline-none resize-none"
                spellCheck="false"
              />
            </div>

            <div className="flex gap-3">
              <Button
                onClick={handleRunTests}
                disabled={isRunning}
                variant="outline"
                className="flex-1"
              >
                {isRunning ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Running...
                  </>
                ) : (
                  <>
                    <Play className="mr-2 h-4 w-4" />
                    Run Tests
                  </>
                )}
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={isSubmitting || isRunning}
                className="flex-1"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Submit Solution
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Test Cases & Results Panel */}
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Test Cases</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 max-h-96 overflow-y-auto">
            {testCases.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No test cases available
              </p>
            ) : (
              testCases.map((testCase, idx) => (
                <motion.div
                  key={testCase.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="border rounded p-3 space-y-2 text-sm"
                >
                  <div className="font-semibold">Test Case {idx + 1}</div>
                  <div>
                    <div className="text-xs font-medium text-muted-foreground">
                      Input:
                    </div>
                    <div className="bg-muted p-2 rounded font-mono text-xs whitespace-pre-wrap break-words">
                      {testCase.input || "(empty)"}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-medium text-muted-foreground">
                      Expected:
                    </div>
                    <div className="bg-muted p-2 rounded font-mono text-xs whitespace-pre-wrap break-words">
                      {testCase.expectedOutput}
                    </div>
                  </div>

                  {/* Show actual output if tests were run */}
                  {testResults?.results[idx] && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={`p-2 rounded text-xs ${
                        testResults.results[idx].passed
                          ? "bg-green-500/20 border border-green-500/50 text-green-700"
                          : "bg-red-500/20 border border-red-500/50 text-red-700"
                      }`}
                    >
                      <div className="font-semibold">
                        {testResults.results[idx].passed
                          ? "✓ PASSED"
                          : "✗ FAILED"}
                      </div>
                      {testResults.results[idx].actualOutput && (
                        <div className="mt-1 font-mono bg-black/20 p-1 rounded">
                          {testResults.results[idx].actualOutput}
                        </div>
                      )}
                      {testResults.results[idx].error && (
                        <div className="mt-1 font-mono text-xs">
                          {testResults.results[idx].error}
                        </div>
                      )}
                    </motion.div>
                  )}
                </motion.div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Summary */}
        {testResults && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`p-4 rounded-lg border-2 ${
              testResults.passed === testResults.total
                ? "bg-green-500/10 border-green-500/30"
                : "bg-yellow-500/10 border-yellow-500/30"
            }`}
          >
            <div className="text-center">
              <div className="text-2xl font-bold">
                {testResults.passed}/{testResults.total}
              </div>
              <div className="text-sm text-muted-foreground">Tests Passed</div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
