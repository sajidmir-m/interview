import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 px-4 py-10 text-slate-100">
      <section className="mx-auto max-w-5xl space-y-8">
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-8">
          <p className="text-sm uppercase tracking-widest text-cyan-400">Linterview Portal</p>
          <h1 className="text-4xl font-bold leading-tight">
            Smart Hiring Platform for Live Video Interviews and Transparent Ranking
          </h1>
          <p className="max-w-3xl text-slate-300">
            Create jobs, run pre-screening, conduct face-to-face interviews, and rank candidates
            in real time. Built with role-based dashboards for Admin, Interviewer, and Candidate.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/auth"
              className="rounded-md bg-cyan-500 px-6 py-3 font-semibold text-slate-900"
            >
              Login
            </Link>
            <Link href="/leaderboard" className="rounded-md bg-slate-700 px-6 py-3 font-semibold">
              View Leaderboard
            </Link>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <article className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <h2 className="text-lg font-semibold">Admin Panel</h2>
            <p className="mt-2 text-sm text-slate-300">
              Bootstrap admin, invite interviewers securely, and manage access controls.
            </p>
          </article>
          <article className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <h2 className="text-lg font-semibold">Interviewer Panel</h2>
            <p className="mt-2 text-sm text-slate-300">
              Create jobs, schedule slots, evaluate candidates, and review interview recordings.
            </p>
          </article>
          <article className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <h2 className="text-lg font-semibold">Candidate Panel</h2>
            <p className="mt-2 text-sm text-slate-300">
              Sign in with email OTP, apply for roles, take screening tests, and join interviews.
            </p>
          </article>
        </div>
      </section>
    </main>
  );
}
