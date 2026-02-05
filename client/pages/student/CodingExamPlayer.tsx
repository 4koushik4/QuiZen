import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Loader2, Send, CheckCircle2, AlertCircle, Save } from "lucide-react";
import { toast } from "sonner";

import { CodeEditor } from "@/components/coding/CodeEditor";
import { CountdownTimer } from "@/components/coding/CountdownTimer";
import { ProblemPanel } from "@/components/coding/ProblemPanel";
import { InputOutputConsole } from "@/components/coding/InputOutputConsole";
import { LanguageSelector } from "@/components/coding/LanguageSelector";

import {
  callAPI,
  getTestUserId,
  Language,
  STARTER_CODE,
  checkForSyntaxHints,
} from "@/lib/coding-utils";

interface Problem {
  id: string;
  title: string;
  problem_statement: string;
  input_format: string;
  output_format: string;
  constraints: string;
  sample_input: string;
  sample_output: string;
  difficulty: "easy" | "medium" | "hard";
  marks: number;
  allowed_languages: Language[];
  public_test_cases?: any[];
}

interface TestData {
  id: string;
  title: string;
  duration_minutes: number;
  total_marks: number;
  start_time: string;
  end_time: string;
  problems: Problem[];
}

interface SubmissionResult {
  passed: number;
  total: number;
  results: any[];
  score: number;
}

