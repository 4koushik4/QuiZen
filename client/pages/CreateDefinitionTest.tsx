import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Loader2, Plus, Trash2, Save, X, Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { DefinitionQuestion } from "@shared/api";
import { parseExcelQuestions, downloadTemplate } from "@/lib/excel-utils";
import { BackButton } from "@/components/BackButton";

interface TestData {
  title: string;
  description: string;
  time_limit?: number;
}

export default function CreateDefinitionTest() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id: testId } = useParams<{ id: string }>();
  const [isLoading, setIsLoading] = useState(testId ? true : false);
  const [isSaving, setIsSaving] = useState(false);
  const [questions, setQuestions] = useState<DefinitionQuestion[]>([]);
  const [editingQuestion, setEditingQuestion] =
    useState<DefinitionQuestion | null>(null);
  const [deleteQuestion, setDeleteQuestion] =
    useState<DefinitionQuestion | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TestData>({
    defaultValues: {
      title: "",
      description: "",
      time_limit: 3600, // 1 hour for 10 questions
    },
  });

  useEffect(() => {
    if (testId && user) {
      loadTest();
    }
  }, [testId, user]);

  const loadTest = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("definition_terminology_tests")
        .select("*")
        .eq("id", testId)
        .single();

      if (error || !data) {
        toast.error("Test not found");
        navigate("/exam-dashboard/definition");
        return;
      }

      reset({
        title: data.title,
        description: data.description || "",
        time_limit: data.time_limit,
      });

      setQuestions(data.definition_questions || []);
    } catch (error: any) {
      toast.error(error.message || "Failed to load test");
      navigate("/exam-dashboard/definition");
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmit = async (data: TestData) => {
    try {
      setIsSaving(true);

      if (questions.length !== 10) {
        toast.error("Exam must contain exactly 10 questions");
        return;
      }

      const testPayload = {
        title: data.title,
        description: data.description,
        definition_questions: questions,
        time_limit: data.time_limit || 3600,
        is_published: false,
        is_active: true,
      };

      if (testId) {
        // Update existing test
        const { error } = await supabase
          .from("definition_terminology_tests")
          .update(testPayload)
          .eq("id", testId);

        if (error) throw error;
        toast.success("Test updated successfully");
      } else {
        // Create new test
        const { data: newTest, error } = await supabase
          .from("definition_terminology_tests")
          .insert([
            {
              ...testPayload,
              creator_id: user?.id,
            },
          ])
          .select("id")
          .single();

        if (error) throw error;
        toast.success("Test created successfully");
        navigate(`/create-definition-test/${newTest.id}`);
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to save test");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveQuestion = () => {
    if (!editingQuestion || !editingQuestion.text) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (
      !editingQuestion.modelAnswer ||
      !editingQuestion.keywords ||
      editingQuestion.keywords.length === 0
    ) {
      toast.error("Please add model answer and at least one keyword");
      return;
    }

    if (editingQuestion.id?.startsWith("temp_")) {
      // New question
      setQuestions([...questions, editingQuestion]);
      toast.success("Question added");
    } else {
      // Update existing
      setQuestions(
        questions.map((q) =>
          q.id === editingQuestion.id ? editingQuestion : q,
        ),
      );
      toast.success("Question updated");
    }

    setEditingQuestion(null);
  };

  const handleDeleteQuestion = () => {
    if (!deleteQuestion) return;

    setQuestions(questions.filter((q) => q.id !== deleteQuestion.id));
    setDeleteQuestion(null);
    toast.success("Question deleted");
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsImporting(true);
      const importedQuestions = await parseExcelQuestions(file);

      if (questions.length + importedQuestions.length > 10) {
        toast.error(
          `Cannot import ${importedQuestions.length} questions. You already have ${questions.length} question(s). Max is 10 total.`,
        );
        return;
      }

      setQuestions([...questions, ...importedQuestions]);
      toast.success(
        `Successfully imported ${importedQuestions.length} question(s)`,
      );
    } catch (error: any) {
      toast.error(error.message || "Failed to import Excel file");
    } finally {
      setIsImporting(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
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
    <div className="container py-8 max-w-4xl">
      <div className="mb-8">
        <div className="mb-4">
          <BackButton fallbackPath="/exam-dashboard/definition" />
        </div>
        <h1 className="text-3xl font-bold">
          {testId ? "Edit" : "Create"} Definition & Terminology Test
        </h1>
        <p className="text-muted-foreground mt-2">
          Create test with 10 questions (0.5 marks each = 5 total marks)
        </p>
      </div>

      <Tabs defaultValue="settings" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="settings">Test Settings</TabsTrigger>
          <TabsTrigger value="questions">
            Questions ({questions.length}/10)
          </TabsTrigger>
        </TabsList>

        {/* Test Settings Tab */}
        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle>Test Configuration</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div>
                  <Label htmlFor="title">Test Title *</Label>
                  <Input
                    id="title"
                    placeholder="e.g., Biology Terminology Quiz"
                    className="text-black"
                    {...register("title", {
                      required: "Title is required",
                    })}
                  />
                  {errors.title && (
                    <p className="text-xs text-red-500 mt-1">
                      {errors.title.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe the test..."
                    rows={4}
                    className="text-black"
                    {...register("description")}
                  />
                </div>

                <div>
                  <Label htmlFor="time_limit">Time Limit (minutes)</Label>
                  <Input
                    id="time_limit"
                    type="number"
                    min="5"
                    placeholder="60"
                    className="text-black"
                    {...register("time_limit", {
                      valueAsNumber: true,
                    })}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Default: 60 minutes (1 hour)
                  </p>
                </div>

                <div className="flex justify-end gap-3">
                  <Button
                    variant="outline"
                    onClick={() => navigate("/exam-dashboard/definition")}
                    type="button"
                  >
                    Cancel
                  </Button>
                  <Button
                    disabled={isSaving || questions.length !== 10}
                    className="gap-2"
                    title={
                      questions.length !== 10
                        ? `Exactly 10 questions required (${questions.length}/10)`
                        : ""
                    }
                  >
                    {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                    {testId ? "Update Test" : "Create Test"} ({questions.length}
                    /10)
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Questions Tab */}
        <TabsContent value="questions" className="space-y-4">
          {editingQuestion ? (
            <QuestionEditor
              question={editingQuestion}
              onSave={handleSaveQuestion}
              onCancel={() => setEditingQuestion(null)}
              onChange={setEditingQuestion}
            />
          ) : (
            <>
              {/* Import Section */}
              <Card className="border-blue-200 bg-blue-50">
                <CardHeader>
                  <CardTitle className="text-base">Import from Excel</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Import questions, answers, and keywords from an Excel file. Download the template to see the required format.
                  </p>
                  <div className="flex gap-3 flex-wrap">
                    <Button
                      variant="outline"
                      onClick={() => downloadTemplate()}
                      className="gap-2"
                    >
                      <Download className="h-4 w-4" />
                      Download Template
                    </Button>
                    <Button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isImporting || questions.length >= 10}
                      className="gap-2"
                    >
                      {isImporting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                      Import Excel File
                    </Button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls"
                      onChange={handleImportExcel}
                      className="hidden"
                    />
                  </div>
                  {questions.length >= 10 && (
                    <p className="text-xs text-amber-700">
                      Maximum 10 questions reached. Delete some questions to import more.
                    </p>
                  )}
                </CardContent>
              </Card>

              {questions.length < 10 ? (
                <Button
                  onClick={() =>
                    setEditingQuestion({
                      id: `temp_${Date.now()}`,
                      type: "definition_terminology",
                      text: "",
                      modelAnswer: "",
                      keywords: [],
                      points: 0.5,
                      difficulty: "medium",
                    })
                  }
                  className="gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add Question ({questions.length}/10)
                </Button>
              ) : (
                <Card className="border-green-200 bg-green-50">
                  <CardContent className="p-4">
                    <p className="text-green-900 font-semibold">
                      ✓ All 10 questions added! Save your exam to continue.
                    </p>
                  </CardContent>
                </Card>
              )}

              {questions.length > 0 ? (
                <div className="space-y-3">
                  {questions.map((question, index) => (
                    <Card key={question.id}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-sm font-semibold text-muted-foreground">
                                Q{index + 1}
                              </span>
                              <Badge variant="outline">0.5 marks</Badge>
                              <Badge variant="secondary">
                                {question.difficulty}
                              </Badge>
                            </div>
                            <h4 className="font-semibold mb-2">
                              {question.text}
                            </h4>
                            <div className="text-sm text-muted-foreground">
                              <p>
                                <strong>Answer:</strong> {question.modelAnswer}
                              </p>
                              <p>
                                <strong>Keywords:</strong>{" "}
                                {question.keywords?.join(", ") || "None"}
                              </p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingQuestion(question)}
                            >
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setDeleteQuestion(question)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="p-8 text-center">
                    <p className="text-muted-foreground">
                      No questions added yet. Create up to 10 questions.
                    </p>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>

      {/* Delete Question Dialog */}
      <AlertDialog
        open={deleteQuestion !== null}
        onOpenChange={() => setDeleteQuestion(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Question?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this question?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex justify-end gap-3">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteQuestion}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

interface QuestionEditorProps {
  question: DefinitionQuestion;
  onSave: () => void;
  onCancel: () => void;
  onChange: (question: DefinitionQuestion) => void;
}

function QuestionEditor({
  question,
  onSave,
  onCancel,
  onChange,
}: QuestionEditorProps) {
  const [keywordInput, setKeywordInput] = useState("");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add/Edit Question</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <Label htmlFor="q-text">Question *</Label>
          <Textarea
            id="q-text"
            placeholder="What is the definition of...?"
            rows={4}
            className="text-black"
            value={question.text}
            onChange={(e) => onChange({ ...question, text: e.target.value })}
          />
        </div>

        <div>
          <Label htmlFor="q-answer">Model Answer *</Label>
          <Textarea
            id="q-answer"
            placeholder="Provide the expected answer..."
            rows={3}
            className="text-black"
            value={question.modelAnswer || ""}
            onChange={(e) =>
              onChange({ ...question, modelAnswer: e.target.value })
            }
          />
        </div>

        <div>
          <Label htmlFor="q-keywords">Keywords *</Label>
          <div className="flex gap-2 mb-3">
            <Input
              id="q-keywords"
              placeholder="Add a keyword and press Add"
              className="text-black"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (keywordInput.trim()) {
                    const newKeywords = [
                      ...(question.keywords || []),
                      keywordInput.trim(),
                    ];
                    onChange({
                      ...question,
                      keywords: newKeywords,
                    });
                    setKeywordInput("");
                  }
                }
              }}
            />
            <Button
              type="button"
              onClick={() => {
                if (keywordInput.trim()) {
                  const newKeywords = [
                    ...(question.keywords || []),
                    keywordInput.trim(),
                  ];
                  onChange({
                    ...question,
                    keywords: newKeywords,
                  });
                  setKeywordInput("");
                }
              }}
              className="gap-1"
            >
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {question.keywords?.map((kw, idx) => (
              <Badge key={idx} variant="secondary" className="gap-2">
                {kw}
                <button
                  onClick={() => {
                    const newKeywords = question.keywords?.filter(
                      (_, i) => i !== idx,
                    );
                    onChange({ ...question, keywords: newKeywords });
                  }}
                  className="ml-1 hover:opacity-70"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        </div>

        <div>
          <Label htmlFor="q-difficulty">Difficulty</Label>
          <select
            id="q-difficulty"
            value={question.difficulty}
            onChange={(e) =>
              onChange({
                ...question,
                difficulty: e.target.value as "easy" | "medium" | "hard",
              })
            }
            className="w-full px-3 py-2 border rounded-md text-black"
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={onSave} className="gap-2">
            <Save className="h-4 w-4" />
            Save Question
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
