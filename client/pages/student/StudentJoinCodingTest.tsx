import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Loader2, LogIn, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import {
  isValidJoinCode,
  formatJoinCode,
  callAPI,
  getTestUserId,
} from "@/lib/coding-utils";

interface TestInfo {
  id: string;
  title: string;
  description: string;
  status: string;
  duration_minutes: number;
  total_marks: number;
}

export default function StudentJoinCodingTest() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [joinCode, setJoinCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [testInfo, setTestInfo] = useState<TestInfo | null>(null);
  const [confirmJoin, setConfirmJoin] = useState(false);
  const userId = getTestUserId();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    setJoinCode(value);
  };

  const handleFetchTest = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!joinCode) {
      toast.error("Please enter a join code");
      return;
    }

    if (!isValidJoinCode(joinCode)) {
      toast.error("Invalid join code format");
      return;
    }

    try {
      setIsLoading(true);
      const test = await callAPI(
        `/api/coding-tests/code/${formatJoinCode(joinCode)}`,
        "GET",
        undefined,
        userId
      );
      setTestInfo(test);
      setConfirmJoin(true);
    } catch (error: any) {
      toast.error(
        error.message ||
          "Test not found or is not currently active"
      );
      setTestInfo(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinTest = async () => {
    try {
      setIsLoading(true);
      const response = await callAPI(
        "/api/join-coding-test",
        "POST",
        { joinCode: formatJoinCode(joinCode) },
        userId
      );

      toast.success("Successfully joined the test!");
      // Navigate to exam player with the test code
      navigate(`/coding-exam/${formatJoinCode(joinCode)}`);
    } catch (error: any) {
      toast.error(
        error.message ||
          "Failed to join test"
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground mb-4">
              Please log in to join a test
            </p>
            <Button onClick={() => navigate("/login")}>Login</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="space-y-2">
          <CardTitle className="text-3xl">Join Coding Test</CardTitle>
          <p className="text-muted-foreground">
            Enter your test code to get started
          </p>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Join Code Form */}
          <form onSubmit={handleFetchTest} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="joinCode">Test Code</Label>
              <Input
                id="joinCode"
                placeholder="E.g., ABC123"
                value={joinCode}
                onChange={handleInputChange}
                maxLength={8}
                className="text-center text-2xl font-mono tracking-widest"
                disabled={isLoading}
              />
              <p className="text-xs text-muted-foreground text-center">
                Ask your teacher for the test code
              </p>
            </div>

            <Button
              type="submit"
              disabled={isLoading || joinCode.length === 0}
              className="w-full gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading...
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  Find Test
                </>
              )}
            </Button>
          </form>

          {/* Test Found Info */}
          {testInfo && !confirmJoin && (
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 rounded-lg p-4 space-y-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-green-900 dark:text-green-100">
                    Test Found!
                  </h4>
                  <p className="text-sm text-green-700 dark:text-green-200 mt-1">
                    <span className="font-semibold">{testInfo.title}</span>
                    <br />
                    Duration: {testInfo.duration_minutes} minutes
                    <br />
                    Total Marks: {testInfo.total_marks}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Info for returning user */}
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 rounded-lg p-3">
            <p className="text-xs text-blue-700 dark:text-blue-200">
              <strong>Note:</strong> You can only join when the test is live.
              Once you join, you'll have limited time to complete it.
            </p>
          </div>

          {/* Help Text */}
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>
              <strong>Don't have a code?</strong> Your teacher will provide you
              with a unique test code when the exam is ready.
            </p>
            <p>
              <strong>Need help?</strong> Contact your teacher for support.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Join Confirmation Dialog */}
      <AlertDialog open={confirmJoin} onOpenChange={setConfirmJoin}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Join Exam?</AlertDialogTitle>
            <AlertDialogDescription>
              You're about to join <strong>{testInfo?.title}</strong>
              <br />
              Duration: {testInfo?.duration_minutes} minutes | Marks:{" "}
              {testInfo?.total_marks}
              <br />
              <br />
              Make sure you're ready before joining. Once you start, the timer
              will begin.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex justify-end gap-3">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleJoinTest}
              disabled={isLoading}
              className="gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Joining...
                </>
              ) : (
                "Join Now"
              )}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
