"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PropsWithChildren, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { UserRole } from "@/types";

type NavLink = { href: string; label: string };

function linksForRole(role: UserRole | null, isLoggedIn: boolean): NavLink[] {
  const base: NavLink[] = [{ href: "/", label: "Home" }];

  if (!isLoggedIn) {
    return [...base, { href: "/auth", label: "Login/Register" }];
  }

  if (role === "admin") {
    return [
      ...base,
      { href: "/admin/interviewers", label: "Admin Panel" },
      { href: "/leaderboard", label: "Leaderboard" },
      { href: "/notifications", label: "Notifications" },
    ];
  }

  if (role === "interviewer") {
    return [
      ...base,
      { href: "/interviewer/jobs", label: "Interviewer Portal" },
      { href: "/interviewer/recordings", label: "Recordings" },
      { href: "/leaderboard", label: "Leaderboard" },
      { href: "/notifications", label: "Notifications" },
    ];
  }

  return [
    ...base,
    { href: "/candidate/jobs", label: "Candidate Portal" },
    { href: "/leaderboard", label: "Leaderboard" },
    { href: "/notifications", label: "Notifications" },
  ];
}

export function AppShell({ children }: PropsWithChildren) {
  const pathname = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);

  useEffect(() => {
    async function loadAuthState() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      setIsLoggedIn(Boolean(user));
      if (!user) {
        setRole(null);
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      setRole((profile?.role as UserRole | undefined) ?? null);
    }
    void loadAuthState();
  }, []);

  async function signOut() {
    await supabase.auth.signOut();
    window.location.href = "/auth";
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-4">
          {linksForRole(role, isLoggedIn).map((link) => {
            const isActive = pathname === link.href;

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-md px-3 py-2 text-sm ${
                  isActive ? "bg-cyan-500 text-slate-900" : "bg-slate-800 hover:bg-slate-700"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          {isLoggedIn && (
            <button
              onClick={() => void signOut()}
              className="ml-auto rounded-md bg-rose-600 px-3 py-2 text-sm"
            >
              Logout
            </button>
          )}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}

