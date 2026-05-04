"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { brainSearch, brainList, useBrain } from "@/lib/brain-context";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

/* ── Visual card gradients (Pinterest-style) ─────────────────────── */

const CARD_GRADIENTS = [
  "linear-gradient(160deg, #c27130 0%, #4a1a06 60%, #1a0a02 100%)",
  "linear-gradient(160deg, #1a5a7e 0%, #0a2540 60%, #060f1a 100%)",
  "linear-gradient(160deg, #7b3fa0 0%, #2a1050 60%, #120828 100%)",
  "linear-gradient(160deg, #2a8a5a 0%, #0a3a2a 60%, #041a12 100%)",
  "linear-gradient(160deg, #a03838 0%, #401212 60%, #1a0808 100%)",
  "linear-gradient(160deg, #1a7a8a 0%, #0a3040 60%, #061520 100%)",
  "linear-gradient(160deg, #8a7a1a 0%, #3a3008 60%, #1a1504 100%)",
  "linear-gradient(160deg, #3050a0 0%, #142050 60%, #0a1028 100%)",
  "linear-gradient(160deg, #a06030 0%, #3a2010 60%, #1a0f06 100%)",
  "linear-gradient(160deg, #5a2080 0%, #200a40 60%, #0f0620 100%)",
  "linear-gradient(160deg, #208060 0%, #0a3020 60%, #041510 100%)",
  "linear-gradient(160deg, #804040 0%, #301515 60%, #180a0a 100%)",
];

const TYPE_COLORS: Record<string, string> = {
  person: "#e99a4e",
  project: "#346886",
  topic: "#3eb293",
  tool: "#e8c03a",
  organization: "#d66dae",
  place: "#5faadf",
  note: "#8b7ec8",
  decision: "#e06060",
  plan: "#4ea0c8",
  task: "#5bc0a0",
  observation: "#a08060",
  idea: "#c070d0",
  reflection: "#6888b0",
};

/* ── Visual card heights for masonry variety ──────────────────────── */

const VISUAL_HEIGHTS = [
  "h-[260px]", "h-[320px]", "h-[220px]", "h-[360px]",
  "h-[280px]", "h-[240px]", "h-[340px]", "h-[200px]",
  "h-[300px]", "h-[250px]", "h-[380px]", "h-[230px]",
];

/* ── Night card text types ───────────────────────────────────────── */

const NIGHT_TYPES = new Set(["note", "reflection", "observation", "idea", ""]);

/** Decide if a thought renders as a night (text) card or visual card */
function isNightCard(thought: ParsedThought, index: number): boolean {
  // Text-heavy thoughts with content → night card
  if (thought.content.length > 60 && NIGHT_TYPES.has(thought.type)) return true;
  // Every 3rd card in a visual run becomes night for rhythm
  if (index % 4 === 2 && thought.content.length > 30) return true;
  return false;
}

/* ── Types ───────────────────────────────────────────────────────── */

interface ParsedThought {
  match: string;
  date: string;
  type: string;
  topics: string[];
  people: string[];
  title: string;
  content: string;
}

/* ── Parser ──────────────────────────────────────────────────────── */

