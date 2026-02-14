import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/BackButton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Question } from "@shared/api";
import { parseExcelFile, downloadExcelTemplate } from "@/lib/excel-parser";
import { parseTextQuestions, getTextFormatExample } from "@/lib/text-parser";
import { toast } from "sonner";
import {
  Upload,
  FileText,
  Download,
  AlertCircle,
  CheckCircle2,
  X,
} from "lucide-react";

export default function ImportQuiz() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"excel" | "text">("excel");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [errors, setErrors] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [textInput, setTextInput] = useState("");

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setErrors("");
    setQuestions([]);

    try {
      const result = await parseExcelFile(file);
      if (result.error) {
        setErrors(result.error);
        toast.error("Failed to parse Excel file");
      } else {
        setQuestions(result.questions);
        toast.success(`Imported ${result.questions.length} questions`);
      }
    } catch (error: any) {
      setErrors(error.message);
      toast.error("Error parsing Excel file");
    } finally {
      setIsLoading(false);
    }
  };

  const handleTextParse = () => {
    setErrors("");
    setQuestions([]);

    if (!textInput.trim()) {
      setErrors("Please enter text content");
      return;
    }

    const result = parseTextQuestions(textInput);
    if (result.error) {
      setErrors(result.error);
      toast.error("Failed to parse text");
    } else {
      setQuestions(result.questions);
      toast.success(`Parsed ${result.questions.length} questions`);
    }
  };

  const handleProceed = () => {
    if (questions.length === 0) {
      toast.error("No questions to import");
      return;
    }

    // Store questions in session storage to pass to ManualQuizBuilder
    sessionStorage.setItem("importedQuestions", JSON.stringify(questions));
    navigate("/create/manual?imported=true");
  };

  const handleRemoveQuestion = (id: string) => {
    setQuestions(questions.filter((q) => q.id !== id));
  };

  return (
    <div className="container py-12">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex items-center gap-4">
          <BackButton fallbackPath="/create" />
          <div>
            <h1 className="text-3xl font-bold mb-2">Import Quiz Questions</h1>
            <p className="text-muted-foreground">
              Upload an Excel file or paste your questions to quickly create a
              quiz
            </p>
          </div>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as "excel" | "text")}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="excel" className="flex items-center gap-2">
              <Upload className="h-4 w-4" />
              Excel Upload
            </TabsTrigger>
            <TabsTrigger value="text" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Paste Questions
            </TabsTrigger>
          </TabsList>

          <TabsContent value="excel" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Upload Excel File</CardTitle>
                <CardDescription>
                  Upload an .xlsx file with your questions
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="excel-file">Excel File (.xlsx)</Label>
                  <div className="flex items-center gap-4">
                    <Input
                      id="excel-file"
                      type="file"
                      accept=".xlsx,.xls"
                      onChange={handleExcelUpload}
                      disabled={isLoading}
                      className="flex-1"
                    />
                    <Button
                      variant="outline"
                      onClick={downloadExcelTemplate}
                      className="gap-2 whitespace-nowrap"
                    >
                      <Download className="h-4 w-4" />
                      Download Template
                    </Button>
                  </div>
                </div>

                <Alert className="bg-blue-50 border-blue-200">
                  <AlertCircle className="h-4 w-4 text-blue-600" />
                  <AlertDescription className="text-blue-900 text-sm ml-2">
                    <strong>Excel Format:</strong> Your file should have these
                    columns:
                    <ul className="list-disc list-inside mt-2 space-y-1">
                      <li>
                        <strong>Question</strong> - Your question text
                      </li>
                      <li>
                        <strong>Option 1, 2, 3, 4</strong> - Answer options
                        (leave empty for fill-in-the-blanks)
                      </li>
                      <li>
                        <strong>Correct Option</strong> - The correct answer or
                        option number (1-4)
                      </li>
                      <li>
                        <strong>Type</strong> (optional) - Question type: mcq,
                        true_false, or fill_in_blanks (auto-detected if not
                        provided)
                      </li>
                      <li>
                        <strong>Points</strong> (optional) - Points for correct
                        answer (default: 1)
                      </li>
                      <li>
                        <strong>Negative Marking</strong> (optional) - Penalty
                        for wrong answer (default: 0)
                      </li>
                      <li>
                        <strong>Difficulty</strong> (optional) - easy, medium,
                        or hard (default: medium)
                      </li>
                      <li>
                        <strong>Timer</strong> (optional) - Time in seconds
                        (auto-advance when expired)
                      </li>
                    </ul>
                    <div className="mt-3 p-2 bg-white rounded border border-blue-200 text-xs space-y-1 text-black">
                      <p>
                        <strong>Question Type Guidelines:</strong>
                      </p>
                      <p>
                        • <strong>MCQ:</strong> Provide Option 1-4,
                        auto-detected if 3+ options
                      </p>
                      <p>
                        • <strong>True/False:</strong> Set Type to "true_false"
                        or provide only "True" and "False" as options
                      </p>
                      <p>
                        • <strong>Fill in the Blanks:</strong> Set Type to
                        "fill_in_blanks" and leave options empty
                      </p>
                    </div>
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="text" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Paste Questions</CardTitle>
                <CardDescription>
                  Copy-paste your questions in the format shown below
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="text-input">Questions Text</Label>
                  <Textarea
                    id="text-input"
                    placeholder={getTextFormatExample()}
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    rows={10}
                    className="font-mono text-sm text-black"
                  />
                </div>

                <Alert className="bg-blue-50 border-blue-200">
                  <AlertCircle className="h-4 w-4 text-blue-600" />
                  <AlertDescription className="text-blue-900 text-sm ml-2">
                    <strong>Supported Formats:</strong>
                    <div className="mt-2 space-y-2">
                      <div>
                        <p className="font-semibold text-xs">
                          Pipe-delimited (MCQ):
                        </p>
                        <p className="text-xs font-mono bg-white p-2 rounded border mt-1 text-black">
                          What is the capital of
                          France?|London|Paris|Berlin|Madrid|Paris
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold text-xs">
                          Pipe-delimited (True/False):
                        </p>
                        <p className="text-xs font-mono bg-white p-2 rounded border mt-1 text-black">
                          The Earth is round.|True|False|True
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold text-xs">
                          Multiline format (MCQ):
                        </p>
                        <p className="text-xs font-mono bg-white p-2 rounded border mt-1 text-black">
                          What is the capital of France?
                          <br />
                          A) London
                          <br />
                          B) Paris
                          <br />
                          C) Berlin
                          <br />
                          D) Madrid
                          <br />
                          Correct: B
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold text-xs">
                          Multiline format (Fill in the Blanks):
                        </p>
                        <p className="text-xs font-mono bg-white p-2 rounded border mt-1 text-black">
                          The process of water changing from liquid to gas is
                          called ___________.
                          <br />
                          Correct: Evaporation
                        </p>
                      </div>
                    </div>
                  </AlertDescription>
                </Alert>

                <Button
                  onClick={handleTextParse}
                  disabled={isLoading || !textInput.trim()}
                  className="w-full"
                >
                  Parse Questions
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {errors && (
          <Alert className="border-destructive/50 bg-destructive/10 mt-6">
            <AlertCircle className="h-4 w-4 text-destructive" />
            <AlertDescription className="text-destructive text-sm ml-2">
              <strong>Errors found:</strong>
              <pre className="mt-2 text-xs bg-white p-2 rounded border overflow-auto max-h-32 text-black">
                {errors}
              </pre>
            </AlertDescription>
          </Alert>
        )}

        {questions.length > 0 && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                Preview ({questions.length} questions)
              </CardTitle>
              <CardDescription>
                Review your questions before proceeding. You can edit them in
                the next step.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {questions.map((q, idx) => (
                <div key={q.id} className="border rounded-lg p-4 bg-muted/30">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <p className="font-semibold text-sm">
                        Q{idx + 1}. {q.text}
                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                          (
                          {q.type === "mcq"
                            ? "MCQ"
                            : q.type === "true_false"
                              ? "True/False"
                              : "Fill in Blanks"}
                          )
                        </span>
                      </p>
                      <div className="mt-2 space-y-1">
                        {q.type === "fill_in_blanks" ? (
                          <p className="text-sm ml-4 text-muted-foreground">
                            Answer:{" "}
                            <span className="font-semibold text-foreground">
                              {q.correctAnswer as string}
                            </span>
                          </p>
                        ) : q.type === "true_false" ? (
                          <div className="ml-4 space-y-1">
                            <p className="text-sm">
                              A) True{" "}
                              {q.correctAnswer === "True" && (
                                <span className="ml-2 text-green-600 font-semibold">
                                  ✓
                                </span>
                              )}
                            </p>
                            <p className="text-sm">
                              B) False{" "}
                              {q.correctAnswer === "False" && (
                                <span className="ml-2 text-green-600 font-semibold">
                                  ✓
                                </span>
                              )}
                            </p>
                          </div>
                        ) : (
                          q.options.map((opt, i) => (
                            <p key={opt.id} className="text-sm ml-4">
                              {String.fromCharCode(65 + i)}) {opt.text}
                              {opt.id === q.correctAnswer && (
                                <span className="ml-2 text-green-600 font-semibold">
                                  ✓ Correct
                                </span>
                              )}
                            </p>
                          ))
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveQuestion(q.id)}
                      className="text-destructive hover:bg-destructive/10"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}

              <div className="flex gap-2 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => {
                    setQuestions([]);
                    setTextInput("");
                    setActiveTab("excel");
                  }}
                  className="flex-1"
                >
                  Back
                </Button>
                <Button onClick={handleProceed} className="flex-1">
                  Proceed to Builder ({questions.length} questions)
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
