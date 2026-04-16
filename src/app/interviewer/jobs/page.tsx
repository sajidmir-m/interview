"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/lib/supabase";
import { Job } from "@/types";

export default function InterviewerJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [requiredSkills, setRequiredSkills] = useState("");
  const [criteria, setCriteria] = useState("");
  const [slotTimes, setSlotTimes] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function loadJobs() {
    const { data, error } = await supabase
      .from("jobs")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
      return;
    }

    setJobs((data ?? []) as Job[]);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadJobs();
  }, []);

  async function createJob(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setSubmitting(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setMessage("Please login as interviewer.");
      setSubmitting(false);
      return;
    }

    const { error } = await supabase.from("jobs").insert({
      title,
      description,
      required_skills: requiredSkills,
      screening_criteria: criteria,
      created_by: user.id,
    });

    if (error) {
      setMessage(error.message);
      setSubmitting(false);
      return;
    }

    setTitle("");
    setDescription("");
    setRequiredSkills("");
    setCriteria("");
    setMessage("Job created.");
    await loadJobs();
    setSubmitting(false);
  }

  async function createSlot(jobId: string) {
    const scheduledAt = slotTimes[jobId];
    if (!scheduledAt) {
      setMessage("Select date/time before creating slot.");
      return;
    }
    const response = await fetch("/api/interviews/slots/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId, scheduledAt }),
    });
    const payload = (await response.json()) as { error?: string };
    setMessage(response.ok ? "Interview slot created." : payload.error ?? "Failed to create slot.");
  }

  return (
    <AppShell>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h1 className="mb-4 text-xl font-semibold">Create Job Post</h1>
          <form onSubmit={createJob} className="space-y-3">
            <input
              className="w-full rounded-md bg-slate-800 px-3 py-2"
              placeholder="Job title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <textarea
              className="h-24 w-full rounded-md bg-slate-800 px-3 py-2"
              placeholder="Job description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
            <input
              className="w-full rounded-md bg-slate-800 px-3 py-2"
              placeholder="Required skills (comma separated)"
              value={requiredSkills}
              onChange={(e) => setRequiredSkills(e.target.value)}
              required
            />
            <textarea
              className="h-20 w-full rounded-md bg-slate-800 px-3 py-2"
              placeholder="Screening criteria"
              value={criteria}
              onChange={(e) => setCriteria(e.target.value)}
              required
            />
            <button disabled={submitting} className="w-full rounded-md bg-cyan-500 px-4 py-2 font-semibold text-slate-900 disabled:opacity-60">
              Create Job
            </button>
          </form>
          {message && <p className="mt-3 text-sm text-slate-300">{message}</p>}
        </section>

        <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-4 text-xl font-semibold">Open Jobs</h2>
          <div className="space-y-3">
            {jobs.map((job) => (
              <article key={job.id} className="rounded-md border border-slate-700 p-3">
                <h3 className="font-medium">{job.title}</h3>
                <p className="mt-1 text-sm text-slate-300">{job.description}</p>
                <div className="mt-2 flex gap-2">
                  <input
                    type="datetime-local"
                    className="rounded bg-slate-800 px-2 py-1 text-sm"
                    value={slotTimes[job.id] ?? ""}
                    onChange={(e) => setSlotTimes((prev) => ({ ...prev, [job.id]: e.target.value }))}
                  />
                  <button
                    onClick={() => void createSlot(job.id)}
                    className="rounded bg-emerald-600 px-3 py-1 text-sm"
                  >
                    Add Slot
                  </button>
                </div>
                <div className="mt-3 flex gap-2">
                  <Link href={`/interviewer/jobs/${job.id}/evaluate`} className="rounded bg-indigo-500 px-3 py-1 text-sm">
                    Evaluate
                  </Link>
                  <Link href={`/leaderboard?jobId=${job.id}`} className="rounded bg-slate-700 px-3 py-1 text-sm">
                    Ranking
                  </Link>
                </div>
              </article>
            ))}
            {jobs.length === 0 && <p className="text-slate-400">No jobs created yet.</p>}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

