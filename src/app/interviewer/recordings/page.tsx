"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/lib/supabase";
import { Interview } from "@/types";

export default function RecordingsPage() {
  const [rows, setRows] = useState<Interview[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      const { data, error } = await supabase
        .from("interviews")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) {
        setMessage(error.message);
        return;
      }
      setRows((data ?? []) as Interview[]);
    }
    void load();
  }, []);

  return (
    <AppShell>
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h1 className="mb-4 text-2xl font-semibold">Interview Recordings</h1>
        <div className="space-y-3">
          {rows.map((row) => (
            <article key={row.id} className="rounded border border-slate-700 p-3 text-sm">
              <p>Candidate: {row.candidate_id}</p>
              <p>Job: {row.job_id}</p>
              <p>Feedback: {row.feedback ?? "No feedback yet"}</p>
              {row.video_url ? (
                <a href={row.video_url} className="mt-2 inline-block rounded bg-cyan-500 px-3 py-1 text-slate-900" target="_blank" rel="noreferrer">
                  Download Recording
                </a>
              ) : (
                <p className="mt-2 text-slate-400">No recording URL available.</p>
              )}
            </article>
          ))}
          {rows.length === 0 && <p className="text-slate-400">No interviews found.</p>}
        </div>
        {message && <p className="mt-4 text-sm text-slate-300">{message}</p>}
      </section>
    </AppShell>
  );
}

