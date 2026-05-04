"use client";

import Link from "next/link";

const TYPE_COLORS: Record<string, string> = {
  person: "#e99a4e", project: "#346886", topic: "#3eb293",
  tool: "#e8c03a", organization: "#d66dae", place: "#5faadf",
  note: "#8b7ec8", decision: "#e06060", plan: "#4ea0c8",
  task: "#5bc0a0", observation: "#a08060", idea: "#c070d0",
  reflection: "#6888b0", reference: "#7a8a9a",
};

/* Rich gradient backgrounds for the related cards at the bottom */
const CARD_BG: Record<string, string> = {
  person: "linear-gradient(145deg, #1a1210 0%, #2a1508 40%, #1a0a04 100%)",
  project: "linear-gradient(145deg, #0c1420 0%, #0a2040 40%, #060f1a 100%)",
  topic: "linear-gradient(145deg, #0c1a16 0%, #0a2a1a 40%, #041a12 100%)",
  tool: "linear-gradient(145deg, #1a1808 0%, #2a2008 40%, #1a1504 100%)",
  organization: "linear-gradient(145deg, #1a0c18 0%, #2a0a20 40%, #0f0620 100%)",
  place: "linear-gradient(145deg, #0c1420 0%, #0a2040 40%, #061520 100%)",
};

/* Hero gradient for the big visual area */
const HERO_GRADIENTS: Record<string, string> = {
  person: "linear-gradient(180deg, #e99a4e20 0%, #e99a4e08 40%, #14141600 80%)",
  project: "linear-gradient(180deg, #34688620 0%, #34688608 40%, #14141600 80%)",
  topic: "linear-gradient(180deg, #3eb29320 0%, #3eb29308 40%, #14141600 80%)",
  tool: "linear-gradient(180deg, #e8c03a20 0%, #e8c03a08 40%, #14141600 80%)",
  organization: "linear-gradient(180deg, #d66dae20 0%, #d66dae08 40%, #14141600 80%)",
  place: "linear-gradient(180deg, #5faadf20 0%, #5faadf08 40%, #14141600 80%)",
  note: "linear-gradient(180deg, #8b7ec820 0%, #8b7ec808 40%, #14141600 80%)",
  decision: "linear-gradient(180deg, #e0606020 0%, #e0606008 40%, #14141600 80%)",
  plan: "linear-gradient(180deg, #4ea0c820 0%, #4ea0c808 40%, #14141600 80%)",
  task: "linear-gradient(180deg, #5bc0a020 0%, #5bc0a008 40%, #14141600 80%)",
  idea: "linear-gradient(180deg, #c070d020 0%, #c070d008 40%, #14141600 80%)",
  observation: "linear-gradient(180deg, #a0806020 0%, #a0806008 40%, #14141600 80%)",
  reflection: "linear-gradient(180deg, #6888b020 0%, #6888b008 40%, #14141600 80%)",
  reference: "linear-gradient(180deg, #7a8a9a20 0%, #7a8a9a08 40%, #14141600 80%)",
};

export interface ThoughtData {
  match: string;
  date: string;
  type: string;
  topics: string[];
  people: string[];
  title: string;
  content: string;
}

interface Props {
  thought: ThoughtData;
  onClose: () => void;
}

