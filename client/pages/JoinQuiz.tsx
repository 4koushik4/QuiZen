import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Brain, ArrowRight, Hash } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { BackButton } from "@/components/BackButton";

import { supabase } from "@/lib/supabase";

export default function JoinQuiz() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [code, setCode] = useState("");
  const [name, setName] = useState(user?.name || "");
  const [isJoining, setIsJoining] = useState(false);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!code) {
      toast.error("Please enter a quiz code");
      return;
    }

    if (!name.trim()) {
      toast.error("Please enter your name to join");
      return;
    }

    setIsJoining(true);
    try {
      // Store guest name for quiz attempt (used by QuizPlayer)
      sessionStorage.setItem("guest_name", name);

      const { data: quiz, error: quizError } = await supabase
        .from("quizzes")
        .select("id,title,code,questions, is_published, is_active")
        .eq("code", code.toUpperCase())
        .maybeSingle();

      if (quizError) {
        throw quizError;
      }

      if (quiz) {
        if (!quiz) {
          toast.error("Quiz not found or not accessible");
          return;
        }

        if (!quiz.is_published || !quiz.is_active) {
          toast.error("Quiz is not accepting responses right now");
          return;
        }

        navigate(`/quiz/${quiz.id}`);
        return;
      }

      const existingQuizzes = JSON.parse(
        localStorage.getItem("quizzes") || "[]",
      );
      const localQuiz = existingQuizzes.find(
        (q: any) => q.code === code.toUpperCase(),
      );

      if (localQuiz) {
        navigate(`/quiz/${localQuiz.id}`);
      } else {
        toast.error("Quiz not found. Please check the quiz code.");
      }
    } catch (error: any) {
      toast.error(error?.message || "Error joining quiz. Please try again.");
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <div className="container py-12">
      <div className="mb-8">
        <BackButton fallbackPath="/" />
      </div>
      <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center">
        <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-primary/10 p-3 rounded-full">
              <Hash className="h-8 w-8 text-primary" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold">Join a Quiz</CardTitle>
          <CardDescription>
            Enter the code provided by your teacher or official.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleJoin} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Your Name</Label>
              <Input
                id="name"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              {user && (
                <p className="text-xs text-muted-foreground">
                  You can use a different name for this quiz
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="code">Quiz Code</Label>
              <Input
                id="code"
                placeholder="e.g., AB12CD"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="text-center text-2xl font-bold tracking-widest uppercase"
                maxLength={6}
                required
              />
            </div>
            <Button
              type="submit"
              className="w-full h-12 text-lg"
              disabled={isJoining}
            >
              {isJoining ? "Joining..." : "Join Quiz"}{" "}
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </form>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
