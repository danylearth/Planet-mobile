"use client";

import Link from "next/link";
import { useBrain } from "@/lib/brain-context";
import { AppShell } from "@/components/AppShell";
import { TopBar } from "@/components/TopBar";

const TYPE_COLORS: Record<string, string> = {
  person: "#e99a4e",
  project: "#346886",
  topic: "#3eb293",
  tool: "#e8c03a",
  organization: "#d66dae",
  place: "#5faadf",
};

export default function HomePage() {
  const { stats, loading, error, refresh } = useBrain();
  const topTopics = stats?.topTopics?.slice(0, 6) ?? [];
  const topPeople = stats?.topPeople?.slice(0, 4) ?? [];

  return (
    <AppShell bg="linear-gradient(135deg, #2d1b3d 0%, #1a1a2e 40%, #0f172a 100%)">
      {/* Ambient glow */}
      <div className="fixed top-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 70%)" }} />

      <TopBar />

      {/* Center hero */}
      <div className="flex-1 flex items-center justify-center min-h-[50vh] relative z-10">
        {loading ? (
          <p className="text-white/30 text-lg">Connecting to your brain...</p>
        ) : error ? (
          <div className="text-center">
            <p className="text-red-400 font-bold text-lg">Brain disconnected</p>
            <p className="text-white/30 text-sm mt-2">{error}</p>
            <button onClick={refresh} className="mt-4 px-4 py-2 bg-white/10 rounded-full text-white text-sm hover:bg-white/20">Retry</button>
          </div>
        ) : stats ? (
          <div className="text-center">
            <p className="text-white/25 text-xs uppercase tracking-[0.2em] mb-3">Your Brain</p>
            <p className="text-8xl font-bold text-white">{stats.totalThoughts}</p>
            <p className="text-white/30 text-base mt-1">thoughts captured</p>
            <div className="flex items-center justify-center gap-8 mt-8">
              {Object.entries(stats.types).sort(([, a], [, b]) => b - a).map(([type, count]) => (
                <div key={type} className="text-center">
                  <p className="text-white text-2xl font-semibold">{count}</p>
                  <p className="text-white/30 text-xs capitalize mt-0.5">{type}s</p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Right — people cards */}
      {topPeople.length > 0 && (
        <div className="fixed right-6 top-20 w-72 space-y-2 z-10">
          {topPeople.slice(0, 3).map((person, i) => (
            <Link key={person.name} href={`/brain/entity/${encodeURIComponent(person.name)}`}
              className="flex items-center gap-3 bg-white/[0.06] backdrop-blur-xl rounded-2xl p-3 hover:bg-white/[0.1] transition-colors border border-white/[0.04]">
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                style={{ background: Object.values(TYPE_COLORS)[i % 6] }}>
                {person.name[0]}
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-white font-medium text-sm">{person.name}</span>
                <p className="text-white/30 text-xs">{person.count} mentions</p>
              </div>
              <span className="w-6 h-6 rounded-full bg-purple-500/80 text-white text-[10px] font-bold flex items-center justify-center">{person.count}</span>
            </Link>
          ))}
        </div>
      )}

      {/* Bottom cards */}
      <div className="px-6 pb-6 flex gap-4 overflow-x-auto relative z-10" style={{ scrollbarWidth: "none" }}>
        <div className="shrink-0 w-80 bg-white/[0.06] backdrop-blur-xl rounded-2xl p-5 border border-white/[0.04]">
          <h3 className="text-white font-semibold">Top <span className="text-white/40">Topics</span></h3>
          <div className="flex flex-wrap gap-2 mt-4">
            {topTopics.map((t) => (
              <Link key={t.name} href={`/brain/search?q=${encodeURIComponent(t.name)}`}
                className="bg-white/[0.08] text-white/80 text-xs px-3 py-1.5 rounded-full hover:bg-white/[0.15] transition-colors">
                {t.name} <span className="text-white/30">{t.count}</span>
              </Link>
            ))}
          </div>
        </div>
        <div className="shrink-0 w-80 bg-white/[0.06] backdrop-blur-xl rounded-2xl p-5 border border-white/[0.04]">
          <h3 className="text-white font-semibold">Knowledge <span className="text-white/40">Graph</span></h3>
          <div className="flex flex-wrap gap-2 mt-4">
            {Object.entries(TYPE_COLORS).map(([type, color]) => (
              <Link key={type} href="/brain/graph" className="flex items-center gap-2 bg-white/[0.04] rounded-xl px-3 py-2 hover:bg-white/[0.08] transition-colors">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
                <span className="text-white/70 text-xs capitalize">{type}</span>
              </Link>
            ))}
          </div>
        </div>
        <div className="shrink-0 w-80 bg-white/[0.06] backdrop-blur-xl rounded-2xl p-5 border border-white/[0.04]">
          <h3 className="text-white font-semibold">Recent <span className="text-white/40">Activity</span></h3>
          <div className="space-y-3 mt-4">
            {stats && Object.entries(stats.types).sort(([, a], [, b]) => b - a).slice(0, 4).map(([type, count]) => (
              <div key={type} className="flex items-center justify-between">
                <span className="text-white/50 text-sm capitalize">{type}</span>
                <div className="flex items-center gap-2">
                  <div className="w-20 h-1.5 bg-white/[0.04] rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-purple-500/80 to-blue-500/80"
                      style={{ width: `${Math.min(100, (count / (stats.totalThoughts || 1)) * 100)}%` }} />
                  </div>
                  <span className="text-white/30 text-xs w-6 text-right">{count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <Link href="/dot" className="shrink-0 w-80 bg-gradient-to-br from-purple-500/15 to-blue-500/15 backdrop-blur-xl rounded-2xl p-5 border border-purple-500/10 hover:from-purple-500/25 hover:to-blue-500/25 transition-colors">
          <h3 className="text-white font-semibold">Ask <span className="text-purple-300">DOT</span></h3>
          <p className="text-white/30 text-sm mt-2">AI companion with full brain context.</p>
          <span className="mt-4 inline-block text-purple-300/80 text-sm">Start conversation →</span>
        </Link>
      </div>
    </AppShell>
  );
}
