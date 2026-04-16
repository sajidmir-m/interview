import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "interviewer") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as { jobId?: string };
  let query = supabase
    .from("applications")
    .select("id, final_score")
    .order("final_score", { ascending: false });

  if (body.jobId) {
    query = query.eq("job_id", body.jobId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const ranked = (data ?? []).map((row, index) => ({ id: row.id, rank: index + 1 }));
  await Promise.all(
    ranked.map((row) =>
      supabase.from("applications").update({ rank: row.rank }).eq("id", row.id),
    ),
  );

  return NextResponse.json({ updated: ranked.length });
}

