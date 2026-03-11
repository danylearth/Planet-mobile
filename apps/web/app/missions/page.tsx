"use client";

import Link from "next/link";
import { useMissions } from "@planet-earth/shared";
import { MissionCard } from "@planet-earth/ui";

function formatCountdown(iso: string) {
  const end = new Date(iso).getTime();
  const now = Date.now();
  const d = Math.max(0, end - now);
  const days = Math.floor(d / 86400000);
  const h = Math.floor((d % 86400000) / 3600000);
  const m = Math.floor((d % 3600000) / 60000);
  const s = Math.floor((d % 60000) / 1000);
  return `${String(days).padStart(2, "0")}:${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function MissionsPage() {
  const { missions, isLoading } = useMissions();

  if (isLoading) {
    return (
      <main className="min-h-screen bg-surface flex items-center justify-center">
        <p className="text-muted">Loading missions...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-surface">
      <div className="pt-14 px-6 pb-6">
        <Link href="/" className="text-accent text-lg hover:underline">
          ← Back
        </Link>
        <h1 className="text-white text-3xl font-bold mt-4">Missions</h1>
        <p className="text-muted text-sm mt-1">{missions.length} active</p>
      </div>
      <div className="px-6 pb-24 space-y-4">
        {missions.map((m) => (
          <Link key={m.id} href={`/missions/${m.id}`}>
            <MissionCard
              title={m.title}
              description={m.description}
              countdown={formatCountdown(m.countdownEndsAt)}
              countdownVariant="urgent"
              dollarTarget={m.dollarTarget}
              phase={m.phase}
              imageUrl={m.imageUrl}
            />
          </Link>
        ))}
      </div>
    </main>
  );
}
