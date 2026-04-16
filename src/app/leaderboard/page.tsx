import { Suspense } from "react";
import { LeaderboardClient } from "./leaderboard-client";

export default function LeaderboardPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading leaderboard...</div>}>
      <LeaderboardClient />
    </Suspense>
  );
}

