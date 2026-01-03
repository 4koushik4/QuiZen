import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  BarChart3,
  TrendingUp,
  Users,
  FileText,
  Calendar,
  Download,
  Filter,
  Loader2,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

interface QuizStat {
  id: string;
  title: string;
  totalSubmissions: number;
  avgScore: number;
  passRate: number;
  avgTime: number;
}

interface UserStat {
  id: string;
  name: string;
  email: string;
  role: string;
  quizzesAttempted: number;
  avgScore: number;
}

interface AttemptData {
  id: string;
  quiz_id: string;
  user_name: string;
  user_id: string;
  score: number;
  total_points: number;
  time_taken: number;
  completed_at: string;
}

export default function Reports() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [timeRange, setTimeRange] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  // Student specific
  const [studentAttempts, setStudentAttempts] = useState<AttemptData[]>([]);
  const [studentStats, setStudentStats] = useState({
    totalAttempts: 0,
    avgScore: 0,
    bestScore: 0,
    totalTime: 0,
  });

  // Teacher specific
  const [teacherQuizzes, setTeacherQuizzes] = useState<QuizStat[]>([]);
  const [teacherStats, setTeacherStats] = useState({
    totalQuizzes: 0,
    totalSubmissions: 0,
    avgSubmissionRate: 0,
    totalStudents: 0,
  });

  // Official/Admin specific
  const [platformStats, setPlatformStats] = useState({
    totalQuizzes: 0,
    totalAttempts: 0,
    activeUsers: 0,
    avgScore: 0,
  });
  const [allUserStats, setAllUserStats] = useState<UserStat[]>([]);

  useEffect(() => {
    if (!user) {
      navigate("/login?redirect=/reports");
      return;
    }

    const fetchData = async () => {
      setIsLoading(true);
      try {
        if (user.role === "student") {
          await fetchStudentData();
        } else if (user.role === "teacher") {
          await fetchTeacherData();
        } else if (user.role === "official" || user.role === "admin") {
          await fetchOfficialData();
        }
      } catch (error) {
        console.error("Error fetching reports:", error);
        toast.error("Failed to load reports");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [user, navigate]);

  const fetchStudentData = async () => {
    const { data, error } = await supabase
      .from("attempts")
      .select("*")
      .eq("user_id", user.id)
      .order("completed_at", { ascending: false });

    if (error) {
      console.error("Error fetching student attempts:", error);
      return;
    }

    if (data && data.length > 0) {
      setStudentAttempts(data);

      const avgScore = Math.round(
        data.reduce((acc, a) => acc + (a.score / a.total_points) * 100, 0) /
          data.length,
      );
      const bestScore = Math.max(
        ...data.map((a) => (a.score / a.total_points) * 100),
      );
      const totalTime = data.reduce((acc, a) => acc + a.time_taken, 0);

      setStudentStats({
        totalAttempts: data.length,
        avgScore,
        bestScore: Math.round(bestScore),
        totalTime,
      });
    }
  };

  const fetchTeacherData = async () => {
    // Get teacher's quizzes
    const { data: quizzesData } = await supabase
      .from("quizzes")
      .select("id,title")
      .eq("creator_id", user.id);

    if (!quizzesData || quizzesData.length === 0) {
      setTeacherStats({
        totalQuizzes: 0,
        totalSubmissions: 0,
        avgSubmissionRate: 0,
        totalStudents: 0,
      });
      setTeacherQuizzes([]);
      return;
    }

    const quizIds = quizzesData.map((q) => q.id);

    // Get all attempts for these quizzes
    const { data: attemptsData } = await supabase
      .from("attempts")
      .select("*")
      .in("quiz_id", quizIds);

    if (attemptsData) {
      const quizStats: QuizStat[] = quizzesData.map((quiz) => {
        const quizAttempts = attemptsData.filter((a) => a.quiz_id === quiz.id);
        const avgScore =
          quizAttempts.length > 0
            ? Math.round(
                quizAttempts.reduce(
                  (acc, a) => acc + (a.score / a.total_points) * 100,
                  0,
                ) / quizAttempts.length,
              )
            : 0;
        const passRate =
          quizAttempts.length > 0
            ? Math.round(
                (quizAttempts.filter(
                  (a) => (a.score / a.total_points) * 100 >= 70,
                ).length /
                  quizAttempts.length) *
                  100,
              )
            : 0;
        const avgTime =
          quizAttempts.length > 0
            ? Math.round(
                quizAttempts.reduce((acc, a) => acc + a.time_taken, 0) /
                  quizAttempts.length /
                  60,
              )
            : 0;

        return {
          id: quiz.id,
          title: quiz.title,
          totalSubmissions: quizAttempts.length,
          avgScore,
          passRate,
          avgTime,
        };
      });

      setTeacherQuizzes(quizStats);

      const totalSubmissions = attemptsData.length;
      const totalStudents = new Set(attemptsData.map((a) => a.user_id)).size;

      setTeacherStats({
        totalQuizzes: quizzesData.length,
        totalSubmissions,
        avgSubmissionRate: Math.round(
          (totalSubmissions / (quizzesData.length * 10)) * 100,
        ),
        totalStudents,
      });
    }
  };

  const fetchOfficialData = async () => {
    // Get all quizzes
    const { data: allQuizzes } = await supabase.from("quizzes").select("id");

    // Get all attempts
    const { data: allAttempts } = await supabase.from("attempts").select("*");

    if (allQuizzes && allAttempts) {
      const avgScore =
        allAttempts.length > 0
          ? Math.round(
              allAttempts.reduce(
                (acc, a) => acc + (a.score / a.total_points) * 100,
                0,
              ) / allAttempts.length,
            )
          : 0;

      const activeUsers = new Set(allAttempts.map((a) => a.user_id)).size;

      setPlatformStats({
        totalQuizzes: allQuizzes.length,
        totalAttempts: allAttempts.length,
        activeUsers,
        avgScore,
      });

      // Get user-level statistics
      const userMap = new Map<string, UserStat>();

      for (const attempt of allAttempts) {
        if (!userMap.has(attempt.user_id)) {
          userMap.set(attempt.user_id, {
            id: attempt.user_id,
            name: attempt.user_name || "Unknown",
            email: "",
            role: "student",
            quizzesAttempted: 0,
            avgScore: 0,
          });
        }

        const stat = userMap.get(attempt.user_id)!;
        stat.quizzesAttempted += 1;
        stat.avgScore =
          (stat.avgScore * (stat.quizzesAttempted - 1) +
            (attempt.score / attempt.total_points) * 100) /
          stat.quizzesAttempted;
      }

      setAllUserStats(
        Array.from(userMap.values()).sort((a, b) => b.avgScore - a.avgScore),
      );
    }
  };

  if (!user) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container py-12">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Reports & Analytics</h1>
        <p className="text-muted-foreground mt-2">
          {user.role === "student"
            ? "Track your quiz performance and progress"
            : user.role === "teacher"
              ? "Monitor student performance and quiz statistics"
              : "Platform-wide analytics and user management"}
        </p>
      </div>

      {/* Role-specific Reports */}
      {user.role === "student" && (
        <StudentReports stats={studentStats} attempts={studentAttempts} />
      )}

      {user.role === "teacher" && (
        <TeacherReports
          stats={teacherStats}
          quizzes={teacherQuizzes}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
        />
      )}

      {(user.role === "official" || user.role === "admin") && (
        <OfficialReports
          stats={platformStats}
          users={allUserStats}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
        />
      )}
    </div>
  );
}

function StudentReports({
  stats,
  attempts,
}: {
  stats: {
    totalAttempts: number;
    avgScore: number;
    bestScore: number;
    totalTime: number;
  };
  attempts: AttemptData[];
}) {
  const filteredAttempts = attempts.slice(0, 10);

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Quizzes Attempted"
          value={stats.totalAttempts}
          icon={<FileText className="h-5 w-5 text-blue-500" />}
        />
        <StatCard
          title="Average Score"
          value={`${stats.avgScore}%`}
          icon={<BarChart3 className="h-5 w-5 text-green-500" />}
          trend={stats.avgScore > 70 ? "up" : "down"}
        />
        <StatCard
          title="Best Score"
          value={`${stats.bestScore}%`}
          icon={<TrendingUp className="h-5 w-5 text-purple-500" />}
        />
        <StatCard
          title="Total Time"
          value={`${Math.round(stats.totalTime / 3600)}h`}
          icon={<Calendar className="h-5 w-5 text-orange-500" />}
        />
      </div>

      {/* Recent Attempts */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Quiz Attempts</CardTitle>
          <CardDescription>
            Your last {Math.min(10, attempts.length)} quiz attempts
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredAttempts.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium">Quiz</th>
                    <th className="text-left py-3 px-4 font-medium">Score</th>
                    <th className="text-left py-3 px-4 font-medium">
                      Percentage
                    </th>
                    <th className="text-left py-3 px-4 font-medium">
                      Time Taken
                    </th>
                    <th className="text-left py-3 px-4 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAttempts.map((attempt) => {
                    const percentage = Math.round(
                      (attempt.score / attempt.total_points) * 100,
                    );
                    const isPassed = percentage >= 70;

                    return (
                      <tr
                        key={attempt.id}
                        className="border-b hover:bg-muted/50"
                      >
                        <td className="py-3 px-4">
                          Quiz {attempt.quiz_id.slice(0, 8)}
                        </td>
                        <td className="py-3 px-4 font-medium">
                          {attempt.score}/{attempt.total_points}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`font-bold ${
                              isPassed ? "text-green-600" : "text-red-600"
                            }`}
                          >
                            {percentage}%
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          {Math.floor(attempt.time_taken / 60)}m{" "}
                          {attempt.time_taken % 60}s
                        </td>
                        <td className="py-3 px-4 text-muted-foreground">
                          {new Date(attempt.completed_at).toLocaleDateString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground">
                No quiz attempts yet. Start taking quizzes to see your progress!
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function TeacherReports({
  stats,
  quizzes,
  searchTerm,
  setSearchTerm,
}: {
  stats: {
    totalQuizzes: number;
    totalSubmissions: number;
    avgSubmissionRate: number;
    totalStudents: number;
  };
  quizzes: QuizStat[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
}) {
  const filteredQuizzes = quizzes.filter((q) =>
    q.title.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Quizzes Created"
          value={stats.totalQuizzes}
          icon={<FileText className="h-5 w-5 text-blue-500" />}
        />
        <StatCard
          title="Total Submissions"
          value={stats.totalSubmissions}
          icon={<Users className="h-5 w-5 text-green-500" />}
          trend={stats.totalSubmissions > 10 ? "up" : "neutral"}
        />
        <StatCard
          title="Unique Students"
          value={stats.totalStudents}
          icon={<Users className="h-5 w-5 text-purple-500" />}
        />
        <StatCard
          title="Avg Submission Rate"
          value={`${stats.avgSubmissionRate}%`}
          icon={<TrendingUp className="h-5 w-5 text-orange-500" />}
        />
      </div>

      {/* Quiz Performance */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Quiz Performance</CardTitle>
            <CardDescription>
              Performance metrics for all your quizzes
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="Search quizzes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-xs"
            />
          </div>
        </CardHeader>
        <CardContent>
          {filteredQuizzes.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium">
                      Quiz Title
                    </th>
                    <th className="text-left py-3 px-4 font-medium">
                      Submissions
                    </th>
                    <th className="text-left py-3 px-4 font-medium">
                      Avg Score
                    </th>
                    <th className="text-left py-3 px-4 font-medium">
                      Pass Rate
                    </th>
                    <th className="text-left py-3 px-4 font-medium">
                      Avg Time
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQuizzes.map((quiz) => (
                    <tr key={quiz.id} className="border-b hover:bg-muted/50">
                      <td className="py-3 px-4 font-medium">{quiz.title}</td>
                      <td className="py-3 px-4">{quiz.totalSubmissions}</td>
                      <td className="py-3 px-4">
                        <span className="font-bold">{quiz.avgScore}%</span>
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={
                            quiz.passRate >= 70 ? "default" : "secondary"
                          }
                        >
                          {quiz.passRate}%
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">
                        {quiz.avgTime} min
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground">
                {quizzes.length === 0
                  ? "No quizzes created yet. Create your first quiz to see analytics!"
                  : "No quizzes match your search."}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function OfficialReports({
  stats,
  users,
  searchTerm,
  setSearchTerm,
}: {
  stats: {
    totalQuizzes: number;
    totalAttempts: number;
    activeUsers: number;
    avgScore: number;
  };
  users: UserStat[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
}) {
  const filteredUsers = users.filter((u) =>
    u.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="space-y-8">
      {/* Platform Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Quizzes"
          value={stats.totalQuizzes}
          icon={<FileText className="h-5 w-5 text-blue-500" />}
        />
        <StatCard
          title="Total Attempts"
          value={stats.totalAttempts}
          icon={<BarChart3 className="h-5 w-5 text-green-500" />}
          trend={stats.totalAttempts > 50 ? "up" : "neutral"}
        />
        <StatCard
          title="Active Users"
          value={stats.activeUsers}
          icon={<Users className="h-5 w-5 text-purple-500" />}
        />
        <StatCard
          title="Platform Avg Score"
          value={`${stats.avgScore}%`}
          icon={<TrendingUp className="h-5 w-5 text-orange-500" />}
        />
      </div>

      {/* User Performance */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>User Performance Leaderboard</CardTitle>
            <CardDescription>
              Top performers across the platform
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-xs"
            />
          </div>
        </CardHeader>
        <CardContent>
          {filteredUsers.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium">Rank</th>
                    <th className="text-left py-3 px-4 font-medium">
                      User Name
                    </th>
                    <th className="text-left py-3 px-4 font-medium">
                      Quizzes Attempted
                    </th>
                    <th className="text-left py-3 px-4 font-medium">
                      Average Score
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user, index) => (
                    <tr key={user.id} className="border-b hover:bg-muted/50">
                      <td className="py-3 px-4 font-bold">#{index + 1}</td>
                      <td className="py-3 px-4 font-medium">{user.name}</td>
                      <td className="py-3 px-4">{user.quizzesAttempted}</td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-green-600">
                          {Math.round(user.avgScore)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground">
                {users.length === 0
                  ? "No user data yet."
                  : "No users match your search."}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  trend,
}: {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: "up" | "down" | "neutral";
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent className="flex items-end justify-between">
        <div className="text-2xl font-bold">{value}</div>
        {trend && (
          <div
            className={`flex items-center gap-1 text-xs ${
              trend === "up"
                ? "text-green-600"
                : trend === "down"
                  ? "text-red-600"
                  : "text-muted-foreground"
            }`}
          >
            {trend === "up" && <ArrowUpRight className="h-4 w-4" />}
            {trend === "down" && <ArrowDownRight className="h-4 w-4" />}
            {trend === "up" && "Up"}
            {trend === "down" && "Down"}
            {trend === "neutral" && "Stable"}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
