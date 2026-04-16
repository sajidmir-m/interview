import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { computeFinalScore } from "@/lib/rank";

type ScreeningAnswer = { questionId: string; selectedOption: string };

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as {
    jobId?: string;
    answers?: ScreeningAnswer[];
  };

  if (!body.jobId || !body.answers?.length) {
    return NextResponse.json({ error: "jobId and answers are required." }, { status: 400 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (profile?.role !== "candidate") {
    return NextResponse.json({ error: "Only candidates can submit screening." }, { status: 403 });
  }

  const { data: questions, error: questionsError } = await supabase
    .from("screening_questions")
    .select("id, correct_option")
    .eq("job_id", body.jobId);

  if (questionsError) return NextResponse.json({ error: questionsError.message }, { status: 500 });
  if (!questions?.length) return NextResponse.json({ error: "No screening questions configured." }, { status: 400 });

  const answersMap = new Map(body.answers.map((answer) => [answer.questionId, answer.selectedOption]));
  const correctCount = questions.filter((question) => answersMap.get(question.id) === question.correct_option).length;
  const screeningScore = Number(((correctCount / questions.length) * 100).toFixed(2));

  const { data: existingApp } = await supabase
    .from("applications")
    .select("interview_score")
    .eq("user_id", user.id)
    .eq("job_id", body.jobId)
    .maybeSingle();
  const interviewScore = Number(existingApp?.interview_score ?? 0);

  const { error } = await supabase.from("applications").upsert(
    {
      user_id: user.id,
      job_id: body.jobId,
      screening_score: screeningScore,
      interview_score: interviewScore,
      final_score: computeFinalScore(screeningScore, interviewScore),
    },
    { onConflict: "user_id,job_id" },
  );

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ score: screeningScore });
}

