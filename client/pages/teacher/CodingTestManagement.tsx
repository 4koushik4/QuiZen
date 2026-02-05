import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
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
  Plus,
  Search,
  Edit2,
  Trash2,
  Play,
  Pause,
  StopCircle,
  Users,
  Copy,
  ArrowLeft,
  Loader2,
  MoreVertical,
  Lock,
  Unlock,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { CodingTest } from "@shared/api";
import { supabase } from "@/lib/supabase";

export default function CodingTestManagement() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tests, setTests] = useState<CodingTest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [participantCounts, setParticipantCounts] = useState<
    Record<string, number>
  >({});

  useEffect(() => {
    if (!user || (user.role !== "teacher" && user.role !== "admin")) {
      navigate("/dashboard");
      return;
    }
    fetchTests();
  }, [user]);

  const fetchTests = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("coding_tests")
        .select("*")
        .eq("creator_id", user?.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const mappedTests = (data || []).map((t) => ({
        ...t,
        creatorId: t.creator_id,
        totalMarks: t.total_marks,
        startTime: t.start_time,
        endTime: t.end_time,
        attemptLimit: t.attempt_limit,
        joinCode: t.join_code,
        createdAt: t.created_at,
      }));

      setTests(mappedTests);

      // Fetch participant counts
      const { data: counts, error: countError } = await supabase
        .from("coding_submissions")
        .select("test_id, user_id");

      if (!countError && counts) {
        const countsMap: Record<string, Set<string>> = {};
        counts.forEach((c) => {
          if (!countsMap[c.test_id]) countsMap[c.test_id] = new Set();
          countsMap[c.test_id].add(c.user_id);
        });

        const finalCounts: Record<string, number> = {};
        Object.keys(countsMap).forEach((id) => {
          finalCounts[id] = countsMap[id].size;
        });
        setParticipantCounts(finalCounts);
      }
    } catch (error: any) {
      console.error("Error fetching coding tests:", error);
      toast.error("Failed to load coding tests: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const updateTestStatus = async (
    testId: string,
    newStatus: CodingTest["status"],
  ) => {
    try {
      const { error } = await supabase
        .from("coding_tests")
        .update({ status: newStatus })
        .eq("id", testId);

      if (error) throw error;

      setTests(
        tests.map((t) => (t.id === testId ? { ...t, status: newStatus } : t)),
      );
      toast.success(`Test status updated to ${newStatus}`);
    } catch (error: any) {
      toast.error("Failed to update status: " + error.message);
    }
  };

  const deleteTest = async (testId: string) => {
    if (
      !confirm(
        "Are you sure you want to delete this test? This action cannot be undone.",
      )
    )
      return;

    try {
      const { error } = await supabase
        .from("coding_tests")
        .delete()
        .eq("id", testId);

      if (error) throw error;

      setTests(tests.filter((t) => t.id !== testId));
      toast.success("Test deleted successfully");
    } catch (error: any) {
      toast.error("Failed to delete test: " + error.message);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success("Join code copied to clipboard");
  };

  const getStatusBadge = (status: CodingTest["status"]) => {
    switch (status) {
      case "live":
        return <Badge className="bg-green-500">Live</Badge>;
      case "scheduled":
        return <Badge className="bg-blue-500">Scheduled</Badge>;
      case "paused":
        return <Badge className="bg-yellow-500 text-black">Paused</Badge>;
      case "completed":
        return <Badge variant="secondary">Completed</Badge>;
      default:
        return <Badge variant="outline">Draft</Badge>;
    }
  };

  const filteredTests = tests.filter((t) =>
    t.title.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="container py-8">
      <div className="flex items-center gap-4 mb-8">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold tracking-tight">
            Coding Test Management
          </h1>
          <p className="text-muted-foreground">
            Manage your advanced coding assessments
          </p>
        </div>
        <Button onClick={() => navigate("/coding-tests/create")}>
          <Plus className="mr-2 h-4 w-4" /> Create Coding Test
        </Button>
      </div>

      <div className="flex gap-4 mb-8">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search tests..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : filteredTests.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="mx-auto w-12 h-12 bg-muted rounded-full flex items-center justify-center mb-4">
            <Plus className="h-6 w-6 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-medium">No coding tests found</h3>
          <p className="text-muted-foreground mb-6">
            Create your first advanced coding test to get started.
          </p>
          <Button onClick={() => navigate("/coding-tests/create")}>
            Create Coding Test
          </Button>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredTests.map((test) => (
            <Card key={test.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-3">
                      <h3 className="text-xl font-bold">{test.title}</h3>
                      {getStatusBadge(test.status)}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2 max-w-2xl">
                      {test.description}
                    </p>
                    <div className="flex items-center gap-6 mt-4">
                      <div className="flex items-center gap-1.5 text-sm">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span>
                          {participantCounts[test.id] || 0} Participants
                        </span>
                      </div>
                      <div className="flex items-center gap-2 px-2 py-1 bg-muted rounded text-xs font-mono font-bold">
                        <span>Code: {test.joinCode}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-4 w-4"
                          onClick={() => handleCopyCode(test.joinCode)}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Duration: {test.duration} mins • Total Marks:{" "}
                        {test.totalMarks}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        navigate(`/coding-tests/${test.id}/analytics`)
                      }
                    >
                      Analytics
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() =>
                            navigate(`/coding-tests/${test.id}/edit`)
                          }
                        >
                          <Edit2 className="mr-2 h-4 w-4" /> Edit Test
                        </DropdownMenuItem>

                        {test.status === "draft" ||
                        test.status === "scheduled" ? (
                          <DropdownMenuItem
                            onClick={() => updateTestStatus(test.id, "live")}
                          >
                            <Play className="mr-2 h-4 w-4" /> Start Test
                          </DropdownMenuItem>
                        ) : test.status === "live" ? (
                          <>
                            <DropdownMenuItem
                              onClick={() =>
                                updateTestStatus(test.id, "paused")
                              }
                            >
                              <Pause className="mr-2 h-4 w-4" /> Pause Test
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                updateTestStatus(test.id, "completed")
                              }
                            >
                              <StopCircle className="mr-2 h-4 w-4" />{" "}
                              Stop/Complete Test
                            </DropdownMenuItem>
                          </>
                        ) : test.status === "paused" ? (
                          <DropdownMenuItem
                            onClick={() => updateTestStatus(test.id, "live")}
                          >
                            <Play className="mr-2 h-4 w-4" /> Resume Test
                          </DropdownMenuItem>
                        ) : null}

                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => deleteTest(test.id)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" /> Delete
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
