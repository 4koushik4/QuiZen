import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/use-auth";
import { ThemeProvider } from "@/hooks/use-theme";
import { Layout } from "@/components/layout/Layout";
import Index from "@/pages/Index";
import Login from "@/pages/Login";
import CreateQuiz from "@/pages/CreateQuiz";
import ManualQuizBuilder from "@/pages/ManualQuizBuilder";
import AIQuizGenerator from "@/pages/AIQuizGenerator";
import ImportQuiz from "@/pages/ImportQuiz";
import EditQuiz from "@/pages/EditQuiz";
import JoinQuiz from "@/pages/JoinQuiz";
import QuizPlayer from "@/pages/QuizPlayer";
import Results from "@/pages/Results";
import Dashboard from "@/pages/Dashboard";
import QuizSubmissions from "@/pages/QuizSubmissions";
import NotFound from "@/pages/NotFound";
import { Toaster } from "@/components/ui/sonner";
import Privacy from "@/pages/privacy";
import Terms from "@/pages/terms";
import Reports from "@/pages/Reports";
import ExamDashboard from "@/pages/ExamDashboard";
import QuizExamDashboard from "@/pages/exam-dashboards/QuizExamDashboard";
import CodeExamDashboard from "@/pages/exam-dashboards/CodeExamDashboard";
import DefinitionExamDashboard from "@/pages/exam-dashboards/DefinitionExamDashboard";
import MultipleTestExamDashboard from "@/pages/exam-dashboards/MultipleTestExamDashboard";
import CreateDefinitionTest from "@/pages/CreateDefinitionTest";
import JoinExamPage from "@/pages/JoinExamPage";
import DefinitionExamPlayer from "@/pages/DefinitionExamPlayer";
import CodingTestManagement from "@/pages/teacher/CodingTestManagement";
import CreateCodingTest from "@/pages/teacher/CreateCodingTest";
import CodingAnalytics from "@/pages/teacher/CodingAnalytics";
import StudentJoinCodingTest from "@/pages/student/StudentJoinCodingTest";
import CodingExamPlayer from "@/pages/student/CodingExamPlayer";
import StudentCodingResults from "@/pages/student/StudentCodingResults";
function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Layout>
            <ErrorBoundary>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Login />} />
                <Route path="/create" element={<CreateQuiz />} />
                <Route path="/create/manual" element={<ManualQuizBuilder />} />
                <Route path="/create/ai" element={<AIQuizGenerator />} />
                <Route path="/create/import" element={<ImportQuiz />} />
                <Route path="/edit/:id" element={<EditQuiz />} />
                <Route path="/join" element={<JoinQuiz />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/quiz/:id" element={<QuizPlayer />} />
                <Route
                  path="/quiz/:id/submissions"
                  element={<QuizSubmissions />}
                />
                <Route path="/results/:id" element={<Results />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/terms" element={<Terms />} />

                {/* Exam Dashboard Routes */}
                <Route path="/exams" element={<ExamDashboard />} />
                <Route
                  path="/exam-dashboard/quiz"
                  element={<QuizExamDashboard />}
                />
                <Route
                  path="/exam-dashboard/code"
                  element={<CodeExamDashboard />}
                />
                <Route
                  path="/exam-dashboard/definition"
                  element={<DefinitionExamDashboard />}
                />
                <Route
                  path="/create-definition-test"
                  element={<CreateDefinitionTest />}
                />
                <Route
                  path="/create-definition-test/:id"
                  element={<CreateDefinitionTest />}
                />
                <Route
                  path="/exam-dashboard/multiple"
                  element={<MultipleTestExamDashboard />}
                />

                {/* Exam Browse Routes (Student/Browsing) */}
                <Route
                  path="/exam-browse/quiz"
                  element={<QuizExamDashboard />}
                />
                <Route
                  path="/exam-browse/code"
                  element={<CodeExamDashboard />}
                />
                <Route
                  path="/exam-browse/definition"
                  element={<DefinitionExamDashboard />}
                />
                <Route
                  path="/exam-browse/multiple"
                  element={<MultipleTestExamDashboard />}
                />

                {/* Student Join Routes */}
                <Route path="/join-exam" element={<JoinExamPage />} />

                {/* Exam Player Routes */}
                <Route
                  path="/definition-exam/:id"
                  element={<DefinitionExamPlayer />}
                />

                {/* Advanced Coding Exam Routes */}
                <Route
                  path="/coding-tests"
                  element={<CodingTestManagement />}
                />
                <Route
                  path="/coding-tests/create"
                  element={<CreateCodingTest />}
                />
                <Route
                  path="/coding-tests/:id/edit"
                  element={<CreateCodingTest />}
                />
                <Route
                  path="/coding-tests/:id/analytics"
                  element={<CodingAnalytics />}
                />

                {/* Student Advanced Coding Routes */}
                <Route
                  path="/join-coding-test"
                  element={<StudentJoinCodingTest />}
                />
                <Route
                  path="/coding-exam/:code"
                  element={<CodingExamPlayer />}
                />
                <Route
                  path="/coding-tests/:id/student-results"
                  element={<StudentCodingResults />}
                />

                <Route path="*" element={<NotFound />} />
              </Routes>
            </ErrorBoundary>
          </Layout>
          <Toaster />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

class ErrorBoundary extends React.Component<
  {},
  { hasError: boolean; error?: Error | null }
> {
  constructor(props: {}) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: any) {
    // You might log to an error reporting service here
    // console.error('Unhandled error in route:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container py-20 text-center">
          <h1 className="text-2xl font-bold mb-4">Something went wrong</h1>
          <p className="text-muted-foreground mb-6">
            An unexpected error occurred while loading this page.
          </p>
          <pre className="max-w-2xl mx-auto whitespace-pre-wrap text-sm text-red-400">
            {String(this.state.error)}
          </pre>
          <div className="mt-6">
            <a href="/" className="text-primary font-semibold">
              Go back home
            </a>
          </div>
        </div>
      );
    }

    return this.props.children as React.ReactNode;
  }
}

const Placeholder = ({ title }: { title: string }) => (
  <div className="container py-20 text-center">
    <h1 className="text-4xl font-bold mb-4">{title}</h1>
    <p className="text-muted-foreground mb-8">
      This page is currently under development. Please continue prompting to
      fill in this page contents.
    </p>
  </div>
);

export default App;
