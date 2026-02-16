import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Loader2, Plus, Trash2, Save, X, FileUp } from "lucide-react";
import { toast } from "sonner";
import { callAPI } from "@/lib/coding-utils";
import CodingProblemEditor from "@/components/teacher/CodingProblemEditor";
import CodingExcelImportDialog from "@/components/teacher/CodingExcelImportDialog";
import { BackButton } from "@/components/BackButton";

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
  test_id?: string;
  problem_order?: number;
}

interface TestData {
  title: string;
  description: string;
  duration_minutes: number;
  total_marks: number;
  start_time: string;
  end_time: string;
  attempt_limit: number;
  copy_paste_restricted: boolean;
  tab_switch_detection: boolean;
  lock_after_start: boolean;
}

export default function CreateCodingTest() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id: testId } = useParams<{ id: string }>();
  const [isLoading, setIsLoading] = useState(testId ? true : false);
  const [isSaving, setIsSaving] = useState(false);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [editingProblem, setEditingProblem] = useState<Problem | null>(null);
  const [deleteProblem, setDeleteProblem] = useState<Problem | null>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TestData>({
    defaultValues: {
      title: "",
      description: "",
      duration_minutes: 120,
      attempt_limit: 1,
      copy_paste_restricted: false,
      tab_switch_detection: true,
      lock_after_start: true,
    },
  });

  // Load test if editing
  useEffect(() => {
    if (testId && user) {
      loadTest();
    }
  }, [testId, user]);

  const loadTest = async () => {
    try {
      setIsLoading(true);
      const test = await callAPI(`/api/coding-tests/${testId}`, "GET");
      reset({
        title: test.title,
        description: test.description || "",
        duration_minutes: test.duration_minutes,
        total_marks: test.total_marks,
        start_time: test.start_time,
        end_time: test.end_time,
        attempt_limit: test.attempt_limit,
        copy_paste_restricted: test.copy_paste_restricted,
        tab_switch_detection: test.tab_switch_detection,
        lock_after_start: test.lock_after_start,
      });

      const problemsData = await callAPI(
        `/api/coding-tests/${testId}/problems`,
        "GET",
      );
      setProblems(problemsData || []);
    } catch (error: any) {
      toast.error(error.message || "Failed to load test");
      navigate("/coding-tests");
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmit = async (data: TestData) => {
    try {
      setIsSaving(true);

      // Allow saving test even without problems (for now)
      const totalMarks = problems.reduce((sum, p) => sum + p.marks, 0);

      // Convert datetime-local strings to ISO format
      const startTime = new Date(data.start_time).toISOString();
      const endTime = new Date(data.end_time).toISOString();

      // Build payload with ONLY the required fields
      // DO NOT include userId, creator_id, or any custom IDs
      const testData = {
        title: data.title,
        description: data.description,
        duration_minutes: data.duration_minutes,
        total_marks: totalMarks,
        start_time: startTime,
        end_time: endTime,
        attempt_limit: data.attempt_limit,
        copy_paste_restricted: data.copy_paste_restricted,
        tab_switch_detection: data.tab_switch_detection,
        lock_after_start: data.lock_after_start,
      };

      let currentTestId = testId;

      if (testId) {
        // Update existing test
        await callAPI(`/api/coding-tests/${testId}`, "PUT", testData);
        toast.success("Test updated successfully");
      } else {
        // Create new test - callAPI automatically adds Bearer token from session
        const response = await callAPI("/api/coding-tests", "POST", testData);
        currentTestId = response.id;
        toast.success("Test created successfully");
        navigate(`/coding-tests/${response.id}/edit`);
      }

      // Save any unsaved problems after test is created
      if (currentTestId && problems.length > 0) {
        for (const problem of problems) {
          if (problem.id?.startsWith("temp_")) {
            // This is a locally-created problem, save it now
            try {
              const cleanProblem: any = { ...problem };
              const publicTestCases = cleanProblem.public_test_cases || [];
              const hiddenTestCases = cleanProblem.hidden_test_cases || [];

              delete cleanProblem.id;
              delete cleanProblem.test_id;
              delete cleanProblem.problem_order;
              delete cleanProblem.public_test_cases;
              delete cleanProblem.hidden_test_cases;

              const newProblem = await callAPI(
                `/api/coding-tests/${currentTestId}/problems`,
                "POST",
                cleanProblem,
              );

              // Save test cases if any
              for (const tc of publicTestCases) {
                try {
                  await callAPI(
                    `/api/problems/${newProblem.id}/public-test-cases`,
                    "POST",
                    {
                      input: tc.input,
                      expected_output: tc.expected_output,
                      time_limit_ms: tc.time_limit_ms || 2000,
                      memory_limit_mb: tc.memory_limit_mb || 256,
                    },
                  );
                } catch (err) {
                  console.error("Failed to save public test case:", err);
                }
              }

              for (const tc of hiddenTestCases) {
                try {
                  await callAPI(
                    `/api/problems/${newProblem.id}/hidden-test-cases`,
                    "POST",
                    {
                      input: tc.input,
                      expected_output: tc.expected_output,
                      time_limit_ms: tc.time_limit_ms || 2000,
                      memory_limit_mb: tc.memory_limit_mb || 256,
                    },
                  );
                } catch (err) {
                  console.error("Failed to save hidden test case:", err);
                }
              }
            } catch (err) {
              console.error("Failed to save problem:", err);
            }
          }
        }
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to save test");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveProblem = async (problemData: any) => {
    try {
      // Extract test cases from problem data
      const publicTestCases = problemData.public_test_cases || [];
      const hiddenTestCases = problemData.hidden_test_cases || [];

      // Create clean problem object for API (without test cases)
      const cleanProblemData: Problem = {
        title: problemData.title,
        problem_statement: problemData.problem_statement,
        input_format: problemData.input_format,
        output_format: problemData.output_format,
        constraints: problemData.constraints,
        sample_input: problemData.sample_input,
        sample_output: problemData.sample_output,
        difficulty: problemData.difficulty,
        marks: problemData.marks,
        allowed_languages: problemData.allowed_languages,
      };

      if (editingProblem && editingProblem.id && !editingProblem.id.startsWith("temp_")) {
        // Update existing problem on server
        await callAPI(
          `/api/problems/${editingProblem.id}`,
          "PUT",
          cleanProblemData,
        );
        setProblems(
          problems.map((p) =>
            p.id === editingProblem.id
              ? {
                  ...cleanProblemData,
                  id: p.id,
                  test_id: p.test_id,
                  public_test_cases: publicTestCases,
                  hidden_test_cases: hiddenTestCases,
                }
              : p,
          ),
        );
        toast.success("Problem updated");
      } else if (testId) {
        // Create new problem on server (test exists)
        const newProblem = await callAPI(
          `/api/coding-tests/${testId}/problems`,
          "POST",
          cleanProblemData,
        );

        // Save test cases if any
        if (publicTestCases.length > 0 || hiddenTestCases.length > 0) {
          for (const tc of publicTestCases) {
            try {
              await callAPI(
                `/api/problems/${newProblem.id}/public-test-cases`,
                "POST",
                {
                  input: tc.input,
                  expected_output: tc.expected_output,
                  time_limit_ms: tc.time_limit_ms || 2000,
                  memory_limit_mb: tc.memory_limit_mb || 256,
                },
              );
            } catch (err) {
              console.error("Failed to save public test case:", err);
            }
          }

          for (const tc of hiddenTestCases) {
            try {
              await callAPI(
                `/api/problems/${newProblem.id}/hidden-test-cases`,
                "POST",
                {
                  input: tc.input,
                  expected_output: tc.expected_output,
                  time_limit_ms: tc.time_limit_ms || 2000,
                  memory_limit_mb: tc.memory_limit_mb || 256,
                },
              );
            } catch (err) {
              console.error("Failed to save hidden test case:", err);
            }
          }
        }

        setProblems([...problems, { ...newProblem, public_test_cases: publicTestCases, hidden_test_cases: hiddenTestCases }]);
        toast.success("Problem added with test cases");
      } else {
        // Test doesn't exist yet - store problem locally with a temporary ID
        const tempId = `temp_${Date.now()}`;
        const newProblem: any = {
          ...cleanProblemData,
          id: tempId,
          test_id: undefined,
          problem_order: problems.length,
          public_test_cases: publicTestCases,
          hidden_test_cases: hiddenTestCases,
        };
        setProblems([...problems, newProblem]);
        toast.success("Problem added (will be saved when test is created)");
      }

      setEditingProblem(null);
    } catch (error: any) {
      console.error("Error saving problem:", error);
      toast.error(error.message || "Failed to save problem");
    }
  };

  const handleDeleteProblem = async () => {
    if (!deleteProblem || !deleteProblem.id) return;

    try {
      await callAPI(`/api/problems/${deleteProblem.id}`, "DELETE");
      setProblems(problems.filter((p) => p.id !== deleteProblem.id));
      setDeleteProblem(null);
      toast.success("Problem deleted");
    } catch (error: any) {
      toast.error(error.message || "Failed to delete problem");
    }
  };

  const handleImportProblems = async (data: {
    problems: Problem[];
    testConfig?: any;
  }) => {
    try {
      const { problems: importedProblems, testConfig } = data;

      // Add imported problems to the list
      // Assign temporary IDs and store test case data
      const newProblems = importedProblems.map((problem, index) => ({
        ...problem,
        id: problem.id || `temp_${Date.now()}_${index}`,
        problem_order: problems.length + index,
      }));

      // Store test case data for later saving
      const problemsWithTestCases = newProblems.map((problem) => ({
        ...problem,
        public_test_cases: (problem as any).public_test_cases || [],
        hidden_test_cases: (problem as any).hidden_test_cases || [],
      }));

      setProblems(problemsWithTestCases);

      // If test configuration was imported, populate the form
      if (testConfig) {
        reset({
          title: testConfig.title,
          description: testConfig.description || "",
          duration_minutes: testConfig.duration_minutes,
          attempt_limit: testConfig.attempt_limit,
          copy_paste_restricted: testConfig.copy_paste_restricted,
          tab_switch_detection: testConfig.tab_switch_detection,
          lock_after_start: testConfig.lock_after_start,
          start_time: testConfig.start_time,
          end_time: testConfig.end_time,
          total_marks: 0, // Will be calculated from problems
        });
        toast.success(
          `Imported ${importedProblems.length} problem(s) + test configuration`,
        );
      } else {
        toast.success(`Successfully imported ${importedProblems.length} problem(s)`);
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to import problems");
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
          <BackButton fallbackPath="/coding-tests" />
        </div>
        <h1 className="text-3xl font-bold">
          {testId ? "Edit" : "Create"} Coding Test
        </h1>
        <p className="text-muted-foreground mt-2">
          Configure test settings and add coding problems
        </p>
      </div>

      <Tabs defaultValue="settings" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="settings">Test Settings</TabsTrigger>
          <TabsTrigger value="problems">
            Problems ({problems.length})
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
                {/* Title and Description */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="title">Test Title *</Label>
                    <Input
                      id="title"
                      placeholder="e.g., Data Structures Assignment"
                      className="text-white"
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
                    <Label htmlFor="attempt_limit">Attempt Limit</Label>
                    <Input
                      id="attempt_limit"
                      type="number"
                      min="1"
                      className="text-white"
                      {...register("attempt_limit", {
                        valueAsNumber: true,
                      })}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe what students will be testing..."
                    rows={4}
                    className="text-white"
                    {...register("description")}
                  />
                </div>

                {/* Duration and Time */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="duration">Duration (minutes) *</Label>
                    <Input
                      id="duration"
                      type="number"
                      min="5"
                      className="text-white"
                      {...register("duration_minutes", {
                        required: "Duration is required",
                        valueAsNumber: true,
                      })}
                    />
                  </div>

                  <div>
                    <Label htmlFor="start_time">Start Time *</Label>
                    <Input
                      id="start_time"
                      type="datetime-local"
                      className="text-white"
                      {...register("start_time", {
                        required: "Start time is required",
                      })}
                    />
                  </div>

                  <div>
                    <Label htmlFor="end_time">End Time *</Label>
                    <Input
                      id="end_time"
                      type="datetime-local"
                      className="text-white"
                      {...register("end_time", {
                        required: "End time is required",
                      })}
                    />
                  </div>
                </div>

                {/* Exam Controls */}
                <div className="space-y-3 bg-muted p-4 rounded-lg">
                  <h3 className="font-semibold text-sm">Exam Controls</h3>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="lock_after_start"
                      {...register("lock_after_start")}
                    />
                    <Label
                      htmlFor="lock_after_start"
                      className="cursor-pointer"
                    >
                      Lock test after start (students can't join after start)
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="tab_switch_detection"
                      {...register("tab_switch_detection")}
                    />
                    <Label
                      htmlFor="tab_switch_detection"
                      className="cursor-pointer"
                    >
                      Enable tab switch detection
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="copy_paste_restricted"
                      {...register("copy_paste_restricted")}
                    />
                    <Label
                      htmlFor="copy_paste_restricted"
                      className="cursor-pointer"
                    >
                      Restrict copy-paste
                    </Label>
                  </div>
                </div>

                <div className="flex justify-end gap-3">
                  <Button
                    variant="outline"
                    onClick={() => navigate("/coding-tests")}
                    type="button"
                  >
                    Cancel
                  </Button>
                  <Button disabled={isSaving} className="gap-2">
                    {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                    {testId ? "Update Test" : "Create Test"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Problems Tab */}
        <TabsContent value="problems" className="space-y-4">
          {editingProblem ? (
            <CodingProblemEditor
              problem={editingProblem}
              onSave={handleSaveProblem}
              onCancel={() => setEditingProblem(null)}
            />
          ) : (
            <>
              <div className="flex gap-2">
                <Button
                  onClick={() =>
                    setEditingProblem({
                      title: "",
                      problem_statement: "",
                      input_format: "",
                      output_format: "",
                      constraints: "",
                      sample_input: "",
                      sample_output: "",
                      difficulty: "medium",
                      marks: 10,
                      allowed_languages: [
                        "python",
                        "javascript",
                        "java",
                        "c",
                        "cpp",
                      ],
                    })
                  }
                  className="gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add Problem
                </Button>

                <Button
                  onClick={() => setImportDialogOpen(true)}
                  variant="outline"
                  className="gap-2"
                >
                  <FileUp className="h-4 w-4" />
                  Import from Excel
                </Button>
              </div>

              {problems.length > 0 ? (
                <div className="space-y-3">
                  {problems.map((problem, index) => (
                    <Card key={problem.id || index}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-sm font-semibold text-muted-foreground">
                                Problem {index + 1}
                              </span>
                              <span className="text-xs px-2 py-1 bg-muted rounded">
                                {problem.marks} marks
                              </span>
                            </div>
                            <h4 className="font-semibold">{problem.title}</h4>
                            <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                              {problem.problem_statement}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingProblem(problem)}
                            >
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setDeleteProblem(problem)}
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
                      No problems added yet
                    </p>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>

      {/* Excel Import Dialog */}
      <CodingExcelImportDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        onImport={handleImportProblems}
      />

      {/* Delete Problem Dialog */}
      <AlertDialog
        open={deleteProblem !== null}
        onOpenChange={() => setDeleteProblem(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Problem?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deleteProblem?.title}"?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex justify-end gap-3">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteProblem}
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