export default function CodingExamPlayer() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { code: joinCode } = useParams<{ code: string }>();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [testData, setTestData] = useState<TestData | null>(null);
  const [currentProblemIndex, setCurrentProblemIndex] = useState(0);
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [languages, setLanguages] = useState<Record<string, Language>>({});
  const [testResults, setTestResults] = useState<
    Record<string, SubmissionResult>
  >({});
  const [showSubmitAll, setShowSubmitAll] = useState(false);
  const userId = getTestUserId();
  const autoSaveRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!user || !joinCode || !userId) {
      navigate("/join-coding-test");
      return;
    }
    loadTest();
  }, [user, joinCode, userId, navigate]);

  // Auto-save functionality
  useEffect(() => {
    if (currentProblem?.id && codes[currentProblem.id]) {
      if (autoSaveRef.current) {
        clearTimeout(autoSaveRef.current);
      }

      autoSaveRef.current = setTimeout(() => {
        localStorage.setItem(
          `exam_${joinCode}_${currentProblem.id}_code`,
          codes[currentProblem.id]
        );
        localStorage.setItem(
          `exam_${joinCode}_${currentProblem.id}_lang`,
          languages[currentProblem.id]
        );
      }, 3000);
    }

    return () => {
      if (autoSaveRef.current) {
        clearTimeout(autoSaveRef.current);
      }
    };
  }, [codes, languages, currentProblem, joinCode]);

  const loadTest = async () => {
    try {
      setIsLoading(true);
      const test = await callAPI(
        `/api/coding-tests/code/${joinCode}`,
        "GET",
        undefined,
        userId
      );

      // Fetch full test with problems
      const fullTest = await callAPI(
        `/api/coding-tests/${test.id}`,
        "GET",
        undefined,
        userId
      );

      const problems = await callAPI(
        `/api/coding-tests/${test.id}/problems`,
        "GET",
        undefined,
        userId
      );

      setTestData({
        ...fullTest,
        problems,
      });

      // Initialize codes and languages
      const initialCodes: Record<string, string> = {};
      const initialLangs: Record<string, Language> = {};

      problems.forEach((p: Problem) => {
        // Load from localStorage first
        const saved = localStorage.getItem(
          `exam_${joinCode}_${p.id}_code`
        );
        const savedLang = localStorage.getItem(
          `exam_${joinCode}_${p.id}_lang`
        );

        initialCodes[p.id] = saved || STARTER_CODE[
          (savedLang as Language) || "python"
        ] || "";
        initialLangs[p.id] =
          (savedLang as Language) || (p.allowed_languages?.[0] || "python");
      });

      setCodes(initialCodes);
      setLanguages(initialLangs);
    } catch (error: any) {
      toast.error(error.message || "Failed to load exam");
      navigate("/join-coding-test");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRunCode = async () => {
    if (!currentProblem) return;

    try {
      setIsSubmitting(true);
      const result = await callAPI(
        "/api/submissions/execute",
        "POST",
        {
          problemId: currentProblem.id,
          code: codes[currentProblem.id],
          language: languages[currentProblem.id],
        },
        userId
      );

      setTestResults({
        ...testResults,
        [currentProblem.id]: result,
      });

      toast.success(
        `${result.passed}/${result.total} test cases passed`
      );
    } catch (error: any) {
      toast.error(error.message || "Failed to run code");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitAll = async () => {
    try {
      setIsSubmitting(true);

      // Submit all problems with their current code
      for (const problem of testData?.problems || []) {
        if (codes[problem.id]) {
          await callAPI(
            "/api/submissions/execute",
            "POST",
            {
              problemId: problem.id,
              code: codes[problem.id],
              language: languages[problem.id],
            },
            userId
          );
        }
      }

      toast.success("Test submitted successfully!");
      // Redirect to results page
      setTimeout(
        () => navigate(`/coding-tests/${testData?.id}/student-results`),
        2000
      );
    } catch (error: any) {
      toast.error(error.message || "Failed to submit test");
    } finally {
      setIsSubmitting(false);
      setShowSubmitAll(false);
    }
  };

  // Detect tab switch
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        toast.warning("You've switched tabs. This may be logged.", {
          duration: 3000,
        });
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  if (!user || isLoading || !testData) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const currentProblem =
    testData.problems[currentProblemIndex];
  const currentResult = currentProblem
    ? testResults[currentProblem.id]
    : null;

  const syntaxHints = currentProblem
    ? checkForSyntaxHints(
        codes[currentProblem.id] || "",
        languages[currentProblem.id]
      )
    : [];

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <div className="border-b bg-white dark:bg-gray-950 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">{testData.title}</h1>
          <p className="text-sm text-muted-foreground">
            Problem {currentProblemIndex + 1} of {testData.problems.length}
          </p>
        </div>

        <CountdownTimer
          endTime={testData.end_time}
          onTimeEnd={() => {
            toast.error("Time's up!");
            handleSubmitAll();
          }}
          onWarning={() => {
            toast.warning("Less than 5 minutes remaining!");
          }}
        />

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => navigate("/coding-tests")}
          >
            Exit
          </Button>
          <Button onClick={() => setShowSubmitAll(true)}>
            <Send className="h-4 w-4 mr-2" />
            Submit All
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden flex">
        {/* Problems Navigation */}
        <div className="w-32 border-r bg-muted/50 overflow-y-auto flex flex-col gap-2 p-2">
          {testData.problems.map((problem, index) => (
            <button
              key={problem.id}
              onClick={() => setCurrentProblemIndex(index)}
              className={`p-2 rounded text-left text-xs font-semibold transition ${
                index === currentProblemIndex
                  ? "bg-primary text-primary-foreground"
                  : "bg-white dark:bg-gray-900 hover:bg-muted"
              }`}
            >
              <div className="flex items-center gap-1 flex-wrap">
                <span>P{index + 1}</span>
                {testResults[problem.id] && (
                  <CheckCircle2
                    className={`h-3 w-3 ${
                      testResults[problem.id].passed ===
                      testResults[problem.id].total
                        ? "text-green-500"
                        : "text-orange-500"
                    }`}
                  />
                )}
              </div>
              <div className="text-xs truncate opacity-60">
                {problem.title}
              </div>
            </button>
          ))}
        </div>

        {/* Problem and Editor */}
        <div className="flex-1 flex gap-4 p-4 overflow-hidden">
          {/* Problem Panel */}
          <div className="w-1/3 overflow-y-auto">
            {currentProblem && (
              <ProblemPanel
                problem={currentProblem}
                problemIndex={currentProblemIndex}
              />
            )}
          </div>

          {/* Code Editor Section */}
          <div className="w-2/3 flex flex-col gap-4 overflow-hidden">
            {/* Editor Toolbar */}
            <div className="flex gap-4 items-end">
              <div className="flex-1">
                <LanguageSelector
                  value={languages[currentProblem?.id] || "python"}
                  onChange={(lang) => {
                    if (currentProblem) {
                      setLanguages({
                        ...languages,
                        [currentProblem.id]: lang,
                      });
                      // Set starter code if empty
                      if (!codes[currentProblem.id]) {
                        setCodes({
                          ...codes,
                          [currentProblem.id]: STARTER_CODE[lang],
                        });
                      }
                    }
                  }}
                  allowedLanguages={currentProblem?.allowed_languages}
                />
              </div>

              <Button
                onClick={handleRunCode}
                disabled={isSubmitting}
                className="gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Running...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Run Code
                  </>
                )}
              </Button>
            </div>

            {/* Tabs for Editor and Console */}
            <Tabs defaultValue="editor" className="flex-1 overflow-hidden flex flex-col">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="editor">Code Editor</TabsTrigger>
                <TabsTrigger value="console">
                  Output{" "}
                  {currentResult && (
                    <Badge variant="secondary" className="ml-2">
                      {currentResult.passed}/{currentResult.total}
                    </Badge>
                  )}
                </TabsTrigger>
              </TabsList>

              <TabsContent
                value="editor"
                className="flex-1 overflow-hidden"
              >
                <CodeEditor
                  code={codes[currentProblem?.id] || ""}
                  onChange={(code) => {
                    if (currentProblem) {
                      setCodes({
                        ...codes,
                        [currentProblem.id]: code,
                      });
                    }
                  }}
                  language={languages[currentProblem?.id] || "python"}
                  height="100%"
                />

                {/* Syntax Hints */}
                {syntaxHints.length > 0 && (
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 p-3 mt-2 rounded">
                    {syntaxHints.map((hint, i) => (
                      <p
                        key={i}
                        className="text-xs text-yellow-700 dark:text-yellow-200"
                      >
                        💡 {hint}
                      </p>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent
                value="console"
                className="flex-1 overflow-y-auto"
              >
                <InputOutputConsole
                  results={currentResult?.results}
                  isRunning={isSubmitting}
                  totalTestCases={currentResult?.total}
                  passedTestCases={currentResult?.passed}
                />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>

      {/* Submit All Dialog */}
      <AlertDialog open={showSubmitAll} onOpenChange={setShowSubmitAll}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit All Problems?</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to submit all your code. Make sure you have
              completed and tested all problems. You won't be able to make
              changes after submission.
              <br />
              <br />
              <strong>Status:</strong>
              <ul className="mt-2 text-sm space-y-1">
                {testData.problems.map((p, i) => (
                  <li key={p.id} className="flex items-center gap-2">
                    {testResults[p.id] ? (
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-orange-500" />
                    )}
                    <span>Problem {i + 1}: {p.title}</span>
                  </li>
                ))}
              </ul>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex justify-end gap-3">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleSubmitAll}
              disabled={isSubmitting}
              className="bg-green-600 hover:bg-green-700"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit All"
              )}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
