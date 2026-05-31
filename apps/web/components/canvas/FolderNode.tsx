"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { NodeAssignee } from "./NodeAssignee";

export interface FolderNodeData {
  title?: string;
  childCanvasId?: string;
  badgeCount?: number;
  assigneeId?: string;
  assigneeName?: string;
  assigneeAvatarUrl?: string;
  [key: string]: unknown;
}

export function FolderNode({ id, data, selected }: NodeProps & { data: FolderNodeData }) {
  return (
    <div className={`group relative ${selected ? "ring-2 ring-indigo-400/40 rounded-[24px]" : ""}`}>
      <Handle type="target" position={Position.Left} className="!opacity-0 !pointer-events-none" />
      <Handle type="source" position={Position.Right} className="!opacity-0 !pointer-events-none" />
      <div className="w-[210px] h-[200px] rounded-[24px] border border-indigo-400/15 bg-indigo-500/[0.06] backdrop-blur-md p-5 flex flex-col justify-between overflow-hidden hover:border-indigo-400/30 hover:bg-indigo-500/[0.1] transition-colors cursor-pointer">
        <div className="flex items-start justify-between">
          <svg
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            className="text-indigo-300/60"
          >
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
          </svg>
          {data.badgeCount !== undefined && (
            <div className="w-7 h-7 rounded-full bg-indigo-400/20 text-indigo-200 text-xs font-semibold flex items-center justify-center">
              {data.badgeCount}
            </div>
          )}
        </div>
        <div>
          <h3 className="text-white text-lg font-semibold leading-tight">
            {(data.title as string) ?? "Folder"}
          </h3>
          <p className="text-indigo-200/40 text-xs mt-1">Double-click to open</p>
        </div>
      </div>
      <NodeAssignee data={data} />
    </div>
  );
}
