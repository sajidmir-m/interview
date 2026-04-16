"use client";

import { FormEvent, useState } from "react";
import { AppShell } from "@/components/app-shell";

export default function AdminInterviewersPage() {
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function inviteInterviewer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const response = await fetch("/api/admin/interviewers/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, fullName, password }),
    });
    const payload = (await response.json()) as { error?: string; ok?: boolean };

    if (!response.ok) {
      setMessage(payload.error ?? "Failed to create interviewer.");
      setLoading(false);
      return;
    }

    setMessage(payload.ok ? "Interviewer created successfully. They can login now." : "Interviewer created.");
    setEmail("");
    setFullName("");
    setPassword("");
    setLoading(false);
  }

  return (
    <AppShell>
      <section className="mx-auto max-w-xl space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h1 className="text-2xl font-semibold">Admin: Create Interviewer</h1>
        <p className="text-sm text-slate-300">
          Admin creates an interviewer account with email+password (no email invitation).
        </p>
        <form onSubmit={inviteInterviewer} className="space-y-3">
          <input
            className="w-full rounded-md bg-slate-800 px-3 py-2"
            placeholder="Interviewer full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <input
            type="password"
            className="w-full rounded-md bg-slate-800 px-3 py-2"
            placeholder="Interviewer password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <input
            type="email"
            className="w-full rounded-md bg-slate-800 px-3 py-2"
            placeholder="Interviewer email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-cyan-500 px-4 py-2 font-semibold text-slate-900 disabled:opacity-60"
          >
            Create Interviewer
          </button>
        </form>
        {message && <p className="text-sm text-slate-300">{message}</p>}
      </section>
    </AppShell>
  );
}

