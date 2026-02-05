import { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  ArrowLeft,
  Plus,
  Save,
  Clock,
  Settings,
  Shield,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { CodingTest, CodingProblem } from "@shared/api";
import { supabase } from "@/lib/supabase";
import { nanoid } from "nanoid";
import { CodingProblemEditor } from "@/components/teacher/CodingProblemEditor";

export default function CreateCodingTest() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isEditing = !!id;

  const [isLoading, setIsLoading] = useState(isEditing);
  const [isSaving, setIsSaving] = useState(false);

  const [testData, setTestData] = useState<Partial<CodingTest>>({
    title: "",
    description: "",
    duration: 60,
    totalMarks: 100,
    startTime: new Date().toISOString().slice(0, 16),
    endTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 16),
    attemptLimit: 1,
    joinCode: nanoid(6).toUpperCase(),
    status: "draft",
    problems: [],
    settings: {
      copyPasteRestricted: true,
      tabSwitchDetection: true,
      lockAfterStart: true,
    },
  });

  useEffect(() => {
    if (!user || (user.role !== "teacher" && user.role !== "admin")) {
      navigate("/dashboard");
      return;
    }

    if (isEditing) {
      fetchTestData();
    }
  }, [id, user]);

  const fetchTestData = async () => {
    try {
      const { data, error } = await supabase
        .from("coding_tests")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;

      setTestData({
        ...data,
        creatorId: data.creator_id,
        totalMarks: data.total_marks,
        startTime: new Date(data.start_time).toISOString().slice(0, 16),
        endTime: new Date(data.end_time).toISOString().slice(0, 16),
        attemptLimit: data.attempt_limit,
        joinCode: data.join_code,
      });
    } catch (error: any) {
      toast.error("Failed to load test data: " + error.message);
      navigate("/coding-tests");
    } finally {
      setIsLoading(false);
    }
  };

  const addProblem = () => {
    const newProblem: CodingProblem = {
      id: nanoid(9),
      title: "",
      statement: "",
      inputFormat: "",
      outputFormat: "",
      constraints: "",
      sampleInput: "",
      sampleOutput: "",
      difficulty: "medium",
      marks: 0,
      allowedLanguages: ["c", "cpp", "java", "python", "javascript"],
      testCases: [],
    };
    setTestData({
      ...testData,
      problems: [...(testData.problems || []), newProblem],
    });
  };

  const updateProblem = (idx: number, updated: CodingProblem) => {
    const newProblems = [...(testData.problems || [])];
    newProblems[idx] = updated;
    setTestData({ ...testData, problems: newProblems });
  };

  const removeProblem = (idx: number) => {
    const newProblems = [...(testData.problems || [])];
    newProblems.splice(idx, 1);
    setTestData({ ...testData, problems: newProblems });
  };

  const handleSave = async () => {
    if (!testData.title) {
      toast.error("Please enter a test title");
      return;
    }

    if (!testData.problems || testData.problems.length === 0) {
      toast.error("Please add at least one coding problem");
      return;
    }

    // Validate problems
    for (const p of testData.problems) {
      if (!p.title || !p.statement) {
        toast.error(`Problem "${p.title || "Untitled"}" is missing details`);
        return;
      }
      if (p.testCases.length === 0) {
        toast.error(`Problem "${p.title}" needs at least one test case`);
        return;
      }
    }

    setIsSaving(true);
    try {
      const payload = {
        title: testData.title,
        description: testData.description,
        duration: testData.duration,
        total_marks: testData.problems.reduce((acc, p) => acc + p.marks, 0),
        start_time: new Date(testData.startTime!).toISOString(),
        end_time: new Date(testData.endTime!).toISOString(),
        attempt_limit: testData.attemptLimit,
        join_code: testData.joinCode,
        creator_id: user?.id,
        status: testData.status,
        problems: testData.problems,
        settings: testData.settings,
      };

      if (isEditing) {
        const { error } = await supabase
          .from("coding_tests")
          .update(payload)
          .eq("id", id);
        if (error) throw error;
        toast.success("Coding test updated successfully");
      } else {
        const { error } = await supabase.from("coding_tests").insert([payload]);
        if (error) throw error;
        toast.success("Coding test created successfully");
      }
      navigate("/coding-tests");
    } catch (error: any) {
      toast.error("Failed to save test: " + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container py-8 max-w-5xl">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/coding-tests")}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">
            {isEditing ? "Edit Coding Test" : "Create Coding Test"}
          </h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate("/coding-tests")}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            {isEditing ? "Update Test" : "Save Test"}
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-8">
          {/* Basic Info */}
          <Card>
            <CardHeader>
              <CardTitle>Test Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Test Title</Label>
                <Input
                  id="title"
                  placeholder="e.g., Mid-Term Programming Assessment"
                  value={testData.title}
                  onChange={(e) =>
                    setTestData({ ...testData, title: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Instructions and details for students..."
                  value={testData.description}
                  onChange={(e) =>
                    setTestData({ ...testData, description: e.target.value })
                  }
                />
              </div>
            </CardContent>
          </Card>

          {/* Problems Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Coding Problems</h2>
              <Button onClick={addProblem}>
                <Plus className="mr-2 h-4 w-4" /> Add Problem
              </Button>
            </div>

            {testData.problems?.length === 0 ? (
              <div className="p-12 border-2 border-dashed rounded-xl text-center">
                <p className="text-muted-foreground mb-4">
                  No problems added yet.
                </p>
                <Button variant="outline" onClick={addProblem}>
                  Add Your First Problem
                </Button>
              </div>
            ) : (
              testData.problems?.map((p, idx) => (
                <CodingProblemEditor
                  key={p.id}
                  index={idx}
                  problem={p}
                  onUpdate={(updated) => updateProblem(idx, updated)}
                  onRemove={() => removeProblem(idx)}
                />
              ))
            )}
          </div>
        </div>

        {/* Sidebar Settings */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" /> Test Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Clock className="h-4 w-4" /> Duration (minutes)
                </Label>
                <Input
                  type="number"
                  value={testData.duration}
                  onChange={(e) =>
                    setTestData({
                      ...testData,
                      duration: parseInt(e.target.value) || 0,
                    })
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Time</Label>
                  <Input
                    type="datetime-local"
                    value={testData.startTime}
                    onChange={(e) =>
                      setTestData({ ...testData, startTime: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>End Time</Label>
                  <Input
                    type="datetime-local"
                    value={testData.endTime}
                    onChange={(e) =>
                      setTestData({ ...testData, endTime: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Attempt Limit</Label>
                <Input
                  type="number"
                  min="1"
                  value={testData.attemptLimit}
                  onChange={(e) =>
                    setTestData({
                      ...testData,
                      attemptLimit: parseInt(e.target.value) || 1,
                    })
                  }
                />
              </div>

              <div className="p-4 bg-muted/50 rounded-lg space-y-2">
                <Label className="text-xs uppercase font-bold text-muted-foreground">
                  Join Code
                </Label>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-mono font-bold">
                    {testData.joinCode}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setTestData({
                        ...testData,
                        joinCode: nanoid(6).toUpperCase(),
                      })
                    }
                  >
                    Regenerate
                  </Button>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t">
                <h4 className="font-bold flex items-center gap-2">
                  <Shield className="h-4 w-4" /> Strict Controls
                </h4>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Restrict Copy-Paste</Label>
                    <p className="text-xs text-muted-foreground">
                      Prevent students from pasting code
                    </p>
                  </div>
                  <Switch
                    checked={testData.settings?.copyPasteRestricted}
                    onCheckedChange={(v) =>
                      setTestData({
                        ...testData,
                        settings: {
                          ...testData.settings!,
                          copyPasteRestricted: v,
                        },
                      })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Tab Switch Detection</Label>
                    <p className="text-xs text-muted-foreground">
                      Monitor and warn on tab switching
                    </p>
                  </div>
                  <Switch
                    checked={testData.settings?.tabSwitchDetection}
                    onCheckedChange={(v) =>
                      setTestData({
                        ...testData,
                        settings: {
                          ...testData.settings!,
                          tabSwitchDetection: v,
                        },
                      })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Lock After Start</Label>
                    <p className="text-xs text-muted-foreground">
                      Prevent problem editing once test starts
                    </p>
                  </div>
                  <Switch
                    checked={testData.settings?.lockAfterStart}
                    onCheckedChange={(v) =>
                      setTestData({
                        ...testData,
                        settings: { ...testData.settings!, lockAfterStart: v },
                      })
                    }
                  />
                </div>
              </div>

              <div className="pt-4 border-t">
                <div className="flex items-center gap-2 p-3 bg-blue-50 text-blue-800 rounded-lg text-xs">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <p>
                    Total marks will be calculated automatically based on
                    individual problem marks.
                  </p>
                </div>
                <div className="mt-4 text-center">
                  <span className="text-sm font-medium text-muted-foreground">
                    Total Marks:{" "}
                  </span>
                  <span className="text-xl font-bold">
                    {testData.problems?.reduce((acc, p) => acc + p.marks, 0) ||
                      0}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
