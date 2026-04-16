"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/lib/supabase";
import { InterviewSlot, Job } from "@/types";

export default function CandidateJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [message, setMessage] = useState("");
  const [skills, setSkills] = useState("");
  const [resume, setResume] = useState<File | null>(null);
  const [slots, setSlots] = useState<InterviewSlot[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data, error } = await supabase
        .from("jobs")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) {
        setMessage(error.message);
        return;
      }
      setJobs((data ?? []) as Job[]);
      const { data: slotData } = await supabase
        .from("interview_slots")
        .select("*")
        .eq("status", "open")
        .order("scheduled_at", { ascending: true });
      setSlots((slotData ?? []) as InterviewSlot[]);
      setLoading(false);
    }
    void load();
  }, []);

  async function apply(jobId: string) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setMessage("Please login first.");
      return;
    }

    const response = await fetch("/api/applications/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId }),
    });
    const payload = (await response.json()) as { error?: string };
    setMessage(response.ok ? "Applied successfully." : payload.error ?? "Failed to apply.");
  }

  async function bookSlot(slotId: string) {
    const response = await fetch("/api/interviews/slots/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slotId }),
    });
    const payload = (await response.json()) as { error?: string };
    setMessage(response.ok ? "Slot booked. Interviewer has been notified." : payload.error ?? "Failed to book slot.");
  }

  async function saveProfile() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setMessage("Please login first.");
      return;
    }

    let resumeUrl: string | null = null;
    if (resume) {
      const extension = resume.name.split(".").pop() ?? "pdf";
      const filePath = `${user.id}/${Date.now()}.${extension}`;
      const upload = await supabase.storage.from("resumes").upload(filePath, resume, {
        upsert: true,
      });
      if (upload.error) {
        setMessage(upload.error.message);
        return;
      }
      const {
        data: { publicUrl },
      } = supabase.storage.from("resumes").getPublicUrl(filePath);
      resumeUrl = publicUrl;
    }

    const { error } = await supabase
      .from("profiles")
      .update({ skills, ...(resumeUrl ? { resume_url: resumeUrl } : {}) })
      .eq("id", user.id);

    setMessage(error ? error.message : "Profile updated.");
  }

  return (
    <AppShell>
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h1 className="mb-4 text-2xl font-semibold">Candidate Portal</h1>
        <div className="mb-6 grid gap-3 rounded-md border border-slate-700 p-4">
          <h2 className="font-semibold">Profile and Resume</h2>
          <input
            className="rounded-md bg-slate-800 px-3 py-2"
            placeholder="Skills (comma separated)"
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
          />
          <input
            className="rounded-md bg-slate-800 px-3 py-2"
            type="file"
            accept=".pdf,.doc,.docx"
            onChange={(e) => setResume(e.target.files?.[0] ?? null)}
          />
          <button
            onClick={() => void saveProfile()}
            className="w-fit rounded bg-indigo-500 px-4 py-2 text-sm font-medium"
          >
            Save Profile
          </button>
        </div>
        <div className="space-y-3">
          {jobs.map((job) => (
            <article key={job.id} className="rounded-md border border-slate-700 p-4">
              <h2 className="font-semibold">{job.title}</h2>
              <p className="mt-1 text-sm text-slate-300">{job.description}</p>
              <p className="mt-2 text-xs text-slate-400">Skills: {job.required_skills}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => void apply(job.id)} className="rounded bg-cyan-500 px-3 py-1 text-sm text-slate-900">
                  Apply
                </button>
                <Link href={`/candidate/jobs/${job.id}/screening`} className="rounded bg-indigo-500 px-3 py-1 text-sm">
                  Take Screening
                </Link>
                <Link href={`/candidate/jobs/${job.id}/interview`} className="rounded bg-emerald-600 px-3 py-1 text-sm">
                  Join Interview
                </Link>
              </div>
              <div className="mt-3 space-y-2 rounded border border-slate-700 p-2">
                <p className="text-xs text-slate-400">Available slots:</p>
                {slots
                  .filter((slot) => slot.job_id === job.id)
                  .map((slot) => (
                    <div key={slot.id} className="flex items-center justify-between gap-2 text-sm">
                      <span>{new Date(slot.scheduled_at).toLocaleString()}</span>
                      <button
                        onClick={() => void bookSlot(slot.id)}
                        className="rounded bg-amber-500 px-2 py-1 text-xs text-slate-900"
                      >
                        Book Slot
                      </button>
                    </div>
                  ))}
                {slots.filter((slot) => slot.job_id === job.id).length === 0 && (
                  <p className="text-xs text-slate-500">No slots available yet.</p>
                )}
              </div>
            </article>
          ))}
        </div>
        {loading && <p className="mt-2 text-sm text-slate-400">Loading data...</p>}
        {jobs.length === 0 && <p className="text-slate-400">No jobs available.</p>}
        {message && <p className="mt-4 text-sm text-slate-300">{message}</p>}
      </section>
    </AppShell>
  );
}

