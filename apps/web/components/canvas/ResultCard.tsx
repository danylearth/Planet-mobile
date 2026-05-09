"use client";

import Image from "next/image";
import type { AgentResult } from "@planet-earth/shared";

const KIND_COLORS: Record<AgentResult["kind"], string> = {
  person: "#e99a4e",
  location: "#5faadf",
  content: "#a78bfa",
  media: "#ec4899",
  reference: "#3eb293",
  generic: "#9ca3af",
};

const KIND_ICONS: Record<AgentResult["kind"], string> = {
  person: "\u{1F464}",
  location: "\u{1F4CD}",
  content: "\u{1F4C4}",
  media: "\u{1F3AC}",
  reference: "\u{1F517}",
  generic: "✦",
};

interface ResultCardProps {
  result: AgentResult;
  /** Full-screen mode for Tinder selector */
  fullScreen?: boolean;
  /** Source node title */
  sourceNode?: string;
  onApprove?: () => void;
  onReject?: () => void;
}

export function ResultCard({ result, fullScreen, sourceNode, onApprove, onReject }: ResultCardProps) {
  const color = KIND_COLORS[result.kind];

  if (fullScreen) {
    return (
      <div className="w-full h-full flex flex-col bg-[#0a0a12] rounded-3xl overflow-hidden border border-white/[0.08]">
        {/* Image / hero area */}
        <div
          className="relative flex-shrink-0 h-[45%] flex items-center justify-center"
          style={{
            background: result.imageUrl
              ? undefined
              : `linear-gradient(135deg, ${color}30, ${color}10)`,
          }}
        >
          {result.imageUrl ? (
            <Image
              src={result.imageUrl}
              alt={result.title}
              fill
              className="object-cover"
              unoptimized
            />
          ) : (
            <span className="text-7xl">{KIND_ICONS[result.kind]}</span>
          )}

          {/* Kind badge */}
          <div
            className="absolute top-4 left-4 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider"
            style={{ backgroundColor: `${color}30`, color }}
          >
            {result.kind}
          </div>

          {/* Source node */}
          {sourceNode && (
            <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-black/40 backdrop-blur text-white/60 text-[11px]">
              {sourceNode}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 p-6 flex flex-col">
          <h2 className="text-white text-2xl font-bold">{result.title}</h2>
          {result.subtitle && (
            <p className="text-white/50 text-sm mt-1">{result.subtitle}</p>
          )}
          <p className="text-white/70 text-[15px] leading-relaxed mt-4 flex-1 overflow-y-auto">
            {result.body}
          </p>

          {/* Meta pills */}
          {result.meta && Object.keys(result.meta).length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-4">
              {Object.entries(result.meta).slice(0, 6).map(([key, val]) => (
                <span
                  key={key}
                  className="px-2.5 py-1 rounded-full bg-white/[0.06] text-white/40 text-[11px]"
                >
                  {key}: {typeof val === "string" ? val : JSON.stringify(val)}
                </span>
              ))}
            </div>
          )}

          {/* Decision buttons */}
          {onApprove && onReject && (
            <div className="flex items-center justify-center gap-6 mt-6 pt-4 border-t border-white/[0.06]">
              <button
                type="button"
                onClick={onReject}
                className="w-14 h-14 rounded-full border-2 border-red-500/40 text-red-400 flex items-center justify-center hover:bg-red-500/10 transition-colors"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
              <button
                type="button"
                onClick={onApprove}
                className="w-14 h-14 rounded-full border-2 border-emerald-500/40 text-emerald-400 flex items-center justify-center hover:bg-emerald-500/10 transition-colors"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="4 12 10 18 20 6" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Compact card mode (for panel list)
  return (
    <div className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.06] transition-colors">
      {/* Thumbnail */}
      <div
        className="flex-shrink-0 w-12 h-12 rounded-lg flex items-center justify-center"
        style={{ background: `linear-gradient(135deg, ${color}30, ${color}10)` }}
      >
        {result.imageUrl ? (
          <Image
            src={result.imageUrl}
            alt={result.title}
            width={48}
            height={48}
            className="rounded-lg object-cover"
            unoptimized
          />
        ) : (
          <span className="text-xl">{KIND_ICONS[result.kind]}</span>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-white/85 text-[13px] font-medium truncate">{result.title}</p>
          {result.decision === true && <span className="text-emerald-400 text-[10px]">{"✓"}</span>}
          {result.decision === false && <span className="text-red-400 text-[10px]">{"✕"}</span>}
        </div>
        {result.subtitle && (
          <p className="text-white/40 text-[11px] truncate">{result.subtitle}</p>
        )}
        <p className="text-white/50 text-[11px] leading-snug mt-1 line-clamp-2">{result.body}</p>
      </div>

      <span
        className="flex-shrink-0 w-2 h-2 rounded-full mt-1.5"
        style={{ backgroundColor: color }}
      />
    </div>
  );
}
