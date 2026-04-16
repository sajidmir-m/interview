"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/lib/supabase";
import { Application } from "@/types";

export function LeaderboardClient() {
  const params = useSearchParams();
  const jobId = params.get("jobId");
  const [rows, setRows] = useState<Application[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadRankings() {
      let query = supabase
        .from("applications")
        .select("*, profiles(full_name), jobs(title)")
        .order("final_score", { ascending: false });

      if (jobId) {
        query = query.eq("job_id", jobId);
      }

      const { data, error } = await query;
      if (error) {
        setMessage(error.message);
        return;
      }

      const ranked = ((data ?? []) as Application[]).map((row, index) => ({
        ...row,
        rank: index + 1,
      }));
      setRows(ranked);
    }

    const channel = supabase
      .channel("leaderboard")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "applications" },
        () => void loadRankings(),
      )
      .subscribe();

    void loadRankings();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [jobId]);

  return (
    <AppShell>
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h1 className="mb-4 text-2xl font-semibold">Dynamic Candidate Leaderboard</h1>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-700">
                <th className="p-2">Rank</th>
                <th className="p-2">Candidate</th>
                <th className="p-2">Job</th>
                <th className="p-2">Screening</th>
                <th className="p-2">Interview</th>
                <th className="p-2">Final</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-slate-800">
                  <td className="p-2">{row.rank}</td>
                  <td className="p-2">{row.profiles?.full_name ?? row.user_id}</td>
                  <td className="p-2">{row.jobs?.title ?? row.job_id}</td>
                  <td className="p-2">{row.screening_score}</td>
                  <td className="p-2">{row.interview_score}</td>
                  <td className="p-2 font-semibold">{row.final_score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <p className="mt-4 text-slate-400">No rankings available yet.</p>}
        {message && <p className="mt-4 text-sm text-slate-300">{message}</p>}
      </section>
    </AppShell>
  );
}

