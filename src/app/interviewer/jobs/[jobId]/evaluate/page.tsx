"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/lib/supabase";
import { Application } from "@/types";

type ScoreForm = {
  technical: number;
  communication: number;
  problemSolving: number;
  feedback: string;
};

export default function EvaluatePage() {
  const { jobId } = useParams<{ jobId: string }>();
  const [apps, setApps] = useState<Application[]>([]);
  const [message, setMessage] = useState("");

  const loadApplications = useCallback(async () => {
    const { data, error } = await supabase
      .from("applications")
      .select("*, profiles(full_name)")
      .eq("job_id", jobId)
      .order("final_score", { ascending: false });

    if (error) {
      setMessage(error.message);
      return;
    }
    setApps((data ?? []) as Application[]);
  }, [jobId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadApplications();
  }, [loadApplications]);

  async function submitEvaluation(userId: string, event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const formData: ScoreForm = {
      technical: Number(form.get("technical")),
      communication: Number(form.get("communication")),
      problemSolving: Number(form.get("problemSolving")),
      feedback: String(form.get("feedback") ?? ""),
    };

    const response = await fetch("/api/interviews/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jobId,
        candidateId: userId,
        technical: formData.technical,
        communication: formData.communication,
        problemSolving: formData.problemSolving,
        feedback: formData.feedback,
      }),
    });

    if (!response.ok) {
      const payload = (await response.json()) as { error?: string };
      setMessage(payload.error ?? "Failed to save evaluation.");
      return;
    }

    await fetch("/api/ranking/recompute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId }),
    });

    setMessage("Evaluation saved.");
    await loadApplications();
  }

  return (
    <AppShell>
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold">Interview Evaluation</h1>
        {apps.map((app) => (
          <article key={app.id} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <h2 className="font-semibold">{app.profiles?.full_name ?? app.user_id}</h2>
            <p className="text-sm text-slate-300">Screening score: {app.screening_score}</p>
            <form className="mt-3 grid gap-2 md:grid-cols-2" onSubmit={(e) => void submitEvaluation(app.user_id, e)}>
              <input className="rounded bg-slate-800 px-3 py-2" name="technical" type="number" min={0} max={100} placeholder="Technical" required />
              <input className="rounded bg-slate-800 px-3 py-2" name="communication" type="number" min={0} max={100} placeholder="Communication" required />
              <input className="rounded bg-slate-800 px-3 py-2" name="problemSolving" type="number" min={0} max={100} placeholder="Problem solving" required />
              <input className="rounded bg-slate-800 px-3 py-2 md:col-span-2" name="feedback" placeholder="Feedback" required />
              <button className="rounded bg-cyan-500 px-4 py-2 font-semibold text-slate-900 md:col-span-2">
                Save Evaluation
              </button>
            </form>
          </article>
        ))}
        {apps.length === 0 && <p className="text-slate-400">No applications yet for this job.</p>}
        {message && <p className="text-sm text-slate-300">{message}</p>}
      </section>
    </AppShell>
  );
}

