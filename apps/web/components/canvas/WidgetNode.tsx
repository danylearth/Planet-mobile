"use client";

import Link from "next/link";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { NodeAgent } from "@planet-earth/shared";
import { NodeAssignee } from "./NodeAssignee";

export interface WidgetNodeData {
  prefix?: string;
  title: string;
  badgeCount?: number;
  href?: string;
  onAddNext?: (sourceId: string) => void;
  onRunAgent?: (nodeId: string) => void;
  onViewResults?: (nodeId: string) => void;
  assigneeId?: string;
  assigneeName?: string;
  assigneeAvatarUrl?: string;
  agent?: NodeAgent;
  [key: string]: unknown;
}

export function WidgetNode({ id, data, selected }: NodeProps & { data: WidgetNodeData }) {
  const agent = data.agent as NodeAgent | undefined;
  const hasResults = agent && agent.results && agent.results.length > 0;
  const unseenCount = agent?.unseenCount ?? 0;

  const statusColor =
    agent?.status === "running" ? "bg-amber-400 animate-pulse"
    : agent?.status === "complete" ? "bg-emerald-400"
    : agent?.status === "error" ? "bg-red-400"
    : "bg-white/20";

  const body = (
    <div className="relative w-[210px] h-[200px] rounded-[28px] border border-white/10 bg-white/[0.03] backdrop-blur-md p-5 flex flex-col justify-end overflow-hidden hover:border-white/25 hover:bg-white/[0.05] transition-colors">
      {/* Agent status dot */}
      {agent && (
        <div className={`absolute top-3.5 left-3.5 w-2.5 h-2.5 rounded-full ${statusColor}`} />
      )}

      {/* Results badge — shows unseen count or total */}
      {hasResults && (
        <div className={`absolute top-3 right-3 w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold ${
          unseenCount > 0 ? "bg-white text-black" : "bg-white/20 text-white/60"
        }`}>
          {unseenCount > 0 ? unseenCount : agent!.results.length}
        </div>
      )}

      {/* Fallback: non-agent badge */}
      {!hasResults && data.badgeCount !== undefined && (
        <div className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white text-black text-xs font-semibold flex items-center justify-center">
          {data.badgeCount}
        </div>
      )}

      {data.prefix && (
        <p className="text-white/50 text-sm font-light leading-tight">{data.prefix}</p>
      )}
      <h3 className="text-white text-2xl font-semibold leading-tight mt-1">
        {data.title}
      </h3>

      {/* Agent action buttons */}
      {agent && (
        <div className="flex gap-1.5 mt-2">
          {agent.status === "idle" && (
            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); data.onRunAgent?.(id); }}
              className="nodrag px-2.5 py-1 rounded-full bg-white/10 text-white/60 text-[10px] font-medium hover:bg-white/20 hover:text-white transition-colors"
            >
              Run ▸
            </button>
          )}
          {agent.status === "running" && (
            <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-medium">
              Running...
            </span>
          )}
          {hasResults && (
            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); data.onViewResults?.(id); }}
              className="nodrag px-2.5 py-1 rounded-full bg-white/10 text-white/60 text-[10px] font-medium hover:bg-white/20 hover:text-white transition-colors"
            >
              Results
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className={`group relative ${selected ? "ring-2 ring-white/30 rounded-[28px]" : ""}`}>
      <Handle type="target" position={Position.Left} className="!opacity-0 !pointer-events-none" />
      <Handle type="source" position={Position.Right} className="!opacity-0 !pointer-events-none" />
      {data.href ? <Link href={data.href}>{body}</Link> : body}
      {data.onAddNext && (
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            data.onAddNext?.(id);
          }}
          title="Add next step"
          className="nodrag absolute top-1/2 -translate-y-1/2 -right-12 w-9 h-9 rounded-full bg-white/10 backdrop-blur border border-white/15 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-white/20 transition-opacity"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      )}
      <NodeAssignee data={data} />
    </div>
  );
}
