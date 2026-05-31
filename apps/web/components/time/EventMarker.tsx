"use client";

import type { TimelineAction, TimelineEvent } from "@planet-earth/shared";

interface ActionMarkerProps {
  action: TimelineAction;
  leftPercent: number;
  topPercent: number;
}

export function ActionMarker({ action, leftPercent, topPercent }: ActionMarkerProps) {
  const isAgent = action.actor === "agent";
  return (
    <div
      className="absolute -translate-x-1/2 -translate-y-1/2 group z-10"
      style={{ left: `${leftPercent}%`, top: `${topPercent}%` }}
    >
      <div
        className={`w-2.5 h-2.5 rounded-full transition-transform group-hover:scale-150 ${
          isAgent
            ? "bg-transparent border border-white/70"
            : "bg-white/80 border border-white/80"
        }`}
        title={`${action.actor === "agent" ? action.agentName ?? "Agent" : "You"} • ${action.title}`}
      />
      <div className="absolute left-3 top-1/2 -translate-y-1/2 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity bg-black/85 backdrop-blur-md rounded-md border border-white/10 px-2 py-1 text-[10px] text-white/80 pointer-events-none z-20">
        {isAgent ? `${action.agentName ?? "Agent"}: ` : "You: "}
        {action.title}
      </div>
    </div>
  );
}

interface EventMarkerProps {
  event: TimelineEvent;
  leftPercent: number;
  widthPercent: number;
}

export function EventMarker({ event, leftPercent, widthPercent }: EventMarkerProps) {
  const isCall = event.kind === "scheduled-call";
  return (
    <div
      className="absolute group z-10"
      style={{
        left: `${leftPercent}%`,
        width: `${widthPercent}%`,
        bottom: "60px",
      }}
    >
      <div
        className={`h-1 rounded-full transition-all group-hover:h-1.5 ${
          isCall ? "bg-accent/70" : "bg-accent/40"
        }`}
      />
      <div className="absolute left-1/2 -translate-x-1/2 -top-1 w-2 h-2 rounded-full bg-accent shadow-[0_0_8px_rgba(255,215,0,0.8)]" />
      <div className="absolute left-0 -top-7 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity bg-black/85 backdrop-blur-md rounded-md border border-white/10 px-2 py-1 text-[10px] text-white/80 pointer-events-none">
        {event.title}
      </div>
    </div>
  );
}
