"use client";

import { useCallback, useState } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { useMissionCanvasStore } from "@/lib/mission-canvas-store";

export interface TextNodeData {
  title?: string;
  body?: string;
  [key: string]: unknown;
}

export function TextNode({ id, data, selected }: NodeProps & { data: TextNodeData }) {
  const updateNodeData = useMissionCanvasStore((s) => s.updateNodeData);
  const [editing, setEditing] = useState(false);

  const onEdit = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      updateNodeData(id, { title: e.target.value });
    },
    [id, updateNodeData],
  );

  return (
    <div className={`group relative ${selected ? "ring-2 ring-white/20 rounded-lg" : ""}`}>
      <Handle type="target" position={Position.Left} className="!opacity-0 !pointer-events-none" />
      <Handle type="source" position={Position.Right} className="!opacity-0 !pointer-events-none" />
      {editing ? (
        <input
          className="nodrag nopan bg-transparent text-white text-xl font-semibold focus:outline-none border-b border-white/20 pb-1 min-w-[120px]"
          value={(data.title as string) ?? ""}
          onChange={onEdit}
          onBlur={() => setEditing(false)}
          autoFocus
        />
      ) : (
        <div
          className="text-white text-xl font-semibold cursor-text select-none px-1 py-0.5 hover:bg-white/[0.04] rounded transition-colors min-w-[120px]"
          onDoubleClick={() => setEditing(true)}
        >
          {(data.title as string) || "Double-click to edit"}
        </div>
      )}
    </div>
  );
}
