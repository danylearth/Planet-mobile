"use client";

import { useMemo } from "react";

interface Props {
  date: string;
  onChange: (next: string) => void;
}

const MONTH_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function parseDate(d: string): Date {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(y!, (m ?? 1) - 1, day ?? 1);
}

function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function DateSelector({ date, onChange }: Props) {
  const d = useMemo(() => parseDate(date), [date]);
  const day = d.getDate();
  const month = MONTH_SHORT[d.getMonth()];

  const shift = (delta: number) => {
    const next = new Date(d);
    next.setDate(next.getDate() + delta);
    onChange(formatDate(next));
  };

  return (
    <div className="flex items-end gap-3 select-none">
      <div className="flex items-baseline gap-1">
        <span className="text-white text-[64px] leading-none font-bold tabular-nums tracking-tight">
          {String(day).padStart(2, "0")}
        </span>
        <span className="text-white/35 text-xs uppercase tracking-wider">{month}</span>
      </div>
      <div className="flex items-center gap-1 mb-2">
        <button
          onClick={() => shift(-1)}
          className="w-8 h-8 rounded-full bg-white/[0.04] border border-white/[0.08] text-white/40 hover:text-white hover:bg-white/[0.08] transition-colors flex items-center justify-center"
          title="Previous day"
          aria-label="Previous day"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <button
          onClick={() => shift(1)}
          className="w-8 h-8 rounded-full bg-white/[0.04] border border-white/[0.08] text-white/40 hover:text-white hover:bg-white/[0.08] transition-colors flex items-center justify-center"
          title="Next day"
          aria-label="Next day"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>
      <button
        onClick={() => onChange(formatDate(new Date()))}
        className="mb-2 ml-2 text-white/30 hover:text-white/70 transition-colors text-[11px] uppercase tracking-wider"
        title="Jump to today"
      >
        Today
      </button>
    </div>
  );
}
