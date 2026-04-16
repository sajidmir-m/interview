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
    .select("role, full_name")
    .eq("id", user.id)
    .maybeSingle();
  if (profile?.role !== "candidate") {
    return NextResponse.json({ error: "Only candidates can book slots." }, { status: 403 });
  }

  const body = (await request.json()) as { slotId?: string };
  if (!body.slotId) return NextResponse.json({ error: "slotId is required." }, { status: 400 });

  const { data: slot, error: slotError } = await supabase
    .from("interview_slots")
    .select("id, status, interviewer_id, job_id")
    .eq("id", body.slotId)
    .maybeSingle();
  if (slotError || !slot) return NextResponse.json({ error: "Slot not found." }, { status: 404 });
  if (slot.status !== "open") return NextResponse.json({ error: "Slot already booked." }, { status: 400 });

  const { error } = await supabase
    .from("interview_slots")
    .update({ status: "booked", booked_candidate_id: user.id })
    .eq("id", body.slotId)
    .eq("status", "open");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await supabase.from("notifications").insert({
    user_id: slot.interviewer_id,
    title: "Interview slot booked",
    body: `${profile.full_name} booked a slot for job ${slot.job_id}.`,
  });

  return NextResponse.json({ ok: true });
}