export function ThoughtDetailModal({ thought, onClose }: Props) {
  const typeColor = TYPE_COLORS[thought.type] ?? "#888";
  const initial = thought.title[0]?.toUpperCase() ?? "?";
  const heroGradient = HERO_GRADIENTS[thought.type] ?? HERO_GRADIENTS.note;

  // Collect all related items (people + topics) for the bottom cards
  const relatedItems: { name: string; type: "person" | "topic"; color: string }[] = [];
  for (const p of thought.people.filter((p) => p && p !== "[object Object]").slice(0, 3)) {
    relatedItems.push({ name: p, type: "person", color: TYPE_COLORS.person });
  }
  for (const t of thought.topics.slice(0, 3 - relatedItems.length)) {
    relatedItems.push({ name: t, type: "topic", color: TYPE_COLORS.topic });
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Backdrop — blur but let UI show through */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-xl" />

      {/* Card — wider, taller, more immersive */}
      <div className="relative w-[560px] max-w-[94vw] max-h-[90vh] overflow-y-auto rounded-3xl bg-[#111113] border border-white/[0.05] shadow-2xl">

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 z-10 w-9 h-9 rounded-full bg-white/[0.06] flex items-center justify-center text-white/40 hover:text-white hover:bg-white/[0.12] transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {/* Hero area — tall, dramatic, like the Ferrari image area */}
        <div className="relative h-[320px] flex items-center justify-center overflow-hidden rounded-t-3xl">
          {/* Multi-layer ambient glow */}
          <div className="absolute inset-0" style={{ background: heroGradient }} />
          <div
            className="absolute inset-0 opacity-30"
            style={{
              background: `radial-gradient(circle at 50% 40%, ${typeColor}25 0%, transparent 60%)`,
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#111113]/20 to-[#111113]" />

          {/* Giant decorative initial — like a product shot silhouette */}
          <div
            className="text-[220px] font-black text-white/[0.06] select-none leading-none tracking-tighter"
            style={{
              textShadow: `0 0 120px ${typeColor}15`,
            }}
          >
            {initial}
          </div>

          {/* Accent ring */}
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[240px] h-[240px] rounded-full border pointer-events-none opacity-10"
            style={{ borderColor: typeColor }}
          />
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[180px] h-[180px] rounded-full border pointer-events-none opacity-[0.06]"
            style={{ borderColor: typeColor }}
          />
        </div>

        {/* Content section */}
        <div className="px-8 pb-8 -mt-6 relative">
          {/* Type badge + handle — like @ferrari in the mockup */}
          <div className="flex items-center justify-center gap-2.5 mb-4">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold shadow-lg"
              style={{ background: typeColor }}
            >
              {initial}
            </div>
            <span className="text-white/40 text-sm font-medium">@{thought.type || "thought"}</span>
          </div>

          {/* Title — large and bold like "Ferrari f8" */}
          <h1 className="text-white text-[32px] font-bold text-center leading-[1.15] tracking-tight">
            {thought.title}
          </h1>

          {/* Stats line — like the price "$583,278" in the mockup */}
          <div className="flex items-center justify-center gap-3 mt-3">
            {thought.match && (
              <span className="text-white/50 text-sm font-medium">{thought.match} match</span>
            )}
            {thought.date && (
              <span className="text-white/30 text-sm">{thought.date}</span>
            )}
            {thought.topics.length > 0 && (
              <span className="text-white/30 text-sm">{thought.topics.length} topics</span>
            )}
          </div>

          {/* Content preview — only if there's content */}
          {thought.content && (
            <div className="mt-6 bg-white/[0.03] rounded-2xl p-5 border border-white/[0.04]">
              <p className="text-white/55 text-[13px] leading-relaxed">{thought.content}</p>
            </div>
          )}

          {/* Related cards — rich gradient cards like in the mockup */}
          {relatedItems.length > 0 && (
            <div className="mt-6 grid grid-cols-3 gap-3">
              {relatedItems.map((item) => {
                const href = item.type === "person"
                  ? `/brain/entity/${encodeURIComponent(item.name)}`
                  : `/brain/search?q=${encodeURIComponent(item.name)}`;
                const bg = CARD_BG[item.type === "person" ? "person" : "topic"] ?? CARD_BG.topic;

                return (
                  <Link
                    key={`${item.type}-${item.name}`}
                    href={href}
                    onClick={(e) => e.stopPropagation()}
                    className="rounded-2xl overflow-hidden p-4 pb-5 hover:brightness-125 transition-all group/card relative min-h-[140px] flex flex-col justify-between border border-white/[0.04]"
                    style={{ background: bg }}
                  >
                    {/* Colored edge glow at bottom */}
                    <div
                      className="absolute bottom-0 left-0 right-0 h-[2px] opacity-40"
                      style={{ background: item.color }}
                    />

                    {/* Avatar cluster */}
                    <div className="flex -space-x-2 mb-auto">
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold border-2 border-black/30 shadow-lg"
                        style={{ background: item.color }}
                      >
                        {item.name[0]?.toUpperCase()}
                      </div>
                      {/* Ghost second avatar for visual depth */}
                      <div
                        className="w-10 h-10 rounded-full border-2 border-black/30 opacity-30"
                        style={{ background: `${item.color}60` }}
                      />
                    </div>

                    {/* Label */}
                    <div className="mt-3">
                      <h4 className="text-white text-[13px] font-semibold leading-tight line-clamp-2">
                        {item.name}
                      </h4>
                      <p className="text-white/25 text-[11px] mt-1 capitalize">{item.type}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
