import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/BackButton";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Quiz, Question, Attempt, PowerUpType } from "@shared/api";
import {
  Timer,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { usePowerUps } from "@/hooks/use-power-ups";
import { PowerUpBar } from "@/components/quiz/PowerUpBar";
import { ImageGallery } from "@/components/quiz/ImageGallery";
import { CodeEditor } from "@/components/quiz/CodeEditor";

import { supabase } from "@/lib/supabase";

export default function QuizPlayer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isGuest = !user;
  const [guestName, setGuestName] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, any>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [startTime] = useState(Date.now());
  const [removedOptions, setRemovedOptions] = useState<
    Record<string, string[]>
  >({});
  const [showPowerUpDialog, setShowPowerUpDialog] = useState(false);
  const [selectedPowerUp, setSelectedPowerUp] = useState<PowerUpType | null>(
    null,
  );
  const [timerFrozen, setTimerFrozen] = useState(false);
  const [questionsUsedSecondChance, setQuestionsUsedSecondChance] = useState<
    Set<string>
  >(new Set());
  //const [quizActive, setQuizActive] = useState(true);
  //const [isChecking, setIsChecking] = useState(false);

  const powerUpHook = usePowerUps(quiz?.powerUps || []);
  const quizActive = quiz?.isActive ?? false;

  useEffect(() => {
    const fetchQuiz = async () => {
      // Try Supabase first
      const { data, error } = await supabase
        .from("quizzes")
        .select(
          "id, title, description, questions, is_published, is_active, power_ups",
        )
        .eq("id", id)
        .single();

      if (data) {
        // Map Supabase snake_case to camelCase if needed, but our types match mostly
        const mappedQuiz: Quiz = {
          ...data,
          creatorId: data.creator_id,
          isPublished: data.is_published,
          isActive: data.is_active ?? true,
          isGlobal: data.is_global ?? false,
          createdAt: data.created_at,
          powerUps: data.power_ups || [],
        };

        // 🛑 CRITICAL: Block immediately if quiz has been stopped
        if (!mappedQuiz.isActive) {
          toast.error("This quiz has been stopped by the teacher.");
          navigate("/");
          return;
        }

        setQuiz(mappedQuiz);

        // 🚫 INFO: Notify if quiz is not published (visibility control)
        if (!mappedQuiz.isPublished) {
          toast.info(
            "This quiz has been stopped. Responses are no longer accepted.",
          );
        }

        // 🔐 ACCESS CONTROL (DO NOT USE is_published FOR FETCH)
        const isCreator = user && mappedQuiz.creatorId === user.id;

        // 🔹 Check if user is participant
        let isParticipant = false;
        if (user) {
          const { data: participant } = await supabase
            .from("quiz_participants")
            .select("id")
            .eq("quiz_id", mappedQuiz.id)
            .eq("user_id", user.id)
            .maybeSingle();

          isParticipant = !!participant;
        }

        // ❌ Block ONLY if quiz is not global AND user has no relation AND quiz is not published
        if (
          !mappedQuiz.isGlobal &&
          !isCreator &&
          !isParticipant &&
          !mappedQuiz.isPublished
        ) {
          toast.error("Quiz is not accepting responses");
          navigate("/");
          return;
        }

        // ✅ Timer setup
        if (mappedQuiz.questions[0]?.timer) {
          setTimeLeft(mappedQuiz.questions[0].timer);
        }
        return;
      }

      // Fallback to local storage
      const existingQuizzes = JSON.parse(
        localStorage.getItem("quizzes") || "[]",
      );
      const foundQuiz = existingQuizzes.find((q: any) => q.id === id);
      if (foundQuiz) {
        setQuiz(foundQuiz);
        if (foundQuiz.questions[0]?.timer) {
          setTimeLeft(foundQuiz.questions[0].timer);
        }
      } else {
        toast.error("Quiz not found");
        navigate("/");
      }
    };

    fetchQuiz();
  }, [id, navigate]);

  // Load guest name from sessionStorage after mount to prevent hydration mismatch
  useEffect(() => {
    setGuestName(sessionStorage.getItem("guest_name"));
  }, []);

  const currentQuestion = quiz?.questions[currentQuestionIndex];

  const handleFinish = useCallback(async () => {
    if (!quiz) return;

    // 🔴 CRITICAL: Check quiz status FIRST before anything else
    console.log("🔍 Checking quiz status before submission...");

    const { data, error } = await supabase
      .from("quizzes")
      .select("is_published")
      .eq("id", quiz.id)
      .single();

    if (error || !data) {
      toast.error("Unable to verify quiz status.");
      return;
    }

    if (!data.is_published) {
      toast.error("This quiz has been stopped. Submissions are closed.");
      return;
    }

    setIsSubmitting(true);
    try {
      let score = 0;
      quiz.questions.forEach((q, qIndex) => {
        const response = responses[q.id];
        let questionScore = 0;
        let isCorrect = false;

        // Handle coding questions separately
        if (q.type === "coding" && q.codingConfig) {
          const codeResponse = response as any;
          // If response contains test results, calculate score based on passed tests
          if (
            codeResponse &&
            codeResponse.testResults &&
            Array.isArray(codeResponse.testResults)
          ) {
            const passedTests = codeResponse.testResults.filter(
              (tr: any) => tr.passed,
            ).length;
            const totalTests = codeResponse.testResults.length;
            const passPercentage = (passedTests / totalTests) * 100;
            // Award points based on percentage of tests passed
            questionScore = (passPercentage / 100) * q.points;
            isCorrect = passedTests === totalTests;
          } else {
            // No submission or no test results yet
            questionScore = 0;
          }
        } else {
          // Handle non-coding questions
          const correctAnswer = q.correctAnswer;

          if (Array.isArray(correctAnswer)) {
            // Multiple correct answers
            const responseArray = Array.isArray(response)
              ? response
              : [response];
            const correctSet = new Set(correctAnswer);
            const responseSet = new Set(
              responseArray.filter(
                (r) => r !== undefined && r !== null && r !== "",
              ),
            );

            // Check if all correct answers are selected and no incorrect ones
            const allCorrect = correctAnswer.every((ans) =>
              responseSet.has(ans),
            );
            const noIncorrect = responseArray.every(
              (r) => !r || correctSet.has(r),
            );

            if (
              allCorrect &&
              noIncorrect &&
              responseSet.size === correctSet.size
            ) {
              isCorrect = true;
              questionScore = q.points;
            } else if (response !== undefined) {
              // Wrong answer - check for Accuracy Shield
              if (
                powerUpHook.state.used.accuracy_shield > 0 &&
                responses[`shield_${q.id}`]
              ) {
                // Shield protects this question
                questionScore = 0; // No negative marking
              } else {
                questionScore = -q.negativeMarking;
              }
            }
          } else {
            // Single correct answer
            if (response === correctAnswer) {
              isCorrect = true;
              questionScore = q.points;
            } else if (response !== undefined) {
              // Wrong answer - check for Accuracy Shield
              if (
                powerUpHook.state.used.accuracy_shield > 0 &&
                responses[`shield_${q.id}`]
              ) {
                // Shield protects this question
                questionScore = 0; // No negative marking
              } else {
                questionScore = -q.negativeMarking;
              }
            }
          }

          // Apply 2x multiplier if used for this question
          if (isCorrect && responses[`2x_${q.id}`]) {
            questionScore *= 2;
          }

          // Apply streak bonus if applicable
          if (isCorrect) {
            questionScore *= powerUpHook.getStreakBonus();
          }
        }

        score += questionScore;
      });

      // Get user name: prioritize guest name (from join quiz) over authenticated user name
      const guestNameFromStorage = sessionStorage.getItem("guest_name");
      const userName = guestNameFromStorage || user?.name || "Anonymous";

      // Separate code submissions from regular responses
      const codeSubmissions: Record<string, any> = {};
      const cleanedResponses: Record<string, any> = {};

      Object.entries(responses).forEach(([key, value]) => {
        if (key.includes("2x_") || key.includes("shield_")) {
          // Skip power-up tracking keys
          return;
        }

        const question = quiz.questions.find((q) => q.id === key);
        if (question?.type === "coding") {
          // Store code submission separately
          codeSubmissions[key] = value;
        } else {
          // Store regular response
          cleanedResponses[key] = value;
        }
      });

      const attemptData = {
        quiz_id: quiz.id,
        user_id: user && !user.isGuest ? user.id : null,
        user_name: userName,
        score,
        total_points: quiz.questions.reduce((acc, q) => acc + q.points, 0),
        time_taken: Math.floor((Date.now() - startTime) / 1000),
        responses: cleanedResponses,
        code_submissions:
          Object.keys(codeSubmissions).length > 0 ? codeSubmissions : null,
      };

      let attemptId;

      // For authenticated users, ensure user_id is set
      const finalAttemptData = {
        ...attemptData,
        user_id: user && !user.isGuest ? user.id : null,
      };

      console.log("📤 Submitting attempt to database...", {
        isGuest,
        userId: finalAttemptData.user_id,
      });
      const { data, error } = await supabase
        .from("attempts")
        .insert([finalAttemptData])
        .select("id")
        .single();

      if (error) {
        console.error("❌ Database error:", error.code, error.message);
        // Check if it's an RLS policy violation (quiz not published)
        if (
          error.code === "PGRST100" ||
          error.code === "42501" ||
          error.message?.includes("policy") ||
          error.message?.includes("violates")
        ) {
          throw new Error(
            "This quiz is no longer accepting responses. The teacher has stopped it.",
          );
        }
        throw error;
      }

      console.log("✅ Attempt submitted successfully");
      attemptId = data.id;

      setIsFinished(true);
      navigate(`/results/${attemptId}`);
    } catch (error: any) {
      toast.error("Failed to submit quiz: " + error.message);
    } finally {
      setIsSubmitting(false);
    }
  }, [quiz, user, responses, startTime, navigate, quizActive]);

  useEffect(() => {
    if (timerFrozen || (timeLeft > 0 && !isFinished)) {
      const timer = setTimeout(() => {
        if (!timerFrozen && timeLeft > 0) {
          setTimeLeft(timeLeft - 1);
        }
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && currentQuestion?.timer && !isFinished) {
      if (currentQuestionIndex < (quiz?.questions.length || 0) - 1) {
        setCurrentQuestionIndex(currentQuestionIndex + 1);
        const nextQuestion = quiz?.questions[currentQuestionIndex + 1];
        if (nextQuestion?.timer) {
          setTimeLeft(nextQuestion.timer);
        }
      } else {
        handleFinish();
      }
    }
  }, [
    timeLeft,
    timerFrozen,
    isFinished,
    currentQuestionIndex,
    quiz,
    handleFinish,
    currentQuestion?.timer,
  ]);

  const handleNext = async () => {
    // Re-verify quiz status before allowing progression
    if (id) {
      const { data } = await supabase
        .from("quizzes")
        .select("is_active")
        .eq("id", id)
        .single();

      if (data && !data.is_active) {
        toast.error("This quiz has been stopped. You cannot continue.");
        return;
      }
    }

    if (!quizActive) {
      toast.error("This quiz has been stopped.");
      return;
    }

    // Check if current answer is correct to update streak
    if (currentQuestion) {
      const response = responses[currentQuestion.id];
      const correctAnswer = currentQuestion.correctAnswer;
      let isCorrect = false;

      if (Array.isArray(correctAnswer)) {
        const responseArray = Array.isArray(response) ? response : [response];
        const correctSet = new Set(correctAnswer);
        const responseSet = new Set(
          responseArray.filter(
            (r) => r !== undefined && r !== null && r !== "",
          ),
        );
        const allCorrect = correctAnswer.every((ans) => responseSet.has(ans));
        const noIncorrect = responseArray.every((r) => !r || correctSet.has(r));
        isCorrect =
          allCorrect && noIncorrect && responseSet.size === correctSet.size;
      } else {
        isCorrect = response === correctAnswer;
      }

      if (isCorrect) {
        powerUpHook.incrementStreak();
      } else {
        powerUpHook.resetStreak();
      }
    }

    if (currentQuestionIndex < (quiz?.questions.length || 0) - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      const nextQuestion = quiz?.questions[currentQuestionIndex + 1];
      if (nextQuestion?.timer) {
        setTimeLeft(nextQuestion.timer);
      }
    } else {
      await handleFinish();
    }
  };

  const handleSelect = (answer: any) => {
    // 🛑 Don't allow answer selection if quiz is stopped
    if (!quizActive) {
      toast.error(
        "This quiz has been stopped. No more answers can be recorded.",
      );
      return;
    }

    if (!currentQuestion) return;
    const currentResponse = responses[currentQuestion.id];
    const isMultiple = Array.isArray(currentQuestion.correctAnswer);

    if (isMultiple) {
      // Multiple selection mode
      const currentArray = Array.isArray(currentResponse)
        ? currentResponse
        : currentResponse
          ? [currentResponse]
          : [];
      const newArray = currentArray.includes(answer)
        ? currentArray.filter((a) => a !== answer)
        : [...currentArray, answer];
      setResponses({ ...responses, [currentQuestion.id]: newArray });
    } else {
      // Single selection mode
      setResponses({ ...responses, [currentQuestion.id]: answer });
    }
  };

  const handlePowerUpClick = (powerUpType: PowerUpType) => {
    if (!powerUpHook.canUse(powerUpType) || !currentQuestion) {
      toast.error("This power-up is not available");
      return;
    }

    switch (powerUpType) {
      case "2x":
        setResponses({ ...responses, [`2x_${currentQuestion.id}`]: true });
        powerUpHook.usePowerUp("2x");
        toast.success(
          "2x Multiplier activated! Your next correct answer will double your points!",
        );
        break;

      case "50:50":
        if (currentQuestion.type !== "mcq") {
          toast.error("50:50 only works for multiple choice questions");
          return;
        }
        // Remove 2 wrong options randomly
        const options = currentQuestion.options || [];
        const correctAnswers = Array.isArray(currentQuestion.correctAnswer)
          ? currentQuestion.correctAnswer
          : [currentQuestion.correctAnswer];

        // Handle both string and Option object formats
        const wrongOptions = options.filter((opt) => {
          const optId = typeof opt === "string" ? opt : opt?.id;
          return !correctAnswers.includes(optId);
        });

        const toRemove = wrongOptions
          .slice(0, Math.min(2, wrongOptions.length))
          .map((opt) => (typeof opt === "string" ? opt : opt?.id));

        setRemovedOptions({
          ...removedOptions,
          [currentQuestion.id]: toRemove,
        });
        powerUpHook.usePowerUp("50:50");
        toast.success("50:50 used! 2 wrong options removed!");
        break;

      case "time_freeze":
        setTimerFrozen(true);
        powerUpHook.usePowerUp("time_freeze");
        toast.success("Time Frozen for 5 seconds!");
        setTimeout(() => setTimerFrozen(false), 5000);
        break;

      case "second_chance":
        if (!questionsUsedSecondChance.has(currentQuestion.id)) {
          setQuestionsUsedSecondChance(
            new Set([...questionsUsedSecondChance, currentQuestion.id]),
          );
          setResponses({ ...responses, [currentQuestion.id]: undefined });
          powerUpHook.usePowerUp("second_chance");
          toast.success("Second Chance activated! Answer this question again!");
        } else {
          toast.error("You already used Second Chance on this question!");
        }
        break;

      case "accuracy_shield":
        setResponses({ ...responses, [`shield_${currentQuestion.id}`]: true });
        powerUpHook.usePowerUp("accuracy_shield");
        toast.success(
          "Accuracy Shield activated! No negative marking for this question!",
        );
        break;

      case "streak_multiplier":
        toast.info("Get 5 consecutive correct answers for a 50% score bonus!");
        break;
    }
  };

  if (!quiz || !currentQuestion) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const progress = ((currentQuestionIndex + 1) / quiz.questions.length) * 100;

  return (
    <div className="container max-w-3xl py-12">
      <div className="mb-8 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BackButton fallbackPath="/join" />
            <h1 className="text-xl font-bold">{quiz.title}</h1>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1 text-primary font-mono font-bold">
            <Timer className="h-4 w-4" />
            {timeLeft > 0
              ? `${Math.floor(timeLeft / 60)}:${(timeLeft % 60).toString().padStart(2, "0")}`
              : "Time's up!"}
          </div>
        </div>
        <Progress value={progress} className="h-2" />
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>
            Question {currentQuestionIndex + 1} of {quiz.questions.length}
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
          <Card className="border-2">
            <CardHeader>
              <CardTitle className="text-2xl leading-tight">
                {currentQuestion.text}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Reference Images */}
              {currentQuestion.referenceImages && (
                <ImageGallery images={currentQuestion.referenceImages} />
              )}

              {/* Power-ups Bar */}
              {(quiz?.powerUps || []).some((p) => p.enabled) && (
                <PowerUpBar
                  availablePowerUps={quiz?.powerUps || []}
                  usedCount={powerUpHook.state.used}
                  onPowerUpClick={handlePowerUpClick}
                  canUse={powerUpHook.canUse}
                  streakCount={powerUpHook.state.streakCount}
                  streakLevel={powerUpHook.getStreakLevel()}
                />
              )}

              {currentQuestion.type === "mcq" && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {currentQuestion.options?.map((option, i) => {
                    // Handle both Option objects and string options for backward compatibility
                    const optionId =
                      typeof option === "string" ? option : option?.id;
                    const optionText =
                      typeof option === "string" ? option : option?.text;

                    const isRemoved = (
                      removedOptions[currentQuestion.id] || []
                    ).includes(optionId);
                    if (isRemoved) return null; // Hide removed options

                    const isMultiple = Array.isArray(
                      currentQuestion.correctAnswer,
                    );
                    const currentResponse = responses[currentQuestion.id];
                    const isSelected = isMultiple
                      ? Array.isArray(currentResponse) &&
                        currentResponse.includes(optionId)
                      : currentResponse === optionId;

                    return (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: i * 0.05 }}
                      >
                        <Button
                          variant={isSelected ? "default" : "outline"}
                          className="h-32 w-full flex flex-col items-center justify-center gap-2 p-4 text-center transition-all"
                          onClick={() => handleSelect(optionId)}
                        >
                          <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-current text-xs font-bold shrink-0">
                            {String.fromCharCode(65 + i)}
                          </span>
                          <span className="text-sm font-medium leading-snug break-words line-clamp-3">
                            {optionText}
                          </span>
                          {isMultiple && isSelected && (
                            <CheckCircle2 className="h-4 w-4" />
                          )}
                        </Button>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {currentQuestion.type === "true_false" && (
                <div className="grid grid-cols-2 gap-4">
                  <Button
                    variant={
                      responses[currentQuestion.id] === "True"
                        ? "default"
                        : "outline"
                    }
                    className="h-24 text-xl font-bold"
                    onClick={() => handleSelect("True")}
                  >
                    True
                  </Button>
                  <Button
                    variant={
                      responses[currentQuestion.id] === "False"
                        ? "default"
                        : "outline"
                    }
                    className="h-24 text-xl font-bold"
                    onClick={() => handleSelect("False")}
                  >
                    False
                  </Button>
                </div>
              )}

              {currentQuestion.type === "fill_in_blanks" && (
                <div className="space-y-4">
                  <Input
                    placeholder="Type your answer here..."
                    className="h-14 text-xl text-black"
                    value={responses[currentQuestion.id] || ""}
                    onChange={(e) => handleSelect(e.target.value)}
                  />
                </div>
              )}

              {currentQuestion.type === "coding" &&
                currentQuestion.codingConfig && (
                  <CodeEditor
                    question={currentQuestion}
                    onCodeSubmit={(code) => {
                      setResponses({
                        ...responses,
                        [currentQuestion.id]: code,
                      });
                    }}
                  />
                )}
            </CardContent>
          </Card>
        </motion.div>
      </AnimatePresence>

      {!quizActive && (
        <div className="mt-6 rounded-lg border border-red-300 bg-red-50 p-4 flex items-center gap-3">
          <AlertCircle className="h-6 w-6 text-red-600 flex-shrink-0" />
          <div>
            <p className="font-semibold text-red-900">Quiz Stopped</p>
            <p className="text-sm text-red-800">
              The teacher has stopped this quiz. You can no longer submit
              answers.
            </p>
          </div>
        </div>
      )}

      <div className="mt-8 flex justify-end">
        <Button
          size="lg"
          onClick={handleNext}
          className="h-12 px-8 text-lg"
          disabled={isSubmitting || !quizActive}
        >
          {isSubmitting
            ? "Submitting..."
            : !quizActive
              ? "Quiz Stopped"
              : currentQuestionIndex === quiz.questions.length - 1
                ? "Finish Quiz"
                : "Next Question"}
          {!isSubmitting && quizActive && (
            <ArrowRight className="ml-2 h-5 w-5" />
          )}
        </Button>
      </div>
    </div>
  );
}
