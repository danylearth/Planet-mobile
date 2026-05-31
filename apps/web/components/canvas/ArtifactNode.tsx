"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ArtifactNodeData } from "@/lib/canvas-chat-store";

function cleanToolName(name: string): string {
  return name.replace(/mcp__(nexus|nexus-write)__/, "");
}

export function ArtifactNode({ data }: NodeProps & { data: ArtifactNodeData }) {
  const isStreaming = data.status === "streaming";
  const isError = data.status === "error";

  return (
    <div className="group relative w-[420px]">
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

      <div
        className={`relative rounded-2xl overflow-hidden backdrop-blur-md shadow-xl shadow-black/30 ${
          isStreaming
            ? "border border-dashed border-amber-400/40 bg-white/[0.03]"
            : isError
              ? "border border-red-500/30 bg-red-950/10"
              : "border border-white/[0.08] bg-white/[0.03]"
        }`}
      >
        {/* Tool badges */}
        {data.toolsUsed.length > 0 && (
          <div className="flex flex-wrap gap-1.5 px-5 pt-4 pb-1">
            {data.toolsUsed.map((tool, i) => (
              <span
                key={`${tool}-${i}`}
                className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300/70 border border-purple-500/10"
              >
                {cleanToolName(tool)}
              </span>
            ))}
          </div>
        )}

        {/* Content */}
        <div className="px-5 py-4 max-h-[500px] overflow-y-auto">
          {isStreaming && !data.content ? (
            /* Thinking state */
            <div className="flex items-center gap-2 py-2">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              <span className="text-white/30 text-sm">Thinking...</span>
            </div>
          ) : (
            <div className="prose prose-invert prose-sm max-w-none text-white/80 leading-relaxed [&_p]:mb-3 [&_p:last-child]:mb-0 [&_pre]:bg-white/[0.05] [&_pre]:border [&_pre]:border-white/[0.06] [&_pre]:rounded-xl [&_code]:text-amber-300/80 [&_code]:text-[12px] [&_h1]:text-lg [&_h2]:text-base [&_h3]:text-sm [&_a]:text-blue-400/80 [&_ul]:list-disc [&_ol]:list-decimal">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {data.content}
              </ReactMarkdown>
            </div>
          )}

          {/* Streaming cursor */}
          {isStreaming && data.content && (
            <span className="inline-block w-0.5 h-4 bg-amber-400/60 animate-pulse ml-0.5 align-text-bottom" />
          )}
        </div>

        {/* Error state */}
        {isError && (
          <div className="px-5 pb-3">
            <span className="text-red-400/70 text-[11px]">Something went wrong</span>
          </div>
        )}
      </div>
    </div>
  );
}
