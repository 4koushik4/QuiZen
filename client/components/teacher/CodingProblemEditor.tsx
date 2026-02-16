import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";

interface Problem {
  id?: string;
  title: string;
  problem_statement: string;
  input_format: string;
  output_format: string;
  constraints: string;
  sample_input: string;
  sample_output: string;
  difficulty: "easy" | "medium" | "hard";
  marks: number;
  allowed_languages: string[];
}

interface TestCase {
  id?: string;
  input: string;
  expected_output: string;
  time_limit_ms?: number;
  memory_limit_mb?: number;
  isHidden?: boolean;
  isPublic?: boolean;
}

interface CodingProblemEditorProps {
  problem: Problem;
  onSave: (problem: Problem) => Promise<void>;
  onCancel: () => void;
}

const LANGUAGES = [
  { id: "python", label: "Python" },
  { id: "javascript", label: "JavaScript" },
  { id: "java", label: "Java" },
  { id: "c", label: "C" },
  { id: "cpp", label: "C++" },
];

export default function CodingProblemEditor({
  problem,
  onSave,
  onCancel,
}: CodingProblemEditorProps) {
  const [publicTestCases, setPublicTestCases] = useState<TestCase[]>([]);
  const [hiddenTestCases, setHiddenTestCases] = useState<TestCase[]>([]);
  const [newTestCase, setNewTestCase] = useState<TestCase>({
    input: "",
    expected_output: "",
    time_limit_ms: 2000,
    memory_limit_mb: 256,
  });
  const [showNewTestCase, setShowNewTestCase] = useState<
    "public" | "hidden" | null
  >(null);
  const [deleteTestCase, setDeleteTestCase] = useState<TestCase | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<Problem>({
    defaultValues: problem,
  });

  const selectedLanguages = watch("allowed_languages");

  const onSubmit = async (data: Problem) => {
    try {
      setIsSaving(true);
      // Include test cases in the problem data if they exist
      const problemWithTestCases = {
        ...data,
        public_test_cases: publicTestCases,
        hidden_test_cases: hiddenTestCases,
      };
      await onSave(problemWithTestCases as any);
    } catch (error: any) {
      toast.error(error.message || "Failed to save problem");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleLanguage = (lang: string) => {
    const current = selectedLanguages || [];
    if (current.includes(lang)) {
      setValue(
        "allowed_languages",
        current.filter((l) => l !== lang),
      );
    } else {
      setValue("allowed_languages", [...current, lang]);
    }
  };

  const addTestCase = (type: "public" | "hidden") => {
    if (!newTestCase.input || !newTestCase.expected_output) {
      toast.error("Fill in all test case fields");
      return;
    }

    if (type === "public") {
      setPublicTestCases([...publicTestCases, newTestCase]);
    } else {
      setHiddenTestCases([...hiddenTestCases, newTestCase]);
    }

    setNewTestCase({
      input: "",
      expected_output: "",
      time_limit_ms: 2000,
      memory_limit_mb: 256,
    });
    setShowNewTestCase(null);
    toast.success("Test case added");
  };

  const deleteTC = () => {
    if (!deleteTestCase) return;

    // Try to delete from public
    const pubIndex = publicTestCases.indexOf(deleteTestCase);
    if (pubIndex !== -1) {
      setPublicTestCases(publicTestCases.filter((_, i) => i !== pubIndex));
    } else {
      // Delete from hidden
      setHiddenTestCases(hiddenTestCases.filter((tc) => tc !== deleteTestCase));
    }

    setDeleteTestCase(null);
    toast.success("Test case deleted");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit Problem</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Info */}
          <div>
            <Label htmlFor="title">Problem Title *</Label>
            <Input
              id="title"
              placeholder="e.g., Find Longest Palindrome"
              className="text-white"
              {...register("title", { required: "Title is required" })}
            />
            {errors.title && (
              <p className="text-xs text-red-500 mt-1">
                {errors.title.message}
              </p>
            )}
          </div>

          {/* Difficulty and Marks */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="difficulty">Difficulty *</Label>
              <Select
                value={watch("difficulty")}
                onValueChange={(v) =>
                  setValue("difficulty", v as "easy" | "medium" | "hard")
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="marks">Marks *</Label>
              <Input
                id="marks"
                type="number"
                min="1"
                className="text-white"
                {...register("marks", {
                  required: "Marks required",
                  valueAsNumber: true,
                })}
              />
            </div>

            <div>
              <Label>Allowed Languages</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {LANGUAGES.map((lang) => (
                  <Badge
                    key={lang.id}
                    variant={
                      selectedLanguages?.includes(lang.id)
                        ? "default"
                        : "outline"
                    }
                    className="cursor-pointer"
                    onClick={() => toggleLanguage(lang.id)}
                  >
                    {lang.label}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          {/* Problem Statement */}
          <div>
            <Label htmlFor="problem_statement">Problem Statement *</Label>
            <Textarea
              id="problem_statement"
              placeholder="Describe the problem..."
              rows={6}
              className="text-white"
              {...register("problem_statement", {
                required: "Problem statement required",
              })}
            />
          </div>

          {/* Input/Output Format */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="input_format">Input Format *</Label>
              <Textarea
                id="input_format"
                placeholder="Describe input format..."
                rows={4}
                className="text-white"
                {...register("input_format", {
                  required: "Input format required",
                })}
              />
            </div>
            <div>
              <Label htmlFor="output_format">Output Format *</Label>
              <Textarea
                id="output_format"
                placeholder="Describe output format..."
                rows={4}
                className="text-white"
                {...register("output_format", {
                  required: "Output format required",
                })}
              />
            </div>
          </div>

          {/* Constraints */}
          <div>
            <Label htmlFor="constraints">Constraints</Label>
            <Textarea
              id="constraints"
              placeholder="e.g., 1 <= n <= 10^5"
              rows={3}
              className="text-white"
              {...register("constraints")}
            />
          </div>

          {/* Sample Test Case */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="sample_input">Sample Input *</Label>
              <Textarea
                id="sample_input"
                placeholder="Sample input..."
                rows={4}
                className="text-white"
                {...register("sample_input", {
                  required: "Sample input required",
                })}
              />
            </div>
            <div>
              <Label htmlFor="sample_output">Sample Output *</Label>
              <Textarea
                id="sample_output"
                placeholder="Expected output..."
                rows={4}
                className="text-white"
                {...register("sample_output", {
                  required: "Sample output required",
                })}
              />
            </div>
          </div>

          {/* Test Cases Section */}
          <Tabs defaultValue="public" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="public">
                Public Test Cases ({publicTestCases.length})
              </TabsTrigger>
              <TabsTrigger value="hidden">
                Hidden Test Cases ({hiddenTestCases.length})
              </TabsTrigger>
            </TabsList>

            {/* PUBLIC TEST CASES */}
            <TabsContent value="public" className="space-y-4 mt-4">
              {showNewTestCase === "public" && (
                <Card>
                  <CardContent className="p-4 space-y-4">
                    <div>
                      <Label>Input</Label>
                      <Textarea
                        value={newTestCase.input}
                        onChange={(e) =>
                          setNewTestCase({
                            ...newTestCase,
                            input: e.target.value,
                          })
                        }
                        placeholder="Test input..."
                        rows={3}
                        className="text-white"
                      />
                    </div>
                    <div>
                      <Label>Expected Output</Label>
                      <Textarea
                        value={newTestCase.expected_output}
                        onChange={(e) =>
                          setNewTestCase({
                            ...newTestCase,
                            expected_output: e.target.value,
                          })
                        }
                        placeholder="Expected output..."
                        rows={3}
                        className="text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Time Limit (ms)</Label>
                        <Input
                          type="number"
                          value={newTestCase.time_limit_ms}
                          onChange={(e) =>
                            setNewTestCase({
                              ...newTestCase,
                              time_limit_ms: Number(e.target.value),
                            })
                          }
                          className="text-white"
                        />
                      </div>
                      <div>
                        <Label>Memory Limit (MB)</Label>
                        <Input
                          type="number"
                          value={newTestCase.memory_limit_mb}
                          onChange={(e) =>
                            setNewTestCase({
                              ...newTestCase,
                              memory_limit_mb: Number(e.target.value),
                            })
                          }
                          className="text-white"
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={() => addTestCase("public")} size="sm">
                        Add
                      </Button>
                      <Button
                        onClick={() => setShowNewTestCase(null)}
                        variant="outline"
                        size="sm"
                      >
                        Cancel
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {showNewTestCase !== "public" && (
                <Button
                  onClick={() => setShowNewTestCase("public")}
                  variant="outline"
                  className="w-full gap-2"
                  type="button"
                >
                  <Plus className="h-4 w-4" />
                  Add Public Test Case
                </Button>
              )}

              {publicTestCases.length > 0 && (
                <div className="space-y-2">
                  {publicTestCases.map((tc, index) => (
                    <Card key={`pub-${index}`}>
                      <CardContent className="p-3 text-sm space-y-2">
                        <div className="flex justify-between items-start">
                          <span className="font-semibold">
                            Test {index + 1}
                          </span>
                          <Button
                            onClick={() => setDeleteTestCase(tc)}
                            variant="ghost"
                            size="sm"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                          <div>
                            <span className="text-muted-foreground">
                              Input:
                            </span>
                            <pre className="bg-muted p-1 rounded mt-1 overflow-auto max-h-24">
                              {tc.input}
                            </pre>
                          </div>
                          <div>
                            <span className="text-muted-foreground">
                              Output:
                            </span>
                            <pre className="bg-muted p-1 rounded mt-1 overflow-auto max-h-24">
                              {tc.expected_output}
                            </pre>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* HIDDEN TEST CASES */}
            <TabsContent value="hidden" className="space-y-4 mt-4">
              {showNewTestCase === "hidden" && (
                <Card>
                  <CardContent className="p-4 space-y-4">
                    <div>
                      <Label>Input</Label>
                      <Textarea
                        value={newTestCase.input}
                        onChange={(e) =>
                          setNewTestCase({
                            ...newTestCase,
                            input: e.target.value,
                          })
                        }
                        placeholder="Test input..."
                        rows={3}
                        className="text-white"
                      />
                    </div>
                    <div>
                      <Label>Expected Output</Label>
                      <Textarea
                        value={newTestCase.expected_output}
                        onChange={(e) =>
                          setNewTestCase({
                            ...newTestCase,
                            expected_output: e.target.value,
                          })
                        }
                        placeholder="Expected output..."
                        rows={3}
                        className="text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Time Limit (ms)</Label>
                        <Input
                          type="number"
                          value={newTestCase.time_limit_ms}
                          onChange={(e) =>
                            setNewTestCase({
                              ...newTestCase,
                              time_limit_ms: Number(e.target.value),
                            })
                          }
                          className="text-white"
                        />
                      </div>
                      <div>
                        <Label>Memory Limit (MB)</Label>
                        <Input
                          type="number"
                          value={newTestCase.memory_limit_mb}
                          onChange={(e) =>
                            setNewTestCase({
                              ...newTestCase,
                              memory_limit_mb: Number(e.target.value),
                            })
                          }
                          className="text-white"
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={() => addTestCase("hidden")} size="sm">
                        Add
                      </Button>
                      <Button
                        onClick={() => setShowNewTestCase(null)}
                        variant="outline"
                        size="sm"
                      >
                        Cancel
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {showNewTestCase !== "hidden" && (
                <Button
                  onClick={() => setShowNewTestCase("hidden")}
                  variant="outline"
                  className="w-full gap-2"
                  type="button"
                >
                  <Plus className="h-4 w-4" />
                  Add Hidden Test Case
                </Button>
              )}

              {hiddenTestCases.length > 0 && (
                <div className="space-y-2">
                  {hiddenTestCases.map((tc, index) => (
                    <Card key={`hidden-${index}`}>
                      <CardContent className="p-3 text-sm space-y-2">
                        <div className="flex justify-between items-start">
                          <span className="font-semibold">
                            Hidden Test {index + 1}
                          </span>
                          <Button
                            onClick={() => setDeleteTestCase(tc)}
                            variant="ghost"
                            size="sm"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                          <div>
                            <span className="text-muted-foreground">
                              Input:
                            </span>
                            <pre className="bg-muted p-1 rounded mt-1 overflow-auto max-h-24">
                              {tc.input}
                            </pre>
                          </div>
                          <div>
                            <span className="text-muted-foreground">
                              Output:
                            </span>
                            <pre className="bg-muted p-1 rounded mt-1 overflow-auto max-h-24">
                              {tc.expected_output}
                            </pre>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 rounded-lg p-3">
                <p className="text-xs text-blue-700 dark:text-blue-200">
                  <strong>ℹ️ Hidden Test Cases:</strong> These are not shown to
                  students during the exam. They are used for final evaluation
                  and scoring.
                </p>
              </div>
            </TabsContent>
          </Tabs>

          {/* Form Actions */}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={onCancel} type="button">
              Cancel
            </Button>
            <Button disabled={isSaving} className="gap-2" type="submit">
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Problem
            </Button>
          </div>
        </form>
      </CardContent>

      {/* Delete Test Case Dialog */}
      <AlertDialog
        open={deleteTestCase !== null}
        onOpenChange={() => setDeleteTestCase(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Test Case?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex justify-end gap-3">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={deleteTC}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
