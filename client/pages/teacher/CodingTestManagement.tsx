import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/lib/supabase";
import {
  formatDateTime,
  getStatusColor,
  formatDuration,
  callAPI,
  getTestUserId,
} from "@/lib/coding-utils";
import {
  Loader2,
  Plus,
  MoreVertical,
  Play,
  Pause,
  Trash2,
  BarChart3,
  Copy,
  Edit,
  Eye,
  ArrowLeft,
} from "lucide-react";
import { toast } from "sonner";

interface CodingTest {
  id: string;
  title: string;
  description: string;
  status: "draft" | "scheduled" | "live" | "paused" | "completed";
  total_marks: number;
  duration_minutes: number;
  start_time: string;
  end_time: string;
  join_code: string;
  created_at: string;
}

export default function CodingTestManagement() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tests, setTests] = useState<CodingTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deleteTest, setDeleteTest] = useState<CodingTest | null>(null);
  const userId = user?.id || "";

  useEffect(() => {
    if (!user) {
      navigate("/login?redirect=/coding-tests");
      return;
    }
    fetchTests();
  }, [user, navigate]);

  const fetchTests = async () => {
    try {
      setLoading(true);
      const data = await callAPI("/api/coding-tests", "GET", undefined, userId);
      setTests(data || []);
    } catch (error: any) {
      toast.error(error.message || "Failed to load tests");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (testId: string, newStatus: string) => {
    try {
      await callAPI(
        `/api/coding-tests/${testId}/status`,
        "PATCH",
        { status: newStatus },
        userId,
      );
      setTests(
        tests.map((t) =>
          t.id === testId ? { ...t, status: newStatus as any } : t,
        ),
      );
      toast.success(`Test status updated to ${newStatus}`);
    } catch (error: any) {
      toast.error(error.message || "Failed to update status");
    }
  };

  const handleDelete = async () => {
    if (!deleteTest) return;

    try {
      setDeleting(deleteTest.id);
      await callAPI(
        `/api/coding-tests/${deleteTest.id}`,
        "DELETE",
        undefined,
        userId,
      );
      setTests(tests.filter((t) => t.id !== deleteTest.id));
      setDeleteTest(null);
      toast.success("Test deleted successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to delete test");
    } finally {
      setDeleting(null);
    }
  };

  const copyJoinCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success("Join code copied to clipboard");
  };

  if (!user) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/dashboard")}
            className="h-10 w-10 p-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Coding Tests</h1>
            <p className="text-muted-foreground mt-2">
              Create and manage coding exams for your students
            </p>
          </div>
        </div>
        <Button
          onClick={() => navigate("/coding-tests/create")}
          className="gap-2"
        >
          <Plus className="h-4 w-4" />
          Create Test
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : tests.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <p className="text-muted-foreground mb-4">
              You haven't created any coding tests yet
            </p>
            <Button onClick={() => navigate("/coding-tests/create")}>
              Create Your First Test
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Your Tests ({tests.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Marks</TableHead>
                    <TableHead>Join Code</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tests.map((test) => (
                    <TableRow key={test.id}>
                      <TableCell>
                        <div>
                          <p className="font-semibold">{test.title}</p>
                          <p className="text-xs text-muted-foreground truncate max-w-xs">
                            {test.description}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(test.status)}>
                          {test.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {formatDuration(test.duration_minutes)}
                      </TableCell>
                      <TableCell>{test.total_marks}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <code className="bg-muted px-2 py-1 rounded text-xs font-mono">
                            {test.join_code}
                          </code>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => copyJoinCode(test.join_code)}
                            className="h-auto p-1"
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDateTime(test.created_at)}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() =>
                                navigate(`/coding-tests/${test.id}/edit`)
                              }
                            >
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>

                            {test.status === "draft" ||
                            test.status === "scheduled" ? (
                              <DropdownMenuItem
                                onClick={() =>
                                  handleStatusChange(test.id, "live")
                                }
                              >
                                <Play className="h-4 w-4 mr-2" />
                                Start Test
                              </DropdownMenuItem>
                            ) : test.status === "live" ? (
                              <DropdownMenuItem
                                onClick={() =>
                                  handleStatusChange(test.id, "paused")
                                }
                              >
                                <Pause className="h-4 w-4 mr-2" />
                                Pause Test
                              </DropdownMenuItem>
                            ) : null}

                            <DropdownMenuItem
                              onClick={() =>
                                navigate(`/coding-tests/${test.id}/analytics`)
                              }
                            >
                              <BarChart3 className="h-4 w-4 mr-2" />
                              Analytics
                            </DropdownMenuItem>

                            <DropdownMenuItem
                              onClick={() => setDeleteTest(test)}
                              className="text-red-600"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={deleteTest !== null}
        onOpenChange={() => setDeleteTest(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Test?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deleteTest?.title}"? This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex justify-end gap-3">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting !== null}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
