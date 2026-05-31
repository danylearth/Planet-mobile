"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { PromptNodeData } from "@/lib/canvas-chat-store";

export function PromptNode({ data }: NodeProps & { data: PromptNodeData }) {
  return (
    <div className="group relative max-w-[320px]">
      <Handle
        type="target"
        position={Position.Left}
        className="!opacity-0 !pointer-events-none"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!opacity-0 !pointer-events-none"
      />

      <div className="relative rounded-2xl border border-white/[0.08] bg-white/[0.04] backdrop-blur-md px-5 py-4 shadow-lg shadow-black/20">
        {/* Prompt text */}
        <p className="text-white/90 text-[15px] font-medium leading-relaxed">
          {data.content}
        </p>

        {/* Model badge */}
        {data.model && (
          <div className="mt-3 flex items-center justify-end">
            <span className="text-white/20 text-[10px] px-2 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.06]">
              {data.model}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
