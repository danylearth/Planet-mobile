"use client";

import type { TimelineEvent } from "@planet-earth/shared";

interface Props {
  event: TimelineEvent;
  leftPercent: number;
  widthPercent: number;
}

function formatTimeRange(startAt: string, endAt: string): string {
  const fmt = (iso: string) => {
    const d = new Date(iso);
    let h = d.getHours();
    const m = d.getMinutes();
    const ap = h >= 12 ? "pm" : "am";
    h = h % 12 || 12;
    return `${h}:${String(m).padStart(2, "0")} ${ap}`;
  };
  return `${fmt(startAt)} - ${fmt(endAt)}`;
}

export function MissionBracket({ event, leftPercent, widthPercent }: Props) {
  return (
    <div
      className="absolute pointer-events-none z-20"
      style={{
        left: `${leftPercent}%`,
        width: `${widthPercent}%`,
        top: "30%",
        bottom: "12%",
      }}
    >
      {/* Top horizontal cap */}
      <div className="absolute top-0 left-0 right-0 h-px bg-white/40" />
      {/* Left vertical with bullet dots */}
      <div className="absolute top-0 bottom-0 left-0 w-px bg-white/40" />
      <div className="absolute -left-[3px] top-0 w-[7px] h-[7px] rounded-full bg-accent" />
      <div className="absolute -left-[3px] top-1/3 w-[7px] h-[7px] rounded-full bg-accent" />
      <div className="absolute -left-[3px] top-2/3 w-[7px] h-[7px] rounded-full bg-accent" />

      {/* Right vertical (no bullets, lighter) */}
      <div className="absolute top-0 bottom-0 right-0 w-px bg-white/15" />

      {/* Card — text extends to the right of the bracket, fixed width so it doesn't wrap */}
      <div
        className="absolute left-3 top-2 pointer-events-auto whitespace-nowrap"
        style={{ width: "220px" }}
      >
        <h3 className="text-white text-[15px] font-semibold leading-tight">
          {event.title}
        </h3>
        {event.distanceKm !== undefined && (
          <p className="text-white/45 text-xs mt-1">
            {event.distanceKm} km away
          </p>
        )}
        <p className="text-white/45 text-xs mt-0.5">
          {formatTimeRange(event.startAt, event.endAt)}
        </p>
      </div>
    </div>
  );
}
