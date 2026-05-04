"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMission } from "@planet-earth/shared";
import { CountdownTimer } from "@planet-earth/ui";

function formatCountdown(iso: string) {
  const end = new Date(iso).getTime();
  const now = Date.now();
  const d = Math.max(0, end - now);
  const h = Math.floor(d / 3600000);
  const m = Math.floor((d % 3600000) / 60000);
  const s = Math.floor((d % 60000) / 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")} Left`;
}

export default function ActiveMissionPage() {
  const params = useParams();
  const id = params?.id as string | undefined;
  const { mission, steps, isLoading } = useMission(id ?? null);

  if (!id || isLoading || !mission) {
    return (
      <main className="min-h-screen bg-surface flex items-center justify-center">
        <p className="text-muted">Loading...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-surface">
      <div className="pt-14 px-6 pb-6">
        <Link href="/missions" className="text-accent text-lg hover:underline">
          ← Back
        </Link>
        {mission.location && (
          <p className="text-muted text-sm mt-4">
            {mission.location} · {mission.dateContext}
          </p>
        )}
        <h1 className="text-white text-2xl font-bold mt-2">{mission.title}</h1>
        <p className="text-muted text-sm mt-1 line-clamp-2">{mission.description}</p>
        <span className="inline-block mt-4 bg-accent text-black text-xs font-bold px-2 py-1 rounded">
          Active Mission
        </span>
        <CountdownTimer
          value={formatCountdown(mission.countdownEndsAt)}
          className="mt-4 block"
        />
        <div className="h-2 bg-white/10 rounded-full mt-4 overflow-hidden">
          <div
            className="h-full bg-accent rounded-full transition-all"
            style={{ width: `${(mission.phase / 4) * 100}%` }}
          />
        </div>
      </div>
      <div className="px-6 pb-4">
        <Link
          href={`/missions/${id}/canvas`}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-black text-sm font-medium hover:bg-white/90"
        >
          Open canvas →
        </Link>
      </div>
      <div className="px-6 pb-24">
        <p className="text-muted text-sm mb-2">Related</p>
        <div className="flex gap-3 overflow-x-auto pb-2">
          {steps.slice(0, 3).map((s) => (
            <Link
              key={s.id}
              href={`/missions/${id}/steps`}
              className="w-32 h-20 rounded-xl bg-white/10 flex items-center justify-center shrink-0 hover:bg-white/20"
            >
              <span className="text-white font-bold">Step {s.order}</span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
