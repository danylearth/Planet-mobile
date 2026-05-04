"use client";

import { useState } from "react";
import Image from "next/image";
import { AppShell } from "@/components/AppShell";
import { TopBar, type TopBarTab } from "@/components/TopBar";
import { useBrain } from "@/lib/brain-context";

type ProfileTab = "thoughts" | "skills" | "network" | "portfolio" | "inventory";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1542327897-d73f4005b533?auto=format&fit=crop&w=1600&q=80";

interface Skill {
  name: string;
  category: string;
  level: string;
  imageUrl: string;
}

const SKILLS: Skill[] = [
  {
    name: "Cinematography",
    category: "Visual storytelling",
    level: "Pro",
    imageUrl: "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=800&q=80",
  },
  {
    name: "AI Tooling",
    category: "Engineering",
    level: "Daily driver",
    imageUrl: "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=800&q=80",
  },
  {
    name: "Product Design",
    category: "Design",
    level: "Senior",
    imageUrl: "https://images.unsplash.com/photo-1559028012-481c04fa702d?auto=format&fit=crop&w=800&q=80",
  },
  {
    name: "Brand Direction",
    category: "Creative",
    level: "Pro",
    imageUrl: "https://images.unsplash.com/photo-1561070791-2526d30994b8?auto=format&fit=crop&w=800&q=80",
  },
  {
    name: "Knowledge Systems",
    category: "Open Brain",
    level: "Architect",
    imageUrl: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80",
  },
  {
    name: "Founder Ops",
    category: "Operating",
    level: "Hands-on",
    imageUrl: "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=800&q=80",
  },
];

