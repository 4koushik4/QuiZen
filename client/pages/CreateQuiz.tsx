import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileEdit, Brain, ArrowRight, Sparkles, Upload } from "lucide-react";
import { motion } from "framer-motion";
import { BackButton } from "@/components/BackButton";

export default function CreateQuiz() {
  return (
    <div className="container py-12 md:py-20">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex items-center gap-4">
          <BackButton fallbackPath="/dashboard" />
          <div className="flex-1" />
        </div>
        <div className="mb-12 text-center">
          <h1 className="mb-4 text-4xl font-bold tracking-tight">Create a New Quiz</h1>
          <p className="text-lg text-muted-foreground">
            Choose how you want to build your assessment.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          <motion.div
            whileHover={{ y: -5 }}
            transition={{ duration: 0.2 }}
          >
            <Link to="/create/manual">
              <Card className="h-full cursor-pointer border-2 transition-colors hover:border-primary">
                <CardHeader>
                  <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <FileEdit className="h-6 w-6" />
                  </div>
                  <CardTitle className="text-2xl">Manual Quiz Creation</CardTitle>
                  <CardDescription className="text-base">
                    Craft every question yourself. Full control over types, options, and scoring.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Custom question types (MCQ, T/F, Fill)
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Set timers and points per question
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Drag & drop reordering
                    </li>
                  </ul>
                  <div className="mt-8 flex items-center font-semibold text-primary">
                    Start Building <ArrowRight className="ml-2 h-4 w-4" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          </motion.div>

          <motion.div
            whileHover={{ y: -5 }}
            transition={{ duration: 0.2 }}
          >
            <Link to="/create/ai">
              <Card className="h-full cursor-pointer border-2 transition-colors hover:border-primary relative overflow-hidden">
                <div className="absolute right-0 top-0 bg-primary px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-primary-foreground rounded-bl-lg">
                  Powered by Groq
                </div>
                <CardHeader>
                  <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Brain className="h-6 w-6" />
                  </div>
                  <CardTitle className="text-2xl flex items-center gap-2">
                    AI Quiz Generator
                    <Sparkles className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                  </CardTitle>
                  <CardDescription className="text-base">
                    Generate a complete quiz in seconds. Just provide a topic or job role.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Instant generation from topic
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Difficulty-aware questions
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Editable preview before publishing
                    </li>
                  </ul>
                  <div className="mt-8 flex items-center font-semibold text-primary">
                    Generate with AI <ArrowRight className="ml-2 h-4 w-4" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          </motion.div>

          <motion.div
            whileHover={{ y: -5 }}
            transition={{ duration: 0.2 }}
          >
            <Link to="/create/import">
              <Card className="h-full cursor-pointer border-2 transition-colors hover:border-primary">
                <CardHeader>
                  <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Upload className="h-6 w-6" />
                  </div>
                  <CardTitle className="text-2xl">Import Questions</CardTitle>
                  <CardDescription className="text-base">
                    Upload an Excel file or paste questions. Perfect for bulk imports.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Import from Excel (.xlsx)
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Paste questions from text
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Download template to get started
                    </li>
                  </ul>
                  <div className="mt-8 flex items-center font-semibold text-primary">
                    Import Questions <ArrowRight className="ml-2 h-4 w-4" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
