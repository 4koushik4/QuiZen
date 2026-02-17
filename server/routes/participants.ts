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

// Student joins test by code
export const joinTest: RequestHandler = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"] as string;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const { joinCode } = req.body;

    // Get test by join code
    const { data: test } = await getSupabaseClient()
      .from("coding_tests")
      .select("id, status, join_code")
      .eq("join_code", joinCode.toUpperCase())
      .single();

    if (!test) return res.status(404).json({ error: "Test not found" });
    if (test.status !== "live")
      return res.status(403).json({ error: "Test is not currently active" });

    // Check if already joined
    const { data: existing } = await getSupabaseClient()
      .from("test_participants")
      .select("id")
      .eq("test_id", test.id)
      .eq("user_id", userId)
      .single();

    if (existing)
      return res
        .status(400)
        .json({ error: "You have already joined this test" });

    // Check attempt limit
    const { data: previousAttempts } = await getSupabaseClient()
      .from("test_participants")
      .select("id")
      .eq("test_id", test.id)
      .eq("user_id", userId);

    const { data: testData } = await getSupabaseClient()
      .from("coding_tests")
      .select("attempt_limit")
      .eq("id", test.id)
      .single();

    if (
      previousAttempts &&
      previousAttempts.length >= (testData?.attempt_limit || 1)
    ) {
      return res
        .status(403)
        .json({ error: "You have exceeded the attempt limit" });
    }

    // Create participant record
    const { data: participant, error } = await getSupabaseClient()
      .from("test_participants")
      .insert([
        {
          test_id: test.id,
          user_id: userId,
          join_time: new Date().toISOString(),
          status: "joined",
        },
      ])
      .select();

    if (error) return res.status(400).json({ error: error.message });

    // Get test details for student
    const { data: testDetails } = await getSupabaseClient()
      .from("coding_tests")
      .select(
        "id, title, description, duration_minutes, total_marks, start_time, end_time",
      )
      .eq("id", test.id)
      .single();

    // Get problems
    const { data: problems } = await getSupabaseClient()
      .from("coding_problems")
      .select("id, title, marks, difficulty")
      .eq("test_id", test.id)
      .order("problem_order", { ascending: true });

    res.json({
      participant: participant[0],
      test: testDetails,
      problems,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Get test participants (teacher)
export const getParticipants: RequestHandler = async (req, res) => {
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

    const { data: participants, error } = await getSupabaseClient()
      .from("test_participants")
      .select(
        `
        id,
        user_id,
        join_time,
        submission_time,
        status,
        total_score,
        users (full_name, email)
      `,
      )
      .eq("test_id", testId)
      .order("total_score", { ascending: false });

    if (error) return res.status(400).json({ error: error.message });
    res.json(participants || []);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Get participant details (student or teacher)
export const getParticipantDetails: RequestHandler = async (req, res) => {
  try {
    const { participantId } = req.params;
    const userId = req.headers["x-user-id"] as string;

    const { data: participant } = await getSupabaseClient()
      .from("test_participants")
      .select("*")
      .eq("id", participantId)
      .single();

    if (!participant)
      return res.status(404).json({ error: "Participant not found" });

    // Verify access
    const { data: test } = await getSupabaseClient()
      .from("coding_tests")
      .select("creator_id")
      .eq("id", participant.test_id)
      .single();

    if (participant.user_id !== userId && test.creator_id !== userId) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    // Get submissions
    const { data: submissions } = await getSupabaseClient()
      .from("code_submissions")
      .select(
        `
        id,
        problem_id,
        code,
        language,
        score,
        created_at,
        coding_problems (title, marks)
      `,
      )
      .eq("participant_id", participantId)
      .order("created_at", { ascending: false });

    res.json({
      participant,
      submissions: submissions || [],
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Log session event (tab switch, copy paste, etc)
export const logSessionEvent: RequestHandler = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"] as string;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const { participantId, eventType, eventData } = req.body;

    // Verify participant belongs to user
    const { data: participant } = await getSupabaseClient()
      .from("test_participants")
      .select("user_id")
      .eq("id", participantId)
      .single();

    if (!participant || participant.user_id !== userId)
      return res.status(403).json({ error: "Unauthorized" });

    // Check if event already exists (for aggregation)
    const { data: existing } = await getSupabaseClient()
      .from("session_audit")
      .select("id, event_count")
      .eq("participant_id", participantId)
      .eq("event_type", eventType)
      .gte("detected_at", new Date(Date.now() - 60000).toISOString()) // Last minute
      .order("detected_at", { ascending: false })
      .limit(1)
      .single();

    if (existing) {
      // Update existing event count
      await getSupabaseClient()
        .from("session_audit")
        .update({ event_count: existing.event_count + 1 })
        .eq("id", existing.id);
    } else {
      // Create new event
      await getSupabaseClient().from("session_audit").insert([
        {
          participant_id: participantId,
          event_type: eventType,
          event_count: 1,
          event_data: eventData || {},
        },
      ]);
    }

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Get session audit log (teacher)
export const getSessionAudit: RequestHandler = async (req, res) => {
  try {
    const { participantId } = req.params;
    const userId = req.headers["x-user-id"] as string;

    // Get participant
    const { data: participant } = await getSupabaseClient()
      .from("test_participants")
      .select("test_id")
      .eq("id", participantId)
      .single();

    // Verify teacher
    const { data: test } = await getSupabaseClient()
      .from("coding_tests")
      .select("creator_id")
      .eq("id", participant.test_id)
      .single();

    if (!test || test.creator_id !== userId)
      return res.status(403).json({ error: "Unauthorized" });

    const { data: events } = await supabase
      .from("session_audit")
      .select("*")
      .eq("participant_id", participantId)
      .order("detected_at", { ascending: false });

    res.json(events || []);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Update participant score (called after all submissions)
export const updateParticipantScore: RequestHandler = async (req, res) => {
  try {
    const { participantId } = req.params;
    const userId = req.headers["x-user-id"] as string;

    // Get participant
    const { data: participant } = await getSupabaseClient()
      .from("test_participants")
      .select("test_id")
      .eq("id", participantId)
      .single();

    // Verify teacher
    const { data: test } = await getSupabaseClient()
      .from("coding_tests")
      .select("creator_id")
      .eq("id", participant.test_id)
      .single();

    if (!test || test.creator_id !== userId)
      return res.status(403).json({ error: "Unauthorized" });

    // Calculate total score from all submissions
    const { data: submissions } = await getSupabaseClient()
      .from("code_submissions")
      .select("score")
      .eq("participant_id", participantId)
      .eq("status", "completed");

    const totalScore =
      (submissions || []).reduce((sum, sub) => sum + (sub.score || 0), 0) || 0;

    // Update participant
    const { data, error } = await getSupabaseClient()
      .from("test_participants")
      .update({ total_score: totalScore })
      .eq("id", participantId)
      .select();

    if (error) return res.status(400).json({ error: error.message });
    res.json(data[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
