import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/BackButton";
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
import { nanoid } from "nanoid";
import {
  Plus,
  Save,
  Trash2,
  GripVertical,
  ChevronDown,
  ChevronUp,
  Clock,
  AlertCircle,
} from "lucide-react";
import { QuestionEditor } from "@/components/quiz/QuestionEditor";
import { PowerUpSelector } from "@/components/quiz/PowerUpSelector";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";

import { supabase } from "@/lib/supabase";

export default function ManualQuizBuilder() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<QuizType>("practice");
  const [mode, setMode] = useState<QuizMode>("assignment");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [enableTimer, setEnableTimer] = useState(false);
  const [isGlobal, setIsGlobal] = useState(false);
  const [powerUps, setPowerUps] = useState<PowerUpConfig[]>([]);

  // Load imported questions from session storage
  useEffect(() => {
    const imported = searchParams.get("imported");
    if (imported === "true") {
      const stored = sessionStorage.getItem("importedQuestions");
      if (stored) {
        try {
          const importedQuestions = JSON.parse(stored);
          setQuestions(importedQuestions);
          sessionStorage.removeItem("importedQuestions");
          toast.success(
            `Loaded ${importedQuestions.length} imported questions`,
          );
        } catch (error) {
          toast.error("Failed to load imported questions");
        }
      }
    }
  }, [searchParams]);

  const addQuestion = () => {
    const newQuestion: Question = {
      id: nanoid(9),
      type: "mcq",
      text: "",
      options: [
        { id: nanoid(9), text: "" },
        { id: nanoid(9), text: "" },
        { id: nanoid(9), text: "" },
        { id: nanoid(9), text: "" },
      ],
      correctAnswer: "",
      points: 1,
      negativeMarking: 0,
      difficulty: "medium",
    };
    setQuestions([...questions, newQuestion]);
  };

  const updateQuestion = (id: string, updated: Question) => {
    setQuestions(questions.map((q) => (q.id === id ? updated : q)));
  };

  const removeQuestion = (id: string) => {
    setQuestions(questions.filter((q) => q.id !== id));
  };

  const handleSave = async (isPublished: boolean) => {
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
      navigate("/login?redirect=/create/manual");
      return;
    }

    setIsSaving(true);
    try {
      const quizData = {
        title,
        description,
        type,
        mode,
        creator_id: user.id,
        questions,
        is_published: isPublished,
        is_global: isGlobal,
        code: Math.random().toString(36).substr(2, 6).toUpperCase(),
        created_at: new Date().toISOString(),
        power_ups: powerUps,
      };

      const { error } = await supabase.from("quizzes").insert([quizData]);
      if (error) throw error;

      toast.success(
        isPublished ? "Quiz published successfully!" : "Quiz saved as draft!",
      );
      navigate("/dashboard");
    } catch (error: any) {
      toast.error("Failed to save quiz: " + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="container py-12">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex items-center gap-4 justify-between">
          <div className="flex items-center gap-4">
            <BackButton fallbackPath="/create" />
            <h1 className="text-3xl font-bold">Manual Quiz Builder</h1>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <Button
              variant="outline"
              onClick={() => navigate("/create/import")}
            >
              Import Questions
            </Button>
            <Button
              variant="outline"
              onClick={() => handleSave(false)}
              disabled={isSaving}
            >
              Save Draft
            </Button>
            <Button onClick={() => handleSave(true)} disabled={isSaving}>
              {isSaving ? "Saving..." : "Publish Quiz"}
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
                  className="text-white"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="What is this quiz about?"
                  className="text-white"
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
