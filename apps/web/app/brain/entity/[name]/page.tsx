"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

const TYPE_COLORS: Record<string, string> = {
  person: "#e99a4e",
  project: "#346886",
  topic: "#3eb293",
  tool: "#e8c03a",
  organization: "#d66dae",
  place: "#5faadf",
};

const TYPE_GRADIENTS: Record<string, string> = {
  person: "linear-gradient(135deg, #e99a4e 0%, #b8621b 50%, #1a1a2e 100%)",
  project: "linear-gradient(135deg, #346886 0%, #1a3a50 50%, #0f172a 100%)",
  topic: "linear-gradient(135deg, #3eb293 0%, #1a6b50 50%, #0f172a 100%)",
  tool: "linear-gradient(135deg, #e8c03a 0%, #9a7d1a 50%, #1a1a2e 100%)",
  organization: "linear-gradient(135deg, #d66dae 0%, #8a3065 50%, #1a1a2e 100%)",
  place: "linear-gradient(135deg, #5faadf 0%, #2a5f8a 50%, #0f172a 100%)",
};

const THOUGHT_GRADIENTS = [
  "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
  "linear-gradient(135deg, #1a2332 0%, #111827 100%)",
  "linear-gradient(135deg, #1e1b2e 0%, #111118 100%)",
  "linear-gradient(135deg, #1b2e2a 0%, #0f1f1a 100%)",
  "linear-gradient(135deg, #2e1b1b 0%, #1a0f0f 100%)",
];

interface EntityData {
  id: number;
  entity_type: string;
  canonical_name: string;
  normalized_name: string;
  aliases: string[] | null;
}

interface EdgeData {
  id: number;
  from_entity_id: number;
  to_entity_id: number;
  relation: string;
  support_count: number;
  confidence: number;
}

interface ParsedThought {
  match: string;
  date: string;
  type: string;
  topics: string[];
  people: string[];
  title: string;
  content: string;
}

