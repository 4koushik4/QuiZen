import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { callAPI, getTestUserId, getTestResultLabel, getTestResultColor } from "@/lib/coding-utils";

interface Submission {
  id: string;
  problem_id: string;
  score: number;
  language: string;
  created_at: string;
  coding_problems: {
    title: string;
    marks: number;
  };
  test_case_results: any[];
}

interface ParticipantData {
  participant: {
    id: string;
    total_score: number;
    submission_time: string;
    status: string;
  };
  submissions: Submission[];
}

export default function StudentCodingResults() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id: testId } = useParams<{ id: string }>();
  const [isLoading, setIsLoading] = useState(true);
  const [results, setResults] = useState<ParticipantData | null>(null);
  const userId = getTestUserId();

  useEffect(() => {
    if (!user || !testId) {
      navigate("/coding-tests");
      return;
    }
    loadResults();
  }, [user, testId, navigate]);

  const loadResults = async () => {
    try {
      setIsLoading(true);
      const data = await callAPI(
        `/api/coding-tests/${testId}/student-results`,
        "GET",
        undefined,
        userId
      );
      setResults(data);
    } catch (error: any) {
      toast.error(error.message || "Failed to load results");
      navigate("/coding-tests");
    } finally {
      setIsLoading(false);
    }
  };

  if (!user || isLoading || !results) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const totalScore = results.participant.total_score;
  const totalMarks = results.submissions.reduce(
    (sum, s) => sum + (s.coding_problems?.marks || 0),
    0
  );
  const percentage =
    totalMarks > 0 ? ((totalScore / totalMarks) * 100).toFixed(1) : "0";

  const getPercentageColor = (percent: number) => {
    if (percent >= 80) return "text-green-600";
    if (percent >= 60) return "text-orange-600";
    return "text-red-600";
  };

  return (
    <div className="container py-8">
      {/* Header */}
      <div className="mb-8">
        <Button
          variant="ghost"
          onClick={() => navigate("/dashboard")}
          className="mb-4 gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Button>
        <h1 className="text-4xl font-bold">Exam Results</h1>
        <p className="text-muted-foreground mt-2">
          Your submission has been recorded
        </p>
      </div>

      {/* Score Summary */}
      <Card className="mb-8 border-2 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20">
        <CardContent className="p-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-2">
                Your Score
              </p>
              <p className={`text-5xl font-bold ${getPercentageColor(Number(percentage))}`}>
                {totalScore}
              </p>
              <p className="text-muted-foreground text-sm mt-2">
                out of {totalMarks}
              </p>
            </div>

            <div className="text-center border-l border-r">
              <p className="text-sm text-muted-foreground mb-2">
                Percentage
              </p>
              <p className={`text-5xl font-bold ${getPercentageColor(Number(percentage))}`}>
                {percentage}%
              </p>
              <p className="text-muted-foreground text-sm mt-2">
                {Number(percentage) >= 80
                  ? "Excellent!"
                  : Number(percentage) >= 60
                  ? "Good effort!"
                  : "Keep practicing!"}
              </p>
            </div>

            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-2">
                Status
              </p>
              <Badge
                className="inline-block text-lg py-1 px-3"
                variant={
                  results.participant.status === "submitted"
                    ? "default"
                    : "secondary"
                }
              >
                {results.participant.status}
              </Badge>
              <p className="text-muted-foreground text-sm mt-4">
                Submitted on:{" "}
                {new Date(
                  results.participant.submission_time
                ).toLocaleString()}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Submissions */}
      <Tabs defaultValue="submissions" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="submissions">
            Problem Submissions ({results.submissions.length})
          </TabsTrigger>
          <TabsTrigger value="analysis">Analysis</TabsTrigger>
        </TabsList>

        <TabsContent value="submissions">
          <Card>
            <CardHeader>
              <CardTitle>Your Submissions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {results.submissions.map((submission, index) => (
                  <div
                    key={submission.id}
                    className="border rounded-lg p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-semibold">
                          Problem {index + 1}: {submission.coding_problems?.title}
                        </h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          Language: <span className="font-mono">{submission.language}</span>
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold">
                          {submission.score}/{submission.coding_problems?.marks || 0}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {submission.created_at &&
                            new Date(submission.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {/* Test Case Results */}
                    {submission.test_case_results?.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-muted-foreground">
                          Test Case Results
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {submission.test_case_results.map(
                            (result, idx) => (
                              <div
                                key={idx}
                                className="flex items-center gap-2 text-sm p-2 bg-muted rounded"
                              >
                                {result.passed ? (
                                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                                ) : (
                                  <XCircle className="h-4 w-4 text-red-600" />
                                )}
                                <span>
                                  Test {idx + 1}:{" "}
                                  <span
                                    className={getTestResultColor(
                                      result.status
                                    )}
                                  >
                                    {getTestResultLabel(result.status)}
                                  </span>
                                </span>
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analysis">
          <Card>
            <CardHeader>
              <CardTitle>Performance Analysis</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Success Rate */}
              <div>
                <p className="font-semibold mb-4">Test Case Success Rate</p>
                <div className="space-y-3">
                  {results.submissions.map((submission, index) => {
                    const passed = submission.test_case_results?.filter(
                      (r) => r.passed
                    ).length || 0;
                    const total =
                      submission.test_case_results?.length || 0;
                    const rate = total > 0 ? (passed / total) * 100 : 0;

                    return (
                      <div key={submission.id}>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-semibold">
                            Problem {index + 1}
                          </span>
                          <span className="text-sm">
                            {passed}/{total} ({rate.toFixed(0)}%)
                          </span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div
                            className="bg-green-500 h-full rounded-full transition-all"
                            style={{ width: `${rate}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Language Distribution */}
              <div>
                <p className="font-semibold mb-4">Languages Used</p>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set(results.submissions.map((s) => s.language))).map(
                    (lang) => {
                      const count = results.submissions.filter(
                        (s) => s.language === lang
                      ).length;
                      return (
                        <Badge key={lang} variant="secondary">
                          {lang} ({count})
                        </Badge>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Tips */}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 rounded-lg p-4">
                <h4 className="font-semibold mb-2 text-blue-900 dark:text-blue-100">
                  Feedback & Tips
                </h4>
                <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
                  {Number(percentage) < 100 && (
                    <>
                      <li>
                        • Review problems where you didn't pass all test cases
                      </li>
                      <li>• Check edge cases in your solution</li>
                      <li>
                        • Practice similar problems to improve your coding
                        skills
                      </li>
                    </>
                  )}
                  {Number(percentage) === 100 && (
                    <li>• Perfect score! Excellent work! 🎉</li>
                  )}
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
