"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/lib/supabase";
import { Notification } from "@/types";

export default function NotificationsPage() {
  const [items, setItems] = useState<Notification[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) {
        setMessage(error.message);
        return;
      }
      setItems((data ?? []) as Notification[]);
    }
    void load();
  }, []);

  return (
    <AppShell>
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h1 className="mb-4 text-2xl font-semibold">Notifications</h1>
        <div className="space-y-3">
          {items.map((item) => (
            <article key={item.id} className="rounded border border-slate-700 p-3">
              <p className="font-medium">{item.title}</p>
              <p className="text-sm text-slate-300">{item.body}</p>
            </article>
          ))}
        </div>
        {items.length === 0 && <p className="text-slate-400">No notifications yet.</p>}
        {message && <p className="mt-3 text-sm text-slate-300">{message}</p>}
      </section>
    </AppShell>
  );
}

