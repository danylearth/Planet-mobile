"use client";

import Link from "next/link";
import { Handle, Position, type NodeProps } from "@xyflow/react";

export interface WidgetNodeData {
  prefix?: string;
  title: string;
  badgeCount?: number;
  href?: string;
  onAddNext?: (sourceId: string) => void;
}

export function WidgetNode({ id, data }: NodeProps & { data: WidgetNodeData }) {
  const body = (
    <div className="relative w-[210px] h-[200px] rounded-[28px] border border-white/10 bg-white/[0.03] backdrop-blur-md p-5 flex flex-col justify-end overflow-hidden hover:border-white/25 hover:bg-white/[0.05] transition-colors">
      {data.badgeCount !== undefined && (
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
    </div>
  );

  return (
    <div className="group relative">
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
    </div>
  );
}
