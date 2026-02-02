import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Quiz, Attempt } from "@shared/api";
import {
  Plus,
  Search,
  FileText,
  CheckCircle2,
  Clock,
  BarChart3,
  ArrowRight,
  GraduationCap,
  Briefcase,
  User as UserIcon,
  LayoutDashboard,
  Loader2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

import { supabase } from "@/lib/supabase";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [globalQuizzes, setGlobalQuizzes] = useState<Quiz[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate("/login?redirect=/dashboard");
      return;
    }

    let mounted = true;

    const fetchWithTimeout = <T,>(p: Promise<T>, ms = 8000) => {
      const timeout = new Promise<T>((_res, rej) =>
        setTimeout(() => rej(new Error("Request timed out")), ms),
      );
      return Promise.race([p, timeout]);
    };

    const fetchData = async () => {
      setIsLoading(true);
      try {
        if (!supabase) {
          console.warn("Supabase client not initialized in Dashboard");
          return;
        }

        // Limit selected fields to what's needed to speed responses
        const { data: quizData, error: quizError } = await fetchWithTimeout(
          supabase
            .from("quizzes")
            // avoid selecting related rows here to prevent RLS recursion
            .select(
              "id,title,description,type,code,is_published,is_global,creator_id,created_at,questions",
            )
            .eq("creator_id", user.id),
        );

        if (quizError) console.error("Error fetching quizzes:", quizError);
        console.debug("Fetched quizzes:", quizData);

        // Build attempt query based on user role
        let attemptQuery = supabase
          .from("attempts")
          .select(
            "id,quiz_id,user_id,user_name,score,total_points,time_taken,completed_at,quizzes(id,title)",
          )
          .order("completed_at", { ascending: false });

        if (user.role === "student") {
          // Students see their own attempts
          attemptQuery = attemptQuery.eq("user_id", user.id);
        } else if (
          user.role === "teacher" &&
          quizData &&
          quizData.length > 0
        ) {
          // Teachers see submissions on their created quizzes
          const quizIds = quizData.map((q: any) => q.id);
          attemptQuery = attemptQuery.in("quiz_id", quizIds);
        }
        // For official/admin: fetch all attempts (will be unfiltered)

        const { data: attemptData, error: attemptError } =
          await fetchWithTimeout(attemptQuery);

        if (attemptError)
          console.error("Error fetching attempts:", attemptError);
        console.debug("Fetched attempts:", attemptData);

        if (!mounted) return;

        if (quizData) {
          setQuizzes(
            quizData.map((q: any) => ({
              ...q,
              questions: q.questions || [],
              creatorId: q.creator_id,
              isPublished: q.is_published,
              isGlobal: q.is_global ?? false,
              createdAt: q.created_at,
            })),
          );
        }

        if (attemptData) {
          setAttempts(
            attemptData.map((a: any) => {
              // Try to get quiz title from relationship, fallback to quiz lookup
              let quizTitle = a.quizzes?.title;
              if (!quizTitle && quizData) {
                const quiz = quizData.find((q: any) => q.id === a.quiz_id);
                quizTitle = quiz?.title;
              }
              return {
                ...a,
                quizId: a.quiz_id,
                userId: a.user_id,
                userName: a.user_name,
                totalPoints: a.total_points,
                timeTaken: a.time_taken,
                completedAt: a.completed_at,
                quizTitle: quizTitle || "Quiz",
              };
            }),
          );
        }

        // Fetch global quizzes for students
        if (user.role === "student") {
          const { data: globalData, error: globalError } =
            await fetchWithTimeout(
              supabase
                .from("quizzes")
                .select(
                  "id,title,description,type,code,is_published,is_global,creator_id,created_at,questions",
                )
                .eq("is_global", true)
                .eq("is_active", true)
                .eq("is_published", true),
            );

          if (globalError)
            console.error("Error fetching global quizzes:", globalError);

          if (!mounted) return;

          if (globalData) {
            setGlobalQuizzes(
              globalData.map((q: any) => ({
                ...q,
                questions: q.questions || [],
                creatorId: q.creator_id,
                isPublished: q.is_published,
                isGlobal: q.is_global ?? true,
                createdAt: q.created_at,
              })),
            );
          }
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    fetchData();

    return () => {
      mounted = false;
    };
  }, [user, navigate]);

  if (!user) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const getRoleGreeting = () => {
    const greetings = {
      student: "Keep learning and improving your skills!",
      teacher: "Manage and create quizzes for your students.",
      official: "Oversee all quizzes and maintain quality standards.",
      admin: "Full system administration and management.",
    };
    return greetings[user.role] || "Welcome to QuiZen!";
  };

  const getRoleIcon = () => {
    const icons = {
      student: <GraduationCap className="h-12 w-12 text-blue-500" />,
      teacher: <UserIcon className="h-12 w-12 text-green-500" />,
      official: <Briefcase className="h-12 w-12 text-purple-500" />,
      admin: <BarChart3 className="h-12 w-12 text-orange-500" />,
    };
    return icons[user.role];
  };

  return (
    <div className="container py-12">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome back, {user.name}!
          </h1>
          <p className="text-muted-foreground mt-2">{getRoleGreeting()}</p>
        </div>
        <div className="flex gap-2">
          {(user.role === "teacher" ||
            user.role === "official" ||
            user.role === "admin") && (
            <Button asChild>
              <Link to="/create">
                <Plus className="mr-2 h-4 w-4" /> Create Quiz
              </Link>
            </Button>
          )}
          {user.role === "student" && (
            <Button asChild>
              <Link to="/join">
                <Plus className="mr-2 h-4 w-4" /> Join Quiz
              </Link>
            </Button>
          )}
          <Button variant="outline" asChild>
            <Link to="/join">Browse Quizzes</Link>
          </Button>
        </div>
      </div>

      {/* Stats Overview - Role-specific */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-12">
        {user.role === "student" ? (
          <>
            <StatsCard
              title="Quizzes Attempted"
              value={attempts.length}
              icon={<FileText className="h-5 w-5 text-blue-500" />}
            />
            <StatsCard
              title="Average Score"
              value={
                attempts.length > 0
                  ? (() => {
                      const validAttempts = attempts.filter(
                        (a) => a.totalPoints && a.totalPoints > 0,
                      );
                      if (validAttempts.length === 0) return "N/A";
                      const avg =
                        validAttempts.reduce(
                          (acc, a) => acc + (a.score / a.totalPoints) * 100,
                          0,
                        ) / validAttempts.length;
                      return `${Math.round(avg)}%`;
                    })()
                  : "N/A"
              }
              icon={<BarChart3 className="h-5 w-5 text-green-500" />}
            />
            <StatsCard
              title="Best Score"
              value={
                attempts.length > 0
                  ? (() => {
                      const validAttempts = attempts.filter(
                        (a) => a.totalPoints && a.totalPoints > 0,
                      );
                      if (validAttempts.length === 0) return "N/A";
                      const maxScore = Math.max(
                        ...validAttempts.map(
                          (a) => (a.score / a.totalPoints) * 100,
                        ),
                      );
                      return `${Math.round(maxScore)}%`;
                    })()
                  : "N/A"
              }
              icon={<CheckCircle2 className="h-5 w-5 text-purple-500" />}
            />
            <StatsCard
              title="Avg Time/Quiz"
              value={
                attempts.length > 0
                  ? `${Math.round(
                      attempts.reduce((acc, a) => acc + (a.timeTaken || 0), 0) /
                        attempts.length /
                        60,
                    )} min`
                  : "N/A"
              }
              icon={<Clock className="h-5 w-5 text-orange-500" />}
            />
          </>
        ) : user.role === "teacher" ? (
          <>
            <StatsCard
              title="Quizzes Created"
              value={quizzes.length}
              icon={<FileText className="h-5 w-5 text-blue-500" />}
            />
            <StatsCard
              title="Total Submissions"
              value={attempts.length}
              icon={<CheckCircle2 className="h-5 w-5 text-green-500" />}
            />
            <StatsCard
              title="Avg Submission Rate"
              value={
                quizzes.length > 0
                  ? `${Math.round((attempts.length / (quizzes.length * 5)) * 100)}%`
                  : "N/A"
              }
              icon={<BarChart3 className="h-5 w-5 text-purple-500" />}
            />
            <StatsCard
              title="Published Quizzes"
              value={quizzes.filter((q) => q.isPublished).length}
              icon={<Clock className="h-5 w-5 text-orange-500" />}
            />
          </>
        ) : (
          <>
            <StatsCard
              title="Total Quizzes"
              value={quizzes.length}
              icon={<FileText className="h-5 w-5 text-blue-500" />}
            />
            <StatsCard
              title="Total Submissions"
              value={attempts.length}
              icon={<CheckCircle2 className="h-5 w-5 text-green-500" />}
            />
            <StatsCard
              title="Active Users"
              value={new Set(attempts.map((a) => a.userId)).size}
              icon={<BarChart3 className="h-5 w-5 text-purple-500" />}
            />
            <StatsCard
              title="Platform Health"
              value="Healthy"
              icon={<CheckCircle2 className="h-5 w-5 text-orange-500" />}
            />
          </>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main Content: Quizzes */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">
              {user.role === "student"
                ? "Recent Quizzes"
                : user.role === "teacher"
                  ? "My Quizzes"
                  : "All Quizzes"}
            </h2>
            <Button variant="ghost" size="sm" className="text-primary">
              View All
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {quizzes.length > 0 ? (
              quizzes.map((quiz) => (
                <QuizCard
                  key={quiz.id}
                  quiz={quiz}
                  userRole={user.role}
                  userId={user.id}
                  navigate={navigate}
                />
              ))
            ) : (
              <div className="col-span-full flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-12 text-center">
                <LayoutDashboard className="mb-4 h-12 w-12 text-muted-foreground/50" />
                <h3 className="text-lg font-medium">
                  {user.role === "student"
                    ? "No quizzes available"
                    : "No quizzes created yet"}
                </h3>
                <p className="text-sm text-muted-foreground mb-6">
                  {user.role === "student"
                    ? "Browse and join quizzes created by teachers to test your knowledge."
                    : user.role === "teacher"
                      ? "Create engaging quizzes for your students and track their progress."
                      : "Manage all quizzes across the platform and maintain quality."}
                </p>
                <Button asChild variant="outline">
                  <Link
                    to={
                      user.role === "student"
                        ? "/join"
                        : user.role === "teacher"
                          ? "/create"
                          : "/create"
                    }
                  >
                    {user.role === "student" ? "Browse Quizzes" : "Create Quiz"}
                  </Link>
                </Button>
              </div>
            )}
          </div>

          {/* Global Quizzes Section - Only for Students */}
          {user.role === "student" && globalQuizzes.length > 0 && (
            <div className="space-y-4 mt-8 lg:mt-0 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Global Quizzes</h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {globalQuizzes.map((quiz) => (
                  <QuizCard
                    key={quiz.id}
                    quiz={quiz}
                    userRole={user.role}
                    userId={user.id}
                    navigate={navigate}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar: Role-specific activity */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">
              {user.role === "student"
                ? "Recent Results"
                : user.role === "teacher"
                  ? "Student Submissions"
                  : "Recent Activity"}
            </h2>
          </div>

          <Card>
            <CardContent className="p-0">
              {attempts.length > 0 ? (
                <div className="divide-y">
                  {attempts.slice(0, 5).map((attempt) => (
                    <div
                      key={attempt.id}
                      className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-medium leading-none">
                          {user.role === "student"
                            ? attempt.quizTitle || "Quiz"
                            : attempt.userName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(attempt.completedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-primary">
                          {Math.round(
                            (attempt.score / attempt.totalPoints) * 100,
                          )}
                          %
                        </p>
                        <Link
                          to={`/results/${attempt.id}`}
                          className="text-[10px] text-muted-foreground hover:underline"
                        >
                          View
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center">
                  <p className="text-sm text-muted-foreground">
                    {user.role === "student"
                      ? "No quiz attempts yet. Join a quiz to get started!"
                      : "No submissions yet"}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {user.role === "student" && (
                <>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    asChild
                  >
                    <Link to="/join">Browse Quizzes</Link>
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    asChild
                  >
                    <Link to="/reports">View Reports</Link>
                  </Button>
                </>
              )}
              {user.role === "teacher" && (
                <>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    asChild
                  >
                    <Link to="/create">Create New Quiz</Link>
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    asChild
                  >
                    <Link to="/reports">View Analytics</Link>
                  </Button>
                </>
              )}
              {user.role === "official" && (
                <>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    asChild
                  >
                    <Link to="/reports">Dashboard</Link>
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    asChild
                  >
                    <Link to="/reports">User Management</Link>
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function StatsCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: string | number;
  icon: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
      </CardContent>
    </Card>
  );
}

function QuizCard({
  quiz,
  userRole,
  userId,
  navigate,
}: {
  quiz: Quiz;
  userRole: string;
  userId: string;
  navigate: ReturnType<typeof useNavigate>;
}) {
  const isTeacher = userRole === "teacher";
  const isOfficialOrAdmin = userRole === "official" || userRole === "admin";
  const isStudent = userRole === "student";
  const isCreator = quiz.creatorId === userId;

  const handleNavigationToSubmissions = () => {
    navigate(`/quiz/${quiz.id}/submissions`);
  };

  const handleNavigationToQuiz = () => {
    navigate(`/quiz/${quiz.id}`);
  };

  const handleNavigation = () => {
    // Creators can see submissions
    if (isCreator) {
      handleNavigationToSubmissions();
    } else if (isTeacher || isOfficialOrAdmin) {
      // Teachers/officials/admins can see submissions if they created it
      handleNavigationToSubmissions();
    } else {
      // Students see the quiz player
      handleNavigationToQuiz();
    }
  };

  return (
    <Card
      className="group hover:border-primary transition-colors cursor-pointer"
      onClick={() => {
        if (isCreator || isTeacher || isOfficialOrAdmin) {
          handleNavigationToSubmissions();
        } else {
          handleNavigationToQuiz();
        }
      }}
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="capitalize">
              {quiz.type}
            </Badge>
            {quiz.isGlobal && (
              <Badge
                variant="default"
                className="bg-green-600 hover:bg-green-700"
              >
                GLOBAL
              </Badge>
            )}
          </div>
          {quiz.code && (
            <span className="text-xs font-mono font-bold text-muted-foreground">
              {quiz.code}
            </span>
          )}
        </div>
        <CardTitle className="text-lg group-hover:text-primary transition-colors">
          {quiz.title}
        </CardTitle>
        <CardDescription className="line-clamp-2">
          {quiz.description}
        </CardDescription>
      </CardHeader>
      <CardContent className="pb-4">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <FileText className="h-3 w-3" />
            {quiz.questions.length} Questions
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-primary"
            onClick={(e) => {
              e.stopPropagation();
              if (isCreator || isTeacher || isOfficialOrAdmin) {
                handleNavigationToSubmissions();
              } else {
                handleNavigationToQuiz();
              }
            }}
          >
            {isCreator
              ? "View Submissions"
              : isTeacher || isOfficialOrAdmin
                ? "View Submissions"
                : "Take Quiz"}{" "}
            <ArrowRight className="ml-1 h-3 w-3" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
