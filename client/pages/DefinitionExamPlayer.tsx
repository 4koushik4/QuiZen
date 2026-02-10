import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import { Timer, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { Quiz, DefinitionQuestion } from "@shared/api";
import { supabase } from "@/lib/supabase";
import { calculateSimilarity, meetsThreshold } from "@/lib/text-similarity";
import { ResemblanceBar } from "@/components/definition/ResemblanceBar";

interface SimilarityScores {
  [questionId: string]: number;
}

export default function DefinitionExamPlayer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [exam, setExam] = useState<Quiz | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [similarityScores, setSimilarityScores] = useState<SimilarityScores>({});
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [isFinished, setIsFinished] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [startTime] = useState(Date.now());

  useEffect(() => {
    const fetchExam = async () => {
      try {
        const { data, error } = await supabase
          .from("quizzes")
          .select("*")
          .eq("id", id)
          .eq("exam_format", "definition_terminology")
          .single();

        if (error || !data) {
          toast.error("Exam not found");
          navigate("/exams");
          return;
        }

        const mappedExam: Quiz = {
          ...data,
          creatorId: data.creator_id,
          isPublished: data.is_published,
          isActive: data.is_active ?? true,
          isGlobal: data.is_global ?? false,
          createdAt: data.created_at,
          joinCode: data.join_code || data.code,
          definitionQuestions: data.definition_questions || [],
        };

        if (!mappedExam.isActive) {
          toast.error("This exam has been stopped");
          navigate("/exams");
          return;
        }

        setExam(mappedExam);

        // Set timer if specified (typically 1 hour for 10 questions)
        if (data.time_limit) {
          setTimeLeft(data.time_limit);
        }
      } catch (error) {
        console.error("Error fetching exam:", error);
        toast.error("Failed to load exam");
        navigate("/exams");
      }
    };

    fetchExam();
  }, [id, navigate]);

  // Timer effect
  useEffect(() => {
    if (timeLeft !== null && timeLeft > 0 && !isFinished) {
      const timer = setTimeout(() => {
        setTimeLeft(timeLeft - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && !isFinished) {
      handleFinish();
    }
  }, [timeLeft, isFinished]);

  const handleFinish = useCallback(async () => {
    if (!exam || !user) return;

    setIsSubmitting(true);
    try {
      // Calculate score based on keyword matching
      let score = 0;
      exam.definitionQuestions?.forEach((q) => {
        const studentAnswer = responses[q.id] || "";
        const keywords = q.keywords || [];
        const modelAnswer = q.modelAnswer || "";

        if (studentAnswer.trim()) {
          // Simple keyword matching: count how many keywords are present
          const matchedKeywords = keywords.filter((kw) =>
            studentAnswer.toLowerCase().includes(kw.toLowerCase()),
          ).length;

          const matchPercentage =
            keywords.length > 0 ? (matchedKeywords / keywords.length) * 100 : 0;

          // Award points based on keyword match percentage
          if (matchPercentage >= 50) {
            score += (q.points || 1) * 0.5; // 50% of points for partial match
          }
          if (matchPercentage === 100) {
            score += (q.points || 1) * 0.5; // Full 100% of points for complete match
          }
        }
      });

      const totalPoints =
        exam.definitionQuestions?.reduce(
          (acc, q) => acc + (q.points || 1),
          0,
        ) || 0;

      const attemptData = {
        quiz_id: exam.id,
        user_id: user.id,
        user_name: user.name,
        score: Math.round(score),
        total_points: totalPoints,
        time_taken: Math.floor((Date.now() - startTime) / 1000),
        responses,
        exam_format: "definition_terminology",
      };

      const { data, error } = await supabase
        .from("attempts")
        .insert([attemptData])
        .select("id")
        .single();

      if (error) throw error;

      setIsFinished(true);
      navigate(`/results/${data.id}`);
      toast.success("Exam submitted successfully");
    } catch (error) {
      console.error("Error submitting exam:", error);
      toast.error("Failed to submit exam");
    } finally {
      setIsSubmitting(false);
    }
  }, [exam, user, responses, startTime, navigate]);

  if (!exam) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const currentQuestion = exam.definitionQuestions?.[currentQuestionIndex];
  if (!currentQuestion) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <p>No questions available</p>
      </div>
    );
  }

  const progress =
    ((currentQuestionIndex + 1) / (exam.definitionQuestions?.length || 1)) *
    100;

  const formatTime = (seconds: number) => {
    if (seconds <= 0) return "Time's up!";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours}:${minutes.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  return (
    <div className="container max-w-4xl py-12">
      <div className="mb-8 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">{exam.title}</h1>
          {timeLeft !== null && (
            <div className="flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1 text-primary font-mono font-bold">
              <Timer className="h-4 w-4" />
              {formatTime(timeLeft)}
            </div>
          )}
        </div>
        <Progress value={progress} className="h-2" />
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>
            Question {currentQuestionIndex + 1} of{" "}
            {exam.definitionQuestions?.length}
          </span>
          <span>{Math.round(progress)}% Complete</span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentQuestionIndex}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
        >
          <Card className="border-2 mb-8">
            <CardHeader>
              <CardTitle className="text-2xl">{currentQuestion.text}</CardTitle>
              {currentQuestion.difficulty && (
                <p className="text-sm text-muted-foreground mt-2">
                  Difficulty: {currentQuestion.difficulty}
                </p>
              )}
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Hint about keyword matching */}
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-900">
                <p className="font-semibold mb-1">💡 Hint:</p>
                <p>
                  Your answer will be evaluated based on key concepts and
                  terminology.
                </p>
                {currentQuestion.keywords &&
                  currentQuestion.keywords.length > 0 && (
                    <div className="mt-2">
                      <p className="text-xs opacity-75">
                        Expected keywords: {currentQuestion.keywords.join(", ")}
                      </p>
                    </div>
                  )}
              </div>

              {/* Answer textarea */}
              <div className="space-y-2">
                <Label htmlFor={`answer-${currentQuestion.id}`}>
                  Your Answer (Points: {currentQuestion.points})
                </Label>
                <Textarea
                  id={`answer-${currentQuestion.id}`}
                  placeholder="Type your answer here..."
                  value={responses[currentQuestion.id] || ""}
                  onChange={(e) =>
                    setResponses({
                      ...responses,
                      [currentQuestion.id]: e.target.value,
                    })
                  }
                  className="min-h-32 text-base"
                  disabled={isFinished || isSubmitting}
                />
                <p className="text-xs text-muted-foreground">
                  {(responses[currentQuestion.id] || "").length} characters
                </p>
              </div>

              {/* Model answer for reference (shown after submission) */}
              {currentQuestion.modelAnswer && (
                <div className="p-4 bg-muted rounded-lg">
                  <p className="text-sm font-semibold mb-2">Model Answer:</p>
                  <p className="text-sm text-muted-foreground">
                    {currentQuestion.modelAnswer}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </AnimatePresence>

      <div className="flex justify-end gap-4">
        <Button
          variant="outline"
          onClick={() => {
            if (currentQuestionIndex > 0) {
              setCurrentQuestionIndex(currentQuestionIndex - 1);
            }
          }}
          disabled={currentQuestionIndex === 0 || isSubmitting}
        >
          ← Previous
        </Button>
        <Button
          onClick={() => {
            if (
              currentQuestionIndex <
              (exam.definitionQuestions?.length || 0) - 1
            ) {
              setCurrentQuestionIndex(currentQuestionIndex + 1);
            } else {
              handleFinish();
            }
          }}
          disabled={isSubmitting}
          className="h-12 px-8 text-lg"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Submitting...
            </>
          ) : currentQuestionIndex ===
            (exam.definitionQuestions?.length || 0) - 1 ? (
            <>
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Submit Exam
            </>
          ) : (
            <>
              Next Question
              <ArrowRight className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
