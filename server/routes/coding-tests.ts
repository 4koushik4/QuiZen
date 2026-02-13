import { RequestHandler } from "express";
import { createClient } from "@supabase/supabase-js";

// Lazy-loaded service role client for admin operations (no auth)
let supabaseAdmin: ReturnType<typeof createClient> | null = null;

function getSupabaseAdmin() {
  if (!supabaseAdmin) {
    const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
    const serviceRoleKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_SERVICE_KEY ||
      "";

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

// Generate unique join code
function generateJoinCode(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Create coding test
export const createCodingTest: RequestHandler = async (req, res) => {
  try {
    // 1. Get authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ error: "Unauthorized - no auth token" });
    }

    const token = authHeader.replace("Bearer ", "");
    if (!token) {
      return res
        .status(401)
        .json({ error: "Unauthorized - invalid token format" });
    }

    // 2. Get authenticated user from Supabase using token
    const {
      data: { user },
      error: authError,
    } = await getSupabaseAdmin().auth.getUser(token);

    if (authError || !user) {
      console.error("Auth error:", authError);
      return res.status(401).json({ error: "Unauthorized - invalid token" });
    }

    const userId = user.id; // UUID from Supabase

    // 3. Extract and validate request body
    const {
      title,
      description,
      duration_minutes,
      total_marks,
      start_time,
      end_time,
      attempt_limit,
      copy_paste_restricted,
      tab_switch_detection,
      lock_after_start,
    } = req.body;

    if (!title || !duration_minutes || !start_time || !end_time) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // 4. Generate unique join code
    let joinCode = generateJoinCode();
    let attempts = 0;
    while (attempts < 5) {
      const { data: existing } = await getSupabaseAdmin()
        .from("coding_tests")
        .select("id")
        .eq("join_code", joinCode)
        .single();
      if (!existing) break;
      joinCode = generateJoinCode();
      attempts++;
    }

    // 5. Build insert payload
    const testPayload = {
      title,
      description: description || "",
      creator_id: userId,
      duration_minutes:
        typeof duration_minutes === "string"
          ? parseInt(duration_minutes)
          : duration_minutes,
      total_marks:
        typeof total_marks === "string"
          ? parseInt(total_marks)
          : total_marks || 0,
      start_time: new Date(start_time).toISOString(),
      end_time: new Date(end_time).toISOString(),
      attempt_limit:
        typeof attempt_limit === "string"
          ? parseInt(attempt_limit)
          : attempt_limit || 1,
      join_code: joinCode,
      status: "draft",
      copy_paste_restricted: copy_paste_restricted === true,
      tab_switch_detection: tab_switch_detection !== false,
      lock_after_start: lock_after_start !== false,
    };

    // 6. Use service role client to bypass RLS (backend already authenticated the user via Supabase)
    console.log("Attempting to insert test:", {
      title: testPayload.title,
      creator_id: testPayload.creator_id,
      supabaseUrl: !!supabaseUrl,
      hasServiceKey: !!serviceRoleKey,
    });

    const { data, error } = await getSupabaseAdmin()
      .from("coding_tests")
      .insert([testPayload])
      .select();

    if (error) {
      console.error("Insert error:", {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      });
      return res.status(400).json({ error: error.message });
    }

    if (!data || data.length === 0) {
      console.error("No data returned from insert");
      return res.status(400).json({ error: "Failed to create test" });
    }

    console.log("Test created successfully:", data[0].id);
    res.json(data[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Get user's coding tests
export const getCodingTests: RequestHandler = async (req, res) => {
  try {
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

    // RLS policy will automatically filter by creator_id = auth.uid()
    const { data, error } = await supabase.from("coding_tests").select("*");

    if (error) {
      res.json([]);
      return;
    }

    res.json(data ?? []);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Get coding test by ID
export const getCodingTest: RequestHandler = async (req, res) => {
  try {
    const { testId } = req.params;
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

    const { data, error } = await supabase
      .from("coding_tests")
      .select("*")
      .eq("id", testId)
      .single();

    if (error || !data)
      return res.status(404).json({ error: "Test not found" });

    // RLS policy and ownership checks are handled by Supabase
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Get test by join code (for students)
// This endpoint allows unauthenticated access since students need to see test details before joining
export const getCodingTestByCode: RequestHandler = async (req, res) => {
  try {
    const { joinCode } = req.params;

    // Use admin client for public test lookup (no auth required for join code)
    const { data, error } = await getSupabaseAdmin()
      .from("coding_tests")
      .select("id, title, description, status, duration_minutes, total_marks")
      .eq("join_code", joinCode.toUpperCase())
      .single();

    if (error || !data)
      return res.status(404).json({ error: "Test not found" });

    if (data.status !== "live")
      return res.status(403).json({ error: "Test is not currently active" });

    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Update coding test
export const updateCodingTest: RequestHandler = async (req, res) => {
  try {
    const { testId } = req.params;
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

    // RLS policy will ensure user can only update their own tests
    const { data, error } = await supabase
      .from("coding_tests")
      .update(req.body)
      .eq("id", testId)
      .select();

    if (error) {
      if (error.message.includes("permission denied")) {
        return res
          .status(403)
          .json({ error: "You can only update your own tests" });
      }
      return res.status(400).json({ error: error.message });
    }

    if (!data || data.length === 0) {
      return res.status(404).json({ error: "Test not found" });
    }

    res.json(data[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Update test status
export const updateTestStatus: RequestHandler = async (req, res) => {
  try {
    const { testId } = req.params;
    const { status } = req.body;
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

    // RLS policy will ensure user can only update their own tests
    const { data, error } = await supabase
      .from("coding_tests")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", testId)
      .select();

    if (error) {
      if (error.message.includes("permission denied")) {
        return res
          .status(403)
          .json({ error: "You can only update your own tests" });
      }
      return res.status(400).json({ error: error.message });
    }

    if (!data || data.length === 0) {
      return res.status(404).json({ error: "Test not found" });
    }

    res.json(data[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Delete coding test
export const deleteCodingTest: RequestHandler = async (req, res) => {
  try {
    const { testId } = req.params;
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

    // RLS policy will ensure user can only delete their own tests
    const { error } = await supabase
      .from("coding_tests")
      .delete()
      .eq("id", testId);

    if (error) {
      if (error.message.includes("permission denied")) {
        return res
          .status(403)
          .json({ error: "You can only delete your own tests" });
      }
      return res.status(400).json({ error: error.message });
    }

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