function parseThoughts(text: string): ParsedThought[] {
  const blocks = text.split(/---\s*Result\s+\d+/);
  const results: ParsedThought[] = [];
  for (const block of blocks) {
    if (!block.trim() || block.startsWith("Found")) continue;
    const matchLine = block.match(/\((\d+\.?\d*%)\s*match\)/);
    const dateLine = block.match(/Captured:\s*(.+)/);
    const typeLine = block.match(/Type:\s*(\w+)/);
    const topicsLine = block.match(/Topics:\s*(.+)/);
    const peopleLine = block.match(/People:\s*(.+)/);
    const lines = block.split("\n").filter((l) => l.trim());
    let title = "";
    let contentStart = 0;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim().startsWith("#")) {
        title = lines[i].trim().replace(/^#+\s*/, "").slice(0, 100);
        contentStart = i + 1;
        break;
      }
    }
    if (!title) {
      const idx = lines.findIndex(
        (l) => !l.match(/^(Captured|Type|Topics|People|\(|id:)/i) && l.trim().length > 10,
      );
      if (idx >= 0) {
        title = lines[idx].trim().replace(/^#+\s*/, "").slice(0, 100);
        contentStart = idx + 1;
      }
    }
    const contentLines = lines
      .slice(contentStart)
      .filter((l) => !l.match(/^(Captured|Type|Topics|People|\(|id:)/i) && l.trim());
    const topics = topicsLine?.[1]?.split(",").map((t) => t.trim()).filter(Boolean) ?? [];
    const people = peopleLine?.[1]?.split(",").map((p) => p.trim()).filter((p) => p && p !== "[object Object]") ?? [];
    results.push({
      match: matchLine?.[1] ?? "",
      date: dateLine?.[1] ?? "",
      type: typeLine?.[1] ?? "",
      topics,
      people,
      title: title || "Untitled thought",
      content: contentLines.slice(0, 4).join(" ").trim().slice(0, 300),
    });
  }
  return results;
}

/** Parse the list endpoint (slightly different format) */
function parseListThoughts(text: string): ParsedThought[] {
  const blocks = text.split(/\n(?=\d+\.\s*\[)/);
  const results: ParsedThought[] = [];
  for (const block of blocks) {
    if (!block.trim()) continue;
    const typeLine = block.match(/\[(\w+)\]/);
    const topicsMatch = block.match(/\(([^)]+)\)/);
    const dateMatch = block.match(/\d+\/\d+\/\d{4}/);
    const peopleLine = block.match(/People:\s*(.+)/);
    const lines = block.split("\n").filter((l) => l.trim());
    let title = "";
    for (const line of lines) {
      const cleaned = line.replace(/^\d+\.\s*/, "").replace(/\[([^\]]*)\]\s*/, "").replace(/\([^)]*\)\s*\[[^\]]*\]/, "").trim();
      if (cleaned.length > 5) { title = cleaned.replace(/^[#\s]+/, "").slice(0, 120); break; }
    }
    if (!title) continue;
    const topics = topicsMatch?.[1]?.split(",").map((t) => t.trim()).filter(Boolean) ?? [];
    const people = peopleLine?.[1]?.split(",").map((p) => p.trim()).filter((p) => p && p !== "[object Object]") ?? [];
    const contentLines = lines.slice(1).filter((l) => !l.match(/^(id:|People:)/)).join(" ").trim().slice(0, 300);
    results.push({ match: "", date: dateMatch?.[0] ?? "", type: typeLine?.[1] ?? "", topics, people, title, content: contentLines });
  }
  return results;
}

/* ── Filter types ────────────────────────────────────────────────── */
type Filter = "all" | "people" | "topics" | "missions";

/* ── Night Card Component ────────────────────────────────────────── */

function NightCard({ thought }: { thought: ParsedThought }) {
  const typeColor = TYPE_COLORS[thought.type] ?? "#888";
  const initial = thought.title[0]?.toUpperCase() ?? "?";

  return (
    <div className="rounded-2xl overflow-hidden mb-3 break-inside-avoid bg-[#1c1c1e] border border-white/[0.06] group cursor-pointer hover:border-white/[0.12] transition-all">
      {/* Header: avatar + name */}
      <div className="flex items-center gap-2.5 px-4 pt-4 pb-2">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[11px] font-bold shrink-0"
          style={{ background: typeColor }}
        >
          {initial}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-white font-semibold text-sm leading-tight truncate">
            {thought.title}
          </h3>
          <p className="text-white/30 text-[11px]">@{thought.type || "thought"}</p>
        </div>
        {thought.match && (
          <span className="text-white/50 text-xs font-medium shrink-0">{thought.match}</span>
        )}
      </div>

      {/* Body text */}
      {thought.content && (
        <div className="px-4 pb-3">
          <p className="text-white/70 text-[13px] leading-relaxed line-clamp-4">
            {thought.content}
          </p>
        </div>
      )}

      {/* Timestamp + hashtag tags */}
      <div className="px-4 pb-2 flex items-center gap-2 flex-wrap">
        {thought.date && (
          <span className="text-white/20 text-[11px]">{thought.date}</span>
        )}
        {thought.topics.slice(0, 3).map((t) => (
          <span key={t} className="text-white/25 text-[11px]">#{t.replace(/\s+/g, "-")}</span>
        ))}
      </div>

      {/* People row */}
      {thought.people.length > 0 && (
        <div className="px-4 pb-2 flex items-center gap-1.5">
          {thought.people.slice(0, 3).map((p) => (
            <div
              key={p}
              className="w-5 h-5 rounded-full flex items-center justify-center text-white text-[8px] font-bold"
              style={{ background: TYPE_COLORS.person }}
            >
              {p[0]}
            </div>
          ))}
          <span className="text-white/20 text-[10px] ml-1">
            {thought.people.slice(0, 2).join(", ")}
          </span>
        </div>
      )}

      {/* Reply bar */}
      <div className="px-4 py-3 border-t border-white/[0.04] flex items-center gap-3">
        <div className="flex-1 bg-white/[0.04] rounded-full px-3 py-1.5 text-white/15 text-xs">
          Reply directly...
        </div>
        <button className="text-white/15 hover:text-white/40 transition-colors">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="12" cy="12" r="10" /><path d="M8 14s1.5 2 4 2 4-2 4-2" /><line x1="9" y1="9" x2="9.01" y2="9" /><line x1="15" y1="9" x2="15.01" y2="9" />
          </svg>
        </button>
        <button className="text-white/15 hover:text-orange-400/60 transition-colors text-sm">
          🔥
        </button>
      </div>
    </div>
  );
}

/* ── Visual Card Component ───────────────────────────────────────── */

function VisualCard({ thought, index }: { thought: ParsedThought; index: number }) {
  const gradient = CARD_GRADIENTS[index % CARD_GRADIENTS.length];
  const heightClass = VISUAL_HEIGHTS[index % VISUAL_HEIGHTS.length];
  const typeColor = TYPE_COLORS[thought.type] ?? TYPE_COLORS.note ?? "#888";
  const initial = thought.title[0]?.toUpperCase() ?? "?";
  const hasContent = thought.content.length > 20;

  return (
    <div
      className={`${heightClass} rounded-2xl overflow-hidden relative mb-3 group cursor-pointer break-inside-avoid`}
      style={{ background: gradient }}
    >
      {/* Large decorative initial */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[40%] text-[120px] font-bold text-white/[0.06] select-none leading-none pointer-events-none">
        {initial}
      </div>

      {/* Subtle type accent glow */}
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{ background: `radial-gradient(circle at 30% 70%, ${typeColor}40 0%, transparent 60%)` }}
      />

      {/* Hover overlay */}
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors pointer-events-none" />

      {/* Content overlay at bottom */}
      <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/60 via-black/30 to-transparent">
        <div className="flex items-center gap-2 mb-1">
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold border border-white/10"
            style={{ background: typeColor }}
          >
            {initial}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-white font-semibold text-sm leading-tight line-clamp-2">
              {thought.title}
            </h3>
            <p className="text-white/40 text-[11px]">@{thought.type || "thought"}</p>
          </div>
          <span className="text-white/80 text-sm font-semibold shrink-0">
            {thought.match
              ? thought.match
              : thought.topics.length > 0
                ? `${thought.topics.length}`
                : ""}
          </span>
        </div>

        {hasContent && (
          <p className="text-white/30 text-[11px] leading-relaxed line-clamp-2 mt-1">
            {thought.content}
          </p>
        )}

        {thought.topics.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {thought.topics.slice(0, 2).map((t) => (
              <span key={t} className="bg-white/[0.08] text-white/40 text-[9px] px-2 py-0.5 rounded-full">{t}</span>
            ))}
          </div>
        )}
      </div>

      {/* Date badge top-right */}
      {thought.date && (
        <div className="absolute top-3 right-3">
          <span className="text-white/20 text-[10px] bg-black/20 backdrop-blur-sm rounded-full px-2 py-0.5">
            {thought.date}
          </span>
        </div>
      )}

      {/* People badges top-left */}
      {thought.people.length > 0 && (
        <div className="absolute top-3 left-3 flex -space-x-1.5">
          {thought.people.slice(0, 3).map((p, j) => (
            <div
              key={p}
              className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[8px] font-bold border border-black/30"
              style={{ background: TYPE_COLORS.person, zIndex: 3 - j }}
            >
              {p[0]}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Main Component ──────────────────────────────────────────────── */

function SearchContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const { stats } = useBrain();

  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<ParsedThought[]>([]);
  const [browsing, setBrowsing] = useState<ParsedThought[]>([]);
  const [searching, setSearching] = useState(false);
  const [loadingBrowse, setLoadingBrowse] = useState(true);
  const [activeFilter, setActiveFilter] = useState<Filter>("all");
  const [federated, setFederated] = useState(false);

  useEffect(() => {
    async function loadRecent() {
      try {
        const text = await brainList({ limit: 30 });
        setBrowsing(parseListThoughts(text));
      } catch { /* silent */ }
      finally { setLoadingBrowse(false); }
    }
    loadRecent();
  }, []);

  const handleSearch = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      if (!query.trim()) return;
      setSearching(true);
      setResults([]);
      try {
        if (federated) {
          const resp = await fetch(`${API_BASE}/api/federation/search?q=${encodeURIComponent(query)}&limit=20`);
          const data = await resp.json();
          setResults(parseThoughts(data.text ?? ""));
        } else {
          const text = await brainSearch(query, 20);
          setResults(parseThoughts(text));
        }
      } catch (err) { console.error("Search failed:", err); }
      finally { setSearching(false); }
    },
    [query, federated],
  );

  useEffect(() => { if (initialQuery) handleSearch(); }, []);

  const hasSearched = results.length > 0;
  let displayThoughts = hasSearched ? results : browsing;

  if (activeFilter === "people") {
    displayThoughts = displayThoughts.filter((t) => t.people.length > 0 || t.type === "person");
  } else if (activeFilter === "topics") {
    displayThoughts = displayThoughts.filter((t) => t.topics.length > 0 || t.type === "topic");
  } else if (activeFilter === "missions") {
    displayThoughts = displayThoughts.filter((t) => t.type === "task" || t.type === "plan" || t.type === "decision");
  }

  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "people", label: "People" },
    { key: "topics", label: "Topics" },
    { key: "missions", label: "Missions" },
  ];

  return (
    <AppShell bg="#0a0a0a">
      <div className="h-full flex flex-col overflow-hidden">
        {/* ── Top bar ─────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-6 py-4 relative z-10 shrink-0">
          <div className="flex items-center gap-2 text-white">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="12" r="10" /><path d="M2 12h20" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
            <span className="text-lg font-bold tracking-tight">Planet</span>
          </div>

          <div className="flex items-center gap-2">
            <form onSubmit={handleSearch} className="relative">
              <div className="flex items-center bg-white/[0.08] backdrop-blur-md rounded-full pl-4 pr-1 py-1 border border-white/[0.06]">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="2" className="shrink-0">
                  <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text" value={query} onChange={(e) => setQuery(e.target.value)}
                  placeholder="Start Search"
                  className="bg-transparent text-white text-sm placeholder:text-white/40 px-3 py-1.5 focus:outline-none w-[180px]"
                />
                {query && (
                  <button type="submit" disabled={searching}
                    className="px-3 py-1 bg-white/10 rounded-full text-white/60 text-xs hover:bg-white/20 transition-colors">
                    {searching ? "..." : "Go"}
                  </button>
                )}
              </div>
            </form>

            {filters.slice(1).map((f) => (
              <button key={f.key}
                onClick={() => setActiveFilter(activeFilter === f.key ? "all" : f.key)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  activeFilter === f.key ? "bg-white text-black" : "bg-white/[0.08] text-white/70 hover:bg-white/[0.15]"
                }`}>
                {f.label}
              </button>
            ))}

            <button onClick={() => setFederated(!federated)}
              className={`px-3 py-2 rounded-full text-xs font-medium transition-colors ${
                federated ? "bg-purple-500/30 text-purple-300 border border-purple-500/30" : "bg-white/[0.04] text-white/30 hover:text-white/50"
              }`} title="Include federated peers">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="inline-block">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </button>
          </div>

          <Link href="/profile"
            className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-400 to-blue-500 flex items-center justify-center text-white text-sm font-bold">
            D
          </Link>
        </div>

        {/* ── Masonry grid (mixed visual + night cards) ───────── */}
        <div className="flex-1 overflow-y-auto px-4 pb-6">
          {(searching || loadingBrowse) && displayThoughts.length === 0 ? (
            <div className="flex items-center justify-center h-[60vh]">
              <div className="text-center">
                <div className="w-8 h-8 border-2 border-white/20 border-t-white/60 rounded-full animate-spin mx-auto mb-4" />
                <p className="text-white/30 text-sm">
                  {searching ? "Searching your brain..." : "Loading thoughts..."}
                </p>
              </div>
            </div>
          ) : displayThoughts.length === 0 ? (
            <div className="flex items-center justify-center h-[60vh]">
              <div className="text-center">
                <p className="text-white/30 text-sm">No thoughts found.</p>
                <p className="text-white/15 text-xs mt-2">Try a different search or filter.</p>
              </div>
            </div>
          ) : (
            <div style={{ columns: "4 240px", columnGap: "12px" }}>
              {displayThoughts.map((thought, i) =>
                isNightCard(thought, i) ? (
                  <NightCard key={i} thought={thought} />
                ) : (
                  <VisualCard key={i} thought={thought} index={i} />
                ),
              )}
            </div>
          )}
        </div>

        {/* ── Floating mic button (bottom-right) ──────────────── */}
        <Link href="/dot"
          className="fixed bottom-6 right-6 z-30 w-12 h-12 rounded-full bg-white/[0.1] backdrop-blur-xl border border-white/[0.08] flex items-center justify-center text-white/60 hover:text-white hover:bg-white/[0.2] transition-all shadow-2xl"
          title="Ask DOT">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" />
          </svg>
        </Link>
      </div>
    </AppShell>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <AppShell bg="#0a0a0a">
        <div className="flex items-center justify-center h-screen">
          <div className="w-8 h-8 border-2 border-white/20 border-t-white/60 rounded-full animate-spin" />
        </div>
      </AppShell>
    }>
      <SearchContent />
    </Suspense>
  );
}
