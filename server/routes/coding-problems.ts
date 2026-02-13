import { RequestHandler } from "express";
import { createClient } from "@supabase/supabase-js";

// Lazy-loaded service role client for admin operations (no auth)
let supabaseAdmin: ReturnType<typeof createClient> | null = null;

function getSupabaseAdmin() {
  if (!supabaseAdmin) {
    const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
    const serviceRoleKey = process.env.SUPABASE_SERVICE_KEY || "";

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error(
        `Missing Supabase credentials. URL: ${!!supabaseUrl}, Key: ${!!serviceRoleKey}`
      );
    }

    supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
  }
  return supabaseAdmin;
}

// Get authenticated client from request headers
function getAuthenticatedClient(req: any) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return null;

  return createClient(
    process.env.VITE_SUPABASE_URL || "",
    process.env.VITE_SUPABASE_ANON_KEY || "",
    {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    },
  );
}

// Create problem
export const createProblem: RequestHandler = async (req, res) => {
  try {
    const { testId } = req.params;

    // Get authenticated user from Supabase session
    const supabase = getAuthenticatedClient(req);
    if (!supabase) {
      return res.status(401).json({ error: "Unauthorized - no auth token" });
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return res.status(401).json({ error: "Unauthorized - invalid token" });
    }

    // Verify test ownership using RLS-aware query
    const { data: test } = await supabase
      .from("coding_tests")
      .select("creator_id")
      .eq("id", testId)
      .single();

    if (!test || test.creator_id !== user.id)
      return res.status(403).json({ error: "Unauthorized" });

    const {
      title,
      problem_statement,
      input_format,
      output_format,
      constraints,
      sample_input,
      sample_output,
      difficulty,
      marks,
      allowed_languages,
    } = req.body;

    // Get max problem order
    const { data: problems } = await supabaseAdmin
      .from("coding_problems")
      .select("problem_order")
      .eq("test_id", testId)
      .order("problem_order", { ascending: false })
      .limit(1);

    const problem_order = (problems?.[0]?.problem_order ?? -1) + 1;

    const { data, error } = await supabaseAdmin
      .from("coding_problems")
      .insert([
        {
          test_id: testId,
          title,
          problem_statement,
          input_format,
          output_format,
          constraints,
          sample_input,
          sample_output,
          difficulty,
          marks,
          allowed_languages: allowed_languages || [
            "python",
            "javascript",
            "java",
            "c",
            "cpp",
          ],
          problem_order,
        },
      ])
      .select();

    if (error) return res.status(400).json({ error: error.message });
    res.json(data[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Get problems for test
export const getProblems: RequestHandler = async (req, res) => {
  try {
    const { testId } = req.params;

    // Use admin client for reading (no auth required, problems are public within a test)
    const { data, error } = await supabaseAdmin
      .from("coding_problems")
      .select("*")
      .eq("test_id", testId)
      .order("problem_order", { ascending: true });

    if (error) return res.status(400).json({ error: error.message });
    res.json(data || []);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Get single problem with test cases
export const getProblem: RequestHandler = async (req, res) => {
  try {
    const { problemId } = req.params;

    // Get authenticated client for ownership check
    const supabase = getAuthenticatedClient(req);
    if (!supabase) {
      return res.status(401).json({ error: "Unauthorized - no auth token" });
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return res.status(401).json({ error: "Unauthorized - invalid token" });
    }

    const { data: problem } = await supabaseAdmin
      .from("coding_problems")
      .select("*")
      .eq("id", problemId)
      .single();

    if (!problem) return res.status(404).json({ error: "Problem not found" });

    // Get public test cases
    const { data: publicTestCases } = await supabaseAdmin
      .from("public_test_cases")
      .select("*")
      .eq("problem_id", problemId)
      .order("test_case_order", { ascending: true });

    // Get hidden test cases if teacher (the one who created the test)
    const { data: test } = await supabaseAdmin
      .from("coding_tests")
      .select("creator_id")
      .eq("id", problem.test_id)
      .single();

    let hiddenTestCases = [];
    if (test?.creator_id === user.id) {
      const { data: hidden } = await supabaseAdmin
        .from("hidden_test_cases")
        .select("*")
        .eq("problem_id", problemId)
        .order("test_case_order", { ascending: true });
      hiddenTestCases = hidden || [];
    }

    res.json({
      ...problem,
      public_test_cases: publicTestCases || [],
      hidden_test_cases: hiddenTestCases,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Update problem
export const updateProblem: RequestHandler = async (req, res) => {
  try {
    const { problemId } = req.params;

    const supabase = getAuthenticatedClient(req);
    if (!supabase) {
      return res.status(401).json({ error: "Unauthorized - no auth token" });
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return res.status(401).json({ error: "Unauthorized - invalid token" });
    }

    // Verify ownership
    const { data: problem } = await supabaseAdmin
      .from("coding_problems")
      .select("test_id")
      .eq("id", problemId)
      .single();

    if (!problem) return res.status(404).json({ error: "Problem not found" });

    const { data: test } = await supabaseAdmin
      .from("coding_tests")
      .select("creator_id, status")
      .eq("id", problem.test_id)
      .single();

    if (!test || test.creator_id !== user.id)
      return res.status(403).json({ error: "Unauthorized" });

    if (test.status !== "draft" && test.status !== "scheduled") {
      return res
        .status(403)
        .json({ error: "Cannot edit problem after test has started" });
    }

    const { data, error } = await supabaseAdmin
      .from("coding_problems")
      .update(req.body)
      .eq("id", problemId)
      .select();

    if (error) return res.status(400).json({ error: error.message });
    res.json(data[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Delete problem
export const deleteProblem: RequestHandler = async (req, res) => {
  try {
    const { problemId } = req.params;

    const supabase = getAuthenticatedClient(req);
    if (!supabase) {
      return res.status(401).json({ error: "Unauthorized - no auth token" });
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return res.status(401).json({ error: "Unauthorized - invalid token" });
    }

    const { data: problem } = await supabaseAdmin
      .from("coding_problems")
      .select("test_id")
      .eq("id", problemId)
      .single();

    if (!problem) return res.status(404).json({ error: "Problem not found" });

    const { data: test } = await supabaseAdmin
      .from("coding_tests")
      .select("creator_id")
      .eq("id", problem.test_id)
      .single();

    if (!test || test.creator_id !== user.id)
      return res.status(403).json({ error: "Unauthorized" });

    const { error } = await supabaseAdmin
      .from("coding_problems")
      .delete()
      .eq("id", problemId);

    if (error) return res.status(400).json({ error: error.message });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Create public test case
export const createPublicTestCase: RequestHandler = async (req, res) => {
  try {
    const { problemId } = req.params;

    const supabase = getAuthenticatedClient(req);
    if (!supabase) {
      return res.status(401).json({ error: "Unauthorized - no auth token" });
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return res.status(401).json({ error: "Unauthorized - invalid token" });
    }

    // Verify ownership
    const { data: problem } = await supabaseAdmin
      .from("coding_problems")
      .select("test_id")
      .eq("id", problemId)
      .single();

    const { data: test } = await supabaseAdmin
      .from("coding_tests")
      .select("creator_id")
      .eq("id", problem.test_id)
      .single();

    if (!test || test.creator_id !== user.id)
      return res.status(403).json({ error: "Unauthorized" });

    const { input, expected_output, time_limit_ms, memory_limit_mb } = req.body;

    // Get max order
    const { data: testCases } = await supabaseAdmin
      .from("public_test_cases")
      .select("test_case_order")
      .eq("problem_id", problemId)
      .order("test_case_order", { ascending: false })
      .limit(1);

    const test_case_order = (testCases?.[0]?.test_case_order ?? -1) + 1;

    const { data, error } = await supabaseAdmin
      .from("public_test_cases")
      .insert([
        {
          problem_id: problemId,
          input,
          expected_output,
          time_limit_ms: time_limit_ms || 2000,
          memory_limit_mb: memory_limit_mb || 256,
          test_case_order,
        },
      ])
      .select();

    if (error) return res.status(400).json({ error: error.message });
    res.json(data[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Create hidden test case
export const createHiddenTestCase: RequestHandler = async (req, res) => {
  try {
    const { problemId } = req.params;

    const supabase = getAuthenticatedClient(req);
    if (!supabase) {
      return res.status(401).json({ error: "Unauthorized - no auth token" });
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return res.status(401).json({ error: "Unauthorized - invalid token" });
    }

    const { data: problem } = await supabaseAdmin
      .from("coding_problems")
      .select("test_id")
      .eq("id", problemId)
      .single();

    const { data: test } = await supabaseAdmin
      .from("coding_tests")
      .select("creator_id")
      .eq("id", problem.test_id)
      .single();

    if (!test || test.creator_id !== user.id)
      return res.status(403).json({ error: "Unauthorized" });

    const { input, expected_output, time_limit_ms, memory_limit_mb } = req.body;

    const { data: testCases } = await supabaseAdmin
      .from("hidden_test_cases")
      .select("test_case_order")
      .eq("problem_id", problemId)
      .order("test_case_order", { ascending: false })
      .limit(1);

    const test_case_order = (testCases?.[0]?.test_case_order ?? -1) + 1;

    const { data, error } = await supabaseAdmin
      .from("hidden_test_cases")
      .insert([
        {
          problem_id: problemId,
          input,
          expected_output,
          time_limit_ms: time_limit_ms || 2000,
          memory_limit_mb: memory_limit_mb || 256,
          test_case_order,
        },
      ])
      .select();

    if (error) return res.status(400).json({ error: error.message });
    res.json(data[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Delete test case
export const deleteTestCase: RequestHandler = async (req, res) => {
  try {
    const { testCaseId, caseType } = req.params;

    const supabase = getAuthenticatedClient(req);
    if (!supabase) {
      return res.status(401).json({ error: "Unauthorized - no auth token" });
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return res.status(401).json({ error: "Unauthorized - invalid token" });
    }

    const table =
      caseType === "public" ? "public_test_cases" : "hidden_test_cases";

    const { data: testCase } = await supabaseAdmin
      .from(table)
      .select("problem_id")
      .eq("id", testCaseId)
      .single();

    if (!testCase)
      return res.status(404).json({ error: "Test case not found" });

    const { data: problem } = await supabaseAdmin
      .from("coding_problems")
      .select("test_id")
      .eq("id", testCase.problem_id)
      .single();

    const { data: test } = await supabaseAdmin
      .from("coding_tests")
      .select("creator_id")
      .eq("id", problem.test_id)
      .single();

    if (!test || test.creator_id !== user.id)
      return res.status(403).json({ error: "Unauthorized" });

    const { error } = await getSupabaseAdmin().from(table).delete().eq("id", testCaseId);

    if (error) return res.status(400).json({ error: error.message });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
