"use client";

import { useState, useCallback, useMemo, useEffect } from "react";
import { motion, AnimatePresence, type PanInfo } from "framer-motion";
import type { AgentResult } from "@planet-earth/shared";
import { ResultCard } from "./ResultCard";

interface ResultItem {
  nodeId: string;
  nodeTitle: string;
  result: AgentResult;
}

interface ResultSelectorProps {
  /** All results to review */
  items: ResultItem[];
  /** Called when user approves a result */
  onDecision: (nodeId: string, resultId: string, decision: boolean) => void;
  /** Called when closing the selector */
  onClose: () => void;
  /** Start from a specific result index */
  startIndex?: number;
  /** Filter to only show undecided results */
  undecidedOnly?: boolean;
}

const SWIPE_THRESHOLD = 120;

export function ResultSelector({
  items,
  onDecision,
  onClose,
  startIndex = 0,
  undecidedOnly = true,
}: ResultSelectorProps) {
  const filteredItems = useMemo(
    () => (undecidedOnly ? items.filter((i) => i.result.decision === null) : items),
    [items, undecidedOnly],
  );

  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const [exitDirection, setExitDirection] = useState<"left" | "right" | null>(null);

  const currentItem = filteredItems[currentIndex];
  const remaining = filteredItems.length - currentIndex;
  const total = filteredItems.length;

  const handleDecision = useCallback(
    (decision: boolean) => {
      if (!currentItem) return;
      setExitDirection(decision ? "right" : "left");
      onDecision(currentItem.nodeId, currentItem.result.id, decision);

      // Move to next card after animation
      setTimeout(() => {
        setExitDirection(null);
        setCurrentIndex((i) => {
          const next = i + 1;
          if (next >= filteredItems.length) {
            // All done
            onClose();
            return i;
          }
          return next;
        });
      }, 250);
    },
    [currentItem, onDecision, filteredItems.length, onClose],
  );

  const handleDragEnd = useCallback(
    (_: unknown, info: PanInfo) => {
      if (info.offset.x > SWIPE_THRESHOLD) {
        handleDecision(true); // Swipe right = approve
      } else if (info.offset.x < -SWIPE_THRESHOLD) {
        handleDecision(false); // Swipe left = reject
      }
    },
    [handleDecision],
  );

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        handleDecision(true);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handleDecision(false);
      } else if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleDecision, onClose]);

  if (filteredItems.length === 0) {
    return (
      <div className="fixed inset-0 z-[80] bg-[#08080d]/95 backdrop-blur-xl flex items-center justify-center">
        <div className="text-center">
          <p className="text-white/40 text-lg">No results to review</p>
          <button
            type="button"
            onClick={onClose}
            className="mt-4 px-6 py-2 rounded-full bg-white/10 text-white/60 text-sm hover:bg-white/20 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[80] bg-[#08080d]/95 backdrop-blur-xl flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4">
        <button
          type="button"
          onClick={onClose}
          className="w-10 h-10 rounded-full flex items-center justify-center text-white/40 hover:text-white hover:bg-white/[0.08] transition-colors"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
        <div className="text-center">
          <p className="text-white/60 text-[13px] font-medium">
            {remaining} of {total} remaining
          </p>
          <div className="flex gap-1 mt-1.5 justify-center">
            {filteredItems.map((_, i) => (
              <div
                key={i}
                className={`w-1.5 h-1.5 rounded-full transition-colors ${
                  i < currentIndex ? "bg-emerald-400/60" : i === currentIndex ? "bg-white" : "bg-white/15"
                }`}
              />
            ))}
          </div>
        </div>
        <div className="w-10" /> {/* Spacer for centering */}
      </header>

      {/* Card stack */}
      <div className="flex-1 flex items-center justify-center px-6 pb-8">
        <div className="relative w-full max-w-md h-full max-h-[680px]">
          <AnimatePresence mode="popLayout">
            {currentItem && (
              <motion.div
                key={currentItem.result.id}
                className="absolute inset-0"
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{
                  x: exitDirection === "right" ? 300 : exitDirection === "left" ? -300 : 0,
                  opacity: 0,
                  scale: 0.9,
                  rotate: exitDirection === "right" ? 15 : exitDirection === "left" ? -15 : 0,
                }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.8}
                onDragEnd={handleDragEnd}
                style={{ touchAction: "none" }}
              >
                <ResultCard
                  result={currentItem.result}
                  fullScreen
                  sourceNode={currentItem.nodeTitle}
                  onApprove={() => handleDecision(true)}
                  onReject={() => handleDecision(false)}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Keyboard hint */}
          <div className="absolute -bottom-8 left-0 right-0 text-center">
            <p className="text-white/20 text-[11px]">
              Swipe or use arrow keys
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
