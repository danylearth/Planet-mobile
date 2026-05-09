"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useReactFlow } from "@xyflow/react";
import type { NodeAgent } from "@planet-earth/shared";
import { useMissionCanvasStore } from "@/lib/mission-canvas-store";
import { SKILL_TEMPLATES, CATEGORIES, type SkillTemplate } from "@/lib/skill-templates";
import { getSkillPrompt } from "@/lib/agent-skill-prompts";

/* ── Component ─────────────────────────────────────────────────── */

export function CanvasToolbar() {
  const addNode = useMissionCanvasStore((s) => s.addNode);
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  let reactFlowInstance: ReturnType<typeof useReactFlow> | null = null;
  try {
    reactFlowInstance = useReactFlow();
  } catch {
    // ReactFlowProvider may not be present
  }

  // Close on outside click / Escape — delay attachment to next frame
  // to avoid the opening click from immediately closing the panel
  useEffect(() => {
    if (!open) return;
    let cleanup: (() => void) | null = null;
    const rafId = requestAnimationFrame(() => {
      const onMouseDown = (e: MouseEvent) => {
        if (containerRef.current && !containerRef.current.contains(e.target as HTMLElement)) {
          setOpen(false);
        }
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setOpen(false);
      };
      document.addEventListener("mousedown", onMouseDown);
      document.addEventListener("keydown", onKey);
      cleanup = () => {
        document.removeEventListener("mousedown", onMouseDown);
        document.removeEventListener("keydown", onKey);
      };
    });
    return () => {
      cancelAnimationFrame(rafId);
      cleanup?.();
    };
  }, [open]);

  // Auto-focus search on open
  useEffect(() => {
    if (open) {
      setSearchQuery("");
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [open]);

  const getViewportCenter = useCallback((): { x: number; y: number } => {
    if (!reactFlowInstance) return { x: 0, y: 0 };
    try {
      const viewport = reactFlowInstance.getViewport();
      const x = (-viewport.x + window.innerWidth / 2) / viewport.zoom;
      const y = (-viewport.y + window.innerHeight / 2) / viewport.zoom;
      return { x: x - 100, y: y - 100 };
    } catch {
      return { x: 0, y: 0 };
    }
  }, [reactFlowInstance]);

  const handleCardClick = useCallback(
    (template: SkillTemplate) => {
      const pos = getViewportCenter();
      const data: Record<string, unknown> = { title: template.label };
      if (template.nodeKind === "folder") {
        data.childCanvasId = `child-${Date.now()}`;
        data.title = "New Folder";
      }
      const nodeId = addNode(template.nodeKind, pos, data);

      // Initialize agent for this node (skip folders)
      if (template.nodeKind !== "folder") {
        const { initNodeAgent } = useMissionCanvasStore.getState();
        initNodeAgent(nodeId, {
          systemPrompt: getSkillPrompt(template.id),
          model: "claude-sonnet-4-5",
          skillTemplateId: template.id,
          status: "idle",
          results: [],
          unseenCount: 0,
        });
      }

      setOpen(false);
    },
    [addNode, getViewportCenter],
  );

  // Filter templates
  const q = searchQuery.toLowerCase();
  const filtered = q
    ? SKILL_TEMPLATES.filter(
        (t) =>
          t.label.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.category.includes(q),
      )
    : SKILL_TEMPLATES;

  const hasResults = filtered.length > 0;

  return (
    <div ref={containerRef} className="fixed bottom-6 left-6 z-30 flex items-end gap-3">
      {/* Grid panel */}
      {open && (
        <div
          className="absolute bottom-[calc(100%+12px)] left-0 w-[480px] max-h-[520px] rounded-2xl bg-[#15151b]/95 backdrop-blur-xl border border-white/[0.08] shadow-2xl shadow-black/60 flex flex-col overflow-hidden"
          style={{ animation: "skill-panel-in 200ms ease-out" }}
        >
          {/* Search header */}
          <div className="sticky top-0 z-10 bg-[#15151b]/95 backdrop-blur-xl px-3 pt-3 pb-2 border-b border-white/[0.06]">
            <div className="flex items-center gap-2 rounded-xl bg-white/[0.05] px-3 py-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-white/30 flex-shrink-0">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search skills..."
                className="bg-transparent text-white/80 text-sm placeholder:text-white/25 outline-none w-full"
              />
            </div>
          </div>

          {/* Grid body */}
          <div className="flex-1 overflow-y-auto p-3">
            {hasResults ? (
              <div className="grid grid-cols-3 gap-2.5">
                {CATEGORIES.map((cat) => {
                  const items = filtered.filter((t) => t.category === cat.id);
                  if (items.length === 0) return null;
                  return (
                    <div key={cat.id} className="contents">
                      {/* Category header spans full row */}
                      <p className="col-span-3 text-white/25 text-[10px] uppercase tracking-wider font-medium px-1 pt-2 pb-1 first:pt-0">
                        {cat.label}
                      </p>
                      {items.map((template, i) => (
                        <button
                          key={template.id}
                          type="button"
                          onClick={() => handleCardClick(template)}
                          className="group rounded-xl overflow-hidden border border-white/[0.06] hover:border-white/[0.15] hover:ring-1 hover:ring-white/10 hover:scale-[1.02] transition-all duration-150 text-left cursor-pointer"
                          style={{
                            animation: "skill-card-in 250ms ease-out both",
                            animationDelay: `${i * 40}ms`,
                          }}
                        >
                          {/* Thumbnail */}
                          <div
                            className="aspect-[4/3] flex items-center justify-center"
                            style={{ background: template.bg }}
                          >
                            <span className="text-3xl drop-shadow-lg">{template.emoji}</span>
                          </div>
                          {/* Info */}
                          <div className="bg-[#1a1a22] px-2.5 py-2">
                            <p className="text-white/80 text-[13px] font-medium truncate">{template.label}</p>
                            <p className="text-white/30 text-[11px] truncate mt-0.5">{template.description}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-white/25 text-[12px] text-center py-8">
                No matching skills
              </p>
            )}
          </div>
        </div>
      )}

      {/* + Button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all duration-200 ${
          open
            ? "bg-white/20 text-white rotate-45 border border-white/20"
            : "bg-white text-black hover:scale-105"
        }`}
        title="Add to canvas"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>

      {/* Run All + Review buttons */}
      <div className="flex gap-2">
        {/* Run All idle agents */}
        <button
          type="button"
          onClick={() => {
            const { nodes } = useMissionCanvasStore.getState();
            nodes.forEach((n) => {
              const agent = n.data.agent as NodeAgent | undefined;
              if (agent?.status === "idle" && n.data.onRunAgent) {
                (n.data.onRunAgent as (id: string) => void)(n.id);
              }
            });
          }}
          className="h-10 px-4 rounded-full bg-white/[0.08] border border-white/[0.08] text-white/60 text-[12px] font-medium hover:bg-white/[0.12] hover:text-white transition-colors flex items-center gap-2"
          title="Run all idle agents"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="6,4 20,12 6,20" />
          </svg>
          Run All
        </button>

        {/* Review all results */}
        <button
          type="button"
          onClick={() => {
            window.location.href = "/canvas/results";
          }}
          className="h-10 px-4 rounded-full bg-white/[0.08] border border-white/[0.08] text-white/60 text-[12px] font-medium hover:bg-white/[0.12] hover:text-white transition-colors flex items-center gap-2"
          title="Review all results"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <polyline points="9 12 11 14 15 10" />
          </svg>
          Review
        </button>
      </div>
    </div>
  );
}