export default function ProfilePage() {
  const [tab, setTab] = useState("thoughts" as ProfileTab);
  const { stats, loading } = useBrain();

  const noop = () => undefined;
  const tabs: TopBarTab[] = [
    { label: "Thoughts", onClick: () => setTab("thoughts"), active: tab === "thoughts" },
    { label: "Skills", onClick: () => setTab("skills"), active: tab === "skills" },
    { label: "Network", onClick: noop, active: tab === "network", disabled: true },
    { label: "Portfolio", onClick: noop, active: tab === "portfolio", disabled: true },
    { label: "Inventory", onClick: noop, active: tab === "inventory", disabled: true },
  ];

  return (
    <AppShell bg="#000">
      {/* Blurred zoomed background */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <Image
          src={HERO_IMAGE}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover scale-[1.4] blur-3xl opacity-60"
        />
        <div className="absolute inset-0 bg-black/40" />
      </div>

      <div className="relative z-10 flex flex-col h-screen">
        <TopBar tabs={tabs} />
        <div className="flex-1 min-h-0 px-4 pb-4 lg:pl-20 lg:pr-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-full">
            {/* Hero card */}
            <section className="lg:col-span-5 relative rounded-3xl overflow-hidden border border-white/[0.06] bg-black h-full min-h-[600px]">
              <Image
                src={HERO_IMAGE}
                alt="Profile portrait"
                fill
                priority
                sizes="(min-width: 1024px) 40vw, 100vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/30 to-black/85" />

              <div className="absolute left-8 right-8 bottom-24 z-10">
                <h1 className="text-white text-5xl font-bold leading-[1.05] tracking-tight">
                  Danyl<br />Goodall
                </h1>
                <p className="text-white/40 text-sm mt-2">@danylearth · Founder</p>
              </div>

              <div className="absolute left-6 right-6 bottom-6 z-10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-2">
                    <div className="w-10 h-10 rounded-full border-2 border-black bg-[#d52b1e] flex items-center justify-center text-white text-[9px] font-bold">NASA</div>
                    <div className="w-10 h-10 rounded-full border-2 border-black bg-white flex items-center justify-center text-[#004B93] text-[8px] font-extrabold">PEPSI</div>
                  </div>
                  <div>
                    <p className="text-white text-lg font-bold leading-none">$3,484</p>
                    <p className="text-white/40 text-xs mt-1">Supporters</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" className="px-5 py-2.5 rounded-full bg-white text-black text-sm font-semibold hover:bg-white/90 transition-colors">Support</button>
                  <button type="button" className="px-5 py-2.5 rounded-full bg-white/10 backdrop-blur-md text-white text-sm font-medium border border-white/10 hover:bg-white/15 transition-colors">Chat</button>
                </div>
              </div>
            </section>

            {/* Right panel */}
            <section className="lg:col-span-7 rounded-3xl border border-white/[0.06] bg-black/30 backdrop-blur-xl p-6 h-full min-h-[600px] overflow-y-auto">
              {tab === "thoughts" ? (
                <ThoughtsPanel loading={loading} stats={stats} />
              ) : tab === "skills" ? (
                <SkillsPanel skills={SKILLS} />
              ) : (
                <ComingSoon label={tab.charAt(0).toUpperCase() + tab.slice(1)} />
              )}
            </section>
          </div>
        </div>
      </div>

      {/* Floating mic button (static) */}
      <button
        type="button"
        onClick={noop}
        className="fixed bottom-6 right-6 z-[80] w-12 h-12 rounded-full bg-white text-black flex items-center justify-center shadow-2xl shadow-black/40 hover:scale-105 active:scale-95 transition-transform"
        title="Voice capture"
        aria-label="Voice capture"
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

function ThoughtsPanel({ loading, stats }: { loading: boolean; stats: ReturnType<typeof useBrain>["stats"] }) {
  if (loading) return <p className="text-white/30 text-sm">Loading thoughts…</p>;
  if (!stats) return <p className="text-white/30 text-sm">No brain data available.</p>;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-white/30 text-xs uppercase tracking-[0.2em] mb-3">Your Brain</p>
        <p className="text-6xl font-bold text-white">{stats.totalThoughts}</p>
        <p className="text-white/40 text-sm mt-1">thoughts captured</p>
      </div>

      <div>
        <p className="text-white/30 text-xs uppercase tracking-wider mb-3">By type</p>
        <div className="space-y-2">
          {Object.entries(stats.types).sort(([, a], [, b]) => b - a).map(([type, count]) => (
            <div key={type} className="flex items-center justify-between">
              <span className="text-white/60 text-sm capitalize">{type}</span>
              <div className="flex items-center gap-3">
                <div className="w-32 h-1.5 bg-white/[0.04] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-purple-500/60 to-blue-500/60"
                    style={{ width: `${(count / stats.totalThoughts) * 100}%` }}
                  />
                </div>
                <span className="text-white/30 text-xs w-8 text-right">{count}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="text-white/30 text-xs uppercase tracking-wider mb-3">Top topics</p>
        <div className="flex flex-wrap gap-2">
          {stats.topTopics.slice(0, 8).map((t) => (
            <span key={t.name} className="bg-white/[0.06] text-white/70 text-xs px-3 py-1.5 rounded-full">
              {t.name} <span className="text-white/30">{t.count}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function SkillsPanel({ skills }: { skills: Skill[] }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
      {skills.map((s) => (
        <div
          key={s.name}
          className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-white/[0.06] bg-black"
        >
          <Image
            src={s.imageUrl}
            alt={s.name}
            fill
            sizes="(min-width: 1024px) 18vw, 45vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4">
            <p className="text-white/50 text-[10px] uppercase tracking-[0.15em]">{s.category}</p>
            <p className="text-white font-semibold text-base mt-0.5">{s.name}</p>
            <p className="text-white/40 text-xs mt-1">{s.level}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function ComingSoon({ label }: { label: string }) {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center">
      <p className="text-white/30 text-xs uppercase tracking-[0.2em] mb-3">{label}</p>
      <p className="text-white/50 text-lg">Coming soon.</p>
    </div>
  );
}
