import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Code2, BookOpen, ListTodo, Brain } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [examStats, setExamStats] = useState({
    quiz: 0,
    code: 0,
    definition_terminology: 0,
    multiple_test_exam: 0,
  });

  useEffect(() => {
    if (!user) {
      navigate("/login?redirect=/dashboard");
      return;
    }

    const fetchStats = async () => {
      try {
        if (user.role === "teacher" || user.role === "admin") {
          // Teachers see their created exams
          const { data, error } = await supabase
            .from("quizzes")
            .select("id")
            .eq("creator_id", user.id);

          if (!error && data) {
            // For now, count all quizzes as "quiz" type since exam_format doesn't exist yet
            const counts = {
              quiz: data.length,
              code: 0,
              definition_terminology: 0,
              multiple_test_exam: 0,
            };
            setExamStats(counts);
          }
        } else {
          // Students see their attempts
          const { data, error } = await supabase
            .from("attempts")
            .select("id")
            .eq("user_id", user.id);

          if (!error && data) {
            // For now, count all attempts as "quiz" type
            const counts = {
              quiz: data.length,
              code: 0,
              definition_terminology: 0,
              multiple_test_exam: 0,
            };
            setExamStats(counts);
          }
        }
      } catch (error: any) {
        console.error("Error fetching stats:", error?.message || error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, [user, navigate]);

  if (!user) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const isTeacher = user.role === "teacher" || user.role === "admin";

  const examTypes = [
    {
      id: "quiz",
      title: "Quiz",
      description:
        "Multiple choice, true/false, and fill-in-the-blank questions",
      icon: <ListTodo className="h-12 w-12 text-blue-500" />,
      color: "bg-blue-50 hover:bg-blue-100",
      borderColor: "border-blue-200",
      count: examStats.quiz,
      navigateTo: isTeacher ? "/exam-dashboard/quiz" : "/exam-browse/quiz",
    },
    {
      id: "code",
      title: "Code",
      description: "Comprehensive coding tests with automated evaluation",
      icon: <Code2 className="h-12 w-12 text-green-500" />,
      color: "bg-green-50 hover:bg-green-100",
      borderColor: "border-green-200",
      count: examStats.code,
      navigateTo: isTeacher ? "/coding-tests" : "/join-coding-test",
    },
    {
      id: "definition_terminology",
      title: "Definition & Terminology",
      description: "Text-based answers with keyword and semantic matching",
      icon: <BookOpen className="h-12 w-12 text-purple-500" />,
      color: "bg-purple-50 hover:bg-purple-100",
      borderColor: "border-purple-200",
      count: examStats.definition_terminology,
      navigateTo: isTeacher
        ? "/exam-dashboard/definition"
        : "/exam-browse/definition",
    },
    {
      id: "multiple_test_exam",
      title: "Multiple Test Exam",
      description: "Combined exams with multiple test types in one",
      icon: <Brain className="h-12 w-12 text-orange-500" />,
      color: "bg-orange-50 hover:bg-orange-100",
      borderColor: "border-orange-200",
      count: examStats.multiple_test_exam,
      navigateTo: isTeacher
        ? "/exam-dashboard/multiple"
        : "/exam-browse/multiple",
    },
  ];

  return (
    <div className="container py-12">
      <div className="mb-12">
        <h1 className="text-4xl font-bold tracking-tight mb-2">Dashboard</h1>
        <p className="text-lg text-muted-foreground">
          {isTeacher
            ? "Create and manage exams across multiple formats"
            : "Explore and attempt different types of assessments"}
        </p>
      </div>

      {/* Exam Type Selection Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-12">
        {examTypes.map((exam) => (
          <Card
            key={exam.id}
            className={`${exam.color} ${exam.borderColor} border-2 cursor-pointer transition-all hover:shadow-lg`}
            onClick={() => navigate(exam.navigateTo)}
          >
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">{exam.icon}</div>
              <CardTitle className="text-xl text-black">{exam.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-black mb-4 text-center">
                {exam.description}
              </p>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-black">
                  {exam.count}
                </span>
                <Button size="sm" variant="outline">
                  {isTeacher ? "Manage" : "Browse"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2">
        {isTeacher ? (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Create New Exam</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Start creating a new assessment
                </p>
                <div className="flex gap-2">
                  <Button asChild className="flex-1">
                    <Link to="/create">Create Quiz</Link>
                  </Button>
                  <Button asChild variant="secondary" className="flex-1">
                    <Link to="/coding-tests/create">Create Coding Test</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Analytics</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  View performance metrics across all exams
                </p>
                <Button asChild variant="outline" className="w-full">
                  <Link to="/reports">View Analytics</Link>
                </Button>
              </CardContent>
            </Card>
          </>
        ) : (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Join by Code</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Enter a unique exam code to join
                </p>
                <Button asChild className="w-full">
                  <Link to="/join-exam">Join Exam</Link>
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>My Submissions</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  View your submitted exams and scores
                </p>
                <Button asChild variant="outline" className="w-full">
                  <Link to="/reports">View Submissions</Link>
                </Button>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
