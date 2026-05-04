"use client";

import { AppShell } from "@/components/AppShell";
import { useBrain } from "@/lib/brain-context";
import Link from "next/link";

const TYPE_COLORS: Record<string, string> = {
  person: "#e99a4e", project: "#346886", topic: "#3eb293",
  tool: "#e8c03a", organization: "#d66dae", place: "#5faadf",
};

export default function ProfilePage() {
  const { stats, loading } = useBrain();

  return (
    <AppShell>
      <div className="h-full overflow-y-auto">
        <div className="max-w-[520px] mx-auto px-4 pt-8 pb-12">
          {/* Profile card */}
          <div className="rounded-3xl overflow-hidden bg-[#111] border border-white/[0.04]">
            {/* Hero */}
            <div className="relative h-[300px] flex flex-col justify-end p-8"
              style={{ background: "linear-gradient(135deg, #2d1b3d 0%, #1a1a2e 50%, #0f172a 100%)" }}>
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[160px] font-bold text-white/[0.06] select-none leading-none">D</div>
              <h1 className="text-5xl font-bold text-white relative z-10">Danyl</h1>
              <p className="text-white/40 text-sm mt-2 relative z-10">@danyl · Creator</p>
            </div>

            {/* Stats */}
            <div className="px-8 py-5 border-b border-white/[0.04]">
              <div className="flex items-center gap-6">
                <div>
                  <p className="text-white text-2xl font-bold">{loading ? "..." : stats?.totalThoughts ?? 0}</p>
                  <p className="text-white/30 text-xs">Thoughts</p>
                </div>
                <div>
                  <p className="text-white text-2xl font-bold">{loading ? "..." : Object.keys(stats?.types ?? {}).length}</p>
                  <p className="text-white/30 text-xs">Types</p>
                </div>
                <div>
                  <p className="text-white text-2xl font-bold">{loading ? "..." : (stats?.topTopics?.length ?? 0)}</p>
                  <p className="text-white/30 text-xs">Topics</p>
                </div>
                <div>
                  <p className="text-white text-2xl font-bold">{loading ? "..." : (stats?.topPeople?.length ?? 0)}</p>
                  <p className="text-white/30 text-xs">People</p>
                </div>
              </div>
            </div>

            {/* Type breakdown */}
            {stats && (
              <div className="px-8 py-5 space-y-3 border-b border-white/[0.04]">
                <p className="text-white/30 text-xs uppercase tracking-wider">Thought types</p>
                {Object.entries(stats.types).sort(([, a], [, b]) => b - a).map(([type, count]) => (
                  <div key={type} className="flex items-center justify-between">
                    <span className="text-white/60 text-sm capitalize">{type}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-24 h-1.5 bg-white/[0.04] rounded-full overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-purple-500/60 to-blue-500/60"
                          style={{ width: `${(count / stats.totalThoughts) * 100}%` }} />
                      </div>
                      <span className="text-white/30 text-xs w-8 text-right">{count}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Top people */}
            {stats && stats.topPeople.length > 0 && (
              <div className="px-8 py-5 space-y-3 border-b border-white/[0.04]">
                <p className="text-white/30 text-xs uppercase tracking-wider">Top people</p>
                <div className="flex flex-wrap gap-2">
                  {stats.topPeople.slice(0, 8).map((p) => (
                    <Link key={p.name} href={`/brain/entity/${encodeURIComponent(p.name)}`}
                      className="flex items-center gap-2 bg-white/[0.04] rounded-xl px-3 py-2 hover:bg-white/[0.08] transition-colors">
                      <div className="w-6 h-6 rounded-full bg-[#e99a4e] flex items-center justify-center text-white text-[10px] font-bold">{p.name[0]}</div>
                      <span className="text-white/70 text-xs">{p.name}</span>
                      <span className="text-white/20 text-[10px]">{p.count}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Config info */}
            <div className="px-8 py-5 space-y-2">
              <p className="text-white/30 text-xs uppercase tracking-wider">Connection</p>
              <p className="text-white/20 text-xs font-mono">Brain: Nexus via MCP</p>
              <p className="text-white/20 text-xs font-mono">AI: Claude subscription (Agent SDK)</p>
              <p className="text-white/20 text-xs font-mono">Server: localhost:3001</p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
