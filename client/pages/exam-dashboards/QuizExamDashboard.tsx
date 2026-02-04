import { useState, useEffect } from "react";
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
import {
  ArrowLeft,
  Plus,
  Search,
  Edit2,
  Trash2,
  Globe,
  Copy,
  Play,
  Pause,
  Loader2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Quiz } from "@shared/api";
import { supabase } from "@/lib/supabase";

export default function QuizExamDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }

    fetchQuizzes();
  }, [user, navigate]);

  const fetchQuizzes = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("quizzes")
        .select("id,title,description,type,mode,code,is_published,is_global,is_active,creator_id,created_at,questions")
        .eq("creator_id", user?.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Database error:", error);
        throw error;
      }

      if (data) {
        setQuizzes(
          data.map((q: any) => ({
            ...q,
            creatorId: q.creator_id,
            isPublished: q.is_published,
            isActive: q.is_active ?? true,
            isGlobal: q.is_global ?? false,
            createdAt: q.created_at,
            joinCode: q.code,
            examFormat: "quiz", // Default to quiz for now
          }))
        );
      }
    } catch (error: any) {
      console.error("Error fetching quizzes:", error?.message || error);
      toast.error("Failed to load quizzes: " + (error?.message || "Unknown error"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (quizId: string) => {
    if (!confirm("Are you sure you want to delete this quiz?")) return;

    try {
      const { error } = await supabase
        .from("quizzes")
        .delete()
        .eq("id", quizId);

      if (error) throw error;

      setQuizzes(quizzes.filter((q) => q.id !== quizId));
      toast.success("Quiz deleted successfully");
    } catch (error) {
      console.error("Error deleting quiz:", error);
      toast.error("Failed to delete quiz");
    }
  };

  const handleToggleGlobal = async (quiz: Quiz) => {
    try {
      const { error } = await supabase
        .from("quizzes")
        .update({ is_global: !quiz.isGlobal })
        .eq("id", quiz.id);

      if (error) throw error;

      setQuizzes(
        quizzes.map((q) =>
          q.id === quiz.id ? { ...q, isGlobal: !q.isGlobal } : q
        )
      );
      toast.success(
        `Quiz is now ${!quiz.isGlobal ? "global" : "private"}`
      );
    } catch (error) {
      console.error("Error toggling global:", error);
      toast.error("Failed to update quiz visibility");
    }
  };

  const handleToggleActive = async (quiz: Quiz) => {
    try {
      const { error } = await supabase
        .from("quizzes")
        .update({ is_active: !quiz.isActive })
        .eq("id", quiz.id);

      if (error) throw error;

      setQuizzes(
        quizzes.map((q) =>
          q.id === quiz.id ? { ...q, isActive: !q.isActive } : q
        )
      );
      toast.success(
        `Quiz ${!quiz.isActive ? "restarted" : "stopped"}`
      );
    } catch (error) {
      console.error("Error toggling active:", error);
      toast.error("Failed to update quiz status");
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success("Join code copied to clipboard");
  };

  const filteredQuizzes = quizzes.filter((q) =>
    q.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="container py-8">
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-6">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate("/exams")}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Quiz Exams</h1>
            <p className="text-muted-foreground">
              Manage multiple choice, true/false, and fill-in-the-blank exams
            </p>
          </div>
        </div>

        <div className="flex gap-4 items-center justify-between">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search quizzes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button
            onClick={() => navigate("/create?type=quiz")}
            disabled={isCreating}
          >
            <Plus className="mr-2 h-4 w-4" />
            Create Quiz
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : filteredQuizzes.length === 0 ? (
        <Card>
          <CardContent className="pt-12 text-center">
            <p className="text-muted-foreground mb-4">No quizzes created yet</p>
            <Button onClick={() => navigate("/create?type=quiz")}>
              Create Your First Quiz
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredQuizzes.map((quiz) => (
            <Card
              key={quiz.id}
              className="hover:shadow-lg transition-shadow"
            >
              <CardContent className="pt-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold">{quiz.title}</h3>
                      <div className="flex gap-2">
                        {quiz.isGlobal && (
                          <Badge variant="secondary">Global</Badge>
                        )}
                        {!quiz.isActive && (
                          <Badge variant="destructive">Stopped</Badge>
                        )}
                        {quiz.isPublished && (
                          <Badge variant="default">Published</Badge>
                        )}
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">
                      {quiz.description}
                    </p>

                    {/* Join Code */}
                    {quiz.joinCode && (
                      <div className="flex items-center gap-2 p-2 bg-muted rounded mb-3 text-sm">
                        <code className="font-mono font-bold">
                          {quiz.joinCode}
                        </code>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleCopyCode(quiz.joinCode!)}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    )}

                    {/* Stats */}
                    <div className="flex gap-4 text-sm text-muted-foreground">
                      <span>
                        {quiz.questions?.length || 0} questions
                      </span>
                      <span>
                        Created{" "}
                        {new Date(quiz.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        navigate(`/quiz/${quiz.id}/submissions`)
                      }
                    >
                      Analytics
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="icon">
                          ⋯
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() =>
                            navigate(`/edit-quiz/${quiz.id}`)
                          }
                        >
                          <Edit2 className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() =>
                            handleToggleActive(quiz)
                          }
                        >
                          {quiz.isActive ? (
                            <>
                              <Pause className="mr-2 h-4 w-4" />
                              Stop Quiz
                            </>
                          ) : (
                            <>
                              <Play className="mr-2 h-4 w-4" />
                              Start Quiz
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() =>
                            handleToggleGlobal(quiz)
                          }
                        >
                          <Globe className="mr-2 h-4 w-4" />
                          {quiz.isGlobal
                            ? "Make Private"
                            : "Make Global"}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() =>
                            handleDelete(quiz.id)
                          }
                          className="text-red-600"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
