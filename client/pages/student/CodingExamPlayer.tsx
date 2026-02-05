import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2,
  Clock,
  AlertTriangle,
  Maximize2,
  Minimize2,
  LayoutList,
  Play,
  Send,
  RotateCcw,
  Monitor,
  Moon,
  Sun,
  Shield,
  FileText,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { CodingTest, CodingProblem, ProgrammingLanguage } from "@shared/api";
import { supabase } from "@/lib/supabase";
import { motion, AnimatePresence } from "framer-motion";

const LANGUAGE_TEMPLATES: Record<string, string> = {
  python:
    "def solution():\n    # Write code here\n    pass\n\nif __name__ == '__main__':\n    solution()",
  javascript: "function solution() {\n    // Write code here\n}\n\nsolution();",
  java: "public class Solution {\n    public static void main(String[] args) {\n        // Write code here\n    }\n}",
  c: "#include <stdio.h>\n\nint main() {\n    // Write code here\n    return 0;\n}",
  cpp: "#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write code here\n    return 0;\n}",
};

export default function CodingExamPlayer() {
  const { code } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [test, setTest] = useState<CodingTest | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentProblemIdx, setCurrentProblemIdx] = useState(0);
  const [codes, setCodes] = useState<
    Record<string, { code: string; lang: string }>
  >({});
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [testResults, setTestResults] = useState<any>(null);
  const [submissionId, setSubmissionId] = useState<string | null>(null);

  const autoSaveInterval = useRef<any>(null);

  // Fetch test data
  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    fetchTest();
  }, [code, user]);

  const fetchTest = async () => {
    try {
      const { data, error } = await supabase
        .from("coding_tests")
        .select("*")
        .eq("join_code", code)
        .single();

      if (error || !data) {
        toast.error("Test not found");
        navigate("/dashboard");
        return;
      }

      if (data.status !== "live") {
        toast.error("This test is not live");
        navigate("/join-coding-test");
        return;
      }

      const testData: CodingTest = {
        ...data,
        creatorId: data.creator_id,
        startTime: data.start_time,
        endTime: data.end_time,
        attemptLimit: data.attempt_limit,
        joinCode: data.join_code,
      };

      setTest(testData);

      // Initialize codes from starter templates or resumed state
      const initialCodes: any = {};
      testData.problems.forEach((p) => {
        initialCodes[p.id] = {
          code: LANGUAGE_TEMPLATES[p.allowedLanguages[0]] || "",
          lang: p.allowedLanguages[0],
        };
      });

      // Try to resume session
      const { data: existingSub } = await supabase
        .from("coding_submissions")
        .select("*")
        .eq("test_id", testData.id)
        .eq("user_id", user.id)
        .eq("status", "in_progress")
        .maybeSingle();

      if (existingSub) {
        setSubmissionId(existingSub.id);
        if (existingSub.responses) {
          setCodes({ ...initialCodes, ...existingSub.responses });
        }

        // Calculate remaining time
        const start = new Date(existingSub.created_at).getTime();
        const durationMs = testData.duration * 60 * 1000;
        const elapsed = Date.now() - start;
        const remaining = Math.max(
          0,
          Math.floor((durationMs - elapsed) / 1000),
        );
        setTimeLeft(remaining);
      } else {
        // Create new submission
        const { data: newSub, error: createError } = await supabase
          .from("coding_submissions")
          .insert([
            {
              test_id: testData.id,
              user_id: user.id,
              status: "in_progress",
              responses: initialCodes,
              time_taken: 0,
              total_score: 0,
            },
          ])
          .select()
          .single();

        if (createError) throw createError;
        setSubmissionId(newSub.id);
        setCodes(initialCodes);
        setTimeLeft(testData.duration * 60);
      }
    } catch (error: any) {
      toast.error("Failed to start exam: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Timer
  useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  // Tab switch detection
  useEffect(() => {
    if (!test?.settings.tabSwitchDetection) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitches((prev) => {
          const next = prev + 1;
          toast.warning(
            `Warning ${next}: Tab switch detected! This activity is monitored.`,
            {
              duration: 5000,
              icon: <AlertTriangle className="h-5 w-5 text-yellow-500" />,
            },
          );
          return next;
        });
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [test]);

  // Auto-save
  useEffect(() => {
    autoSaveInterval.current = setInterval(() => {
      saveProgress();
    }, 30000); // every 30s
    return () => clearInterval(autoSaveInterval.current);
  }, [codes, submissionId]);

  const saveProgress = async () => {
    if (!submissionId) return;
    await supabase
      .from("coding_submissions")
      .update({ responses: codes })
      .eq("id", submissionId);
  };

  const handleAutoSubmit = useCallback(async () => {
    toast.info("Time is up! Submitting your work automatically...");
    await finalSubmit();
  }, [codes, submissionId]);

  const finalSubmit = async () => {
    setIsSubmitting(true);
    try {
      await saveProgress();
      // Final update status to completed
      const { error } = await supabase
        .from("coding_submissions")
        .update({ status: "completed" })
        .eq("id", submissionId);

      if (error) throw error;
      toast.success("Assessment submitted successfully!");
      navigate("/dashboard");
    } catch (error: any) {
      toast.error("Submission failed: " + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const runCode = async () => {
    const problem = test?.problems[currentProblemIdx];
    if (!problem) return;

    setIsRunning(true);
    setTestResults(null);
    try {
      const current = codes[problem.id];
      const res = await fetch("/api/execute-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: current.code,
          language: current.lang,
          testCases: problem.testCases.filter((tc) => !tc.isHidden),
          questionId: problem.id,
        }),
      });

      const data = await res.json();
      setTestResults(data);
      if (data.passed === data.total) {
        toast.success("All sample tests passed!");
      } else {
        toast.error(`${data.passed}/${data.total} sample tests passed`);
      }
    } catch (error: any) {
      toast.error("Execution failed");
    } finally {
      setIsRunning(false);
    }
  };

  if (isLoading || !test) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background z-50">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
          <p className="text-lg font-medium animate-pulse">
            Initializing Exam Environment...
          </p>
        </div>
      </div>
    );
  }

  const currentProblem = test.problems[currentProblemIdx];
  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h > 0 ? h + ":" : ""}${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div
      className={`fixed inset-0 flex flex-col ${isDarkMode ? "dark bg-[#0d1117] text-white" : "bg-white text-black"} z-50 overflow-hidden`}
    >
      {/* Top Header */}
      <header className="h-14 border-b flex items-center justify-between px-4 shrink-0 bg-background/50 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <span className="font-bold tracking-tight">ProctorGuard Exam</span>
          </div>
          <div className="h-6 w-px bg-border" />
          <h1 className="font-medium text-sm max-w-[200px] truncate">
            {test.title}
          </h1>
        </div>

        <div className="flex items-center gap-6">
          {test.settings.tabSwitchDetection && tabSwitches > 0 && (
            <div className="flex items-center gap-1.5 text-yellow-500 font-bold animate-pulse">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-xs">Tab Switches: {tabSwitches}</span>
            </div>
          )}

          <div
            className={`flex items-center gap-2 px-4 py-1.5 rounded-full font-mono font-bold ${timeLeft < 300 ? "bg-red-500 text-white animate-pulse" : "bg-primary/10 text-primary"}`}
          >
            <Clock className="h-4 w-4" />
            {formatTime(timeLeft)}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsDarkMode(!isDarkMode)}
            >
              {isDarkMode ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
            <Button
              className="bg-green-600 hover:bg-green-700 text-white font-bold"
              onClick={finalSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4 mr-2" />
              )}
              Finish & Submit
            </Button>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <main className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Problem List */}
        <motion.div
          initial={false}
          animate={{ width: isSidebarOpen ? 280 : 0 }}
          className="border-r shrink-0 overflow-hidden bg-background/30"
        >
          <div className="p-4 w-[280px]">
            <h2 className="text-xs uppercase font-bold text-muted-foreground tracking-wider mb-4 flex items-center gap-2">
              <LayoutList className="h-3 w-3" /> Problems
            </h2>
            <div className="space-y-2">
              {test.problems.map((p, idx) => (
                <button
                  key={p.id}
                  onClick={() => setCurrentProblemIdx(idx)}
                  className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-all ${currentProblemIdx === idx ? "bg-primary text-white shadow-lg shadow-primary/20" : "hover:bg-muted"}`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${currentProblemIdx === idx ? "bg-white/20" : "bg-muted-foreground/20"}`}
                  >
                    {idx + 1}
                  </span>
                  <div className="flex-1 truncate">
                    <p className="text-sm font-semibold truncate">{p.title}</p>
                    <p className={`text-[10px] uppercase font-bold opacity-70`}>
                      {p.marks} Marks
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Content Area - 2 Column Grid */}
        <div className="flex-1 flex overflow-hidden">
          {/* Problem Statement Panel */}
          <div className="flex-1 flex flex-col border-r overflow-hidden min-w-[40%]">
            <div className="flex items-center gap-2 p-3 bg-muted/30 border-b shrink-0">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              >
                <LayoutList className="h-4 w-4" />
              </Button>
              <h3 className="font-bold text-sm flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                Problem {currentProblemIdx + 1}: {currentProblem.title}
              </h3>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 prose dark:prose-invert max-w-none text-sm leading-relaxed">
              <div>
                <h4 className="text-primary font-bold text-xs uppercase tracking-widest mb-2">
                  Statement
                </h4>
                <div className="whitespace-pre-wrap">
                  {currentProblem.statement}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <h4 className="text-primary font-bold text-xs uppercase tracking-widest mb-2">
                    Input Format
                  </h4>
                  <div className="p-3 rounded-lg bg-muted/50 border italic">
                    {currentProblem.inputFormat}
                  </div>
                </div>
                <div>
                  <h4 className="text-primary font-bold text-xs uppercase tracking-widest mb-2">
                    Output Format
                  </h4>
                  <div className="p-3 rounded-lg bg-muted/50 border italic">
                    {currentProblem.outputFormat}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-primary font-bold text-xs uppercase tracking-widest mb-2">
                  Constraints
                </h4>
                <code className="block p-3 rounded-lg bg-muted/50 font-mono text-xs">
                  {currentProblem.constraints}
                </code>
              </div>

              <div className="space-y-4">
                <h4 className="text-primary font-bold text-xs uppercase tracking-widest mb-2">
                  Sample Example
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold opacity-50 uppercase">
                      Input
                    </span>
                    <pre className="p-3 rounded-lg bg-black text-green-400 font-mono text-xs">
                      {currentProblem.sampleInput}
                    </pre>
                  </div>
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold opacity-50 uppercase">
                      Output
                    </span>
                    <pre className="p-3 rounded-lg bg-black text-green-400 font-mono text-xs">
                      {currentProblem.sampleOutput}
                    </pre>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Code Editor Panel */}
          <div className="flex-1 flex flex-col overflow-hidden min-w-[40%] bg-[#1e1e1e]">
            {/* Editor Header */}
            <div className="h-12 border-b flex items-center justify-between px-4 shrink-0 bg-[#252526]">
              <div className="flex items-center gap-4">
                <Select
                  value={codes[currentProblem.id]?.lang}
                  onValueChange={(val) =>
                    setCodes({
                      ...codes,
                      [currentProblem.id]: {
                        ...codes[currentProblem.id],
                        lang: val,
                      },
                    })
                  }
                >
                  <SelectTrigger className="h-8 w-32 bg-black/20 border-0 text-xs text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="dark">
                    {currentProblem.allowedLanguages.map((l) => (
                      <SelectItem key={l} value={l} className="uppercase">
                        {l}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 text-xs text-white/70 hover:text-white"
                  onClick={() => {
                    if (
                      confirm(
                        "Reset code to template? Your current changes will be lost.",
                      )
                    ) {
                      setCodes({
                        ...codes,
                        [currentProblem.id]: {
                          ...codes[currentProblem.id],
                          code: LANGUAGE_TEMPLATES[
                            codes[currentProblem.id].lang
                          ],
                        },
                      });
                    }
                  }}
                >
                  <RotateCcw className="h-3 w-3 mr-1.5" /> Reset
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  className="h-8 text-xs font-bold px-4"
                  onClick={runCode}
                  disabled={isRunning}
                >
                  {isRunning ? (
                    <Loader2 className="h-3 w-3 animate-spin mr-1.5" />
                  ) : (
                    <Play className="h-3 w-3 mr-1.5" />
                  )}
                  Run Tests
                </Button>
              </div>
            </div>

            {/* Editor Area */}
            <div className="flex-1 relative group">
              <textarea
                value={codes[currentProblem.id]?.code}
                onChange={(e) =>
                  setCodes({
                    ...codes,
                    [currentProblem.id]: {
                      ...codes[currentProblem.id],
                      code: e.target.value,
                    },
                  })
                }
                onPaste={(e) => {
                  if (test.settings.copyPasteRestricted) {
                    e.preventDefault();
                    toast.error("Copy-paste is restricted for this exam.");
                  }
                }}
                className="absolute inset-0 w-full h-full p-6 font-mono text-sm bg-transparent text-[#d4d4d4] outline-none resize-none"
                spellCheck="false"
                autoFocus
              />
              <div className="absolute right-4 bottom-4 pointer-events-none opacity-20 flex flex-col items-end">
                <span className="text-xs font-bold uppercase tracking-[0.2em]">
                  {codes[currentProblem.id]?.lang}
                </span>
                <span className="text-[8px]">QuiZen Exam Engine v2.0</span>
              </div>
            </div>

            {/* Bottom Console */}
            <div className="h-1/3 border-t bg-[#1e1e1e] flex flex-col shrink-0">
              <div className="h-8 bg-[#252526] px-4 flex items-center text-[10px] font-bold text-muted-foreground uppercase tracking-widest border-b">
                Execution Console
              </div>
              <div className="flex-1 overflow-y-auto p-4 font-mono text-xs text-[#d4d4d4]">
                {isRunning ? (
                  <div className="flex items-center gap-2 animate-pulse">
                    <div className="h-2 w-2 rounded-full bg-blue-500" />
                    Executing code against sample test cases...
                  </div>
                ) : testResults ? (
                  <div className="space-y-4">
                    <div
                      className={`flex items-center gap-2 font-bold ${testResults.passed === testResults.total ? "text-green-500" : "text-red-500"}`}
                    >
                      {testResults.passed === testResults.total
                        ? "✓ COMPLETED"
                        : "✗ FAILED"}{" "}
                      - {testResults.passed}/{testResults.total} Sample Tests
                      Passed
                    </div>
                    {testResults.results.map((r: any, idx: number) => (
                      <div
                        key={idx}
                        className="border-l-2 pl-3 border-white/10 space-y-1"
                      >
                        <div className="flex items-center gap-2">
                          <span className="opacity-50">Test #{idx + 1}:</span>
                          <span
                            className={
                              r.passed
                                ? "text-green-500"
                                : "text-red-500 font-bold"
                            }
                          >
                            {r.passed ? "PASSED" : "FAILED"}
                          </span>
                        </div>
                        {!r.passed && (
                          <div className="mt-1 space-y-1 opacity-80">
                            <p className="text-blue-400">
                              Expected: {r.expectedOutput}
                            </p>
                            <p className="text-red-400">
                              Actual: {r.actualOutput || "No output"}
                            </p>
                            {r.error && (
                              <p className="text-yellow-500 italic">
                                {r.error}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="opacity-30">
                    Run your code to see results here. Only public test cases
                    will be shown.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Sticky Bottom Nav */}
      <footer className="h-12 border-t shrink-0 flex items-center justify-between px-6 bg-background/50 backdrop-blur-md">
        <div className="flex items-center gap-4 text-xs font-bold opacity-50">
          <Monitor className="h-3 w-3" />
          SYSTEM STATUS: SECURE
        </div>

        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            disabled={currentProblemIdx === 0}
            onClick={() => setCurrentProblemIdx((prev) => prev - 1)}
          >
            <ChevronLeft className="h-4 w-4 mr-1" /> Previous Problem
          </Button>
          <div className="text-xs font-bold bg-muted px-3 py-1 rounded-full">
            Problem {currentProblemIdx + 1} of {test.problems.length}
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={currentProblemIdx === test.problems.length - 1}
            onClick={() => setCurrentProblemIdx((prev) => prev + 1)}
          >
            Next Problem <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>

        <div className="w-48 text-right text-[10px] font-bold opacity-30">
          Auto-saving your progress...
        </div>
      </footer>
    </div>
  );
}
