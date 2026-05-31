"use client";

import { useState, useEffect, useCallback, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { AppShell } from "@/components/AppShell";
import { ThoughtDetailModal } from "@/components/ThoughtDetailModal";
import { brainSearch, brainList, useBrain } from "@/lib/brain-context";

const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), { ssr: false });

const Globe = dynamic(() => import("@/components/Globe"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-white/10 border-t-white/30 rounded-full animate-spin" />
    </div>
  ),
});

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

/* ── Visual card gradients ───────────────────────────────────────── */

const CARD_GRADIENTS = [
  "linear-gradient(160deg, #c27130 0%, #4a1a06 60%, #1a0a02 100%)",
  "linear-gradient(160deg, #1a5a7e 0%, #0a2540 60%, #060f1a 100%)",
  "linear-gradient(160deg, #7b3fa0 0%, #2a1050 60%, #120828 100%)",
  "linear-gradient(160deg, #2a8a5a 0%, #0a3a2a 60%, #041a12 100%)",
  "linear-gradient(160deg, #a03838 0%, #401212 60%, #1a0808 100%)",
  "linear-gradient(160deg, #1a7a8a 0%, #0a3040 60%, #061520 100%)",
  "linear-gradient(160deg, #8a7a1a 0%, #3a3008 60%, #1a1504 100%)",
  "linear-gradient(160deg, #3050a0 0%, #142050 60%, #0a1028 100%)",
  "linear-gradient(160deg, #a06030 0%, #3a2010 60%, #1a0f06 100%)",
  "linear-gradient(160deg, #5a2080 0%, #200a40 60%, #0f0620 100%)",
  "linear-gradient(160deg, #208060 0%, #0a3020 60%, #041510 100%)",
  "linear-gradient(160deg, #804040 0%, #301515 60%, #180a0a 100%)",
];

const TYPE_COLORS: Record<string, string> = {
  person: "#e99a4e", project: "#346886", topic: "#3eb293",
  tool: "#e8c03a", organization: "#d66dae", place: "#5faadf",
  note: "#8b7ec8", decision: "#e06060", plan: "#4ea0c8",
  task: "#5bc0a0", observation: "#a08060", idea: "#c070d0",
  reflection: "#6888b0", reference: "#7a8a9a",
};

const VISUAL_HEIGHTS = [
  "h-[260px]", "h-[320px]", "h-[220px]", "h-[360px]",
  "h-[280px]", "h-[240px]", "h-[340px]", "h-[200px]",
  "h-[300px]", "h-[250px]", "h-[380px]", "h-[230px]",
];

const NIGHT_TYPES = new Set(["note", "reflection", "observation", "idea", ""]);

/* ── Metadata filter ─────────────────────────────────────────────── */

const META_RE = /^(id:|Captured:|Type:|Topics:|People:|Visibility:|visibility:|---|\(?\d+\.?\d*%\s*match\)?|Found \d+|^\d+ recent|\[self\]|\[private\]|@private|@shared)/i;

function isMetaLine(line: string): boolean {
  const t = line.trim();
  if (!t) return true;
  if (META_RE.test(t)) return true;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-/.test(t)) return true;
  return false;
}

/* ── Types ───────────────────────────────────────────────────────── */

interface ParsedThought {
  match: string; date: string; type: string;
  topics: string[]; people: string[];
  title: string; content: string;
}

interface GraphNode { id: string; name: string; type: string; color: string; val: number; x?: number; y?: number; }
interface GraphLink { source: string; target: string; relation: string; support: number; }

type ViewMode = "cards" | "graph" | "wiki";
type Filter = "all" | "people" | "topics" | "missions";

/* ── Parsers ─────────────────────────────────────────────────────── */

