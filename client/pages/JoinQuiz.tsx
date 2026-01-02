import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Brain, ArrowRight, Hash } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";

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
      // Store name in session for quiz attempt (no full user creation needed)
      if (!user) {
        sessionStorage.setItem("quiz_attempt_name", name);
      }

      // Check Supabase first - use maybeSingle() to handle 0 results gracefully
      const { data: quiz, error: quizError } = await supabase
        .from('quizzes')
        .select('id')
        .eq('code', code.toUpperCase())
        .eq('is_published', true)
        .maybeSingle();

      // Handle Supabase errors
      if (quizError) {
        console.error("Supabase query error:", quizError);
        throw quizError;
      }

      if (quiz) {
        navigate(`/quiz/${quiz.id}`);
        return;
      }

      // Fallback to local storage for guest-created quizzes
      const existingQuizzes = JSON.parse(localStorage.getItem("quizzes") || "[]");
      const localQuiz = existingQuizzes.find((q: any) => q.code === code.toUpperCase());

      if (localQuiz) {
        navigate(`/quiz/${localQuiz.id}`);
      } else {
        toast.error("Quiz not found. Please check the code and make sure the quiz is published.");
      }
    } catch (error: any) {
      console.error("Error joining quiz:", error);
      toast.error(error?.message || "Error joining quiz. Please try again.");
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <div className="container flex min-h-[calc(100vh-4rem)] items-center justify-center py-12">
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
                disabled={!!user}
              />
              {user && (
                <p className="text-xs text-muted-foreground">
                  Signed in as {user.name}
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
            <Button type="submit" className="w-full h-12 text-lg" disabled={isJoining}>
              {isJoining ? "Joining..." : "Join Quiz"} <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
