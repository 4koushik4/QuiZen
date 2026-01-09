import { Question, QuestionType, Option } from "@shared/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2, GripVertical, CheckCircle2, Circle, Clock } from "lucide-react";
import { nanoid } from "nanoid";

interface QuestionEditorProps {
  index: number;
  question: Question;
  onUpdate: (question: Question) => void;
  onRemove: () => void;
  showTimer?: boolean;
}

export function QuestionEditor({ index, question, onUpdate, onRemove, showTimer = false }: QuestionEditorProps) {
  const handleTypeChange = (type: QuestionType) => {
    const updated = { ...question, type };
    if (type === "true_false") {
      updated.options = [
        { id: nanoid(9), text: "True" },
        { id: nanoid(9), text: "False" }
      ];
      updated.correctAnswer = "True";
    } else if (type === "fill_in_blanks") {
      updated.options = [];
      updated.correctAnswer = "";
    } else {
      updated.options = [
        { id: nanoid(9), text: "" },
        { id: nanoid(9), text: "" },
        { id: nanoid(9), text: "" },
        { id: nanoid(9), text: "" }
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
          <Select value={question.type} onValueChange={(v) => handleTypeChange(v as QuestionType)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mcq">Multiple Choice</SelectItem>
              <SelectItem value="true_false">True / False</SelectItem>
              <SelectItem value="fill_in_blanks">Fill in the Blanks</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={onRemove} className="text-destructive hover:bg-destructive/10">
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
            value={question.text}
            onChange={(e) => onUpdate({ ...question, text: e.target.value })}
          />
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
                {Array.isArray(question.correctAnswer) ? "Switch to Single" : "Switch to Multiple"}
              </Button>
            </div>
            <div className="grid gap-3">
              {question.options?.map((option, i) => {
                const isArray = Array.isArray(question.correctAnswer);
                // Treat empty option strings as unselected to avoid accidental matches
                const isSelected = option !== "" && (isArray
                  ? (question.correctAnswer as string[]).includes(option)
                  : question.correctAnswer === option);

                const handleToggle = () => {
                  if (isArray) {
                    const currentAnswers = (question.correctAnswer as string[]) || [];
                    const newAnswers = isSelected
                      ? currentAnswers.filter((ans) => ans !== option)
                      : [...currentAnswers, option];
                    onUpdate({ ...question, correctAnswer: newAnswers });
                  } else {
                    // for single selection store the option text
                    if (option === "") return; // don't select empty placeholders
                    onUpdate({ ...question, correctAnswer: option });
                  }
                };

                return (
                  <div key={i} className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleToggle}
                      className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors ${
                        isSelected && option !== ""
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-muted-foreground/30"
                      }`}
                    >
                      {isSelected && option !== "" ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <Circle className="h-4 w-4 text-transparent" />
                      )}
                    </button>
                    <Input 
                      placeholder={`Option ${i + 1}`} 
                      value={option}
                      onChange={(e) => {
                        const newOptions = [...(question.options || [])];
                        const prevOption = newOptions[i];
                        newOptions[i] = e.target.value;
                        // Update correctAnswer if this option was selected — match by index to avoid duplicate text issues
                        let newCorrectAnswer = question.correctAnswer;
                        if (Array.isArray(newCorrectAnswer)) {
                          newCorrectAnswer = (newCorrectAnswer as string[]).map((ans) => {
                            // if the previous option text matched this index, replace it
                            if (ans === prevOption) return e.target.value;
                            return ans;
                          });
                        } else if (newCorrectAnswer === prevOption) {
                          newCorrectAnswer = e.target.value;
                        }
                        onUpdate({ ...question, options: newOptions, correctAnswer: newCorrectAnswer });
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
              variant={question.correctAnswer === "True" ? "default" : "outline"}
              className="flex-1"
              onClick={() => onUpdate({ ...question, correctAnswer: "True" })}
            >
              True
            </Button>
            <Button
              variant={question.correctAnswer === "False" ? "default" : "outline"}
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
              value={question.correctAnswer as string}
              onChange={(e) => onUpdate({ ...question, correctAnswer: e.target.value })}
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 pt-4 border-t md:grid-cols-4">
          <div className="space-y-2">
            <Label className="text-xs">Points</Label>
            <Input
              type="number"
              value={question.points}
              onChange={(e) => onUpdate({ ...question, points: parseInt(e.target.value) || 0 })}
            />
          </div>
          <div className="space-y-2">
            <Label className="text-xs">Negative Marking</Label>
            <Input
              type="number"
              value={question.negativeMarking}
              onChange={(e) => onUpdate({ ...question, negativeMarking: parseFloat(e.target.value) || 0 })}
            />
          </div>
          <div className="space-y-2">
            <Label className="text-xs">Difficulty</Label>
            <Select value={question.difficulty} onValueChange={(v) => onUpdate({ ...question, difficulty: v as any })}>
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
