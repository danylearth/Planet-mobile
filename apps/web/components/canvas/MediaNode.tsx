"use client";

import { useCallback, useRef } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { useMissionCanvasStore } from "@/lib/mission-canvas-store";
import { NodeAssignee } from "./NodeAssignee";

export interface MediaNodeData {
  title?: string;
  mediaUrl?: string;
  assigneeId?: string;
  assigneeName?: string;
  assigneeAvatarUrl?: string;
  [key: string]: unknown;
}

export function MediaNode({ id, data, selected }: NodeProps & { data: MediaNodeData }) {
  const updateNodeData = useMissionCanvasStore((s) => s.updateNodeData);
  const urlInputRef = useRef<HTMLInputElement>(null);

  const onUrlSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const url = urlInputRef.current?.value.trim();
      if (url) updateNodeData(id, { mediaUrl: url });
    },
    [id, updateNodeData],
  );

  return (
    <div className={`group relative ${selected ? "ring-2 ring-white/30 rounded-[20px]" : ""}`}>
      <Handle type="target" position={Position.Left} className="!opacity-0 !pointer-events-none" />
      <Handle type="source" position={Position.Right} className="!opacity-0 !pointer-events-none" />
      <div className="w-[220px] rounded-[20px] border border-white/10 bg-white/[0.03] backdrop-blur-md overflow-hidden">
        {data.mediaUrl ? (
          <div className="relative w-full aspect-video bg-black/40">
            <img
              src={data.mediaUrl as string}
              alt={data.title as string ?? "Media"}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="w-full aspect-video bg-white/[0.02] flex items-center justify-center">
            <div className="text-center">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                className="mx-auto text-white/20 mb-2"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="9" cy="9" r="1.5" />
                <path d="M21 15l-5-5L5 21" />
              </svg>
              <form onSubmit={onUrlSubmit} className="nodrag nopan px-3">
                <input
                  ref={urlInputRef}
                  placeholder="Paste image URL..."
                  className="w-full bg-transparent text-white/50 text-xs text-center focus:outline-none placeholder:text-white/20"
                />
              </form>
            </div>
          </div>
        )}
        {data.title && (
          <div className="px-3 py-2">
            <p className="text-white/70 text-xs font-medium truncate">{data.title}</p>
          </div>
        )}
      </div>
      <NodeAssignee data={data} />
    </div>
  );
}
