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
    Play,
    Pause,
    Loader2,
    BookOpen,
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

export default function DefinitionExamDashboard() {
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
        .from("definition_terminology_tests")
        .select("id,title,description,is_published,is_active,creator_id,created_at,definition_questions")
        .eq("creator_id", user?.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Database error:", error);
        console.error("Error details:", {
          message: error.message,
          code: error.code,
          details: error.details,
        });
        throw error;
      }

      if (data) {
        setExams(data as Quiz[]);
      }
    } catch (error: any) {
      console.error("Error fetching exams:", error?.message || error);
      toast.error(
        "Failed to load exams: " + (error?.message || "Unknown error"),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (examId: string) => {
    if (!confirm("Are you sure you want to delete this exam?")) return;

    try {
      const { error } = await supabase
        .from("definition_terminology_tests")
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

  const handleToggleActive = async (exam: Quiz) => {
    try {
      const { error } = await supabase
        .from("definition_terminology_tests")
        .update({ is_active: !exam.is_active })
        .eq("id", exam.id);

      if (error) throw error;

      setExams(
        exams.map((q) =>
          q.id === exam.id ? { ...q, is_active: !q.is_active } : q,
        ),
      );
      toast.success(`Exam ${!exam.is_active ? "restarted" : "stopped"}`);
    } catch (error) {
      console.error("Error toggling active:", error);
      toast.error("Failed to update exam status");
    }
  };

  const filteredExams = exams.filter((q) =>
    q.title.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="container py-8">
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-6">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <BookOpen className="h-8 w-8" />
              Definition & Terminology
            </h1>
            <p className="text-muted-foreground">
              Create descriptive answer exams with keyword matching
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
              className="pl-10 text-black"
            />
          </div>
          <Button onClick={() => navigate("/create-definition-test")}>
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
              No definition exams created yet
            </p>
            <Button onClick={() => navigate("/create-definition-test")}>
              Create Your First Exam
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredExams.map((exam) => (
            <Card key={exam.id} className="hover:shadow-lg transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold">{exam.title}</h3>
                      <div className="flex gap-2">
                        {!exam.is_active && (
                          <Badge variant="destructive">Stopped</Badge>
                        )}
                        {exam.is_published && (
                          <Badge variant="default">Published</Badge>
                        )}
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">
                      {exam.description}
                    </p>

                    {/* Stats */}
                    <div className="flex gap-4 text-sm text-muted-foreground">
                      <span>{exam.definition_questions?.length || 0} questions</span>
                      <span>
                        Created {new Date(exam.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`/reports`)}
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
                            navigate(`/create-definition-test/${exam.id}`)
                          }
                        >
                          <Edit2 className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleToggleActive(exam)}
                        >
                          {exam.is_active ? (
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
                          onClick={() => handleDelete(exam.id)}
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
