import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getTestResultColor,
  getTestResultLabel,
  formatRemainingTime,
} from "@/lib/coding-utils";
import {
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock,
  HardDrive,
} from "lucide-react";
import { Loader2 } from "lucide-react";

interface TestResult {
  testCaseId: string;
  passed: boolean;
  input?: string;
  expectedOutput?: string;
  actualOutput?: string;
  error?: string;
  status:
    | "AC"
    | "WA"
    | "TLE"
    | "MLE"
    | "RE"
    | "CE"
    | "passed"
    | "failed";
  timeTaken?: number;
  memoryUsed?: number;
  isHidden?: boolean;
}

interface InputOutputConsoleProps {
  results?: TestResult[];
  isRunning?: boolean;
  totalTestCases?: number;
  passedTestCases?: number;
}

export function InputOutputConsole({
  results = [],
  isRunning = false,
  totalTestCases = 0,
  passedTestCases = 0,
}: InputOutputConsoleProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "AC":
      case "passed":
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case "WA":
      case "failed":
        return <XCircle className="h-5 w-5 text-red-500" />;
      case "CE":
      case "RE":
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      case "TLE":
      case "MLE":
        return <AlertCircle className="h-5 w-5 text-orange-500" />;
      default:
        return <AlertCircle className="h-5 w-5 text-gray-400" />;
    }
  };

  if (isRunning) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-sm text-muted-foreground">
            Running your code...
          </p>
        </CardContent>
      </Card>
    );
  }

  if (results.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-sm text-muted-foreground">
            Run your code to see test results
          </p>
        </CardContent>
      </Card>
    );
  }

  const summary = {
    passed: results.filter((r) => r.passed).length,
    failed: results.filter((r) => !r.passed).length,
    total: results.length,
  };

  return (
    <Card>
      <CardHeader className="border-b">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Test Results</CardTitle>
          <div className="flex items-center gap-3">
            <Badge
              variant="secondary"
              className="bg-green-100 text-green-800"
            >
              Passed: {summary.passed}
            </Badge>
            <Badge variant="secondary" className="bg-red-100 text-red-800">
              Failed: {summary.failed}
            </Badge>
          </div>
        </div>
        {totalTestCases > 0 && (
          <p className="text-sm text-muted-foreground mt-2">
            Score: {passedTestCases} / {totalTestCases} test cases passed
          </p>
        )}
      </CardHeader>

      <CardContent className="p-0">
        <Tabs defaultValue="results" className="w-full">
          <TabsList className="w-full rounded-none border-b bg-muted">
            <TabsTrigger value="results" className="rounded-none">
              Results ({results.length})
            </TabsTrigger>
            <TabsTrigger value="summary" className="rounded-none">
              Summary
            </TabsTrigger>
          </TabsList>

          <TabsContent value="results" className="p-4 space-y-3 max-h-96 overflow-y-auto">
            {results.map((result, index) => (
              <div
                key={`${result.testCaseId}-${index}`}
                className="border rounded-md p-3 space-y-2"
              >
                {/* Test Case Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(result.status)}
                    <span className="font-semibold text-sm">
                      Test Case {index + 1}{" "}
                      {result.isHidden ? "(Hidden)" : "(Public)"}
                    </span>
                  </div>
                  <Badge
                    variant="secondary"
                    className={getTestResultColor(result.status)}
                  >
                    {getTestResultLabel(result.status)}
                  </Badge>
                </div>

                {/* Performance Info */}
                {(result.timeTaken || result.memoryUsed) && (
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    {result.timeTaken !== undefined && (
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {result.timeTaken}ms
                      </div>
                    )}
                    {result.memoryUsed !== undefined && (
                      <div className="flex items-center gap-1">
                        <HardDrive className="h-3 w-3" />
                        {result.memoryUsed}MB
                      </div>
                    )}
                  </div>
                )}

                {/* Input/Output/Error */}
                {!result.isHidden && (
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <p className="font-semibold text-muted-foreground mb-1">
                        Input
                      </p>
                      <div className="bg-gray-50 dark:bg-gray-900 p-2 rounded font-mono max-h-24 overflow-auto border">
                        {result.input}
                      </div>
                    </div>
                    <div>
                      <p className="font-semibold text-muted-foreground mb-1">
                        Expected
                      </p>
                      <div className="bg-green-50 dark:bg-green-900/20 p-2 rounded font-mono max-h-24 overflow-auto border border-green-200">
                        {result.expectedOutput}
                      </div>
                    </div>
                    <div>
                      <p className="font-semibold text-muted-foreground mb-1">
                        Actual
                      </p>
                      <div
                        className={`p-2 rounded font-mono max-h-24 overflow-auto border ${
                          result.passed
                            ? "bg-green-50 dark:bg-green-900/20 border-green-200"
                            : "bg-red-50 dark:bg-red-900/20 border-red-200"
                        }`}
                      >
                        {result.actualOutput || (
                          <span className="text-gray-400">-</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Error Message */}
                {result.error && (
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 rounded p-2">
                    <p className="text-xs font-semibold text-red-700 dark:text-red-300 mb-1">
                      Error
                    </p>
                    <p className="text-xs text-red-600 dark:text-red-400 font-mono break-all max-h-20 overflow-y-auto">
                      {result.error}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </TabsContent>

          <TabsContent value="summary" className="p-4 space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-md text-center border border-blue-200">
                <p className="text-2xl font-bold text-blue-600">
                  {summary.total}
                </p>
                <p className="text-xs text-muted-foreground">Total Tests</p>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-md text-center border border-green-200">
                <p className="text-2xl font-bold text-green-600">
                  {summary.passed}
                </p>
                <p className="text-xs text-muted-foreground">Passed</p>
              </div>
              <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-md text-center border border-red-200">
                <p className="text-2xl font-bold text-red-600">
                  {summary.failed}
                </p>
                <p className="text-xs text-muted-foreground">Failed</p>
              </div>
            </div>

            <div className="bg-muted p-4 rounded-md">
              <p className="text-sm">
                <span className="font-semibold">Success Rate: </span>
                {summary.total > 0
                  ? (
                      ((summary.passed / summary.total) * 100).toFixed(1) + "%"
                    )
                  : "0%"}
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
