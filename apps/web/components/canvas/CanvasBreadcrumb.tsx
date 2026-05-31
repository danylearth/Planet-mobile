"use client";

import { useMissionCanvasStore } from "@/lib/mission-canvas-store";

/**
 * Inline breadcrumb for folder navigation.
 * Rendered inside the top bar's leftSlot, next to the mission menu.
 * Only visible when navigated inside a folder (canvasStack.length > 0).
 */
export function CanvasBreadcrumb() {
  const canvasStack = useMissionCanvasStore((s) => s.canvasStack);
  const popCanvas = useMissionCanvasStore((s) => s.popCanvas);

  if (canvasStack.length === 0) return null;

  return (
    <div className="flex items-center gap-1.5 ml-1">
      {/* Chevron separator after mission title */}
      <Chevron />
      <button
        type="button"
        onClick={() => {
          // Pop all the way to root
          const count = canvasStack.length;
          for (let i = 0; i < count; i++) popCanvas();
        }}
        className="text-white/40 text-sm hover:text-white/70 transition-colors"
      >
        Canvas
      </button>
      {canvasStack.map((frame, i) => (
        <span key={frame.canvasId} className="flex items-center gap-1.5">
          <Chevron />
          <button
            type="button"
            onClick={() => {
              const pops = canvasStack.length - i;
              for (let j = 0; j < pops; j++) popCanvas();
            }}
            className="text-white/40 text-sm hover:text-white/70 transition-colors truncate max-w-[140px]"
          >
            {frame.title}
          </button>
        </span>
      ))}
      <Chevron />
      <span className="text-white/80 text-sm font-medium">Current</span>
    </div>
  );
}

function Chevron() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      className="text-white/20 flex-shrink-0"
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}
