"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/app-shell";

type Question = {
  id: string;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
};

export default function ScreeningPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadQuestions() {
      const response = await fetch(`/api/screening/questions?jobId=${jobId}`);
      const payload = (await response.json()) as { questions?: Question[]; error?: string };
      if (!response.ok) {
        setMessage(payload.error ?? "Failed to load questions.");
        return;
      }
      setQuestions(payload.questions ?? []);
    }
    void loadQuestions();
  }, [jobId]);

  const score = useMemo(() => {
    const answered = Object.keys(answers).length;
    if (!questions.length) return 0;
    return Number(((answered / questions.length) * 100).toFixed(2));
  }, [answers, questions.length]);

  const allQuestionsAnswered = questions.length > 0 && Object.keys(answers).length === questions.length;

  async function submitScreening(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!jobId) {
      setMessage("Missing job id.");
      return;
    }

    if (!questions.length) {
      setMessage("No screening questions configured for this job.");
      return;
    }

    if (!allQuestionsAnswered) {
      setMessage("Please answer all questions before submitting.");
      return;
    }

    setSubmitting(true);

    const response = await fetch("/api/screening/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        jobId,
        answers: Object.entries(answers).map(([questionId, selectedOption]) => ({
          questionId,
          selectedOption,
        })),
      }),
    });
    const payload = (await response.json()) as { score?: number; error?: string };
    setMessage(
      response.ok
        ? `Screening submitted. Score: ${payload.score ?? score}`
        : payload.error ?? "Submission failed.",
    );
    setSubmitting(false);
  }

  return (
    <AppShell>
      <section className="mx-auto max-w-2xl rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h1 className="mb-2 text-2xl font-semibold">Pre-Screening Quiz</h1>
        <p className="mb-4 text-slate-300">Job ID: {jobId}</p>
        <form onSubmit={submitScreening} className="space-y-5">
          {questions.map((q) => (
            <fieldset key={q.id} className="rounded-md border border-slate-700 p-3">
              <legend className="px-1 text-sm">{q.question_text}</legend>
              <div className="mt-2 flex flex-col gap-2">
                {[q.option_a, q.option_b, q.option_c, q.option_d].map((opt) => (
                  <label key={opt} className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name={`q-${q.id}`}
                      value={opt}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      required
                    />
                    {opt}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <button
            disabled={submitting || !allQuestionsAnswered}
            className="w-full rounded-md bg-cyan-500 px-4 py-2 font-semibold text-slate-900 disabled:opacity-60"
          >
            Submit Screening
          </button>
        </form>
        {questions.length === 0 && <p className="mt-4 text-sm text-slate-400">No screening questions configured for this job yet.</p>}
        {message && <p className="mt-4 text-sm text-slate-300">{message}</p>}
      </section>
    </AppShell>
  );
}

