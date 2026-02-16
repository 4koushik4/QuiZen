import {
  Question,
  QuestionType,
  Option,
  ProgrammingLanguage,
} from "@shared/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Trash2,
  GripVertical,
  CheckCircle2,
  Circle,
  Clock,
  ImagePlus,
  X,
  Plus,
} from "lucide-react";
import { nanoid } from "nanoid";
import { useState } from "react";

interface QuestionEditorProps {
  index: number;
  question: Question;
  onUpdate: (question: Question) => void;
  onRemove: () => void;
  showTimer?: boolean;
}

export function QuestionEditor({
  index,
  question,
  onUpdate,
  onRemove,
  showTimer = false,
}: QuestionEditorProps) {
  const [imageUploadError, setImageUploadError] = useState<string>("");

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setImageUploadError("Image size must be less than 5MB");
      return;
    }

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setImageUploadError("Please select a valid image file");
      return;
    }

    setImageUploadError("");
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      const currentImages = question.referenceImages || [];
      onUpdate({ ...question, referenceImages: [...currentImages, base64] });
    };
    reader.readAsDataURL(file);

    // Reset input
    e.target.value = "";
  };

  const handleRemoveImage = (index: number) => {
    const currentImages = question.referenceImages || [];
    onUpdate({
      ...question,
      referenceImages: currentImages.filter((_, i) => i !== index),
    });
  };

  const handleTypeChange = (type: QuestionType) => {
    const updated = { ...question, type };
    if (type === "true_false") {
      updated.options = [
        { id: nanoid(9), text: "True" },
        { id: nanoid(9), text: "False" },
      ];
      updated.correctAnswer = "True";
    } else if (type === "fill_in_blanks") {
      updated.options = [];
      updated.correctAnswer = "";
    } else if (type === "coding") {
      updated.codingConfig = {
        language: "python",
        starterCode: "",
        testCases: [
          {
            id: nanoid(9),
            input: "",
            expectedOutput: "",
            isHidden: false,
          },
        ],
        timeLimit: 30,
        memoryLimit: 256,
      };
      updated.options = [];
      updated.correctAnswer = "";
    } else {
      updated.options = [
        { id: nanoid(9), text: "" },
        { id: nanoid(9), text: "" },
        { id: nanoid(9), text: "" },
        { id: nanoid(9), text: "" },
      ];
      updated.correctAnswer = "";
    }
    onUpdate(updated);
  };

  return (
    <Card className="relative overflow-hidden">
      <div className="absolute left-0 top-0 h-full w-1 bg-primary" />
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
            {index + 1}
          </div>
          <Select
            value={question.type}
            onValueChange={(v) => handleTypeChange(v as QuestionType)}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mcq">Multiple Choice</SelectItem>
              <SelectItem value="true_false">True / False</SelectItem>
              <SelectItem value="fill_in_blanks">Fill in the Blanks</SelectItem>
              <SelectItem value="coding">Coding</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={onRemove}
            className="text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="cursor-grab">
            <GripVertical className="h-4 w-4 text-muted-foreground" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label>Question Text</Label>
          <Input
            placeholder="Enter your question here..."
            className="text-white"
            value={question.text}
            onChange={(e) => onUpdate({ ...question, text: e.target.value })}
          />
        </div>

        <div className="space-y-3 border-t pt-4">
          <Label className="flex items-center gap-2">
            <ImagePlus className="h-4 w-4" />
            Reference Images (Optional)
          </Label>
          <p className="text-xs text-muted-foreground">
            Add images to help students understand the question context
          </p>

          {/* Image Preview Grid */}
          {question.referenceImages && question.referenceImages.length > 0 && (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {question.referenceImages.map((img, i) => (
                <div key={`ref-img-${i}`} className="relative group">
                  <img
                    src={img}
                    alt={`Reference ${i + 1}`}
                    className="h-24 w-24 object-cover rounded-lg border border-muted-foreground/30"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(i)}
                    className="absolute -top-2 -right-2 bg-destructive text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Upload Input */}
          <div className="flex items-center gap-3">
            <Input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="flex-1"
            />
            <span className="text-xs text-muted-foreground whitespace-nowrap">
              Max 5MB
            </span>
          </div>

          {imageUploadError && (
            <p className="text-xs text-destructive">{imageUploadError}</p>
          )}
        </div>

        {question.type === "mcq" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Options (Select correct answer(s))</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  // Toggle between single and multiple selection
                  const isMultiple = Array.isArray(question.correctAnswer);
                  onUpdate({
                    ...question,
                    correctAnswer: isMultiple ? "" : [],
                  });
                }}
              >
                {Array.isArray(question.correctAnswer)
                  ? "Switch to Single"
                  : "Switch to Multiple"}
              </Button>
            </div>
            <div className="grid gap-3">
              {question.options?.map((option, i) => {
                const isArray = Array.isArray(question.correctAnswer);
                // Treat empty option text as unselected to avoid accidental matches
                const isSelected =
                  option.text !== "" &&
                  (isArray
                    ? (question.correctAnswer as string[]).includes(option.id)
                    : question.correctAnswer === option.id);

                const handleToggle = () => {
                  if (isArray) {
                    const currentAnswers =
                      (question.correctAnswer as string[]) || [];
                    const newAnswers = isSelected
                      ? currentAnswers.filter((ans) => ans !== option.id)
                      : [...currentAnswers, option.id];
                    onUpdate({ ...question, correctAnswer: newAnswers });
                  } else {
                    // for single selection store the option id
                    if (option.text === "") return; // don't select empty placeholders
                    onUpdate({ ...question, correctAnswer: option.id });
                  }
                };

                return (
                  <div key={option.id} className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleToggle}
                      className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors ${
                        isSelected && option.text !== ""
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-muted-foreground/30"
                      }`}
                    >
                      {isSelected && option.text !== "" ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <Circle className="h-4 w-4 text-transparent" />
                      )}
                    </button>
                    <Input
                      placeholder={`Option ${i + 1}`}
                      className="text-white"
                      value={option.text}
                      onChange={(e) => {
                        const newOptions = [
                          ...(question.options || []),
                        ] as Option[];
                        const prevOptionId = newOptions[i].id;
                        newOptions[i] = {
                          ...newOptions[i],
                          text: e.target.value,
                        };
                        onUpdate({ ...question, options: newOptions });
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {question.type === "true_false" && (
          <div className="flex gap-4">
            <Button
              variant={
                question.correctAnswer === "True" ? "default" : "outline"
              }
              className="flex-1"
              onClick={() => onUpdate({ ...question, correctAnswer: "True" })}
            >
              True
            </Button>
            <Button
              variant={
                question.correctAnswer === "False" ? "default" : "outline"
              }
              className="flex-1"
              onClick={() => onUpdate({ ...question, correctAnswer: "False" })}
            >
              False
            </Button>
          </div>
        )}

        {question.type === "fill_in_blanks" && (
          <div className="space-y-2">
            <Label>Correct Answer</Label>
            <Input
              placeholder="Enter the correct answer..."
              className="text-white"
              value={question.correctAnswer as string}
              onChange={(e) =>
                onUpdate({ ...question, correctAnswer: e.target.value })
              }
            />
          </div>
        )}

        {question.type === "coding" && question.codingConfig && (
          <div className="space-y-4 border-t pt-4">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label>Programming Language</Label>
                <Select
                  value={question.codingConfig.language}
                  onValueChange={(lang) => {
                    const updatedConfig = {
                      ...question.codingConfig!,
                      language: lang as ProgrammingLanguage,
                    };
                    onUpdate({ ...question, codingConfig: updatedConfig });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="python">Python</SelectItem>
                    <SelectItem value="javascript">JavaScript</SelectItem>
                    <SelectItem value="java">Java</SelectItem>
                    <SelectItem value="c">C</SelectItem>
                    <SelectItem value="cpp">C++</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Time Limit (seconds)
                </Label>
                <Input
                  type="number"
                  min="10"
                  className="text-white"
                  value={question.codingConfig.timeLimit}
                  onChange={(e) => {
                    const updatedConfig = {
                      ...question.codingConfig!,
                      timeLimit: parseInt(e.target.value) || 30,
                    };
                    onUpdate({ ...question, codingConfig: updatedConfig });
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label>Memory Limit (MB)</Label>
                <Input
                  type="number"
                  min="32"
                  className="text-white"
                  value={question.codingConfig.memoryLimit}
                  onChange={(e) => {
                    const updatedConfig = {
                      ...question.codingConfig!,
                      memoryLimit: parseInt(e.target.value) || 256,
                    };
                    onUpdate({ ...question, codingConfig: updatedConfig });
                  }}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Starter Code</Label>
              <textarea
                placeholder="Write starter code here..."
                value={question.codingConfig.starterCode}
                onChange={(e) => {
                  const updatedConfig = {
                    ...question.codingConfig!,
                    starterCode: e.target.value,
                  };
                  onUpdate({ ...question, codingConfig: updatedConfig });
                }}
                className="w-full h-32 p-3 border rounded-md font-mono text-sm bg-muted/30 focus:outline-none focus:ring-2 focus:ring-primary text-black"
              />
            </div>

            <div className="space-y-3 border-t pt-4">
              <div className="flex items-center justify-between">
                <Label>Test Cases</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const newTestCase = {
                      id: nanoid(9),
                      input: "",
                      expectedOutput: "",
                      isHidden: false,
                    };
                    const updatedConfig = {
                      ...question.codingConfig!,
                      testCases: [
                        ...question.codingConfig!.testCases,
                        newTestCase,
                      ],
                    };
                    onUpdate({ ...question, codingConfig: updatedConfig });
                  }}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Test Case
                </Button>
              </div>

              <div className="space-y-3 max-h-64 overflow-y-auto">
                {question.codingConfig.testCases.map((testCase, idx) => (
                  <div
                    key={testCase.id}
                    className="p-3 border rounded-lg space-y-2 bg-muted/20"
                  >
                    <div className="flex items-center justify-between">
                      <Label className="text-sm">Test Case {idx + 1}</Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          const updatedConfig = {
                            ...question.codingConfig!,
                            testCases: question.codingConfig!.testCases.filter(
                              (tc) => tc.id !== testCase.id,
                            ),
                          };
                          onUpdate({
                            ...question,
                            codingConfig: updatedConfig,
                          });
                        }}
                        className="h-6 w-6 text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-xs">Input</Label>
                        <textarea
                          placeholder="Enter test input..."
                          value={testCase.input}
                          onChange={(e) => {
                            const updatedTestCases =
                              question.codingConfig!.testCases.map((tc) =>
                                tc.id === testCase.id
                                  ? { ...tc, input: e.target.value }
                                  : tc,
                              );
                            const updatedConfig = {
                              ...question.codingConfig!,
                              testCases: updatedTestCases,
                            };
                            onUpdate({
                              ...question,
                              codingConfig: updatedConfig,
                            });
                          }}
                          className="w-full h-16 p-2 border rounded-md font-mono text-xs focus:outline-none focus:ring-2 focus:ring-primary text-black"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Expected Output</Label>
                        <textarea
                          placeholder="Enter expected output..."
                          value={testCase.expectedOutput}
                          onChange={(e) => {
                            const updatedTestCases =
                              question.codingConfig!.testCases.map((tc) =>
                                tc.id === testCase.id
                                  ? { ...tc, expectedOutput: e.target.value }
                                  : tc,
                              );
                            const updatedConfig = {
                              ...question.codingConfig!,
                              testCases: updatedTestCases,
                            };
                            onUpdate({
                              ...question,
                              codingConfig: updatedConfig,
                            });
                          }}
                          className="w-full h-16 p-2 border rounded-md font-mono text-xs focus:outline-none focus:ring-2 focus:ring-primary text-black"
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={testCase.isHidden}
                        onChange={(e) => {
                          const updatedTestCases =
                            question.codingConfig!.testCases.map((tc) =>
                              tc.id === testCase.id
                                ? { ...tc, isHidden: e.target.checked }
                                : tc,
                            );
                          const updatedConfig = {
                            ...question.codingConfig!,
                            testCases: updatedTestCases,
                          };
                          onUpdate({
                            ...question,
                            codingConfig: updatedConfig,
                          });
                        }}
                        className="w-4 h-4 rounded border-gray-300"
                      />
                      <span className="text-xs text-muted-foreground">
                        Hide test case (not shown to students)
                      </span>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 pt-4 border-t md:grid-cols-4">
          <div className="space-y-2">
            <Label className="text-xs">Points</Label>
            <Input
              type="number"
              className="text-white"
              value={question.points}
              onChange={(e) =>
                onUpdate({ ...question, points: parseInt(e.target.value) || 0 })
              }
            />
          </div>
          {question.type !== "coding" && (
            <div className="space-y-2">
              <Label className="text-xs">Negative Marking</Label>
              <Input
                type="number"
                className="text-white"
                value={question.negativeMarking}
                onChange={(e) =>
                  onUpdate({
                    ...question,
                    negativeMarking: parseFloat(e.target.value) || 0,
                  })
                }
              />
            </div>
          )}
          <div className="space-y-2">
            <Label className="text-xs">Difficulty</Label>
            <Select
              value={question.difficulty}
              onValueChange={(v) =>
                onUpdate({ ...question, difficulty: v as any })
              }
            >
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
          {showTimer && (
            <div className="space-y-2">
              <Label className="text-xs flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Time (seconds)
              </Label>
              <Input
                type="number"
                min="30"
                placeholder="30"
                className="text-white"
                value={question.timer || ""}
                onChange={(e) => {
                  const value = parseInt(e.target.value);
                  if (value && value < 30) {
                    onUpdate({ ...question, timer: 30 });
                  } else {
                    onUpdate({ ...question, timer: value || undefined });
                  }
                }}
              />
              {question.timer && question.timer < 30 && (
                <p className="text-xs text-destructive">Minimum 30 seconds</p>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
