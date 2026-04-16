import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { computeFinalScore } from "@/lib/rank";

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (profile?.role !== "interviewer") {
    return NextResponse.json({ error: "Only interviewers can evaluate." }, { status: 403 });
  }

  const body = (await request.json()) as {
    jobId?: string;
    candidateId?: string;
    technical?: number;
    communication?: number;
    problemSolving?: number;
    feedback?: string;
  };

  if (!body.jobId || !body.candidateId) {
    return NextResponse.json({ error: "jobId and candidateId required." }, { status: 400 });
  }

  const technical = Number(body.technical ?? 0);
  const communication = Number(body.communication ?? 0);
  const problemSolving = Number(body.problemSolving ?? 0);
  const interviewScore = Number(((technical + communication + problemSolving) / 3).toFixed(2));

  const { data: app } = await supabase
    .from("applications")
    .select("screening_score")
    .eq("user_id", body.candidateId)
    .eq("job_id", body.jobId)
    .maybeSingle();
  const screeningScore = Number(app?.screening_score ?? 0);
  const finalScore = computeFinalScore(screeningScore, interviewScore);

  const { error: appError } = await supabase
    .from("applications")
    .update({ interview_score: interviewScore, final_score: finalScore })
    .eq("user_id", body.candidateId)
    .eq("job_id", body.jobId);
  if (appError) return NextResponse.json({ error: appError.message }, { status: 500 });

  const { error: interviewError } = await supabase.from("interviews").upsert(
    {
      candidate_id: body.candidateId,
      interviewer_id: user.id,
      job_id: body.jobId,
      room_url: "",
      technical_score: technical,
      communication_score: communication,
      problem_solving_score: problemSolving,
      overall_rating: interviewScore,
      feedback: body.feedback ?? "",
    },
    { onConflict: "candidate_id,job_id" },
  );
  if (interviewError) return NextResponse.json({ error: interviewError.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}

