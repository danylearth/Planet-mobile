"use client";

import { useState } from "react";
import { useTimeline } from "@planet-earth/shared";
import { isSameLocalDay, minuteOfDay, todayKey, useNowTick } from "@/lib/use-now-tick";
import { AgentPresence } from "./AgentPresence";
import { DateSelector } from "./DateSelector";
import { TimelineCanvas } from "./TimelineCanvas";

export function TimeView() {
  const [date, setDate] = useState<string>(() => todayKey());
  const now = useNowTick(30_000);
  const { timeline, isLoading } = useTimeline(date);

  const nowMinute = isSameLocalDay(date, now) ? minuteOfDay(now) : null;

  return (
    <div className="h-full w-full relative overflow-hidden">
      {/* Top-left: date + agent presence */}
      <div className="absolute top-6 left-24 z-30 flex flex-col gap-3">
        <DateSelector date={date} onChange={setDate} />
        <AgentPresence agents={timeline?.activeAgents ?? []} />
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center text-white/30 text-sm">
          Loading timeline…
        </div>
      )}

      {/* Canvas */}
      {timeline && (
        <TimelineCanvas payload={timeline} nowMinute={nowMinute} />
      )}

      {/* Mic FAB bottom-right (matches mockup; no-op for phase 1) */}
      <button
        className="fixed bottom-6 right-6 z-[80] w-12 h-12 rounded-full bg-white/[0.06] border border-white/10 backdrop-blur-xl text-white/60 hover:text-white hover:bg-white/[0.10] transition-colors flex items-center justify-center shadow-2xl shadow-black/40"
        title="Voice capture"
        aria-label="Voice capture"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="9" y="3" width="6" height="12" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0" />
          <line x1="12" y1="18" x2="12" y2="22" />
          <line x1="9" y1="22" x2="15" y2="22" />
        </svg>
      </button>
    </div>
  );
}
