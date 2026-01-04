import { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Question, Quiz, QuizType, QuizMode, PowerUpConfig } from "@shared/api";
import { Plus, Save, Trash2, Clock, ArrowLeft, Loader2 } from "lucide-react";
import { QuestionEditor } from "@/components/quiz/QuestionEditor";
import { PowerUpSelector } from "@/components/quiz/PowerUpSelector";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/lib/supabase";

export default function EditQuiz() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<QuizType>("practice");
  const [mode, setMode] = useState<QuizMode>("assignment");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [enableTimer, setEnableTimer] = useState(false);
  const [isGlobal, setIsGlobal] = useState(false);
  const [powerUps, setPowerUps] = useState<PowerUpConfig[]>([]);
  const [isPublished, setIsPublished] = useState(false);

  useEffect(() => {
    const fetchQuiz = async () => {
      if (!id) return;
      setIsLoading(true);
      try {
        const { data: quizData, error } = await supabase
          .from("quizzes")
          .select("*")
          .eq("id", id)
          .single();

        if (error) throw error;
        if (!quizData) {
          toast.error("Quiz not found");
          navigate("/dashboard");
          return;
        }

        // Check if user is the creator
        if (quizData.creator_id !== user?.id) {
          toast.error("You don't have permission to edit this quiz");
          navigate("/dashboard");
          return;
        }

        setTitle(quizData.title);
        setDescription(quizData.description);
        setType(quizData.type);
        setMode(quizData.mode);
        setQuestions(quizData.questions || []);
        setIsPublished(quizData.is_published);
        setIsGlobal(quizData.is_global || false);
        setPowerUps(quizData.power_ups || []);

        // Check if any question has a timer
        const hasTimer = (quizData.questions || []).some(
          (q: Question) => q.timer,
        );
        setEnableTimer(hasTimer);
      } catch (error: any) {
        console.error("Error fetching quiz:", error);
        toast.error("Failed to load quiz");
        navigate("/dashboard");
      } finally {
        setIsLoading(false);
      }
    };

    if (user && !user.isGuest) {
      fetchQuiz();
    }
  }, [id, user, navigate]);

  const addQuestion = () => {
    const newQuestion: Question = {
      id: Math.random().toString(36).substr(2, 9),
      type: "mcq",
      text: "",
      options: [
        { id: "1", text: "" },
        { id: "2", text: "" },
        { id: "3", text: "" },
        { id: "4", text: "" },
      ],
      correctAnswer: "",
      points: 1,
      negativeMarking: 0,
      difficulty: "medium",
    };
    setQuestions([...questions, newQuestion]);
  };

  const updateQuestion = (qId: string, updated: Question) => {
    setQuestions(questions.map((q) => (q.id === qId ? updated : q)));
  };

  const removeQuestion = (qId: string) => {
    setQuestions(questions.filter((q) => q.id !== qId));
  };

  const handleSave = async (publishNow?: boolean) => {
    if (!title) {
      toast.error("Please enter a quiz title");
      return;
    }
    if (questions.length === 0) {
      toast.error("Please add at least one question");
      return;
    }

    if (!user || user.isGuest) {
      toast.error("Please sign in to save quizzes");
      navigate("/login?redirect=/edit/" + id);
      return;
    }

    setIsSaving(true);
    try {
      const updateData: any = {
        title,
        description,
        type,
        mode,
        questions,
        is_global: isGlobal,
        power_ups: powerUps,
      };

      // Only update published status if explicitly publishing
      if (publishNow !== undefined) {
        updateData.is_published = publishNow;
      }

      const { error } = await supabase
        .from("quizzes")
        .update(updateData)
        .eq("id", id);

      if (error) throw error;

      const message = publishNow
        ? "Quiz published successfully!"
        : "Quiz updated successfully!";
      toast.success(message);
      navigate(`/quiz/${id}/submissions`);
    } catch (error: any) {
      toast.error("Failed to save quiz: " + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container py-12">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" asChild>
              <Link to={`/quiz/${id}/submissions`}>
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <h1 className="text-3xl font-bold">Edit Quiz</h1>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => handleSave(false)}
              disabled={isSaving}
            >
              Save Changes
            </Button>
            <Button onClick={() => handleSave(true)} disabled={isSaving}>
              {isSaving ? "Saving..." : "Update & Publish"}
            </Button>
          </div>
        </div>

        <div className="grid gap-8">
          {/* Quiz Details */}
          <Card>
            <CardHeader>
              <CardTitle>Quiz Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Quiz Title</Label>
                <Input
                  id="title"
                  placeholder="e.g., React Fundamentals"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="What is this quiz about?"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Quiz Type</Label>
                  <Select
                    value={type}
                    onValueChange={(v) => setType(v as QuizType)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="practice">Practice</SelectItem>
                      <SelectItem value="test">Test</SelectItem>
                      <SelectItem value="interview">Interview</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Mode</Label>
                  <Select
                    value={mode}
                    onValueChange={(v) => setMode(v as QuizMode)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="live">Live Session</SelectItem>
                      <SelectItem value="assignment">Assignment</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4 bg-muted/50">
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium">Enable Timer for Questions</p>
                    <p className="text-sm text-muted-foreground">
                      Set time limits (minimum 30 seconds) for each question.
                      Questions auto-advance when time expires.
                    </p>
                  </div>
                </div>
                <Switch
                  checked={enableTimer}
                  onCheckedChange={setEnableTimer}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4 bg-muted/50">
                <div className="flex items-center gap-3">
                  <div>
                    <p className="font-medium">Make this Quiz Global</p>
                    <p className="text-sm text-muted-foreground">
                      Visible to everyone automatically. No quiz code needed.
                    </p>
                  </div>
                </div>
                <Switch checked={isGlobal} onCheckedChange={setIsGlobal} />
              </div>
            </CardContent>
          </Card>

          {/* Power-ups Configuration */}
          <PowerUpSelector selectedPowerUps={powerUps} onChange={setPowerUps} />

          {/* Questions List */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">
                Questions ({questions.length})
              </h2>
              <Button onClick={addQuestion} size="sm" className="gap-2">
                <Plus className="h-4 w-4" /> Add Question
              </Button>
            </div>

            {questions.map((q, index) => (
              <QuestionEditor
                key={q.id}
                index={index}
                question={q}
                onUpdate={(updated) => updateQuestion(q.id, updated)}
                onRemove={() => removeQuestion(q.id)}
                showTimer={enableTimer}
              />
            ))}

            {questions.length === 0 && (
              <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-12 text-center">
                <div className="mb-4 rounded-full bg-muted p-3">
                  <Plus className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-medium">No questions yet</h3>
                <p className="mb-6 text-sm text-muted-foreground">
                  Click the button below to add your first question.
                </p>
                <Button onClick={addQuestion} variant="outline">
                  Add First Question
                </Button>
              </div>
            )}

            {questions.length > 0 && (
              <Button
                onClick={addQuestion}
                variant="outline"
                className="w-full border-dashed py-8"
              >
                <Plus className="mr-2 h-4 w-4" /> Add Another Question
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