/** Parse the MCP text response into structured thought objects */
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

    // Extract title — first # heading or first meaningful line
    const lines = block.split("\n").filter((l) => l.trim());
    let title = "";
    let contentStart = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (line.startsWith("# ")) {
        title = line.replace(/^#+\s*/, "");
        contentStart = i + 1;
        break;
      }
      if (line.startsWith("## ") || line.startsWith("### ")) {
        title = line.replace(/^#+\s*/, "");
        contentStart = i + 1;
        break;
      }
    }

    if (!title) {
      // Use first line after metadata as title
      const metaEnd = Math.max(
        lines.findIndex((l) => l.trim().startsWith("#")),
        lines.findIndex((l) => !l.match(/^(Captured|Type|Topics|People|\(|id:)/i) && l.trim().length > 10),
      );
      if (metaEnd >= 0) {
        title = lines[metaEnd].trim().replace(/^#+\s*/, "").slice(0, 80);
        contentStart = metaEnd + 1;
      }
    }

    const contentLines = lines.slice(contentStart).filter(
      (l) => !l.match(/^(Captured|Type|Topics|People|\(|id:)/i) && l.trim()
    );
    const content = contentLines.slice(0, 3).join("\n").trim();

    const topics = topicsLine?.[1]?.split(",").map((t) => t.trim()).filter(Boolean) ?? [];
    const people = peopleLine?.[1]?.split(",").map((p) => p.trim()).filter(Boolean) ?? [];

    results.push({
      match: matchLine?.[1] ?? "",
      date: dateLine?.[1] ?? "",
      type: typeLine?.[1] ?? "",
      topics,
      people,
      title: title || "Untitled thought",
      content: content.slice(0, 200),
    });
  }

  return results;
}

type Tab = "thoughts" | "connections" | "graph";

export default function EntityPage() {
  const params = useParams();
  const entityName = decodeURIComponent(params.name as string);

  const [entity, setEntity] = useState<EntityData | null>(null);
  const [connections, setConnections] = useState<{ entity: EntityData; relation: string; count: number }[]>([]);
  const [thoughts, setThoughts] = useState<ParsedThought[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("thoughts");

  useEffect(() => {
    async function load() {
      try {
        const graphResp = await fetch(`${API_BASE}/api/graph/data`);
        const graphData = await graphResp.json();

        const entities: EntityData[] = graphData.entities ?? [];
        const edges: EdgeData[] = graphData.edges ?? [];

        const found = entities.find(
          (e) =>
            e.canonical_name.toLowerCase() === entityName.toLowerCase() ||
            e.normalized_name.toLowerCase() === entityName.toLowerCase(),
        );

        if (found) {
          setEntity(found);

          const entityMap = new Map(entities.map((e) => [e.id, e]));
          const connMap = new Map<number, { entity: EntityData; relation: string; count: number }>();

          for (const edge of edges) {
            if (edge.from_entity_id === found.id) {
              const target = entityMap.get(edge.to_entity_id);
              if (target) {
                const existing = connMap.get(target.id);
                if (existing) existing.count += edge.support_count;
                else connMap.set(target.id, { entity: target, relation: edge.relation, count: edge.support_count });
              }
            } else if (edge.to_entity_id === found.id) {
              const source = entityMap.get(edge.from_entity_id);
              if (source) {
                const existing = connMap.get(source.id);
                if (existing) existing.count += edge.support_count;
                else connMap.set(source.id, { entity: source, relation: edge.relation, count: edge.support_count });
              }
            }
          }
          setConnections(Array.from(connMap.values()).sort((a, b) => b.count - a.count));
        }

        const searchResp = await fetch(`${API_BASE}/api/brain/search?q=${encodeURIComponent(entityName)}&limit=5`);
        const searchData = await searchResp.json();
        if (searchData.text) {
          setThoughts(parseThoughts(searchData.text));
        }
      } catch (err) {
        console.error("Failed to load entity:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [entityName]);

  const color = entity ? (TYPE_COLORS[entity.entity_type] ?? "#888") : "#888";
  const gradient = entity ? (TYPE_GRADIENTS[entity.entity_type] ?? TYPE_GRADIENTS.topic) : TYPE_GRADIENTS.topic;
  const connectionCount = connections.reduce((sum, c) => sum + c.count, 0);

  return (
    <AppShell bg="#000000">
    <div className="h-full overflow-y-auto flex flex-col items-center px-4 pt-4 pb-8">
      {/* Entity Card */}
      <div className="w-full max-w-[520px] rounded-3xl overflow-hidden bg-[#111] relative">
        {/* Hero */}
        <div className="relative h-[400px] flex flex-col justify-end p-8" style={{ background: gradient }}>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[180px] font-bold text-white/8 select-none leading-none">
            {entity?.canonical_name?.[0] ?? entityName[0]}
          </div>
          <h1 className="text-5xl font-bold text-white relative z-10 leading-tight">
            {loading ? "..." : entity?.canonical_name ?? entityName}
          </h1>
          <p className="text-white/50 text-sm mt-2 relative z-10">
            @{entity?.normalized_name ?? entityName.toLowerCase().replace(/\s+/g, "_")}
            {entity && <span> · <span className="capitalize">{entity.entity_type}</span></span>}
          </p>
        </div>

        {/* Stats row */}
        <div className="flex items-center justify-between px-8 py-5 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="flex -space-x-2">
              {connections.slice(0, 3).map((conn, i) => (
                <div
                  key={conn.entity.id}
                  className="w-8 h-8 rounded-full border-2 border-[#111] flex items-center justify-center text-white text-[10px] font-bold"
                  style={{ background: TYPE_COLORS[conn.entity.entity_type] ?? "#666", zIndex: 3 - i }}
                >
                  {conn.entity.canonical_name[0]}
                </div>
              ))}
            </div>
            <div>
              <p className="text-white font-semibold text-lg">{connectionCount}</p>
              <p className="text-white/40 text-xs">Connections</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href={`/brain/search?q=${encodeURIComponent(entityName)}`} className="px-5 py-2 rounded-full border border-white/20 text-white text-sm font-medium hover:bg-white/10 transition-colors">
              Search
            </Link>
            <Link href="/brain/graph" className="px-5 py-2 rounded-full border border-white/20 text-white text-sm font-medium hover:bg-white/10 transition-colors">
              Graph
            </Link>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/5">
          {(["thoughts", "connections", "graph"] as Tab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-4 text-sm font-medium capitalize transition-colors ${
                activeTab === tab ? "text-white border-b-2 border-white" : "text-white/30 hover:text-white/60"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="p-5 min-h-[200px]">
          {/* ── THOUGHTS as cards ────────────────────────────── */}
          {activeTab === "thoughts" && (
            <div className="space-y-3">
              {thoughts.length === 0 ? (
                <p className="text-white/30 text-sm text-center py-8">No thoughts found.</p>
              ) : (
                thoughts.map((thought, i) => (
                  <div
                    key={i}
                    className="rounded-2xl overflow-hidden hover:ring-1 hover:ring-white/10 transition-all"
                    style={{ background: THOUGHT_GRADIENTS[i % THOUGHT_GRADIENTS.length] }}
                  >
                    {/* Card header with color accent */}
                    <div className="px-5 pt-5 pb-3">
                      <div className="flex items-center gap-2 mb-2">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ background: color }}
                        />
                        <span className="text-white/40 text-[11px] capitalize">{thought.type}</span>
                        {thought.match && (
                          <span className="text-white/20 text-[11px]">· {thought.match}</span>
                        )}
                        {thought.date && (
                          <span className="text-white/20 text-[11px] ml-auto">{thought.date}</span>
                        )}
                      </div>
                      <h3 className="text-white font-semibold text-sm leading-snug line-clamp-2">
                        {thought.title}
                      </h3>
                    </div>

                    {/* Content preview */}
                    {thought.content && (
                      <div className="px-5 pb-2">
                        <p className="text-white/40 text-xs leading-relaxed line-clamp-2">
                          {thought.content}
                        </p>
                      </div>
                    )}

                    {/* Tags */}
                    {(thought.topics.length > 0 || thought.people.length > 0) && (
                      <div className="px-5 pb-4 flex flex-wrap gap-1.5">
                        {thought.topics.slice(0, 3).map((topic) => (
                          <span key={topic} className="bg-white/5 text-white/30 text-[10px] px-2 py-0.5 rounded-full">
                            {topic}
                          </span>
                        ))}
                        {thought.people.filter((p) => p !== "[object Object]").slice(0, 2).map((person) => (
                          <span key={person} className="bg-white/5 text-[#e99a4e]/60 text-[10px] px-2 py-0.5 rounded-full">
                            {person}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* ── CONNECTIONS ───────────────────────────────────── */}
          {activeTab === "connections" && (
            <div className="space-y-2">
              {connections.length === 0 ? (
                <p className="text-white/30 text-sm text-center py-8">No connections found.</p>
              ) : (
                connections.slice(0, 12).map((conn) => (
                  <Link
                    key={conn.entity.id}
                    href={`/brain/entity/${encodeURIComponent(conn.entity.canonical_name)}`}
                    className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-colors"
                  >
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                      style={{ background: TYPE_COLORS[conn.entity.entity_type] ?? "#666" }}
                    >
                      {conn.entity.canonical_name[0]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-white text-sm font-medium truncate">{conn.entity.canonical_name}</p>
                      <p className="text-white/30 text-xs capitalize">{conn.relation.replace(/_/g, " ")} · {conn.entity.entity_type}</p>
                    </div>
                    <span className="text-white/20 text-xs">{conn.count}</span>
                  </Link>
                ))
              )}
            </div>
          )}

          {/* ── GRAPH ────────────────────────────────────────── */}
          {activeTab === "graph" && (
            <div className="text-center py-8">
              <p className="text-white/30 text-sm mb-4">View in the full knowledge graph</p>
              <Link href="/brain/graph" className="inline-flex px-5 py-2 rounded-full bg-white/10 text-white text-sm font-medium hover:bg-white/20 transition-colors">
                Open Graph →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
    </AppShell>
  );
}
