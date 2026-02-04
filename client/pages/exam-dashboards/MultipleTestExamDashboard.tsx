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
  Brain,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Quiz } from "@shared/api";
import { supabase } from "@/lib/supabase";

export default function MultipleTestExamDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [exams, setExams] = useState<Quiz[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }

    fetchExams();
  }, [user, navigate]);

  const fetchExams = async () => {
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
        setExams(
          data.map((q: any) => ({
            ...q,
            creatorId: q.creator_id,
            isPublished: q.is_published,
            isActive: q.is_active ?? true,
            isGlobal: q.is_global ?? false,
            createdAt: q.created_at,
            joinCode: q.code,
            examFormat: "multiple_test_exam",
            multiTestExamTypes: q.multi_test_exam_types || ["quiz"],
          }))
        );
      }
    } catch (error: any) {
      console.error("Error fetching exams:", error?.message || error);
      toast.error("Failed to load exams: " + (error?.message || "Unknown error"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (examId: string) => {
    if (!confirm("Are you sure you want to delete this exam?")) return;

    try {
      const { error } = await supabase
        .from("quizzes")
        .delete()
        .eq("id", examId);

      if (error) throw error;

      setExams(exams.filter((q) => q.id !== examId));
      toast.success("Exam deleted successfully");
    } catch (error) {
      console.error("Error deleting exam:", error);
      toast.error("Failed to delete exam");
    }
  };

  const handleToggleGlobal = async (exam: Quiz) => {
    try {
      const { error } = await supabase
        .from("quizzes")
        .update({ is_global: !exam.isGlobal })
        .eq("id", exam.id);

      if (error) throw error;

      setExams(
        exams.map((q) =>
          q.id === exam.id ? { ...q, isGlobal: !q.isGlobal } : q
        )
      );
      toast.success(
        `Exam is now ${!exam.isGlobal ? "global" : "private"}`
      );
    } catch (error) {
      console.error("Error toggling global:", error);
      toast.error("Failed to update exam visibility");
    }
  };

  const handleToggleActive = async (exam: Quiz) => {
    try {
      const { error } = await supabase
        .from("quizzes")
        .update({ is_active: !exam.isActive })
        .eq("id", exam.id);

      if (error) throw error;

      setExams(
        exams.map((q) =>
          q.id === exam.id ? { ...q, isActive: !q.isActive } : q
        )
      );
      toast.success(
        `Exam ${!exam.isActive ? "restarted" : "stopped"}`
      );
    } catch (error) {
      console.error("Error toggling active:", error);
      toast.error("Failed to update exam status");
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success("Join code copied to clipboard");
  };

  const getExamTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      quiz: "Quiz",
      code: "Code",
      definition_terminology: "Definition & Terminology",
    };
    return labels[type] || type;
  };

  const filteredExams = exams.filter((q) =>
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
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Brain className="h-8 w-8" />
              Multiple Test Exams
            </h1>
            <p className="text-muted-foreground">
              Combined exams with multiple test types in one
            </p>
          </div>
        </div>

        <div className="flex gap-4 items-center justify-between">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search exams..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button
            onClick={() => navigate("/create?type=multiple")}
          >
            <Plus className="mr-2 h-4 w-4" />
            Create Exam
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : filteredExams.length === 0 ? (
        <Card>
          <CardContent className="pt-12 text-center">
            <p className="text-muted-foreground mb-4">
              No multiple test exams created yet
            </p>
            <Button onClick={() => navigate("/create?type=multiple")}>
              Create Your First Exam
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredExams.map((exam) => (
            <Card
              key={exam.id}
              className="hover:shadow-lg transition-shadow"
            >
              <CardContent className="pt-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold">{exam.title}</h3>
                      <div className="flex gap-2">
                        {exam.isGlobal && (
                          <Badge variant="secondary">Global</Badge>
                        )}
                        {!exam.isActive && (
                          <Badge variant="destructive">Stopped</Badge>
                        )}
                        {exam.isPublished && (
                          <Badge variant="default">Published</Badge>
                        )}
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">
                      {exam.description}
                    </p>

                    {/* Exam Types Included */}
                    {exam.multiTestExamTypes && exam.multiTestExamTypes.length > 0 && (
                      <div className="flex gap-2 mb-3">
                        {exam.multiTestExamTypes.map((type: string) => (
                          <Badge key={type} variant="outline">
                            {getExamTypeLabel(type)}
                          </Badge>
                        ))}
                      </div>
                    )}

                    {/* Join Code */}
                    {exam.joinCode && (
                      <div className="flex items-center gap-2 p-2 bg-muted rounded mb-3 text-sm">
                        <code className="font-mono font-bold">
                          {exam.joinCode}
                        </code>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleCopyCode(exam.joinCode!)}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    )}

                    {/* Stats */}
                    <div className="flex gap-4 text-sm text-muted-foreground">
                      <span>
                        {exam.multiTestExamTypes?.length || 0} test types
                      </span>
                      <span>
                        Created{" "}
                        {new Date(exam.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        navigate(`/exam/${exam.id}/analytics`)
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
                            navigate(`/edit-exam/${exam.id}?type=multiple`)
                          }
                        >
                          <Edit2 className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() =>
                            handleToggleActive(exam)
                          }
                        >
                          {exam.isActive ? (
                            <>
                              <Pause className="mr-2 h-4 w-4" />
                              Stop Exam
                            </>
                          ) : (
                            <>
                              <Play className="mr-2 h-4 w-4" />
                              Start Exam
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() =>
                            handleToggleGlobal(exam)
                          }
                        >
                          <Globe className="mr-2 h-4 w-4" />
                          {exam.isGlobal
                            ? "Make Private"
                            : "Make Global"}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() =>
                            handleDelete(exam.id)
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
