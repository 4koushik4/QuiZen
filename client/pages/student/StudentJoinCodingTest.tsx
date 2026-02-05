import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Loader2,
  ArrowLeft,
  AlertCircle,
  Info,
  Clock,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

export default function StudentJoinCodingTest() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [joinCode, setJoinCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [test, setTest] = useState<any>(null);
  const [error, setError] = useState("");

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;

    setIsLoading(true);
    setError("");
    setTest(null);

    try {
      const { data, error: fetchError } = await supabase
        .from("coding_tests")
        .select("*")
        .eq("join_code", joinCode.toUpperCase().trim())
        .single();

      if (fetchError || !data) {
        setError("Invalid join code. Please check and try again.");
        return;
      }

      setTest(data);
    } catch (error: any) {
      setError("An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStart = async () => {
    if (!test || !user) return;

    if (test.status !== "live") {
      toast.error(
        "This test is not live yet. Please wait for the instructor to start it.",
      );
      return;
    }

    // Check if within time range
    const now = new Date();
    const start = new Date(test.start_time);
    const end = new Date(test.end_time);

    if (now < start) {
      toast.error("The test has not started yet.");
      return;
    }

    if (now > end) {
      toast.error("The test window has ended.");
      return;
    }

    setIsLoading(true);
    try {
      // Check attempt limit
      const { data: submissions, error: subError } = await supabase
        .from("coding_submissions")
        .select("id")
        .eq("test_id", test.id)
        .eq("user_id", user.id);

      if (submissions && submissions.length >= test.attempt_limit) {
        toast.error("You have reached the attempt limit for this test.");
        setIsLoading(false);
        return;
      }

      navigate(`/coding-exam/${test.join_code}`);
    } catch (error: any) {
      toast.error("Failed to join: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container max-w-2xl py-12">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate("/dashboard")}
        className="mb-8"
      >
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
      </Button>

      {!test ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Join Coding Test</CardTitle>
            <CardDescription>
              Enter the unique code provided by your teacher to begin your
              assessment.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLookup} className="space-y-6">
              {error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex gap-3 text-red-700">
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  <p className="text-sm">{error}</p>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="joinCode">Test Join Code</Label>
                <Input
                  id="joinCode"
                  placeholder="Enter 6-digit code (e.g., ABC123)"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  className="text-2xl font-mono text-center tracking-[0.5em] h-16"
                  maxLength={6}
                />
              </div>

              <Button
                type="submit"
                className="w-full h-12 text-lg"
                disabled={isLoading || joinCode.length < 6}
              >
                {isLoading ? (
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                ) : (
                  "Verify Code"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-2 border-primary/20">
          <CardHeader className="bg-primary/5">
            <CardTitle className="text-3xl">{test.title}</CardTitle>
            <CardDescription className="text-base">
              {test.description}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-8">
            <div className="grid grid-cols-2 gap-6 mb-8">
              <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/50">
                <Clock className="h-6 w-6 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">
                    Duration
                  </p>
                  <p className="text-lg font-bold">{test.duration} Minutes</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/50">
                <Trophy className="h-6 w-6 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">
                    Total Marks
                  </p>
                  <p className="text-lg font-bold">{test.total_marks} Marks</p>
                </div>
              </div>
            </div>

            <div className="space-y-4 mb-8">
              <h4 className="font-bold flex items-center gap-2">
                <Info className="h-5 w-5 text-primary" /> Important Instructions
              </h4>
              <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground ml-2">
                <li>Once you start, the timer cannot be paused.</li>
                <li>Do not switch tabs or minimize the window (proctored).</li>
                <li>Copy-paste is restricted in the editor.</li>
                <li>
                  Your code will be automatically submitted when the timer ends.
                </li>
                <li>
                  Ensure a stable internet connection throughout the test.
                </li>
              </ul>
            </div>

            <div className="flex gap-4">
              <Button
                variant="outline"
                className="flex-1 h-12"
                onClick={() => setTest(null)}
              >
                Change Code
              </Button>
              <Button
                className="flex-1 h-12 text-lg"
                onClick={handleStart}
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                ) : (
                  "Start Assessment"
                )}
              </Button>
            </div>

            {test.status !== "live" && (
              <p className="text-center mt-4 text-sm text-destructive font-medium">
                Test is currently {test.status}. You can only join when it is
                Live.
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
