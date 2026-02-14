import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getDifficultyColor } from "@/lib/coding-utils";
import { Code2, FileText } from "lucide-react";

interface TestCase {
  id: string;
  input: string;
  expected_output: string;
  isPublic?: boolean;
}

interface Problem {
  id: string;
  title: string;
  problem_statement: string;
  input_format: string;
  output_format: string;
  constraints: string;
  sample_input: string;
  sample_output: string;
  difficulty: "easy" | "medium" | "hard";
  marks: number;
  allowed_languages: string[];
  test_cases?: TestCase[];
}

interface ProblemPanelProps {
  problem: Problem;
  problemIndex?: number;
  testCases?: TestCase[];
}

export function ProblemPanel({
  problem,
  problemIndex = 0,
  testCases,
}: ProblemPanelProps) {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const displayIndex = letters[problemIndex] || `P${problemIndex + 1}`;

  return (
    <Card className="h-full overflow-auto">
      <CardHeader className="sticky top-0 bg-white z-10 border-b text-black">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm font-semibold text-muted-foreground">
                Problem {displayIndex}
              </span>
              <Badge
                variant="secondary"
                className={getDifficultyColor(problem.difficulty)}
              >
                {problem.difficulty}
              </Badge>
              <Badge variant="outline">{problem.marks} marks</Badge>
            </div>
            <CardTitle className="text-xl">{problem.title}</CardTitle>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Problem Statement */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <FileText className="h-4 w-4" />
            <h3 className="font-semibold">Problem Statement</h3>
          </div>
          <div className="text-sm text-muted-foreground bg-muted p-3 rounded-md whitespace-pre-wrap max-h-96 overflow-auto">
            {problem.problem_statement}
          </div>
        </div>

        {/* Input/Output Format */}
        <Tabs defaultValue="input" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="input">Input</TabsTrigger>
            <TabsTrigger value="output">Output</TabsTrigger>
            <TabsTrigger value="constraints">Constraints</TabsTrigger>
          </TabsList>

          <TabsContent value="input" className="space-y-2">
            <div className="bg-muted p-3 rounded-md">
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {problem.input_format}
              </p>
            </div>
          </TabsContent>

          <TabsContent value="output" className="space-y-2">
            <div className="bg-muted p-3 rounded-md">
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {problem.output_format}
              </p>
            </div>
          </TabsContent>

          <TabsContent value="constraints" className="space-y-2">
            <div className="bg-muted p-3 rounded-md">
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {problem.constraints}
              </p>
            </div>
          </TabsContent>
        </Tabs>

        {/* Sample Test Case */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Code2 className="h-4 w-4" />
            <h3 className="font-semibold">Sample Test Case</h3>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-2">
                Sample Input
              </p>
              <div className="bg-gray-50 dark:bg-gray-900 p-3 rounded-md font-mono text-sm overflow-auto max-h-40 border">
                {problem.sample_input}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-2">
                Sample Output
              </p>
              <div className="bg-gray-50 dark:bg-gray-900 p-3 rounded-md font-mono text-sm overflow-auto max-h-40 border">
                {problem.sample_output}
              </div>
            </div>
          </div>
        </div>

        {/* Allowed Languages */}
        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-2">
            Allowed Languages
          </p>
          <div className="flex flex-wrap gap-2">
            {problem.allowed_languages.map((lang) => (
              <Badge key={lang} variant="secondary">
                {lang}
              </Badge>
            ))}
          </div>
        </div>

        {/* Additional Test Cases Info */}
        {testCases && testCases.length > 0 && (
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 p-3 rounded-md">
            <p className="text-sm text-blue-900 dark:text-blue-100">
              <span className="font-semibold">ℹ️ Info:</span> This problem has{" "}
              <span className="font-semibold">
                {testCases.length} test cases
              </span>
              . You must pass all visible test cases to earn full marks.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
