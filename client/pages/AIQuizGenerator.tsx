import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/BackButton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Question, Quiz, PowerUpConfig } from "@shared/api";
import {
  Brain,
  Sparkles,
  Loader2,
  Save,
  Trash2,
  Plus,
  Clock,
} from "lucide-react";
import { generateQuizWithAI } from "@/lib/ai-service";
import { QuestionEditor } from "@/components/quiz/QuestionEditor";
import { PowerUpSelector } from "@/components/quiz/PowerUpSelector";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { motion, AnimatePresence } from "framer-motion";
import { Switch } from "@/components/ui/switch";

import { supabase } from "@/lib/supabase";

export default function AIQuizGenerator() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [numQuestions, setNumQuestions] = useState("5");
  const [quizType, setQuizType] = useState("academic");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [title, setTitle] = useState("");
  const [enableTimer, setEnableTimer] = useState(false);
  const [isGlobal, setIsGlobal] = useState(false);
  const [powerUps, setPowerUps] = useState<PowerUpConfig[]>([]);

  const handleGenerate = async () => {
    if (!topic) {
      toast.error("Please enter a topic or job role");
      return;
    }

    setIsGenerating(true);
    try {
      const generatedQuestions = await generateQuizWithAI(
        topic,
        difficulty,
        parseInt(numQuestions),
        quizType,
      );
      setQuestions(generatedQuestions);
      setTitle(`${topic} Quiz`);
      toast.success("Quiz generated successfully!");
    } catch (error) {
      console.error("Quiz generation error:", error);
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Failed to generate quiz. Please try again.";
      toast.error(errorMessage);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = async (isPublished: boolean) => {
    if (!title) {
      toast.error("Please enter a quiz title");
      return;
    }

    if (!user || user.isGuest) {
      toast.error("Please sign in to save quizzes");
      navigate("/login?redirect=/create/ai");
      return;
    }

    setIsSaving(true);
    try {
      const quizData = {
        title,
        description: `AI Generated quiz about ${topic}`,
        type: quizType === "interview" ? "interview" : "practice",
        mode: "assignment",
        creator_id: user.id,
        questions,
        is_published: isPublished,
        is_global: isGlobal,
        code: Math.random().toString(36).substr(2, 6).toUpperCase(),
        created_at: new Date().toISOString(),
        power_ups: powerUps,
      };

      const { error } = await supabase.from("quizzes").insert([quizData]);
      if (error) throw error;

      toast.success(
        isPublished ? "Quiz published successfully!" : "Quiz saved as draft!",
      );
      navigate("/dashboard");
    } catch (error: any) {
      toast.error("Failed to save quiz: " + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="container py-12">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <BackButton fallbackPath="/create" />
            <div className="bg-primary/10 p-2 rounded-xl">
              <Brain className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">
                AI Quiz Generator
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground">
                Powered by Groq API
              </p>
            </div>
          </div>
          {questions.length > 0 && (
            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                variant="outline"
                onClick={() => handleSave(false)}
                disabled={isSaving}
                className="w-full sm:w-auto"
              >
                Save Draft
              </Button>
              <Button
                onClick={() => handleSave(true)}
                disabled={isSaving}
                className="w-full sm:w-auto"
              >
                {isSaving ? "Saving..." : "Publish Quiz"}
              </Button>
            </div>
          )}
        </div>

        <div className="grid gap-8">
          {/* Generator Inputs */}
          <Card className="border-2 border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                Generation Settings
              </CardTitle>
              <CardDescription>
                Tell the AI what kind of quiz you want to create.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="topic">Topic / Job Role</Label>
                <Input
                  id="topic"
                  placeholder="e.g., React Hooks, Senior Frontend Engineer, World History"
                  className="text-white"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Difficulty</Label>
                  <Select value={difficulty} onValueChange={setDifficulty}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="easy">Easy</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="hard">Hard</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Number of Questions</Label>
                  <Select value={numQuestions} onValueChange={setNumQuestions}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5 Questions</SelectItem>
                      <SelectItem value="10">10 Questions</SelectItem>
                      <SelectItem value="15">15 Questions</SelectItem>
                      <SelectItem value="20">20 Questions</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Quiz Type</Label>
                  <Select value={quizType} onValueChange={setQuizType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="academic">Academic</SelectItem>
                      <SelectItem value="interview">Interview</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4 bg-muted/50">
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium">Enable Timer for Questions</p>
                    <p className="text-sm text-muted-foreground">
                      Set time limits (minimum 30 seconds) for each question.
                      Questions auto-advance when time expires.
                    </p>
                  </div>
                </div>
                <Switch
                  checked={enableTimer}
                  onCheckedChange={setEnableTimer}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4 bg-muted/50">
                <div className="flex items-center gap-3">
                  <div>
                    <p className="font-medium">Make this Quiz Global</p>
                    <p className="text-sm text-muted-foreground">
                      Visible to everyone automatically. No quiz code needed.
                    </p>
                  </div>
                </div>
                <Switch checked={isGlobal} onCheckedChange={setIsGlobal} />
              </div>

              <PowerUpSelector
                selectedPowerUps={powerUps}
                onChange={setPowerUps}
              />

              <Button
                className="w-full h-12 text-lg"
                onClick={handleGenerate}
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Generating Quiz...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-5 w-5" />
                    Generate Quiz
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Generated Questions Preview */}
          <AnimatePresence>
            {questions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="space-y-6"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="text-xl font-semibold">
                    Preview & Edit Questions
                  </h2>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="quiz-title" className="sr-only">
                      Quiz Title
                    </Label>
                    <Input
                      id="quiz-title"
                      placeholder="Quiz Title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full sm:w-[200px] text-black"
                    />
                  </div>
                </div>

                <AnimatePresence mode="popLayout">
                  {questions.map((q, index) => (
                    <motion.div
                      key={q.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ duration: 0.2, delay: index * 0.05 }}
                    >
                      <QuestionEditor
                        index={index}
                        question={q}
                        onUpdate={(updated) => {
                          const newQuestions = [...questions];
                          newQuestions[index] = updated;
                          setQuestions(newQuestions);
                        }}
                        onRemove={() => {
                          setQuestions(questions.filter((_, i) => i !== index));
                        }}
                        showTimer={enableTimer}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>

                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Button
                    variant="outline"
                    className="w-full border-dashed py-8"
                    onClick={() => {
                      const newQuestion: Question = {
                        id: Math.random().toString(36).substr(2, 9),
                        type: "mcq",
                        text: "",
                        options: [
                          {
                            id: Math.random().toString(36).substr(2, 9),
                            text: "",
                          },
                          {
                            id: Math.random().toString(36).substr(2, 9),
                            text: "",
                          },
                          {
                            id: Math.random().toString(36).substr(2, 9),
                            text: "",
                          },
                          {
                            id: Math.random().toString(36).substr(2, 9),
                            text: "",
                          },
                        ],
                        correctAnswer: "",
                        points: 1,
                        negativeMarking: 0,
                        difficulty: "medium",
                      };
                      setQuestions([...questions, newQuestion]);
                    }}
                  >
                    <Plus className="mr-2 h-4 w-4" /> Add Manual Question
                  </Button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
