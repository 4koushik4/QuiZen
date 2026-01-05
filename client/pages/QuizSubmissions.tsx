import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Quiz, Attempt } from "@shared/api";
import {
  ArrowLeft,
  Search,
  BarChart3,
  Users,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  Copy,
  Pause,
  Play,
  Trash2,
  Globe,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";

import { supabase } from "@/lib/supabase";

export default function QuizSubmissions() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [submissions, setSubmissions] = useState<Attempt[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isStopped, setIsStopped] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isTogglingGlobal, setIsTogglingGlobal] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        // Fetch quiz details
        const { data: quizData, error: quizError } = await supabase
          .from("quizzes")
          .select(
            "id, title, description, questions, is_published, is_active, power_ups, code, is_global, creator_id",
          )
          .eq("id", id)
          .single();

        if (quizError) throw quizError;

        let mappedQuiz: Quiz | null = null;
        if (quizData) {
          mappedQuiz = {
            ...quizData,
            creatorId: quizData.creator_id,
            isPublished: quizData.is_published,
            isActive: quizData.is_active ?? true,
            isGlobal: quizData.is_global === true, // Explicitly ensure boolean
            createdAt: quizData.created_at,
            powerUps: quizData.power_ups || [],
            code: quizData.code,
          };
          setQuiz(mappedQuiz);
          // Set isStopped based on actual is_active state from database
          setIsStopped(!quizData.is_active);
        }

        // Fetch all submissions for this quiz
        const { data: submissionData, error: submissionError } = await supabase
          .from("attempts")
          .select("*")
          .eq("quiz_id", id)
          .order("completed_at", { ascending: false });

        if (submissionError) throw submissionError;

        const mappedSubmissions = submissionData
          ? submissionData.map((a: any) => ({
              ...a,
              quizId: a.quiz_id,
              userId: a.user_id,
              userName: a.user_name || a.user_id || "Unknown",
              totalPoints: a.total_points,
              timeTaken: a.time_taken,
              completedAt: a.completed_at,
            }))
          : [];

        // Access rules: creators, elevated roles, or users who submitted can view
        const elevatedRoles = ["teacher", "official", "admin"];
        const isCreator = mappedQuiz?.creatorId === user?.id;
        const hasOwnSubmission = mappedSubmissions.some(
          (s: any) => s.user_id === user?.id,
        );
        const canView =
          isCreator ||
          elevatedRoles.includes(user?.role || "") ||
          hasOwnSubmission;

        if (!canView) {
          toast.error(
            "You don't have access to view submissions for this quiz",
          );
          navigate("/dashboard");
          return;
        }

        setSubmissions(mappedSubmissions as Attempt[]);
      } catch (error) {
        console.error("Error fetching submissions:", error);
        toast.error("Failed to load submissions");
      } finally {
        setIsLoading(false);
      }
    };

    if (id && user) {
      fetchData();
    } else {
      // If we don't have an id or user yet, stop the loading spinner
      setIsLoading(false);
    }
  }, [id, user, navigate]);

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="container py-20 text-center">
        <h1 className="text-2xl font-bold">Quiz not found</h1>
        <Button asChild className="mt-4">
          <Link to="/dashboard">Back to Dashboard</Link>
        </Button>
      </div>
    );
  }

  const copyQuizCode = async () => {
    const code = quiz.code || "";

    if (!code) {
      toast.error("Quiz code not available");
      return;
    }

    try {
      // Try modern clipboard API first
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(code);
          toast.success("Quiz code copied to clipboard!");
          return;
        } catch (clipboardError) {
          console.warn(
            "Clipboard API blocked, trying fallback:",
            clipboardError,
          );
          // Continue to fallback
        }
      }

      // Fallback method for when clipboard API is blocked or unavailable
      const textArea = document.createElement("textarea");
      textArea.value = code;
      textArea.style.position = "fixed";
      textArea.style.top = "0";
      textArea.style.left = "0";
      textArea.style.opacity = "0";
      textArea.style.pointerEvents = "none";
      document.body.appendChild(textArea);

      textArea.focus();
      textArea.select();

      const successful = document.execCommand("copy");
      document.body.removeChild(textArea);

      if (successful) {
        toast.success("Quiz code copied to clipboard!");
      } else {
        throw new Error("execCommand failed");
      }
    } catch (error) {
      console.error("Copy error:", error);
      // Last resort: show the code and let user copy manually
      toast.success(`Quiz code: ${code}`);
      toast.message(
        "Long press to copy the code from the clipboard notification above",
      );
    }
  };

  const handleStopQuiz = async () => {
    if (!quiz?.id) return;

    // ✅ INSTANT UI UPDATE (no delay)
    setIsStopped(true);
    setQuiz((prev) => (prev ? { ...prev, isActive: false } : prev));

    try {
      const { error } = await supabase
        .from("quizzes")
        .update({ is_active: false })
        .eq("id", quiz.id);

      if (error) {
        throw error;
      }

      toast.success("Quiz stopped successfully");
    } catch (error) {
      // ❌ rollback if DB fails
      setIsStopped(false);
      setQuiz((prev) => (prev ? { ...prev, isActive: true } : prev));

      console.error("Stop quiz failed:", error);
      toast.error("Failed to stop quiz");
    }
  };

  const handleRestartQuiz = async () => {
    if (!quiz?.id) {
      toast.error("Quiz ID missing");
      return;
    }

    const { error } = await supabase
      .from("quizzes")
      .update({ is_active: true })
      .eq("id", quiz.id);

    if (error) {
      console.error("Restart quiz error:", error);
      toast.error("Failed to restart quiz");
      return;
    }

    toast.success("Quiz restarted successfully");

    // ✅ Update UI state immediately
    setIsStopped(false);
    setQuiz((prev) => (prev ? { ...prev, isActive: true } : prev));
  };

  const handleDeleteQuiz = async () => {
    if (
      !window.confirm(
        "Are you sure you want to delete this quiz? This action cannot be undone.",
      )
    ) {
      return;
    }

    setIsDeleting(true);
    try {
      // First verify the quiz exists and user is creator
      if (quiz?.creatorId !== user?.id) {
        throw new Error("You don't have permission to delete this quiz");
      }

      const { error, count } = await supabase
        .from("quizzes")
        .delete()
        .eq("id", id)
        .eq("creator_id", user?.id); // Extra safety: only delete if user is creator

      if (error) {
        console.error("Delete error details:", error);
        throw error;
      }

      if (count === 0) {
        throw new Error("Quiz not found or already deleted");
      }

      toast.success("Quiz deleted successfully");

      // Give the database a moment to sync before redirecting
      await new Promise((resolve) => setTimeout(resolve, 500));
      navigate("/dashboard");
    } catch (error: any) {
      console.error("Error deleting quiz:", error);
      toast.error(
        error?.message ||
          "Failed to delete quiz. Check permissions in Supabase.",
      );
      setIsDeleting(false);
    }
  };

  const handleToggleGlobal = async () => {
    if (!quiz?.id) return;

    const newGlobalStatus = !quiz.isGlobal;

    // Instant UI update
    setQuiz((prev) => (prev ? { ...prev, isGlobal: newGlobalStatus } : prev));

    setIsTogglingGlobal(true);
    try {
      const { error } = await supabase
        .from("quizzes")
        .update({ is_global: newGlobalStatus })
        .eq("id", quiz.id);

      if (error) {
        throw error;
      }

      toast.success(
        newGlobalStatus
          ? "Quiz is now global - visible to all students"
          : "Quiz is now private - requires a code to access",
      );
    } catch (error) {
      // Rollback on error
      setQuiz((prev) =>
        prev ? { ...prev, isGlobal: !newGlobalStatus } : prev,
      );

      console.error("Toggle global failed:", error);
      toast.error("Failed to update global status");
    } finally {
      setIsTogglingGlobal(false);
    }
  };

  const filteredSubmissions = submissions.filter((submission) =>
    (submission.userName || "")
      .toLowerCase()
      .includes(searchTerm.toLowerCase()),
  );

  const avgScore =
    submissions.length > 0
      ? Math.round(
          (submissions.reduce(
            (acc, s) => acc + (s.score / s.total_points || 0),
            0,
          ) /
            submissions.length) *
            100,
        )
      : 0;

  const avgTime =
    submissions.length > 0
      ? Math.round(
          submissions.reduce((acc, s) => acc + (s.time_taken || 0), 0) /
            submissions.length /
            60,
        )
      : 0;

  return (
    <div className="container py-12">
      <div className="mb-8 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" asChild>
              <Link to="/dashboard">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <div>
              <h1 className="text-3xl font-bold">{quiz.title}</h1>
              <p className="text-muted-foreground mt-1">
                View and analyze student submissions
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <div className="flex gap-2">
              <Button variant="outline" asChild>
                <Link to={`/edit/${quiz.id}`}>Edit Quiz</Link>
              </Button>
              <Button
                variant="outline"
                onClick={isStopped ? handleRestartQuiz : handleStopQuiz}
                className="gap-2"
              >
                {isStopped ? (
                  <>
                    <Play className="h-4 w-4" />
                    Restart Quiz
                  </>
                ) : (
                  <>
                    <Pause className="h-4 w-4" />
                    Stop Quiz
                  </>
                )}
              </Button>

              <Button
                variant="destructive"
                onClick={handleDeleteQuiz}
                disabled={isDeleting}
                className="gap-2"
              >
                <Trash2 className="h-4 w-4" />
                {isDeleting ? "Deleting..." : "Delete"}
              </Button>
            </div>

            <div className="flex items-center gap-3 rounded-lg border p-3 bg-muted/50">
              <Globe className="h-4 w-4 text-primary" />
              <div className="flex items-center gap-2">
                <Label
                  htmlFor="global-toggle"
                  className="font-medium cursor-pointer"
                >
                  Global Quiz
                </Label>
                <Switch
                  id="global-toggle"
                  checked={quiz.isGlobal || false}
                  onCheckedChange={handleToggleGlobal}
                  disabled={isTogglingGlobal}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Quiz Code Display */}
        <div className="rounded-lg border bg-muted/50 p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              Quiz Code
            </p>
            <p className="text-2xl font-bold font-mono">{quiz.code || "N/A"}</p>
          </div>
          <Button variant="outline" onClick={copyQuizCode} className="gap-2">
            <Copy className="h-4 w-4" />
            Copy Code
          </Button>
        </div>

        {isStopped && (
          <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
            <p className="text-sm font-medium text-yellow-800">
              This quiz has been stopped. Students can no longer submit answers.
            </p>
          </div>
        )}
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-4 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Submissions
            </CardTitle>
            <Users className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{submissions.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Score</CardTitle>
            <BarChart3 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgScore}%</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Time</CardTitle>
            <Clock className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgTime} min</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pass Rate</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {submissions.length > 0
                ? Math.round(
                    (submissions.filter(
                      (s) =>
                        ((s.score || 0) / (s.total_points || 1)) * 100 >= 70,
                    ).length /
                      submissions.length) *
                      100,
                  )
                : 0}
              %
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Submissions Table */}
      <Card>
        <CardHeader>
          <CardTitle>Submissions</CardTitle>
          <CardDescription>
            {submissions.length} student
            {submissions.length !== 1 ? "s have" : " has"} submitted this quiz
          </CardDescription>
          <div className="mt-4 flex items-center gap-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by student name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-xs"
            />
          </div>
        </CardHeader>
        <CardContent>
          {filteredSubmissions.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student Name</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Percentage</TableHead>
                    <TableHead>Time Taken</TableHead>
                    <TableHead>Submitted On</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSubmissions.map((submission: any) => {
                    const percentage = Math.round(
                      ((submission.score || 0) /
                        (submission.total_points || 1)) *
                        100,
                    );
                    const isPassed = percentage >= 70;

                    return (
                      <TableRow key={submission.id}>
                        <TableCell className="font-medium">
                          {submission.userName}
                        </TableCell>
                        <TableCell>
                          {submission.score} / {submission.total_points}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`font-bold ${
                              isPassed ? "text-green-500" : "text-red-500"
                            }`}
                          >
                            {percentage}%
                          </span>
                        </TableCell>
                        <TableCell>
                          {Math.floor((submission.time_taken || 0) / 60)}m{" "}
                          {submission.time_taken % 60}s
                        </TableCell>
                        <TableCell>
                          {new Date(submission.completed_at).toLocaleDateString(
                            undefined,
                            {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            },
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            asChild
                            className="text-primary"
                          >
                            <Link to={`/results/${submission.id}`}>
                              <Eye className="h-4 w-4 mr-1" /> View
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground">
                {submissions.length === 0
                  ? "No submissions yet. Share the quiz code with students to get started!"
                  : "No submissions match your search."}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
