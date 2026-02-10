import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ArrowLeft, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

export default function JoinExamPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [joinCode, setJoinCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  if (!user) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="pt-12 text-center">
            <p className="text-muted-foreground mb-4">
              Please log in to join an exam
            </p>
            <Button onClick={() => navigate("/login")}>Go to Login</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleJoinExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!joinCode.trim()) {
      setError("Please enter a valid exam code");
      return;
    }

    setIsLoading(true);

    try {
      // Find the exam by join code
      const { data, error: fetchError } = await supabase
        .from("quizzes")
        .select("*")
        .eq("join_code", joinCode.toUpperCase().trim())
        .eq("is_published", true)
        .eq("is_active", true)
        .single();

      if (fetchError || !data) {
        setError("Invalid or inactive exam code. Please check and try again.");
        toast.error("Exam not found");
        setIsLoading(false);
        return;
      }

      // Route to appropriate exam player based on format
      const examFormat = data.exam_format;
      const examId = data.id;

      switch (examFormat) {
        case "quiz":
          navigate(`/quiz/${examId}`);
          break;
        case "code":
          navigate(`/code-exam/${examId}`);
          break;
        case "definition_terminology":
          navigate(`/definition-exam/${examId}`);
          break;
        case "multiple_test_exam":
          navigate(`/multiple-exam/${examId}`);
          break;
        default:
          setError("Unknown exam format");
      }

      toast.success("Joined exam successfully!");
    } catch (error) {
      console.error("Error joining exam:", error);
      setError("An error occurred while joining the exam");
      toast.error("Failed to join exam");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container max-w-md py-12">
      <Button
        variant="outline"
        size="sm"
        onClick={() => navigate("/dashboard")}
        className="mb-8"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Assessments
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Join an Exam</CardTitle>
          <p className="text-sm text-muted-foreground mt-2">
            Enter the unique code provided by your instructor to join an exam
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleJoinExam} className="space-y-6">
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex gap-3">
                <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="joinCode">Exam Code</Label>
              <Input
                id="joinCode"
                type="text"
                placeholder="Enter exam code (e.g., ABC123)"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                disabled={isLoading}
                className="text-lg tracking-widest text-center"
                maxLength={10}
              />
              <p className="text-xs text-muted-foreground">
                Codes are case-insensitive and typically 6-8 characters
              </p>
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={isLoading || !joinCode.trim()}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Joining...
                </>
              ) : (
                "Join Exam"
              )}
            </Button>
          </form>

          <div className="mt-8 pt-6 border-t">
            <p className="text-sm text-center text-muted-foreground">
              Don't have a code? Ask your instructor for one or visit{" "}
              <button
                onClick={() => navigate("/dashboard")}
                className="text-primary hover:underline"
              >
                the assessment center
              </button>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
