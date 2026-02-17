import { RequestHandler } from "express";
import { createClient } from "@supabase/supabase-js";

let supabase: any = null;

function getSupabaseClient() {
  if (!supabase) {
    supabase = createClient(
      process.env.VITE_SUPABASE_URL || "",
      process.env.SUPABASE_SERVICE_KEY || process.env.VITE_SUPABASE_ANON_KEY || "",
    );
  }
  return supabase;
}

// Get test analytics
export const getTestAnalytics: RequestHandler = async (req, res) => {
  try {
    const { testId } = req.params;
    const userId = req.headers["x-user-id"] as string;

    // Verify teacher
    const { data: test } = await getSupabaseClient()
      .from("coding_tests")
      .select("creator_id, total_marks, duration_minutes")
      .eq("id", testId)
      .single();

    if (!test || test.creator_id !== userId)
      return res.status(403).json({ error: "Unauthorized" });

    // Get participants
    const { data: participants } = await getSupabaseClient()
      .from("test_participants")
      .select("id, total_score")
      .eq("test_id", testId);

    // Get submissions
    const { data: submissions } = await getSupabaseClient()
      .from("code_submissions")
      .select(
        `
        score,
        language,
        created_at,
        participant_id,
        coding_problems (marks)
      `,
      )
      .in(
        "participant_id",
        (participants || []).map((p) => p.id),
      );

    // Get problems
    const { data: problems } = await getSupabaseClient()
      .from("coding_problems")
      .select("id, title, marks, difficulty")
      .eq("test_id", testId);

    // Calculate analytics
    const scores = (participants || [])
      .map((p) => p.total_score)
      .filter((s) => s !== null);
    const averageScore =
      scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

    // Language usage
    const languageUsage: Record<string, number> = {};
    (submissions || []).forEach((sub) => {
      languageUsage[sub.language] = (languageUsage[sub.language] || 0) + 1;
    });

    // Problem statistics
    const problemStats: Record<string, any> = {};
    (problems || []).forEach((prob) => {
      const problemSubmissions = (submissions || []).filter(
        (sub) => sub.coding_problems?.id === prob.id,
      );
      const passedCount = problemSubmissions.filter(
        (sub) => sub.score === prob.marks,
      ).length;

      problemStats[prob.id] = {
        title: prob.title,
        totalSubmissions: problemSubmissions.length,
        passed: passedCount,
        successRate:
          problemSubmissions.length > 0
            ? (passedCount / problemSubmissions.length) * 100
            : 0,
      };
    });

    res.json({
      total_participants: participants?.length || 0,
      average_score: Math.round(averageScore * 100) / 100,
      highest_score: Math.max(...scores, 0),
      lowest_score: Math.min(...scores, 0),
      completion_rate:
        participants && participants.length > 0
          ? (
              ((participants || []).filter((p) => p.total_score > 0).length /
                participants.length) *
              100
            ).toFixed(2)
          : 0,
      language_usage: languageUsage,
      problem_statistics: problemStats,
      total_marks: test.total_marks,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Get ranking/leaderboard
export const getRankings: RequestHandler = async (req, res) => {
  try {
    const { testId } = req.params;
    const userId = req.headers["x-user-id"] as string;

    // Verify teacher
    const { data: test } = await getSupabaseClient()
      .from("coding_tests")
      .select("creator_id")
      .eq("id", testId)
      .single();

    if (!test || test.creator_id !== userId)
      return res.status(403).json({ error: "Unauthorized" });

    const { data: rankings, error } = await getSupabaseClient()
      .from("test_participants")
      .select(
        `
        id,
        user_id,
        total_score,
        submission_time,
        join_time,
        users (full_name, email)
      `,
      )
      .eq("test_id", testId)
      .order("total_score", { ascending: false })
      .order("submission_time", { ascending: true });

    if (error) return res.status(400).json({ error: error.message });

    // Add rank
    const rankedData = (rankings || []).map((rank, index) => ({
      ...rank,
      rank: index + 1,
    }));

    res.json(rankedData);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Get detailed problem analytics
export const getProblemAnalytics: RequestHandler = async (req, res) => {
  try {
    const { problemId } = req.params;
    const userId = req.headers["x-user-id"] as string;

    // Get problem and verify teacher
    const { data: problem } = await getSupabaseClient()
      .from("coding_problems")
      .select("test_id")
      .eq("id", problemId)
      .single();

    const { data: test } = await getSupabaseClient()
      .from("coding_tests")
      .select("creator_id")
      .eq("id", problem.test_id)
      .single();

    if (!test || test.creator_id !== userId)
      return res.status(403).json({ error: "Unauthorized" });

    // Get submissions for this problem
    const { data: submissions } = await getSupabaseClient()
      .from("code_submissions")
      .select(
        `
        id,
        score,
        language,
        created_at,
        test_participants (user_id, users (full_name))
      `,
      )
      .eq("problem_id", problemId)
      .order("created_at", { ascending: false });

    // Get test cases and results
    const { data: testCaseResults } = await getSupabaseClient()
      .from("test_case_results")
      .select(
        `
        *,
        code_submissions (language)
      `,
      )
      .in(
        "submission_id",
        (submissions || []).map((s) => s.id),
      );

    // Calculate stats
    const totalSubmissions = submissions?.length || 0;
    const scores = (submissions || [])
      .map((s) => s.score)
      .filter((s) => s !== null);
    const averageScore =
      scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

    // Test case pass rates
    const testCaseStats: Record<string, any> = {};
    (testCaseResults || []).forEach((result) => {
      const tcId = result.id;
      if (!testCaseStats[tcId]) {
        testCaseStats[tcId] = { passed: 0, failed: 0 };
      }
      if (result.passed) {
        testCaseStats[tcId].passed++;
      } else {
        testCaseStats[tcId].failed++;
      }
    });

    res.json({
      problem_id: problemId,
      total_submissions: totalSubmissions,
      average_score: Math.round(averageScore * 100) / 100,
      highest_score: Math.max(...scores, 0),
      submissions: submissions || [],
      test_case_stats: testCaseStats,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Export results as CSV
export const exportResultsCSV: RequestHandler = async (req, res) => {
  try {
    const { testId } = req.params;
    const userId = req.headers["x-user-id"] as string;

    // Verify teacher
    const { data: test } = await getSupabaseClient()
      .from("coding_tests")
      .select("creator_id, title")
      .eq("id", testId)
      .single();

    if (!test || test.creator_id !== userId)
      return res.status(403).json({ error: "Unauthorized" });

    // Get participants and their scores
    const { data: participants } = await getSupabaseClient()
      .from("test_participants")
      .select(
        `
        user_id,
        total_score,
        submission_time,
        status,
        users (full_name, email)
      `,
      )
      .eq("test_id", testId);

    // Generate CSV
    const csvHeader = "Name,Email,Score,Status,Submission Time\n";
    const csvRows = (participants || [])
      .map((p) => {
        const submissionTime = p.submission_time
          ? new Date(p.submission_time).toLocaleString()
          : "Not submitted";
        return `"${p.users.full_name}","${p.users.email}",${p.total_score || 0},"${p.status}","${submissionTime}"`;
      })
      .join("\n");

    const csv = csvHeader + csvRows;

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${test.title}_results.csv"`,
    );
    res.send(csv);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Get student's own results
export const getStudentResults: RequestHandler = async (req, res) => {
  try {
    const { testId } = req.params;
    const userId = req.headers["x-user-id"] as string;

    // Get participant
    const { data: participant } = await getSupabaseClient()
      .from("test_participants")
      .select("id, total_score, submission_time, status")
      .eq("test_id", testId)
      .eq("user_id", userId)
      .single();

    if (!participant)
      return res.status(404).json({ error: "Not enrolled in this test" });

    // Get submissions
    const { data: submissions } = await getSupabaseClient()
      .from("code_submissions")
      .select(
        `
        id,
        problem_id,
        score,
        language,
        created_at,
        coding_problems (title, marks)
      `,
      )
      .eq("participant_id", participant.id)
      .order("created_at", { ascending: false });

    // Get test case results for each submission
    const resultsWithDetails = await Promise.all(
      (submissions || []).map(async (sub) => {
        const { data: results } = await getSupabaseClient()
          .from("test_case_results")
          .select("passed, status")
          .eq("submission_id", sub.id);

        return {
          ...sub,
          test_case_results: results || [],
        };
      }),
    );

    res.json({
      participant,
      submissions: resultsWithDetails,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
