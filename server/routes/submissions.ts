import { RequestHandler } from "express";
import { createClient } from "@supabase/supabase-js";

// Lazy-loaded Supabase client
let supabase: ReturnType<typeof createClient> | null = null;

function getSupabaseClient() {
  if (!supabase) {
    const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
    const supabaseKey =
      process.env.SUPABASE_SERVICE_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      "";

    if (!supabaseUrl || !supabaseKey) {
      throw new Error(
        `Missing Supabase credentials. URL: ${!!supabaseUrl}, Key: ${!!supabaseKey}`
      );
    }

    supabase = createClient(supabaseUrl, supabaseKey);
  }
  return supabase;
}

// Submit and execute code
export const submitCode: RequestHandler = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"] as string;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const { problemId, code, language } = req.body;

    // Get problem and test details
    const { data: problem } = await supabase
      .from("coding_problems")
      .select("*, test_id")
      .eq("id", problemId)
      .single();

    if (!problem) return res.status(404).json({ error: "Problem not found" });

    // Get participant
    const { data: participant } = await supabase
      .from("test_participants")
      .select("id")
      .eq("test_id", problem.test_id)
      .eq("user_id", userId)
      .single();

    if (!participant)
      return res.status(403).json({ error: "Not enrolled in this test" });

    // Get all test cases for execution
    const { data: publicTestCases } = await supabase
      .from("public_test_cases")
      .select("*")
      .eq("problem_id", problemId)
      .order("test_case_order", { ascending: true });

    const { data: hiddenTestCases } = await supabase
      .from("hidden_test_cases")
      .select("*")
      .eq("problem_id", problemId)
      .order("test_case_order", { ascending: true });

    // Create submission record
    const { data: submission, error: submissionError } = await supabase
      .from("code_submissions")
      .insert([
        {
          problem_id: problemId,
          participant_id: participant.id,
          code,
          language,
          status: "submitted",
        },
      ])
      .select();

    if (submissionError || !submission)
      return res.status(400).json({ error: submissionError?.message });

    const submissionId = submission[0].id;

    // Execute code against test cases
    const testCases = [
      ...(publicTestCases || []).map((tc) => ({ ...tc, isPublic: true })),
      ...(hiddenTestCases || []).map((tc) => ({ ...tc, isPublic: false })),
    ];

    // Call local execution handler
    const executionResults = await executeTestCases(
      code,
      language as any,
      testCases,
    );

    // Store results
    let totalPassed = 0;
    let totalTests = 0;
    let publicPassed = 0;
    let publicTotal = 0;

    for (const result of executionResults) {
      totalTests++;
      if (result.passed) totalPassed++;

      const testCase = testCases.find((tc) => tc.id === result.testCaseId);
      if (testCase?.isPublic) {
        publicTotal++;
        if (result.passed) publicPassed++;
      }

      await supabase.from("test_case_results").insert([
        {
          submission_id: submissionId,
          test_case_id: result.testCaseId,
          passed: result.passed,
          actual_output: result.actualOutput,
          error_message: result.error,
          execution_time_ms: result.timeTaken,
          status: result.status,
        },
      ]);

      if (result.error) {
        await supabase.from("execution_logs").insert([
          {
            submission_id: submissionId,
            log_type: "execution",
            log_message: result.error,
            severity: "error",
          },
        ]);
      }
    }

    // Calculate score: (public tests passed / total tests) * problem marks
    const score =
      totalTests > 0 ? (publicPassed / publicTotal) * problem.marks : 0;

    // Update submission with score
    await supabase
      .from("code_submissions")
      .update({
        status: "completed",
        score,
        updated_at: new Date().toISOString(),
      })
      .eq("id", submissionId);

    res.json({
      submission_id: submissionId,
      total_tests: totalTests,
      passed: totalPassed,
      public_passed: publicPassed,
      public_total: publicTotal,
      score: Math.round(score * 100) / 100,
      results: executionResults,
    });
  } catch (error: any) {
    console.error("Submission error:", error);
    res.status(500).json({ error: error.message });
  }
};

