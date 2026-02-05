import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ArrowLeft,
  Download,
  Users,
  Trophy,
  Clock,
  BarChart3,
  Loader2,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { CodingTest } from "@shared/api";
import { supabase } from "@/lib/supabase";

export default function CodingAnalytics() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [test, setTest] = useState<CodingTest | null>(null);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user || (user.role !== "teacher" && user.role !== "admin")) {
      navigate("/dashboard");
      return;
    }
    fetchData();
  }, [id, user]);

  const fetchData = async () => {
    try {
      setIsLoading(true);

      // Fetch test details
      const { data: testData, error: testError } = await supabase
        .from("coding_tests")
        .select("*")
        .eq("id", id)
        .single();

      if (testError) throw testError;
      setTest(testData);

      // Fetch submissions
      const { data: subData, error: subError } = await supabase
        .from("coding_submissions")
        .select(
          `
          *,
          user:user_id (name, email)
        `,
        )
        .eq("test_id", id)
        .order("total_score", { ascending: false });

      if (subError) throw subError;
      setSubmissions(subData || []);
    } catch (error: any) {
      toast.error("Failed to load analytics: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const exportCSV = () => {
    if (!submissions.length) return;

    const headers = [
      "Rank",
      "Name",
      "Email",
      "Score",
      "Completion Status",
      "Time Taken (mins)",
      "Submitted At",
    ];
    const csvContent = [
      headers.join(","),
      ...submissions.map((s, idx) =>
        [
          idx + 1,
          s.user.name,
          s.user.email,
          s.total_score,
          s.status,
          Math.round(s.time_taken / 60),
          new Date(s.created_at).toLocaleString(),
        ].join(","),
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `analytics_${test?.title || "test"}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!test) return <div>Test not found</div>;

  const totalParticipants = submissions.length;
  const avgScore = submissions.length
    ? (
        submissions.reduce((acc, s) => acc + s.total_score, 0) /
        totalParticipants
      ).toFixed(1)
    : 0;
  const completionRate = submissions.length
    ? Math.round(
        (submissions.filter((s) => s.status === "completed").length /
          totalParticipants) *
          100,
      )
    : 0;

  return (
    <div className="container py-8 max-w-6xl">
      <div className="flex items-center gap-4 mb-8">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/coding-tests")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold tracking-tight">
            {test.title} - Analytics
          </h1>
          <p className="text-muted-foreground">
            Performance and engagement metrics
          </p>
        </div>
        <Button
          onClick={exportCSV}
          variant="outline"
          disabled={submissions.length === 0}
        >
          <Download className="mr-2 h-4 w-4" /> Export CSV
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-4 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Participants
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalParticipants}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Average Score
            </CardTitle>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {avgScore} / {test.total_marks || test.totalMarks}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Completion Rate
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completionRate}%</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Time Limit
            </CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{test.duration} mins</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Rank List</CardTitle>
          <CardDescription>
            Performance breakdown of all participants
          </CardDescription>
        </CardHeader>
        <CardContent>
          {submissions.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              No submissions yet.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16 text-center">Rank</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead className="text-center">Score</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-center">Time Taken</TableHead>
                  <TableHead className="text-right">Submitted At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {submissions.map((s, idx) => (
                  <TableRow key={s.id}>
                    <TableCell className="text-center font-bold">
                      #{idx + 1}
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{s.user.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {s.user.email}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-center font-mono font-bold text-primary">
                      {s.total_score}
                    </TableCell>
                    <TableCell className="text-center">
                      {s.status === "completed" ? (
                        <span className="inline-flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full font-medium">
                          <CheckCircle2 className="h-3 w-3" /> Completed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-yellow-600 bg-yellow-50 px-2 py-1 rounded-full font-medium">
                          <Clock className="h-3 w-3" /> In Progress
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-center text-sm">
                      {Math.floor(s.time_taken / 60)}m {s.time_taken % 60}s
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">
                      {new Date(s.created_at).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
