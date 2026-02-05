import { useState } from "react";
import { CodingProblem, TestCase, ProgrammingLanguage } from "@shared/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Trash2,
  Plus,
  ChevronDown,
  ChevronUp,
  Settings,
  HelpCircle,
  Clock,
  Zap,
} from "lucide-react";
import { nanoid } from "nanoid";

interface CodingProblemEditorProps {
  problem: CodingProblem;
  onUpdate: (updated: CodingProblem) => void;
  onRemove: () => void;
  index: number;
}

export function CodingProblemEditor({
  problem,
  onUpdate,
  onRemove,
  index,
}: CodingProblemEditorProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  const addTestCase = () => {
    const newTestCase: TestCase = {
      id: nanoid(9),
      input: "",
      expectedOutput: "",
      isHidden: false,
      timeLimit: 2000,
      memoryLimit: 256,
    };
    onUpdate({
      ...problem,
      testCases: [...problem.testCases, newTestCase],
    });
  };

  const updateTestCase = (tcId: string, updates: Partial<TestCase>) => {
    onUpdate({
      ...problem,
      testCases: problem.testCases.map((tc) =>
        tc.id === tcId ? { ...tc, ...updates } : tc,
      ),
    });
  };

  const removeTestCase = (tcId: string) => {
    onUpdate({
      ...problem,
      testCases: problem.testCases.filter((tc) => tc.id !== tcId),
    });
  };

  const languages: ProgrammingLanguage[] = [
    "c",
    "cpp",
    "java",
    "python",
    "javascript",
  ];

  return (
    <Card className="mb-6 overflow-hidden border-2">
      <CardHeader
        className="bg-muted/30 py-4 flex flex-row items-center justify-between cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
            {index + 1}
          </div>
          <CardTitle className="text-lg">
            {problem.title || "Untitled Problem"}
          </CardTitle>
          <Badge variant="outline">{problem.difficulty}</Badge>
          <Badge variant="secondary">{problem.marks} Marks</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            className="text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon">
            {isExpanded ? (
              <ChevronUp className="h-5 w-5" />
            ) : (
              <ChevronDown className="h-5 w-5" />
            )}
          </Button>
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Problem Title</Label>
              <Input
                placeholder="Enter problem title"
                value={problem.title}
                onChange={(e) =>
                  onUpdate({ ...problem, title: e.target.value })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Difficulty</Label>
                <Select
                  value={problem.difficulty}
                  onValueChange={(v) =>
                    onUpdate({ ...problem, difficulty: v as any })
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
              <div className="space-y-2">
                <Label>Marks</Label>
                <Input
                  type="number"
                  value={problem.marks}
                  onChange={(e) =>
                    onUpdate({
                      ...problem,
                      marks: parseInt(e.target.value) || 0,
                    })
                  }
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Problem Statement</Label>
            <Textarea
              placeholder="Describe the problem, input format, and output expectations..."
              className="min-h-[150px]"
              value={problem.statement}
              onChange={(e) =>
                onUpdate({ ...problem, statement: e.target.value })
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Input Format</Label>
              <Textarea
                placeholder="How the input will be provided..."
                value={problem.inputFormat}
                onChange={(e) =>
                  onUpdate({ ...problem, inputFormat: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Output Format</Label>
              <Textarea
                placeholder="How the output should look..."
                value={problem.outputFormat}
                onChange={(e) =>
                  onUpdate({ ...problem, outputFormat: e.target.value })
                }
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Constraints</Label>
            <Textarea
              placeholder="e.g., 1 <= N <= 10^5"
              value={problem.constraints}
              onChange={(e) =>
                onUpdate({ ...problem, constraints: e.target.value })
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Sample Input</Label>
              <Textarea
                placeholder="A valid input example"
                className="font-mono text-sm"
                value={problem.sampleInput}
                onChange={(e) =>
                  onUpdate({ ...problem, sampleInput: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Sample Output</Label>
              <Textarea
                placeholder="The expected output for the sample input"
                className="font-mono text-sm"
                value={problem.sampleOutput}
                onChange={(e) =>
                  onUpdate({ ...problem, sampleOutput: e.target.value })
                }
              />
            </div>
          </div>

          <div className="space-y-3">
            <Label>Allowed Languages</Label>
            <div className="flex flex-wrap gap-3">
              {languages.map((lang) => (
                <label
                  key={lang}
                  className="flex items-center gap-2 cursor-pointer p-2 rounded border hover:bg-muted/50 transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={problem.allowedLanguages.includes(lang)}
                    onChange={(e) => {
                      const newLangs = e.target.checked
                        ? [...problem.allowedLanguages, lang]
                        : problem.allowedLanguages.filter((l) => l !== lang);
                      onUpdate({ ...problem, allowedLanguages: newLangs });
                    }}
                    className="w-4 h-4 rounded border-gray-300"
                  />
                  <span className="text-sm font-medium uppercase">{lang}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Test Cases Section */}
          <div className="space-y-4 pt-6 border-t">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-primary" />
                <h4 className="font-bold">Test Cases</h4>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addTestCase}
              >
                <Plus className="h-4 w-4 mr-1" /> Add Test Case
              </Button>
            </div>

            <div className="space-y-4">
              {problem.testCases.map((tc, tcIdx) => (
                <div
                  key={tc.id}
                  className="p-4 rounded-lg border bg-muted/20 relative group"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold opacity-50">
                        TC #{tcIdx + 1}
                      </span>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={tc.isHidden}
                          onChange={(e) =>
                            updateTestCase(tc.id, {
                              isHidden: e.target.checked,
                            })
                          }
                          className="w-4 h-4"
                        />
                        <span className="text-xs font-medium">
                          Hidden Test Case
                        </span>
                      </label>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeTestCase(tc.id)}
                      className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Input</Label>
                      <Textarea
                        placeholder="Stdin content"
                        className="font-mono text-xs min-h-[80px]"
                        value={tc.input}
                        onChange={(e) =>
                          updateTestCase(tc.id, { input: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Expected Output</Label>
                      <Textarea
                        placeholder="Stdout expected content"
                        className="font-mono text-xs min-h-[80px]"
                        value={tc.expectedOutput}
                        onChange={(e) =>
                          updateTestCase(tc.id, {
                            expectedOutput: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs flex items-center gap-1">
                        <Clock className="h-3 w-3" /> Time Limit (ms)
                      </Label>
                      <Input
                        type="number"
                        className="h-8 text-xs"
                        value={tc.timeLimit}
                        onChange={(e) =>
                          updateTestCase(tc.id, {
                            timeLimit: parseInt(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs flex items-center gap-1">
                        <Zap className="h-3 w-3" /> Memory Limit (MB)
                      </Label>
                      <Input
                        type="number"
                        className="h-8 text-xs"
                        value={tc.memoryLimit}
                        onChange={(e) =>
                          updateTestCase(tc.id, {
                            memoryLimit: parseInt(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

function Badge({
  children,
  variant = "default",
  className = "",
}: {
  children: React.ReactNode;
  variant?: string;
  className?: string;
}) {
  const variants: any = {
    default: "bg-primary text-primary-foreground",
    outline:
      "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
    secondary: "bg-secondary text-secondary-foreground",
  };
  return (
    <span
      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