function parseThoughts(text: string): ParsedThought[] {
  const blocks = text.split(/---\s*Result\s+\d+/);
  const results: ParsedThought[] = [];
  for (const block of blocks) {
    if (!block.trim() || block.startsWith("Found")) continue;
    const matchLine = block.match(/\((\d+\.?\d*%)\s*match\)/);
    const dateLine = block.match(/Captured:\s*(.+)/);
    const typeLine = block.match(/Type:\s*(\w+)/);
    const topicsLine = block.match(/Topics:\s*(.+)/);
    const peopleLine = block.match(/People:\s*(.+)/);
    const lines = block.split("\n").filter((l) => l.trim());
    let title = "", contentStart = 0;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim().startsWith("#")) { title = lines[i].trim().replace(/^#+\s*/, "").slice(0, 100); contentStart = i + 1; break; }
    }
    if (!title) {
      for (let i = 0; i < lines.length; i++) {
        const t = lines[i].trim();
        if (!isMetaLine(t) && t.length > 10) { title = t.replace(/^#+\s*/, "").slice(0, 100); contentStart = i + 1; break; }
      }
    }
    const contentLines = lines.slice(contentStart).filter((l) => !isMetaLine(l));
    const topics = topicsLine?.[1]?.split(",").map((t) => t.trim()).filter(Boolean) ?? [];
    const people = peopleLine?.[1]?.split(",").map((p) => p.trim()).filter((p) => p && p !== "[object Object]") ?? [];
    if (!title && contentLines.length > 0) { title = contentLines[0].replace(/^#+\s*/, "").slice(0, 100); contentLines.shift(); }
    results.push({ match: matchLine?.[1] ?? "", date: dateLine?.[1]?.trim() ?? "", type: typeLine?.[1] ?? "", topics, people, title: title || "Untitled thought", content: contentLines.slice(0, 3).join(" ").trim().slice(0, 250) });
  }
  return results;
}

function parseListThoughts(text: string): ParsedThought[] {
  const raw = text.replace(/^\d+ recent thought\(s\):?\s*/i, "");
  const blocks = raw.split(/\n(?=\d+\.\s*\[)/);
  const results: ParsedThought[] = [];
  for (const block of blocks) {
    if (!block.trim()) continue;
    const typeMatch = block.match(/\[(\w+)\]/);
    const topicsMatch = block.match(/\(([^)]+)\)\s*\[/);
    const dateMatch = block.match(/\[(\d+\/\d+\/\d{4})\]/);
    const peopleLine = block.match(/People:\s*(.+)/);
    const lines = block.split("\n").filter((l) => l.trim());
    let title = "", contentStart = 0;
    for (let i = 0; i < lines.length; i++) { if (lines[i].trim().startsWith("#")) { title = lines[i].trim().replace(/^#+\s*/, "").slice(0, 120); contentStart = i + 1; break; } }
    if (!title) { for (let i = 1; i < lines.length; i++) { const t = lines[i].trim(); if (!isMetaLine(t) && t.length > 8 && !t.startsWith("[")) { title = t.replace(/^#+\s*/, "").slice(0, 120); contentStart = i + 1; break; } } }
    if (!title) { const c = lines[0]?.replace(/^\d+\.\s*/, "").replace(/\[[^\]]*\]/g, "").replace(/\([^)]*\)/g, "").trim(); if (c && c.length > 3) { title = c.slice(0, 120); contentStart = 1; } }
    if (!title) continue;
    const topics = topicsMatch?.[1]?.split(",").map((t) => t.trim()).filter(Boolean) ?? [];
    const people = peopleLine?.[1]?.split(",").map((p) => p.trim()).filter((p) => p && p !== "[object Object]") ?? [];
    const contentLines = lines.slice(contentStart).filter((l) => !isMetaLine(l));
    results.push({ match: "", date: dateMatch?.[1] ?? "", type: typeMatch?.[1] ?? "", topics, people, title, content: contentLines.slice(0, 3).join(" ").trim().slice(0, 250) });
  }
  return results;
}

function isNightCard(thought: ParsedThought, index: number): boolean {
  if (thought.content.length > 60 && NIGHT_TYPES.has(thought.type)) return true;
  if (index % 4 === 2 && thought.content.length > 30) return true;
  return false;
}

/* ── View mode icons ─────────────────────────────────────────────── */

const CardIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" />
  </svg>
);

const GraphIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <circle cx="6" cy="6" r="3" /><circle cx="18" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="18" r="3" />
    <line x1="8.5" y1="7.5" x2="15.5" y2="16.5" /><line x1="15.5" y1="7.5" x2="8.5" y2="16.5" />
  </svg>
);

const WikiIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M4 6h16" /><path d="M4 10h16" /><path d="M4 14h10" /><path d="M4 18h8" />
  </svg>
);

/* ── Night Card ──────────────────────────────────────────────────── */

function NightCard({ thought, onClick }: { thought: ParsedThought; onClick: () => void }) {
  const typeColor = TYPE_COLORS[thought.type] ?? "#888";
  const initial = thought.title[0]?.toUpperCase() ?? "?";
  return (
    <div onClick={onClick} className="rounded-2xl overflow-hidden mb-3 break-inside-avoid bg-[#1c1c1e] border border-white/[0.06] group cursor-pointer hover:border-white/[0.12] transition-all">
      <div className="flex items-center gap-2.5 px-4 pt-4 pb-2">
        <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[11px] font-bold shrink-0" style={{ background: typeColor }}>{initial}</div>
        <div className="flex-1 min-w-0">
          <h3 className="text-white font-semibold text-[13px] leading-tight truncate">{thought.title}</h3>
          <p className="text-white/30 text-[11px]">@{thought.type || "thought"}</p>
        </div>
        {thought.match && <span className="text-white/50 text-xs font-medium shrink-0">{thought.match}</span>}
      </div>
      {thought.content && <div className="px-4 pb-3"><p className="text-white/60 text-[13px] leading-relaxed line-clamp-4">{thought.content}</p></div>}
      <div className="px-4 pb-2 flex items-center gap-2 flex-wrap">
        {thought.date && <span className="text-white/20 text-[11px]">{thought.date}</span>}
        {thought.topics.slice(0, 3).map((t) => <span key={t} className="text-white/25 text-[11px]">#{t.replace(/\s+/g, "-")}</span>)}
      </div>
      {thought.people.length > 0 && (
        <div className="px-4 pb-2 flex items-center gap-1.5">
          {thought.people.slice(0, 3).map((p) => <div key={p} className="w-5 h-5 rounded-full flex items-center justify-center text-white text-[8px] font-bold" style={{ background: TYPE_COLORS.person }}>{p[0]}</div>)}
          <span className="text-white/20 text-[10px] ml-1">{thought.people.slice(0, 2).join(", ")}</span>
        </div>
      )}
      <div className="px-4 py-3 border-t border-white/[0.04] flex items-center gap-3">
        <div className="flex-1 bg-white/[0.04] rounded-full px-3 py-1.5 text-white/15 text-xs">Reply directly...</div>
        <span className="text-white/15 text-sm cursor-pointer hover:text-white/30">☺</span>
        <span className="text-white/15 text-sm cursor-pointer hover:text-orange-400/60">🔥</span>
      </div>
    </div>
  );
}

/* ── Visual Card ─────────────────────────────────────────────────── */

function VisualCard({ thought, index, onClick }: { thought: ParsedThought; index: number; onClick: () => void }) {
  const gradient = CARD_GRADIENTS[index % CARD_GRADIENTS.length];
  const heightClass = VISUAL_HEIGHTS[index % VISUAL_HEIGHTS.length];
  const typeColor = TYPE_COLORS[thought.type] ?? "#888";
  const initial = thought.title[0]?.toUpperCase() ?? "?";
  return (
    <div onClick={onClick} className={`${heightClass} rounded-2xl overflow-hidden relative mb-3 group cursor-pointer break-inside-avoid`} style={{ background: gradient }}>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[40%] text-[120px] font-bold text-white/[0.06] select-none leading-none pointer-events-none">{initial}</div>
      <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ background: `radial-gradient(circle at 30% 70%, ${typeColor}40 0%, transparent 60%)` }} />
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/70 via-black/40 to-transparent">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold border border-white/10" style={{ background: typeColor }}>{initial}</div>
          <div className="flex-1 min-w-0">
            <h3 className="text-white font-semibold text-[13px] leading-tight line-clamp-2">{thought.title}</h3>
            <p className="text-white/40 text-[11px]">@{thought.type || "thought"}</p>
          </div>
          <span className="text-white/80 text-sm font-semibold shrink-0">{thought.match || (thought.topics.length > 0 ? `${thought.topics.length}` : "")}</span>
        </div>
        {thought.topics.length > 0 && <div className="flex flex-wrap gap-1 mt-2">{thought.topics.slice(0, 2).map((t) => <span key={t} className="bg-white/[0.08] text-white/40 text-[9px] px-2 py-0.5 rounded-full">{t}</span>)}</div>}
      </div>
      {thought.date && <span className="absolute top-3 right-3 text-white/20 text-[10px] bg-black/30 backdrop-blur-sm rounded-full px-2 py-0.5">{thought.date}</span>}
      {thought.people.length > 0 && <div className="absolute top-3 left-3 flex -space-x-1.5">{thought.people.slice(0, 3).map((p, j) => <div key={p} className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[8px] font-bold border border-black/30" style={{ background: TYPE_COLORS.person, zIndex: 3 - j }}>{p[0]}</div>)}</div>}
    </div>
  );
}

/* ── Drag Canvas ────────────────────────────────────────────────── */

function DragCanvas({ children }: { children: React.ReactNode }) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const didDrag = useRef(false);
  const startPos = useRef({ x: 0, y: 0 });
  const scrollPos = useRef({ x: 0, y: 0 });
  const velocity = useRef({ x: 0, y: 0 });
  const lastPos = useRef({ x: 0, y: 0 });
  const lastTime = useRef(0);
  const rafId = useRef<number>(0);

  // Center the canvas on mount
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    requestAnimationFrame(() => {
      const cx = (el.scrollWidth - el.clientWidth) / 2;
      const cy = Math.min(200, (el.scrollHeight - el.clientHeight) * 0.15);
      el.scrollLeft = cx;
      el.scrollTop = cy;
    });
  }, [children]);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;

    const onDown = (e: PointerEvent) => {
      // Skip interactive elements
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "BUTTON" || tag === "A" || tag === "TEXTAREA") return;
      // Skip if clicking inside a card's interactive children
      if ((e.target as HTMLElement).closest("a, button, input, textarea")) return;

      isDragging.current = true;
      didDrag.current = false;
      cancelAnimationFrame(rafId.current);
      startPos.current = { x: e.clientX, y: e.clientY };
      scrollPos.current = { x: el.scrollLeft, y: el.scrollTop };
      lastPos.current = { x: e.clientX, y: e.clientY };
      lastTime.current = Date.now();
      velocity.current = { x: 0, y: 0 };
      el.style.cursor = "grabbing";
    };

    const onMove = (e: PointerEvent) => {
      if (!isDragging.current) return;
      const dx = e.clientX - startPos.current.x;
      const dy = e.clientY - startPos.current.y;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) didDrag.current = true;
      el.scrollLeft = scrollPos.current.x - dx;
      el.scrollTop = scrollPos.current.y - dy;
      const now = Date.now();
      const dt = now - lastTime.current;
      if (dt > 0) {
        velocity.current = {
          x: (e.clientX - lastPos.current.x) / dt * 16,
          y: (e.clientY - lastPos.current.y) / dt * 16,
        };
      }
      lastPos.current = { x: e.clientX, y: e.clientY };
      lastTime.current = now;
    };

    const onUp = () => {
      if (!isDragging.current) return;
      isDragging.current = false;
      el.style.cursor = "grab";
      // Momentum
      const vx = velocity.current.x;
      const vy = velocity.current.y;
      if (Math.abs(vx) > 0.5 || Math.abs(vy) > 0.5) {
        let cvx = vx, cvy = vy;
        const coast = () => {
          cvx *= 0.94; cvy *= 0.94;
          el.scrollLeft -= cvx; el.scrollTop -= cvy;
          if (Math.abs(cvx) > 0.3 || Math.abs(cvy) > 0.3) rafId.current = requestAnimationFrame(coast);
        };
        rafId.current = requestAnimationFrame(coast);
      }
    };

    // Suppress click only if we actually dragged
    const onClick = (e: MouseEvent) => {
      if (didDrag.current) {
        e.stopPropagation();
        e.preventDefault();
        didDrag.current = false;
      }
    };

    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    el.addEventListener("click", onClick, true); // capture phase

    return () => {
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      el.removeEventListener("click", onClick, true);
    };
  }, []);

  return (
    <div
      ref={canvasRef}
      className="flex-1 overflow-hidden relative"
      style={{ cursor: "grab" }}
    >
      {children}
    </div>
  );
}

/* ── Graph View ──────────────────────────────────────────────────── */

function GraphView({ onNodeOpen }: { onNodeOpen?: (thought: ParsedThought) => void }) {
  const [graphData, setGraphData] = useState<{ nodes: GraphNode[]; links: GraphLink[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<GraphNode | null>(null);
  const [typeFilter, setTypeFilter] = useState("");
  const [loadingThought, setLoadingThought] = useState(false);
  const graphRef = useRef<any>(null);

  useEffect(() => {
    async function load() {
      try {
        const resp = await fetch(`${API_BASE}/api/graph/data`);
        const data = await resp.json();
        const entities = data.entities ?? [];
        const edges = data.edges ?? [];
        const entityIds = new Set(entities.map((e: any) => e.id));
        const nodes: GraphNode[] = entities.map((e: any) => ({
          id: String(e.id), name: e.canonical_name, type: e.entity_type,
          color: TYPE_COLORS[e.entity_type] ?? "#888", val: 1,
        }));
        const links: GraphLink[] = edges
          .filter((e: any) => entityIds.has(e.from_entity_id) && entityIds.has(e.to_entity_id))
          .map((e: any) => ({ source: String(e.from_entity_id), target: String(e.to_entity_id), relation: e.relation, support: e.support_count }));
        const counts = new Map<string, number>();
        for (const l of links) { counts.set(l.source, (counts.get(l.source) ?? 0) + 1); counts.set(l.target, (counts.get(l.target) ?? 0) + 1); }
        for (const n of nodes) n.val = Math.max(1, counts.get(n.id) ?? 0);
        setGraphData({ nodes, links });
      } catch (err) { console.error("Graph load failed:", err); }
      finally { setLoading(false); }
    }
    load();
  }, []);

  const handleNodeClick = useCallback((node: any) => {
    setSelected(node);
    if (graphRef.current) { graphRef.current.centerAt(node.x, node.y, 500); graphRef.current.zoom(3, 500); }
  }, []);

  const openNodeAsThought = useCallback(async (node: GraphNode) => {
    if (!onNodeOpen) return;
    setLoadingThought(true);
    try {
      const resp = await fetch(`${API_BASE}/api/brain/search?q=${encodeURIComponent(node.name)}&limit=1`);
      const data = await resp.json();
      if (data.text) {
        const thoughts = parseThoughts(data.text);
        if (thoughts.length > 0) {
          onNodeOpen(thoughts[0]);
          return;
        }
      }
      // Fallback: create a synthetic thought from entity data
      onNodeOpen({
        match: "", date: "", type: node.type,
        topics: [], people: node.type === "person" ? [node.name] : [],
        title: node.name,
        content: `${node.type} entity with ${node.val} connections in your knowledge graph.`,
      });
    } catch (err) {
      console.error("Failed to load thought for node:", err);
    } finally {
      setLoadingThought(false);
    }
  }, [onNodeOpen]);

  const filteredData = graphData ? {
    nodes: typeFilter ? graphData.nodes.filter((n) => n.type === typeFilter) : graphData.nodes,
    links: typeFilter ? graphData.links.filter((l) => {
      const ids = new Set(graphData.nodes.filter((n) => n.type === typeFilter).map((n) => n.id));
      return ids.has(l.source as string) && ids.has(l.target as string);
    }) : graphData.links,
  } : null;

  if (loading) return (
    <div className="flex items-center justify-center h-[60vh]">
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-white/20 border-t-white/60 rounded-full animate-spin mx-auto mb-4" />
        <p className="text-white/30 text-sm">Loading graph...</p>
      </div>
    </div>
  );

  return (
    <div className="flex-1 relative">
      {/* Entity type filters */}
      <div className="absolute top-3 left-3 z-10 flex gap-1.5">
        <button onClick={() => setTypeFilter("")}
          className={`text-[11px] px-3 py-1 rounded-full transition-colors ${!typeFilter ? "bg-white text-black" : "bg-black/40 backdrop-blur-sm text-white/40 hover:text-white"}`}>All</button>
        {Object.entries(TYPE_COLORS).slice(0, 6).map(([type, color]) => (
          <button key={type} onClick={() => setTypeFilter(typeFilter === type ? "" : type)}
            className="text-[11px] px-3 py-1 rounded-full transition-colors backdrop-blur-sm"
            style={{ backgroundColor: typeFilter === type ? color : "rgba(0,0,0,0.4)", color: typeFilter === type ? "#000" : "rgba(255,255,255,0.4)" }}>
            {type}
          </button>
        ))}
      </div>

      {/* Stats */}
      <div className="absolute top-3 right-3 z-10 text-white/20 text-[11px] bg-black/40 backdrop-blur-sm rounded-full px-3 py-1">
        {filteredData?.nodes.length ?? 0} entities · {filteredData?.links.length ?? 0} edges
      </div>

      {filteredData && typeof window !== "undefined" && (
        <ForceGraph2D
          ref={graphRef} graphData={filteredData}
          nodeLabel={(node: any) => `${node.name} (${node.type})`}
          nodeColor={(node: any) => node.color} nodeRelSize={4} nodeVal={(node: any) => node.val}
          linkColor={() => "rgba(255,255,255,0.06)"} linkWidth={(link: any) => Math.min(link.support, 5)}
          onNodeClick={handleNodeClick as any} backgroundColor="#0a0a0a" cooldownTicks={100}
          nodeCanvasObject={(node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
            const nodeSize = Math.sqrt(node.val) * 4;
            ctx.beginPath(); ctx.arc(node.x, node.y, nodeSize, 0, 2 * Math.PI);
            ctx.fillStyle = node.color; ctx.fill();
            if (globalScale > 0.8) {
              const fontSize = Math.max(10 / globalScale, 1.5);
              ctx.font = `${fontSize}px "Neue Haas Grotesk Text Pro", system-ui, sans-serif`;
              ctx.textAlign = "center"; ctx.textBaseline = "middle";
              ctx.fillStyle = "rgba(255,255,255,0.8)";
              ctx.fillText(node.name, node.x, node.y + nodeSize + fontSize);
            }
          }}
        />
      )}

      {/* Selected entity panel */}
      {selected && (
        <div className="absolute bottom-6 left-4 right-4 z-20">
          <div className="bg-[#141420]/90 backdrop-blur-2xl rounded-2xl p-4 border border-white/[0.06] flex justify-between items-center">
            <div>
              <p className="text-white font-bold">{selected.name}</p>
              <p className="text-sm mt-0.5" style={{ color: selected.color }}>{selected.type} · {selected.val} connections</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => openNodeAsThought(selected)}
                className="px-4 py-2 bg-white text-black rounded-full text-xs font-medium hover:bg-white/90 transition-colors disabled:opacity-50"
                disabled={loadingThought}>
                {loadingThought ? "Loading..." : "Open"}
              </button>
              <Link href={`/brain/entity/${encodeURIComponent(selected.name)}`}
                className="px-4 py-2 bg-white/[0.08] rounded-full text-white text-xs hover:bg-white/[0.15] transition-colors">Details</Link>
              <button onClick={() => setSelected(null)} className="text-white/30 hover:text-white text-lg px-2">✕</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Wiki View (placeholder) ─────────────────────────────────────── */

function WikiView({ thoughts }: { thoughts: ParsedThought[] }) {
  return (
    <div className="flex-1 overflow-y-auto px-6 pb-6">
      <div className="max-w-3xl mx-auto space-y-6 pt-4">
        {thoughts.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-white/30 text-sm">No entries to display.</p>
          </div>
        ) : thoughts.map((thought, i) => {
          const typeColor = TYPE_COLORS[thought.type] ?? "#888";
          return (
            <article key={i} className="border-b border-white/[0.04] pb-5">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 rounded-full" style={{ background: typeColor }} />
                <span className="text-white/30 text-[11px] capitalize">{thought.type}</span>
                {thought.date && <span className="text-white/20 text-[11px]">· {thought.date}</span>}
                {thought.match && <span className="text-white/20 text-[11px]">· {thought.match}</span>}
              </div>
              <h2 className="text-white font-semibold text-base leading-snug">{thought.title}</h2>
              {thought.content && (
                <p className="text-white/50 text-sm leading-relaxed mt-2">{thought.content}</p>
              )}
              <div className="flex items-center gap-2 mt-3 flex-wrap">
                {thought.topics.map((t) => (
                  <span key={t} className="text-white/20 text-[11px] bg-white/[0.04] px-2 py-0.5 rounded-full">{t}</span>
                ))}
                {thought.people.filter((p) => p !== "[object Object]").map((p) => (
                  <Link key={p} href={`/brain/entity/${encodeURIComponent(p)}`}
                    className="text-[#e99a4e]/50 text-[11px] bg-[#e99a4e]/[0.06] px-2 py-0.5 rounded-full hover:bg-[#e99a4e]/[0.12] transition-colors">
                    {p}
                  </Link>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* ── Main ────────────────────────────────────────────────────────── */

function SearchContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const initialView = (searchParams.get("view") as ViewMode) || "cards";

  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<ParsedThought[]>([]);
  const [browsing, setBrowsing] = useState<ParsedThought[]>([]);
  const [searching, setSearching] = useState(false);
  const [loadingBrowse, setLoadingBrowse] = useState(true);
  const [activeFilter, setActiveFilter] = useState<Filter>("all");
  const [viewMode, setViewMode] = useState<ViewMode>(initialView);
  const [federated, setFederated] = useState(false);
  const [selectedThought, setSelectedThought] = useState<ParsedThought | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    async function loadRecent() {
      try { const text = await brainList({ limit: 30 }); setBrowsing(parseListThoughts(text)); }
      catch { /* silent */ }
      finally { setLoadingBrowse(false); }
    }
    loadRecent();
  }, []);

  const doSearch = useCallback(async (q: string) => {
    if (!q.trim()) { setResults([]); return; }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setSearching(true);
    try {
      const url = federated
        ? `${API_BASE}/api/federation/search?q=${encodeURIComponent(q)}&limit=20`
        : `${API_BASE}/api/brain/search?q=${encodeURIComponent(q)}&limit=20`;
      const resp = await fetch(url, { signal: controller.signal });
      const data = await resp.json();
      setResults(parseThoughts(data.text ?? ""));
    } catch (err) { if ((err as Error).name !== "AbortError") console.error("Search failed:", err); }
    finally { setSearching(false); }
  }, [federated]);

  const onQueryChange = useCallback((value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!value.trim()) { setResults([]); return; }
    debounceRef.current = setTimeout(() => doSearch(value), 300);
  }, [doSearch]);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    doSearch(query);
  }, [query, doSearch]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (initialQuery) doSearch(initialQuery); }, []);

  const hasSearched = results.length > 0;
  let displayThoughts = hasSearched ? results : browsing;
  if (activeFilter === "people") displayThoughts = displayThoughts.filter((t) => t.people.length > 0 || t.type === "person");
  else if (activeFilter === "topics") displayThoughts = displayThoughts.filter((t) => t.topics.length > 0 || t.type === "topic");
  else if (activeFilter === "missions") displayThoughts = displayThoughts.filter((t) => t.type === "task" || t.type === "plan" || t.type === "decision");

  const filters: { key: Filter; label: string }[] = [
    { key: "people", label: "People" }, { key: "topics", label: "Topics" }, { key: "missions", label: "Missions" },
  ];

  const views: { key: ViewMode; label: string; icon: React.FC }[] = [
    { key: "cards", label: "Cards", icon: CardIcon },
    { key: "graph", label: "Graph", icon: GraphIcon },
    { key: "wiki", label: "Wiki", icon: WikiIcon },
  ];

  return (
    <AppShell bg="#0a0a0a">
      <div className="h-full flex flex-col overflow-hidden relative">
        {/* ── Floating top bar — no container, items float freely ── */}
        <div className="absolute top-3 left-3 right-3 z-[80] flex items-center justify-between px-2 py-1 pointer-events-none">
          <div className="flex items-center gap-2 text-white pointer-events-auto">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="12" r="10" /><path d="M2 12h20" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
            <span className="text-lg font-bold tracking-tight">Planet</span>
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
            {/* Search input */}
            <form onSubmit={handleSubmit} className="relative">
              <div className="flex items-center bg-black/40 backdrop-blur-2xl rounded-full pl-4 pr-1 py-1 border border-white/[0.08] shadow-lg shadow-black/30">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="2" className="shrink-0">
                  <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input type="text" value={query} onChange={(e) => onQueryChange(e.target.value)}
                  placeholder="Start Search" autoFocus
                  className="bg-transparent text-white text-sm placeholder:text-white/40 px-3 py-1.5 focus:outline-none w-[180px]" />
                {query && (
                  <button type="submit" disabled={searching}
                    className="px-3 py-1 bg-white/10 rounded-full text-white/60 text-xs hover:bg-white/20 transition-colors">
                    {searching ? "..." : "Go"}
                  </button>
                )}
              </div>
            </form>

            {/* Content filters */}
            {filters.map((f) => (
              <button key={f.key} onClick={() => setActiveFilter(activeFilter === f.key ? "all" : f.key)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  activeFilter === f.key ? "bg-white text-black" : "bg-white/[0.08] text-white/70 hover:bg-white/[0.15]"
                }`}>{f.label}</button>
            ))}

            {/* Divider */}
            <div className="w-px h-6 bg-white/[0.08]" />

            {/* View mode toggles */}
            <div className="flex items-center bg-white/[0.04] rounded-full p-0.5 border border-white/[0.04]">
              {views.map((v) => (
                <button key={v.key} onClick={() => setViewMode(v.key)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors ${
                    viewMode === v.key ? "bg-white/[0.12] text-white" : "text-white/30 hover:text-white/60"
                  }`} title={v.label}>
                  <v.icon />
                  <span className="hidden lg:inline">{v.label}</span>
                </button>
              ))}
            </div>

            {/* Federated toggle */}
            <button onClick={() => setFederated(!federated)}
              className={`px-3 py-2 rounded-full text-xs font-medium transition-colors ${
                federated ? "bg-purple-500/30 text-purple-300 border border-purple-500/30" : "bg-white/[0.04] text-white/30 hover:text-white/50"
              }`} title="Include federated peers">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="inline-block">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </button>
          </div>

          <Link href="/profile"
            className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-400 to-blue-500 flex items-center justify-center text-white text-sm font-bold pointer-events-auto shadow-lg shadow-black/30">D</Link>
        </div>

        {/* ── Globe default view (no query active) ──────────── */}
        {!query && !hasSearched && viewMode === "cards" && (
          <div className="absolute inset-0 z-0">
            <Globe className="absolute inset-0" />
          </div>
        )}

        {/* ── View content ────────────────────────────────────── */}
        {viewMode === "cards" && (query || hasSearched) && (
          (searching || loadingBrowse) && displayThoughts.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="w-8 h-8 border-2 border-white/20 border-t-white/60 rounded-full animate-spin mx-auto mb-4" />
                <p className="text-white/30 text-sm">{searching ? "Searching..." : "Loading..."}</p>
              </div>
            </div>
          ) : displayThoughts.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-white/30 text-sm">No thoughts found.</p>
            </div>
          ) : (
            <DragCanvas>
              {/* Wide canvas with extra space on all sides for panning */}
              <div className="p-8" style={{ width: "max(200%, 2400px)", minHeight: "max(200%, 2000px)" }}>
                <div style={{ columns: "6 260px", columnGap: "14px" }}>
                  {displayThoughts.map((thought, i) =>
                    isNightCard(thought, i)
                      ? <NightCard key={i} thought={thought} onClick={() => setSelectedThought(thought)} />
                      : <VisualCard key={i} thought={thought} index={i} onClick={() => setSelectedThought(thought)} />
                  )}
                </div>
              </div>
            </DragCanvas>
          )
        )}

        {viewMode === "graph" && <GraphView onNodeOpen={(t) => setSelectedThought(t)} />}

        {viewMode === "wiki" && <WikiView thoughts={displayThoughts} />}

        {/* Floating DOT button */}
        <Link href="/dot"
          className="fixed bottom-6 right-6 z-30 w-12 h-12 rounded-full bg-white/[0.1] backdrop-blur-xl border border-white/[0.08] flex items-center justify-center text-white/60 hover:text-white hover:bg-white/[0.2] transition-all shadow-2xl"
          title="Ask DOT">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" />
          </svg>
        </Link>
        {/* Detail modal */}
        {selectedThought && (
          <ThoughtDetailModal thought={selectedThought} onClose={() => setSelectedThought(null)} />
        )}
      </div>
    </AppShell>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <AppShell bg="#0a0a0a"><div className="flex items-center justify-center h-screen"><div className="w-8 h-8 border-2 border-white/20 border-t-white/60 rounded-full animate-spin" /></div></AppShell>
    }>
      <SearchContent />
    </Suspense>
  );
}
