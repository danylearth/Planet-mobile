"use client";

import Link from "next/link";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { NodeAssignee } from "./NodeAssignee";

export interface MapNodeData {
  title: string;
  prefix?: string;
  href?: string;
  mapImage?: string;
  onAddNext?: (sourceId: string) => void;
  assigneeId?: string;
  assigneeName?: string;
  assigneeAvatarUrl?: string;
  [key: string]: unknown;
}

export function MapNode({ id, data, selected }: NodeProps & { data: MapNodeData }) {
  return (
    <div className={`group relative ${selected ? "ring-2 ring-white/30 rounded-[28px]" : ""}`}>
      <Handle type="target" position={Position.Left} className="!opacity-0 !pointer-events-none" />
      <Handle type="source" position={Position.Right} className="!opacity-0 !pointer-events-none" />
      <div className="relative w-[230px] h-[270px] rounded-[28px] border border-white/15 overflow-hidden bg-[#0a0f14]">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-90"
          style={{
            backgroundImage: data.mapImage
              ? `url(${data.mapImage})`
              : "radial-gradient(circle at 50% 40%, #1a3550 0%, #0a1628 60%, #050a14 100%)",
          }}
          aria-label="Location map"
          role="img"
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,transparent_30%,rgba(0,0,0,0.6)_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/80 border border-white/30 flex items-center justify-center">
          <span className="text-amber-400 text-base">&#9733;</span>
        </div>
        {data.href ? (
          <Link
            href={data.href}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 px-5 py-2 rounded-full bg-[#0c1a2c]/80 border border-white/15 text-white text-sm font-medium backdrop-blur hover:bg-[#0c1a2c]"
          >
            Finde a Location
          </Link>
        ) : (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-5 py-2 rounded-full bg-[#0c1a2c]/80 border border-white/15 text-white text-sm font-medium">
            Finde a Location
          </div>
        )}
      </div>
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
