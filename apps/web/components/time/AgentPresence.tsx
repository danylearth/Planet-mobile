"use client";

import type { TimelineAgentPresence } from "@planet-earth/shared";

interface Props {
  agents: TimelineAgentPresence[];
}

export function AgentPresence({ agents }: Props) {
  if (agents.length === 0) return null;
  return (
    <div className="flex items-center gap-2">
      {agents.slice(0, 4).map((a) => (
        <div
          key={a.id}
          className="w-6 h-6 rounded-full border border-dashed border-white/30 flex items-center justify-center"
          title={`${a.displayName} active`}
        >
          <div className="w-1 h-1 rounded-full bg-white/40 animate-pulse" />
        </div>
      ))}
    </div>
  );
}