// Execute test cases
async function executeTestCases(
  code: string,
  language: string,
  testCases: any[],
) {
  const results = [];

  for (const testCase of testCases) {
    try {
      // Call the local execute-code endpoint
      const response = await fetch("http://localhost:8080/api/execute-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          language,
          testCases: [
            {
              id: testCase.id,
              input: testCase.input,
              expectedOutput: testCase.expected_output,
              timeLimit: testCase.time_limit_ms,
              memoryLimit: testCase.memory_limit_mb,
              isHidden: !testCase.isPublic,
            },
          ],
          questionId: testCase.problem_id,
        }),
      });

      const executionData = (await response.json()) as any;
      if (executionData.results && executionData.results[0]) {
        results.push(executionData.results[0]);
      }
    } catch (error: any) {
      results.push({
        testCaseId: testCase.id,
        passed: false,
        status: "RE",
        error: `Execution error: ${error.message}`,
      });
    }
  }

  return results;
}

// Get submission details
export const getSubmission: RequestHandler = async (req, res) => {
  try {
    const { submissionId } = req.params;
    const userId = req.headers["x-user-id"] as string;

    const { data: submission } = await supabase
      .from("code_submissions")
      .select("*")
      .eq("id", submissionId)
      .single();

    if (!submission)
      return res.status(404).json({ error: "Submission not found" });

    // Get participant
    const { data: participant } = await supabase
      .from("test_participants")
      .select("user_id, test_id")
      .eq("id", submission.participant_id)
      .single();

    // Verify access (participant or teacher)
    const { data: test } = await supabase
      .from("coding_tests")
      .select("creator_id")
      .eq("id", participant.test_id)
      .single();

    if (participant.user_id !== userId && test.creator_id !== userId) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    // Get test case results
    const { data: results } = await supabase
      .from("test_case_results")
      .select("*")
      .eq("submission_id", submissionId);

    res.json({
      ...submission,
      test_case_results: results || [],
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Get user's submissions for a problem
export const getUserSubmissions: RequestHandler = async (req, res) => {
  try {
    const { problemId } = req.params;
    const userId = req.headers["x-user-id"] as string;

    const { data: participant } = await supabase
      .from("test_participants")
      .select("id")
      .eq("user_id", userId);

    const participantIds = (participant || []).map((p) => p.id);

    const { data: submissions, error } = await supabase
      .from("code_submissions")
      .select("*")
      .eq("problem_id", problemId)
      .in("participant_id", participantIds)
      .order("created_at", { ascending: false });

    if (error) return res.status(400).json({ error: error.message });
    res.json(submissions || []);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Get all submissions for a test (teacher)
export const getTestSubmissions: RequestHandler = async (req, res) => {
  try {
    const { testId } = req.params;
    const userId = req.headers["x-user-id"] as string;

    // Verify teacher
    const { data: test } = await supabase
      .from("coding_tests")
      .select("creator_id")
      .eq("id", testId)
      .single();

    if (!test || test.creator_id !== userId)
      return res.status(403).json({ error: "Unauthorized" });

    // Get all participants for this test
    const { data: participants } = await supabase
      .from("test_participants")
      .select("id, user_id")
      .eq("test_id", testId);

    const participantIds = (participants || []).map((p) => p.id);

    // Get all submissions
    const { data: submissions, error } = await supabase
      .from("code_submissions")
      .select(
        `
        *,
        test_participants (user_id),
        coding_problems (title, marks)
      `,
      )
      .in("participant_id", participantIds)
      .order("created_at", { ascending: false });

    if (error) return res.status(400).json({ error: error.message });
    res.json(submissions || []);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Force submit all student code
export const forceSubmitAll: RequestHandler = async (req, res) => {
  try {
    const { testId } = req.params;
    const userId = req.headers["x-user-id"] as string;

    // Verify teacher
    const { data: test } = await supabase
      .from("coding_tests")
      .select("creator_id")
      .eq("id", testId)
      .single();

    if (!test || test.creator_id !== userId)
      return res.status(403).json({ error: "Unauthorized" });

    // Get all participants
    const { data: participants } = await supabase
      .from("test_participants")
      .select("id")
      .eq("test_id", testId)
      .eq("status", "joined");

    // Update their status
    await supabase
      .from("test_participants")
      .update({
        status: "submitted",
        submission_time: new Date().toISOString(),
      })
      .in(
        "id",
        (participants || []).map((p) => p.id),
      );

    res.json({ success: true, submittedCount: participants?.length || 0 });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
