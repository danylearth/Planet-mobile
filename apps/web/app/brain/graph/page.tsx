"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import { AppShell } from "@/components/AppShell";

const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), { ssr: false });

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

const TYPE_COLORS: Record<string, string> = {
  person: "#e99a4e", project: "#346886", topic: "#3eb293",
  tool: "#e8c03a", organization: "#d66dae", place: "#5faadf",
};

interface GraphNode { id: string; name: string; type: string; color: string; val: number; x?: number; y?: number; }
interface GraphLink { source: string; target: string; relation: string; support: number; }

export default function GraphPage() {
  const [graphData, setGraphData] = useState<{ nodes: GraphNode[]; links: GraphLink[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<GraphNode | null>(null);
  const [filter, setFilter] = useState("");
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
        for (const l of links) {
          counts.set(l.source, (counts.get(l.source) ?? 0) + 1);
          counts.set(l.target, (counts.get(l.target) ?? 0) + 1);
        }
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

  const filteredData = graphData ? {
    nodes: filter ? graphData.nodes.filter((n) => n.type === filter) : graphData.nodes,
    links: filter ? graphData.links.filter((l) => {
      const ids = new Set(graphData.nodes.filter((n) => n.type === filter).map((n) => n.id));
      return ids.has(l.source as string) && ids.has(l.target as string);
    }) : graphData.links,
  } : null;

  return (
    <AppShell showCapture={false} bg="#0a0a0a">
      <div className="h-full flex flex-col">
        <div className="px-6 py-4 border-b border-white/[0.04] flex items-center justify-between">
          <div>
            <h1 className="text-white text-xl font-bold">Knowledge Graph</h1>
            <p className="text-white/30 text-xs mt-0.5">
              {loading ? "Loading..." : `${graphData?.nodes.length ?? 0} entities · ${graphData?.links.length ?? 0} edges`}
            </p>
          </div>
          <div className="flex gap-1.5">
            <button onClick={() => setFilter("")}
              className={`text-[11px] px-3 py-1 rounded-full transition-colors ${!filter ? "bg-white text-black" : "bg-white/[0.06] text-white/40 hover:text-white"}`}>All</button>
            {Object.entries(TYPE_COLORS).map(([type, color]) => (
              <button key={type} onClick={() => setFilter(filter === type ? "" : type)}
                className="text-[11px] px-3 py-1 rounded-full transition-colors"
                style={{ backgroundColor: filter === type ? color : "rgba(255,255,255,0.06)", color: filter === type ? "#000" : "rgba(255,255,255,0.4)" }}>
                {type}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 relative">
          {filteredData && typeof window !== "undefined" && (
            <ForceGraph2D
              ref={graphRef} graphData={filteredData}
              nodeLabel={(node: any) => `${node.name} (${node.type})`}
              nodeColor={(node: any) => node.color} nodeRelSize={4} nodeVal={(node: any) => node.val}
              linkColor={() => "rgba(255,255,255,0.06)"} linkWidth={(link: any) => Math.min(link.support, 5)}
              linkLabel={(link: any) => link.relation} onNodeClick={handleNodeClick as any}
              backgroundColor="#0a0a0a" cooldownTicks={100}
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
        </div>

        {selected && (
          <div className="absolute bottom-6 left-[88px] right-6 z-20">
            <div className="bg-[#141420]/90 backdrop-blur-2xl rounded-2xl p-4 border border-white/[0.06] flex justify-between items-center">
              <div>
                <p className="text-white font-bold">{selected.name}</p>
                <p className="text-sm mt-0.5" style={{ color: selected.color }}>{selected.type} · {selected.val} connections</p>
              </div>
              <div className="flex gap-2">
                <a href={`/brain/entity/${encodeURIComponent(selected.name)}`}
                  className="px-4 py-2 bg-white/[0.08] rounded-full text-white text-xs hover:bg-white/[0.15] transition-colors">View</a>
                <button onClick={() => setSelected(null)} className="text-white/30 hover:text-white text-lg px-2">✕</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
