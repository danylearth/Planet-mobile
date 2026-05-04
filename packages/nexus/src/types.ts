// ── Nexus brain types ─────────────────────────────────────────────
// Shared across apps/server, apps/web, and future clients.

export interface NexusConfig {
  mcpUrl: string; // open-brain-mcp Edge Function URL
  accessKey: string; // MCP_ACCESS_KEY (owner scope)
  federationUrl?: string; // federation-mcp Edge Function URL
  supabaseUrl?: string; // For direct queries (graph data)
  supabaseAnonKey?: string;
}

// ── Thoughts ──────────────────────────────────────────────────────

export interface Thought {
  id: string;
  date: string;
  type: string;
  topics: string[];
  people: string[];
  actions: string | null;
  content: string;
  visibility: "private" | "shared";
  similarity?: number; // present in search results
}

export interface ThoughtSearchResult {
  thoughts: Thought[];
  query: string;
  total: number;
}

// ── Entities (Knowledge Graph) ────────────────────────────────────

export type EntityType =
  | "person"
  | "project"
  | "topic"
  | "tool"
  | "organization"
  | "place";

export interface Entity {
  id: number;
  entity_type: EntityType;
  canonical_name: string;
  normalized_name: string;
  aliases: string[];
  mention_count: number;
  first_seen_at: string;
  last_seen_at: string;
}

export interface Edge {
  id: number;
  from_entity_id: number;
  to_entity_id: number;
  relation: string;
  support_count: number;
  confidence: number;
}

export interface ThoughtEntity {
  thought_id: string;
  entity_id: number;
  mention_role: string;
  confidence: number;
}

// ── Brain Stats ───────────────────────────────────────────────────

export interface BrainStats {
  totalThoughts: number;
  dateRange: { from: string; to: string };
  types: Record<string, number>;
  visibility: Record<string, number>;
  topTopics: Array<{ name: string; count: number }>;
  topPeople: Array<{ name: string; count: number }>;
  raw: string; // raw MCP response text
}

// ── Federation ────────────────────────────────────────────────────

export interface Peer {
  name: string;
  brain_url: string;
  access_key: string;
}

export interface FederatedResult {
  source: string; // e.g. "[self]", "[Joe]"
  text: string;
}

// ── Graph Data (for visualization) ────────────────────────────────

export interface GraphData {
  entities: Entity[];
  edges: Edge[];
  thoughtEntities: ThoughtEntity[];
}
