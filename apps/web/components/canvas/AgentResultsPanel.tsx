"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { NodeAgent } from "@planet-earth/shared";
import { useMissionCanvasStore } from "@/lib/mission-canvas-store";
import { ResultCard } from "./ResultCard";

interface AgentResultsPanelProps {
  nodeId: string;
  onClose: () => void;
  onOpenSelector: (nodeId: string) => void;
}

export function AgentResultsPanel({ nodeId, onClose, onOpenSelector }: AgentResultsPanelProps) {
  const node = useMissionCanvasStore((s) => s.nodes.find((n) => n.id === nodeId));
  const setResultDecision = useMissionCanvasStore((s) => s.setResultDecision);
  const [filter, setFilter] = useState<"all" | "approved" | "rejected" | "unseen">("all");

  const agent = node?.data.agent as NodeAgent | undefined;
  const results = agent?.results ?? [];

  const filtered = results.filter((r) => {
    switch (filter) {
      case "approved": return r.decision === true;
      case "rejected": return r.decision === false;
      case "unseen": return r.decision === null;
      default: return true;
    }
  });

  const unseenCount = results.filter((r) => r.decision === null).length;
  const approvedCount = results.filter((r) => r.decision === true).length;

  const handleDecision = useCallback(
    (resultId: string, decision: boolean) => {
      setResultDecision(nodeId, resultId, decision);
    },
    [nodeId, setResultDecision],
  );

  if (!node) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="fixed bottom-0 left-0 right-0 z-[75] max-h-[70vh] bg-[#12121a]/98 backdrop-blur-2xl border-t border-white/[0.08] rounded-t-3xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.06]">
          <div>
            <h3 className="text-white text-lg font-semibold">
              {(node.data.title as string) ?? "Results"}
            </h3>
            <p className="text-white/40 text-[12px] mt-0.5">
              {results.length} result{results.length !== 1 ? "s" : ""} · {approvedCount} approved · {unseenCount} to review
            </p>
          </div>
          <div className="flex items-center gap-2">
            {unseenCount > 0 && (
              <button
                type="button"
                onClick={() => onOpenSelector(nodeId)}
                className="px-4 py-2 rounded-full bg-white text-black text-[12px] font-semibold hover:bg-white/90 transition-colors"
              >
                Review ({unseenCount})
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-white/40 hover:text-white hover:bg-white/[0.08] transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1 px-6 py-2.5 border-b border-white/[0.04]">
          {(["all", "unseen", "approved", "rejected"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors ${
                filter === f
                  ? "bg-white/10 text-white"
                  : "text-white/30 hover:text-white/50"
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {/* Results list */}
        <div className="flex-1 overflow-y-auto px-6 py-3 space-y-2">
          {filtered.length === 0 ? (
            <p className="text-white/20 text-sm text-center py-8">No results match this filter.</p>
          ) : (
            filtered.map((result) => (
              <div key={result.id} className="flex items-center gap-2">
                <div className="flex-1">
                  <ResultCard result={result} />
                </div>
                {result.decision === null && (
                  <div className="flex flex-col gap-1 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDecision(result.id, true)}
                      className="w-8 h-8 rounded-full border border-emerald-500/30 text-emerald-400 flex items-center justify-center hover:bg-emerald-500/10 transition-colors"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                        <polyline points="4 12 10 18 20 6" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(result.id, false)}
                      className="w-8 h-8 rounded-full border border-red-500/30 text-red-400 flex items-center justify-center hover:bg-red-500/10 transition-colors"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
