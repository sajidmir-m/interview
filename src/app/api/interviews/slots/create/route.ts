import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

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
    return NextResponse.json({ error: "Only interviewers can create slots." }, { status: 403 });
  }

  const body = (await request.json()) as { jobId?: string; scheduledAt?: string; meetingUrl?: string };
  if (!body.jobId || !body.scheduledAt) {
    return NextResponse.json({ error: "jobId and scheduledAt are required." }, { status: 400 });
  }

  const { error } = await supabase.from("interview_slots").insert({
    job_id: body.jobId,
    interviewer_id: user.id,
    scheduled_at: body.scheduledAt,
    meeting_url: body.meetingUrl ?? null,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

