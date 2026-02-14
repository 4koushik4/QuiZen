import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/BackButton";
import { Attempt, Quiz } from "@shared/api";
import {
  Trophy,
  Clock,
  Target,
  ArrowRight,
  Home,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Loader2,
} from "lucide-react";
import { motion } from "framer-motion";

import { supabase } from "@/lib/supabase";

export default function Results() {
  const { id } = useParams();
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        // Try Supabase first
        const { data: attemptData } = await supabase
          .from("attempts")
          .select("*, quizzes(*)")
          .eq("id", id)
          .single();

        if (attemptData) {
          const mappedAttempt: Attempt = {
            ...attemptData,
            quizId: attemptData.quiz_id,
            userId: attemptData.user_id,
            userName: attemptData.user_name,
            totalPoints: attemptData.total_points,
            timeTaken: attemptData.time_taken,
            completedAt: attemptData.completed_at,
          };
          setAttempt(mappedAttempt);

          const quizData = attemptData.quizzes;
          setQuiz({
            ...quizData,
            creatorId: quizData.creator_id,
            isPublished: quizData.is_published,
            createdAt: quizData.created_at,
          });
          return;
        }

        // Fallback to local storage
        const existingAttempts = JSON.parse(
          localStorage.getItem("attempts") || "[]",
        );
        const foundAttempt = existingAttempts.find((a: any) => a.id === id);
        if (foundAttempt) {
          setAttempt(foundAttempt);
          const existingQuizzes = JSON.parse(
            localStorage.getItem("quizzes") || "[]",
          );
          const foundQuiz = existingQuizzes.find(
            (q: any) => q.id === foundAttempt.quizId,
          );
          setQuiz(foundQuiz);
        }
      } catch (error) {
        console.error("Error fetching results:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!attempt || !quiz)
    return (
      <div className="container py-20 text-center">
        <h1 className="text-2xl font-bold">Results not found</h1>
        <Button asChild className="mt-4">
          <Link to="/dashboard">Back to Dashboard</Link>
        </Button>
      </div>
    );

  const accuracy = Math.round((attempt.score / attempt.totalPoints) * 100);
  const isPassed = accuracy >= 70;

  return (
    <div className="container max-w-4xl py-12">
      <div className="mb-8">
        <BackButton fallbackPath="/dashboard" />
      </div>
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-12"
      >
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 mb-6">
          <Trophy className="h-10 w-10 text-primary" />
        </div>
        <h1 className="text-4xl font-bold mb-2">Quiz Completed!</h1>
        <p className="text-xl text-muted-foreground">
          Here's how you performed in{" "}
          <span className="font-semibold text-foreground">{quiz.title}</span>
        </p>
      </motion.div>

      <div className="grid gap-6 md:grid-cols-3 mb-12">
        <StatCard
          icon={<Target className="h-5 w-5 text-blue-500" />}
          label="Score"
          value={`${attempt.score} / ${attempt.totalPoints}`}
          subValue={`${accuracy}% Accuracy`}
        />
        <StatCard
          icon={<Clock className="h-5 w-5 text-orange-500" />}
          label="Time Taken"
          value={`${Math.floor(attempt.timeTaken / 60)}m ${attempt.timeTaken % 60}s`}
          subValue="Total duration"
        />
        <StatCard
          icon={
            isPassed ? (
              <CheckCircle2 className="h-5 w-5 text-green-500" />
            ) : (
              <XCircle className="h-5 w-5 text-red-500" />
            )
          }
          label="Status"
          value={isPassed ? "Passed" : "Failed"}
          subValue={isPassed ? "Great job!" : "Keep practicing"}
        />
      </div>

      <Card className="mb-12">
        <CardHeader>
          <CardTitle>Question Review</CardTitle>
          <CardDescription>
            Review your answers and see the correct ones.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {quiz.questions.map((q, i) => {
            const userResponse = attempt.responses[q.id];
            const codeSubmission = attempt.codeSubmissions?.[q.id];

            let isCorrect = false;
            if (q.type === "coding" && codeSubmission?.testResults) {
              // For coding questions, check if all tests passed
              const passedTests = codeSubmission.testResults.results.filter(
                (tr) => tr.passed,
              ).length;
              isCorrect = passedTests === codeSubmission.testResults.total;
            } else {
              // For other questions, compare responses
              isCorrect = userResponse === q.correctAnswer;
            }

            return (
              <div key={q.id} className="border-b pb-6 last:border-0 last:pb-0">
                <div className="flex items-start gap-4">
                  <div
                    className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      isCorrect
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {i + 1}
                  </div>
                  <div className="space-y-2 flex-1">
                    <p className="font-medium">{q.text}</p>

                    {/* Coding Question Results */}
                    {q.type === "coding" && codeSubmission ? (
                      <div className="space-y-2">
                        <div className="rounded-lg p-3 text-sm bg-muted">
                          <span className="font-semibold">Language:</span>{" "}
                          {codeSubmission.language}
                        </div>

                        {codeSubmission.testResults && (
                          <div className="space-y-2">
                            <div className="rounded-lg p-3 text-sm bg-muted">
                              <span className="font-semibold">
                                Test Results:
                              </span>{" "}
                              {codeSubmission.testResults.passed}/
                              {codeSubmission.testResults.total} tests passed
                            </div>

                            {/* Individual Test Results */}
                            {codeSubmission.testResults.results.map(
                              (result, idx) => (
                                <div
                                  key={idx}
                                  className={`rounded-lg p-3 text-sm ${
                                    result.passed
                                      ? "bg-green-900/30 border border-green-700 text-green-100"
                                      : "bg-red-900/30 border border-red-700 text-red-100"
                                  }`}
                                >
                                  <p className="font-semibold">
                                    Test Case {idx + 1}:{" "}
                                    {result.passed ? "✓ Passed" : "✗ Failed"}
                                  </p>
                                  <p className="text-xs mt-1">
                                    <span className="font-semibold">
                                      Input:
                                    </span>{" "}
                                    {result.input}
                                  </p>
                                  <p className="text-xs">
                                    <span className="font-semibold">
                                      Expected:
                                    </span>{" "}
                                    {result.expectedOutput}
                                  </p>
                                  {result.actualOutput !== undefined && (
                                    <p className="text-xs">
                                      <span className="font-semibold">
                                        Actual:
                                      </span>{" "}
                                      {result.actualOutput}
                                    </p>
                                  )}
                                  {result.error && (
                                    <p className="text-xs text-red-200 mt-1">
                                      <span className="font-semibold">
                                        Error:
                                      </span>{" "}
                                      {result.error}
                                    </p>
                                  )}
                                </div>
                              ),
                            )}
                          </div>
                        )}

                        {/* Code Submission */}
                        <div className="rounded-lg p-3 bg-muted/50 border border-muted-foreground/20">
                          <p className="font-semibold text-sm mb-2">
                            Your Code:
                          </p>
                          <pre className="text-xs overflow-auto max-h-40 p-2 bg-black/20 rounded">
                            {codeSubmission.code}
                          </pre>
                        </div>
                      </div>
                    ) : (
                      /* Non-Coding Question Results */
                      <div className="grid gap-2">
                        <div
                          className={`rounded-lg p-3 text-sm ${
                            isCorrect
                              ? "bg-green-900/30 border border-green-700 text-green-100"
                              : "bg-red-900/30 border border-red-700 text-red-100"
                          }`}
                        >
                          <span className="font-semibold">Your Answer:</span>{" "}
                          {userResponse || "No answer"}
                        </div>
                        {!isCorrect && (
                          <div className="rounded-lg p-3 text-sm bg-green-900/30 border border-green-700 text-green-100">
                            <span className="font-semibold">
                              Correct Answer:
                            </span>{" "}
                            {q.correctAnswer as string}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
        <Button size="lg" asChild className="w-full sm:w-auto">
          <Link to="/dashboard">
            Go to Dashboard <Home className="ml-2 h-4 w-4" />
          </Link>
        </Button>
        <Button
          size="lg"
          variant="outline"
          asChild
          className="w-full sm:w-auto"
        >
          <Link to={`/quiz/${quiz.id}`}>
            Try Again <RotateCcw className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  subValue,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  subValue: string;
}) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center gap-2 text-muted-foreground mb-2">
          {icon}
          <span className="text-sm font-medium">{label}</span>
        </div>
        <div className="text-2xl font-bold">{value}</div>
        <div className="text-xs text-muted-foreground mt-1">{subValue}</div>
      </CardContent>
    </Card>
  );
}
