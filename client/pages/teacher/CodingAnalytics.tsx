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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Loader2,
  Download,
  Users,
  TrendingUp,
  Code2,
  ArrowLeft,
} from "lucide-react";
import { toast } from "sonner";
import { callAPI, formatDateTime } from "@/lib/coding-utils";

interface Participant {
  id: string;
  user_id: string;
  total_score: number;
  submission_time: string;
  status: string;
  rank?: number;
  users: {
    full_name: string;
    email: string;
  };
}

interface Analytics {
  total_participants: number;
  average_score: number;
  highest_score: number;
  lowest_score: number;
  completion_rate: string;
  language_usage: Record<string, number>;
  problem_statistics: Record<string, any>;
  total_marks: number;
}

export default function CodingAnalytics() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id: testId } = useParams<{ id: string }>();
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [rankings, setRankings] = useState<Participant[]>([]);
  const [testData, setTestData] = useState<any>(null);

  useEffect(() => {
    if (!user || !testId) {
      navigate("/coding-tests");
      return;
    }
    loadAnalytics();
  }, [user, testId, navigate]);

  const loadAnalytics = async () => {
    try {
      setIsLoading(true);
      const [analyticsData, rankingsData, testDetails] = await Promise.all([
        callAPI(
          `/api/coding-tests/${testId}/analytics`,
          "GET",
        ),
        callAPI(
          `/api/coding-tests/${testId}/rankings`,
          "GET",
        ),
        callAPI(`/api/coding-tests/${testId}`, "GET"),
      ]);

      setAnalytics(analyticsData);
      setRankings(rankingsData);
      setTestData(testDetails);
    } catch (error: any) {
      toast.error(error.message || "Failed to load analytics");
      navigate("/coding-tests");
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportCSV = async () => {
    try {
      setIsExporting(true);
      // Import Supabase to get auth token
      const { supabase } = await import("@/lib/supabase");
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const headers: HeadersInit = {};
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }

      const response = await fetch(
        `/api/coding-tests/${testId}/export-csv`,
        {
          method: "GET",
          headers,
        },
      );

      if (!response.ok) throw new Error("Export failed");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${testData?.title || "test"}_results.csv`;
      a.click();
      window.URL.revokeObjectURL(url);

      toast.success("Results exported successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to export results");
    } finally {
      setIsExporting(false);
    }
  };

  if (!user) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (isLoading || !analytics) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const languageData = Object.entries(analytics.language_usage).map(
    ([name, value]) => ({
      name,
      value,
    }),
  );

  const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

  return (
    <div className="container py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => navigate("/coding-tests")}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold">{testData?.title}</h1>
            <p className="text-muted-foreground">Test Analytics & Results</p>
          </div>
        </div>
        <Button
          onClick={handleExportCSV}
          disabled={isExporting}
          className="gap-2"
        >
          {isExporting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Exporting...
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              Export CSV
            </>
          )}
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-muted-foreground">
              <Users className="h-4 w-4 inline mr-2" />
              Total Participants
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{analytics.total_participants}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-muted-foreground">
              Average Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">
              {analytics.average_score.toFixed(1)}
            </p>
            <p className="text-xs text-muted-foreground">
              out of {analytics.total_marks}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-muted-foreground">
              Highest Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{analytics.highest_score}</p>
            <p className="text-xs text-muted-foreground">
              Completion Rate: {analytics.completion_rate}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-muted-foreground">
              <Code2 className="h-4 w-4 inline mr-2" />
              Low Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{analytics.lowest_score}</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="rankings" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="rankings">Rankings</TabsTrigger>
          <TabsTrigger value="charts">Charts</TabsTrigger>
          <TabsTrigger value="problems">Problem Stats</TabsTrigger>
        </TabsList>

        {/* Rankings Tab */}
        <TabsContent value="rankings">
          <Card>
            <CardHeader>
              <CardTitle>Leaderboard</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">Rank</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead className="text-right">Score</TableHead>
                      <TableHead className="text-right">Submitted</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rankings.map((participant, index) => (
                      <TableRow key={participant.id}>
                        <TableCell>
                          <span className="font-bold text-lg">
                            #{index + 1}
                          </span>
                        </TableCell>
                        <TableCell className="font-semibold">
                          {participant.users.full_name}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {participant.users.email}
                        </TableCell>
                        <TableCell className="text-right font-bold">
                          {participant.total_score}/{analytics.total_marks}
                        </TableCell>
                        <TableCell className="text-right text-sm text-muted-foreground">
                          {participant.submission_time
                            ? formatDateTime(participant.submission_time)
                            : "Not submitted"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Charts Tab */}
        <TabsContent value="charts" className="space-y-4">
          {/* Score Distribution */}
          <Card>
            <CardHeader>
              <CardTitle>Score Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart
                  data={rankings.map((p) => ({
                    name: p.users.full_name.split(" ")[0],
                    score: p.total_score,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="name"
                    angle={-45}
                    textAnchor="end"
                    height={80}
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="score" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Language Usage */}
          {languageData.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Language Usage</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={languageData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value }) => `${name}: ${value}`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {languageData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Problem Stats Tab */}
        <TabsContent value="problems">
          <Card>
            <CardHeader>
              <CardTitle>Problem Statistics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(analytics.problem_statistics).map(
                  ([problemId, stats]: [string, any]) => (
                    <div
                      key={problemId}
                      className="border rounded-lg p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold">{stats.title}</h4>
                        <span className="text-sm font-bold">
                          {stats.passed}/{stats.totalSubmissions} passed
                        </span>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="flex-1 bg-muted rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-green-500 h-full"
                            style={{
                              width: `${stats.successRate}%`,
                            }}
                          />
                        </div>
                        <span className="text-sm font-semibold min-w-fit">
                          {stats.successRate.toFixed(1)}%
                        </span>
                      </div>

                      <div className="flex gap-4 text-sm text-muted-foreground">
                        <span>Total Submissions: {stats.totalSubmissions}</span>
                        <span>Passed: {stats.passed}</span>
                        <span>
                          Failed: {stats.totalSubmissions - stats.passed}
                        </span>
                      </div>
                    </div>
                  ),
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
