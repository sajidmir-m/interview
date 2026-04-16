"use client";

import DailyIframe, { DailyCall } from "@daily-co/daily-js";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/lib/supabase";

export default function InterviewRoomPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const videoRef = useRef<HTMLDivElement | null>(null);
  const [callFrame, setCallFrame] = useState<DailyCall | null>(null);
  const [roomUrl, setRoomUrl] = useState(process.env.NEXT_PUBLIC_DAILY_ROOM_URL ?? "");
  const [recordingUrl, setRecordingUrl] = useState("");
  const [message, setMessage] = useState("");
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    return () => {
      void callFrame?.leave();
      callFrame?.destroy();
    };
  }, [callFrame]);

  async function createRoom() {
    const response = await fetch("/api/daily/room", { method: "POST" });
    const payload = (await response.json()) as { roomUrl?: string; error?: string };
    if (!response.ok || !payload.roomUrl) {
      setMessage(payload.error ?? "Failed to create room.");
      return;
    }
    setRoomUrl(payload.roomUrl);
    setMessage("Daily room created. You can now join call.");
  }

  async function joinRoom() {
    if (!videoRef.current || !roomUrl) {
      setMessage("Room URL is required.");
      return;
    }

    if (callFrame || joining) {
      setMessage("Already connected or joining the interview room.");
      return;
    }

    setJoining(true);
    setMessage("");

    videoRef.current.innerHTML = "";

    const frame = DailyIframe.createFrame(videoRef.current, { showLeaveButton: true });
    try {
      await frame.join({ url: roomUrl });
      setCallFrame(frame);
      setMessage("Joined interview room.");
    } catch (error) {
      frame.destroy();
      setMessage(error instanceof Error ? error.message : "Failed to join interview room.");
    } finally {
      setJoining(false);
    }
  }

  async function leaveRoom() {
    await callFrame?.leave();
    callFrame?.destroy();
    setCallFrame(null);
    if (videoRef.current) {
      videoRef.current.innerHTML = "";
    }
    setMessage("Left interview room.");
  }

  async function saveRecording(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setMessage("Login required.");
      return;
    }

    const { error } = await supabase.from("interviews").upsert({
      candidate_id: user.id,
      interviewer_id: null,
      job_id: jobId,
      room_url: roomUrl,
      video_url: recordingUrl,
    }, { onConflict: "candidate_id,job_id" });

    setMessage(error ? error.message : "Interview recording link saved.");
  }

  return (
    <AppShell>
      <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h1 className="text-2xl font-semibold">Live Video Interview</h1>
        <p className="text-sm text-slate-300">
          Configure Daily room URL via <code>NEXT_PUBLIC_DAILY_ROOM_URL</code>.
        </p>
        <input
          className="w-full rounded-md bg-slate-800 px-3 py-2"
          value={roomUrl}
          onChange={(e) => setRoomUrl(e.target.value)}
          placeholder="https://your-domain.daily.co/room-name"
        />
        <div className="flex gap-2">
          <button onClick={() => void createRoom()} className="rounded bg-cyan-500 px-4 py-2 text-slate-900">
            Auto Create Room
          </button>
          <button
            onClick={() => void joinRoom()}
            disabled={joining || Boolean(callFrame)}
            className="rounded bg-emerald-600 px-4 py-2 disabled:opacity-60"
          >
            Join Call
          </button>
          <button onClick={() => void leaveRoom()} className="rounded bg-slate-700 px-4 py-2">
            Leave Call
          </button>
        </div>
        <div ref={videoRef} className="h-[450px] overflow-hidden rounded-md border border-slate-700" />

        <form onSubmit={saveRecording} className="space-y-2">
          <label className="text-sm">Interview recording URL (from Daily cloud recording export)</label>
          <input
            className="w-full rounded-md bg-slate-800 px-3 py-2"
            value={recordingUrl}
            onChange={(e) => setRecordingUrl(e.target.value)}
            placeholder="https://.../recording.mp4"
            required
          />
          <button className="rounded bg-cyan-500 px-4 py-2 font-semibold text-slate-900">
            Save Recording Link
          </button>
        </form>
        {message && <p className="text-sm text-slate-300">{message}</p>}
      </section>
    </AppShell>
  );
}

