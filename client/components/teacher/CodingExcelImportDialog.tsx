import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, FileUp, AlertCircle, CheckCircle2, Download } from "lucide-react";
import { toast } from "sonner";
import {
  parseExcelCodingProblems,
  downloadCodingTemplate,
  TestConfig,
} from "@/lib/coding-excel-utils";
import { Problem } from "@/pages/teacher/CreateCodingTest";

interface CodingExcelImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (data: { problems: Problem[]; testConfig?: TestConfig }) => void;
}

export default function CodingExcelImportDialog({
  open,
  onOpenChange,
  onImport,
}: CodingExcelImportDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [previewProblems, setPreviewProblems] = useState<Problem[]>([]);
  const [previewTestConfig, setPreviewTestConfig] = useState<TestConfig | undefined>();
  const [parseError, setParseError] = useState<string>("");

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) {
      return;
    }

    setFile(selectedFile);
    setParseError("");
    setPreviewProblems([]);
    setPreviewTestConfig(undefined);

    // Parse the file
    setIsLoading(true);
    try {
      const { problems, testConfig, error } = await parseExcelCodingProblems(selectedFile);

      if (error) {
        setParseError(error);
        setFile(null);
      } else {
        setPreviewProblems(problems);
        setPreviewTestConfig(testConfig);
      }
    } catch (error: any) {
      setParseError(error.message || "Failed to parse Excel file");
      setFile(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImport = () => {
    if (previewProblems.length === 0) {
      toast.error("No problems to import");
      return;
    }

    onImport({ problems: previewProblems, testConfig: previewTestConfig });
    toast.success(
      `Imported ${previewProblems.length} problem(s)${previewTestConfig ? " + test configuration" : ""}`
    );
    onOpenChange(false);
    resetDialog();
  };

  const resetDialog = () => {
    setFile(null);
    setParseError("");
    setPreviewProblems([]);
    setPreviewTestConfig(undefined);
  };

  const handleClose = (open: boolean) => {
    if (!open) {
      resetDialog();
    }
    onOpenChange(open);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import Coding Exam from Excel</DialogTitle>
          <DialogDescription>
            Upload an Excel file containing test configuration and coding problems.
            You can download the template to see the required format with test cases.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Instructions */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm space-y-3">
            <div>
              <p className="font-semibold text-blue-900 mb-2">Single Sheet Format:</p>
              <p className="text-blue-800 mb-1">
                • <strong>Row 1:</strong> Test configuration settings (optional - fill only if you want to set test config)
              </p>
              <p className="text-blue-800">
                • <strong>Rows 3+:</strong> Problems - one problem per row (required)
              </p>
            </div>
            <div>
              <p className="font-semibold text-blue-900 mb-2">Test Cases Format (JSON):</p>
              <p className="text-blue-800 mb-1">
                Use JSON arrays in "Public Test Cases" and "Hidden Test Cases" columns:
              </p>
              <code className="block bg-white p-2 rounded border border-blue-200 text-xs overflow-x-auto text-black">
                {`[{"input":"val1","expected_output":"out1"}]`}
              </code>
            </div>
            <p className="text-blue-800 text-xs">
              <strong>Boolean Fields:</strong> Use "Yes" or "No" for Lock After Start, Tab Switch Detection, Copy Paste Restricted
            </p>
          </div>
          {/* Download Template Button */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                downloadCodingTemplate();
                toast.success("Template downloaded");
              }}
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              Download Template
            </Button>
          </div>

          {/* File Upload */}
          <div className="border-2 border-dashed rounded-lg p-6 text-center">
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileSelect}
              disabled={isLoading}
              className="hidden"
              id="excel-file-input"
            />
            <label htmlFor="excel-file-input" className="cursor-pointer">
              <div className="flex flex-col items-center gap-2">
                <FileUp className="h-8 w-8 text-muted-foreground" />
                <div>
                  <p className="font-medium">
                    {file ? file.name : "Click to upload Excel file"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    or drag and drop (.xlsx, .xls)
                  </p>
                </div>
              </div>
            </label>
          </div>

          {/* Loading State */}
          {isLoading && (
            <div className="flex items-center justify-center gap-2 text-sm">
              <Loader2 className="h-4 w-4 animate-spin" />
              Parsing file...
            </div>
          )}

          {/* Error Alert */}
          {parseError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{parseError}</AlertDescription>
            </Alert>
          )}

          {/* Preview Test Configuration */}
          {previewTestConfig && (
            <div className="space-y-2 bg-green-50 border border-green-200 rounded-lg p-3">
              <div className="flex items-center gap-2 text-sm">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <span className="font-medium text-green-900">Test Configuration Found</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-green-800 ml-6">
                <div><strong>Title:</strong> {previewTestConfig.title}</div>
                <div><strong>Duration:</strong> {previewTestConfig.duration_minutes} min</div>
                <div><strong>Attempts:</strong> {previewTestConfig.attempt_limit}</div>
                <div><strong>Lock After Start:</strong> {previewTestConfig.lock_after_start ? "Yes" : "No"}</div>
                <div><strong>Tab Detection:</strong> {previewTestConfig.tab_switch_detection ? "Yes" : "No"}</div>
                <div><strong>Copy/Paste:</strong> {previewTestConfig.copy_paste_restricted ? "Restricted" : "Allowed"}</div>
              </div>
            </div>
          )}

          {/* Preview Problems */}
          {previewProblems.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <span className="font-medium">
                  Found {previewProblems.length} problem(s)
                </span>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {previewProblems.map((problem, index) => {
                  const publicTestCases = (problem as any).public_test_cases || [];
                  const hiddenTestCases = (problem as any).hidden_test_cases || [];
                  return (
                    <div
                      key={index}
                      className="p-3 bg-muted rounded-lg text-sm border"
                    >
                      <div className="font-medium">{problem.title}</div>
                      <div className="text-xs text-muted-foreground mt-1 space-y-1">
                        <div>Difficulty: {problem.difficulty}</div>
                        <div>Marks: {problem.marks}</div>
                        {publicTestCases.length > 0 && (
                          <div className="text-green-600">
                            Public Test Cases: {publicTestCases.length}
                          </div>
                        )}
                        {hiddenTestCases.length > 0 && (
                          <div className="text-orange-600">
                            Hidden Test Cases: {hiddenTestCases.length}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => handleClose(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleImport}
            disabled={previewProblems.length === 0 || isLoading}
            className="gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Parsing...
              </>
            ) : (
              `Import${previewTestConfig ? " Config +" : ""} ${previewProblems.length} Problem(s)`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
