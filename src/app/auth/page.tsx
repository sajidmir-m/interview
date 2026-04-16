"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/lib/supabase";

export default function AuthPage() {
  const router = useRouter();
  const [authType, setAuthType] = useState<"candidatePassword" | "staffPassword">(
    "candidatePassword",
  );
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function routeIfLoggedIn() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (profile?.role === "admin") {
        router.replace("/admin/interviewers");
        return;
      }
      if (profile?.role === "interviewer") {
        router.replace("/interviewer/jobs");
        return;
      }
      router.replace("/candidate/jobs");
    }
    void routeIfLoggedIn();
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    if (authType === "candidatePassword") {
      if (mode === "register") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth`,
            data: {
              role: "candidate",
              full_name: fullName || "Candidate",
            },
          },
        });

        setMessage(
          error
            ? error.message
            : "Registration successful. Please verify your email, then login with email + password.",
        );
        setLoading(false);
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setMessage(error.message);
        setLoading(false);
        return;
      }

      router.replace("/candidate/jobs");
      setLoading(false);
      return;
    }

    if (mode === "register") {
      setMessage("Staff accounts are created by admin invitation only.");
      setLoading(false);
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      if (profile?.role === "admin") router.replace("/admin/interviewers");
      else if (profile?.role === "interviewer") router.replace("/interviewer/jobs");
      else router.replace("/candidate/jobs");
    }
    setLoading(false);
  }

  return (
    <AppShell>
      <section className="mx-auto max-w-xl space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h1 className="text-2xl font-semibold">Authentication</h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setAuthType("candidatePassword")}
            className={`rounded-md px-3 py-2 ${authType === "candidatePassword" ? "bg-cyan-500 text-slate-900" : "bg-slate-700"}`}
          >
            Candidate Login
          </button>
          <button
            type="button"
            onClick={() => setAuthType("staffPassword")}
            className={`rounded-md px-3 py-2 ${authType === "staffPassword" ? "bg-cyan-500 text-slate-900" : "bg-slate-700"}`}
          >
            Admin/Interviewer Login
          </button>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`rounded-md px-3 py-2 ${mode === "login" ? "bg-cyan-500 text-slate-900" : "bg-slate-700"}`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`rounded-md px-3 py-2 ${mode === "register" ? "bg-cyan-500 text-slate-900" : "bg-slate-700"}`}
          >
            Register
          </button>
        </div>

        <form className="space-y-3" onSubmit={handleSubmit}>
          {authType === "candidatePassword" && mode === "register" && (
            <>
              <input
                className="w-full rounded-md bg-slate-800 px-3 py-2"
                placeholder="Full name (for candidate signup)"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </>
          )}

          <input
            type="email"
            className="w-full rounded-md bg-slate-800 px-3 py-2"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {(authType === "staffPassword" || authType === "candidatePassword") && (
            <input
              type="password"
              className="w-full rounded-md bg-slate-800 px-3 py-2"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-cyan-500 px-4 py-2 font-semibold text-slate-900 disabled:opacity-60"
          >
            {authType === "candidatePassword"
              ? mode === "register"
                ? "Register Candidate"
                : "Login Candidate"
              : mode === "login"
                ? "Login"
                : "Register (Disabled)"}
          </button>
        </form>
        {message && <p className="text-sm text-slate-300">{message}</p>}
      </section>
    </AppShell>
  );
}

