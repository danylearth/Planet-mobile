"use client";

import { useCallback, useState } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { useMissionCanvasStore } from "@/lib/mission-canvas-store";
import { NodeAssignee } from "./NodeAssignee";

export interface StickyNodeData {
  title?: string;
  body?: string;
  assigneeId?: string;
  assigneeName?: string;
  assigneeAvatarUrl?: string;
  [key: string]: unknown;
}

export function StickyNode({ id, data, selected }: NodeProps & { data: StickyNodeData }) {
  const updateNodeData = useMissionCanvasStore((s) => s.updateNodeData);
  const [editing, setEditing] = useState(false);

  const onBodyChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      updateNodeData(id, { body: e.target.value });
    },
    [id, updateNodeData],
  );

  return (
    <div className={`group relative ${selected ? "ring-2 ring-white/30 rounded-[20px]" : ""}`}>
      <Handle type="target" position={Position.Left} className="!opacity-0 !pointer-events-none" />
      <Handle type="source" position={Position.Right} className="!opacity-0 !pointer-events-none" />
      <div className="w-[200px] min-h-[160px] rounded-[20px] border border-amber-400/20 bg-amber-500/[0.08] backdrop-blur-md p-4 flex flex-col gap-2">
        {data.title && (
          <h4 className="text-amber-200/80 text-xs font-semibold uppercase tracking-wider">
            {data.title}
          </h4>
        )}
        <textarea
          className="nodrag nopan flex-1 w-full bg-transparent text-white/80 text-sm leading-relaxed resize-none focus:outline-none placeholder:text-white/25"
          placeholder="Type a note..."
          value={(data.body as string) ?? ""}
          onChange={onBodyChange}
          onFocus={() => setEditing(true)}
          onBlur={() => setEditing(false)}
          rows={4}
        />
      </div>
      <NodeAssignee data={data} />
    </div>
  );
}
