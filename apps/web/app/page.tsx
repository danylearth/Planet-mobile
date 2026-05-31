"use client";

import { useState } from "react";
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
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  return (
    <AppShell bg="url('/wallpaper.jpg') center/cover no-repeat, #0f172a">
      <TopBar
        onNotificationsClick={() => setNotificationsOpen((v) => !v)}
        notificationsActive={notificationsOpen}
      />

      {/* Loading / error — muted, centered, doesn't block the wallpaper */}
      {(loading || error) && (
        <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-0">
          {loading ? (
            <p className="text-white/20 text-sm">Connecting to your brain...</p>
          ) : (
            <div className="text-center pointer-events-auto">
              <p className="text-red-400 font-bold text-lg">Brain disconnected</p>
              <p className="text-white/30 text-sm mt-2">{error}</p>
              <button onClick={refresh} className="mt-4 px-4 py-2 bg-white/10 rounded-full text-white text-sm hover:bg-white/20">Retry</button>
            </div>
          )}
        </div>
      )}

      {/* Right — notification panel, single glass shell with divided rows */}
      {notificationsOpen && topPeople.length > 0 && (
        <div className="fixed right-6 top-20 w-72 z-10 bg-white/[0.06] backdrop-blur-2xl rounded-3xl border border-white/10 shadow-2xl shadow-black/40 ring-1 ring-inset ring-white/[0.06] overflow-hidden divide-y divide-white/10">
          {topPeople.slice(0, 3).map((person, i) => (
            <Link
              key={person.name}
              href={`/brain/entity/${encodeURIComponent(person.name)}`}
              className="flex items-center gap-4 p-4 hover:bg-white/[0.04] transition-colors"
            >
              <div className="relative shrink-0">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold text-lg"
                  style={{
                    background: Object.values(TYPE_COLORS)[i % 6],
                    WebkitMaskImage:
                      "radial-gradient(circle 16px at calc(100% - 6px) calc(100% - 6px), transparent 15px, black 16px)",
                    maskImage:
                      "radial-gradient(circle 16px at calc(100% - 6px) calc(100% - 6px), transparent 15px, black 16px)",
                  }}
                >
                  {person.name[0]}
                </div>
                <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-white text-slate-900 text-[11px] font-bold flex items-center justify-center shadow-md">
                  {person.count}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-white font-bold text-base truncate">{person.name}</span>
                  <span className="text-white/30 text-xs">·</span>
                  <span className="text-white/50 text-xs">{i === 0 ? "Now" : `${i * 10}m ago`}</span>
                </div>
                <p className="text-white/60 text-sm truncate mt-0.5">{person.count} mentions</p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Bottom cards — three full-width glass widgets */}
      <div className="absolute bottom-6 left-24 right-6 flex gap-4 z-10">
        <div className="flex-1 min-h-[300px] bg-white/[0.04] backdrop-blur-2xl rounded-3xl p-5 border border-white/10 shadow-2xl shadow-black/40 ring-1 ring-inset ring-white/[0.06]">
          <h3 className="text-white text-2xl font-bold pb-3 border-b border-white/10">
            Top <span className="text-white/40">Topics</span>
          </h3>
          <div className="flex flex-wrap gap-2 mt-4">
            {topTopics.map((t) => (
              <Link
                key={t.name}
                href={`/brain/search?q=${encodeURIComponent(t.name)}`}
                className="bg-white/[0.08] text-white/80 text-xs px-3 py-1.5 rounded-full hover:bg-white/[0.15] transition-colors"
              >
                {t.name} <span className="text-white/30">{t.count}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="flex-1 min-h-[300px] bg-white/[0.04] backdrop-blur-2xl rounded-3xl p-5 border border-white/10 shadow-2xl shadow-black/40 ring-1 ring-inset ring-white/[0.06]">
          <h3 className="text-white text-2xl font-bold pb-3 border-b border-white/10">
            Knowledge <span className="text-white/40">Graph</span>
          </h3>
          <div className="flex flex-wrap gap-2 mt-4">
            {Object.entries(TYPE_COLORS).map(([type, color]) => (
              <Link
                key={type}
                href="/brain/graph"
                className="flex items-center gap-2 bg-white/[0.04] rounded-xl px-3 py-2 hover:bg-white/[0.08] transition-colors"
              >
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
                <span className="text-white/70 text-xs capitalize">{type}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="flex-1 min-h-[300px] bg-white/[0.04] backdrop-blur-2xl rounded-3xl p-5 border border-white/10 shadow-2xl shadow-black/40 ring-1 ring-inset ring-white/[0.06]">
          <h3 className="text-white text-2xl font-bold pb-3 border-b border-white/10">
            Recent <span className="text-white/40">Activity</span>
          </h3>
          <div className="space-y-3 mt-4">
            {stats &&
              Object.entries(stats.types)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 4)
                .map(([type, count]) => (
                  <div key={type} className="flex items-center justify-between">
                    <span className="text-white/50 text-sm capitalize">{type}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-purple-500/80 to-blue-500/80"
                          style={{ width: `${Math.min(100, (count / (stats.totalThoughts || 1)) * 100)}%` }}
                        />
                      </div>
                      <span className="text-white/30 text-xs w-6 text-right">{count}</span>
                    </div>
                  </div>
                ))}
          </div>
        </div>
      </div>

      {/* Mic button — bottom right counterpart to "+" */}
      <button
        type="button"
        className="fixed bottom-6 right-6 z-[80] w-12 h-12 rounded-full bg-white text-black flex items-center justify-center shadow-2xl shadow-black/40 hover:scale-105 active:scale-95 transition-transform"
        title="Voice capture"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="9" y="2" width="6" height="12" rx="3" />
          <path d="M5 10v2a7 7 0 0 0 14 0v-2" />
          <line x1="12" y1="19" x2="12" y2="22" />
        </svg>
      </button>
    </AppShell>
  );
}
