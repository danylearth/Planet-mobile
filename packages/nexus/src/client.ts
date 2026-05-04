/**
 * NexusClient — typed client for calling Nexus MCP Edge Functions.
 *
 * Wraps the JSON-RPC 2.0 + SSE protocol used by open-brain-mcp and
 * federation-mcp. Same wire format as sync-nexus-vault.py's call_mcp().
 */
import type {
  NexusConfig,
  BrainStats,
  FederatedResult,
  Peer,
} from "./types.js";

export class NexusClient {
  private mcpUrl: string;
  private federationUrl: string | undefined;
  private accessKey: string;
  private supabaseAnonKey: string | undefined;

  constructor(config: NexusConfig) {
    this.mcpUrl = config.mcpUrl;
    this.federationUrl = config.federationUrl;
    this.accessKey = config.accessKey;
    this.supabaseAnonKey = config.supabaseAnonKey;
  }

  // ── Low-level MCP call ────────────────────────────────────────

  /**
   * Call an MCP tool and return the text content from the response.
   * Handles the JSON-RPC 2.0 over SSE wire format.
   */
  async callTool(
    toolName: string,
    args: Record<string, unknown>,
    url?: string,
  ): Promise<string> {
    const targetUrl = url ?? this.mcpUrl;
    const payload = {
      jsonrpc: "2.0" as const,
      id: 1,
      method: "tools/call" as const,
      params: { name: toolName, arguments: args },
    };

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "x-brain-key": this.accessKey,
    };
    // Supabase Edge Functions require Authorization header to pass the gateway
    if (this.supabaseAnonKey) {
      headers.Authorization = `Bearer ${this.supabaseAnonKey}`;
    }

    const resp = await fetch(targetUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    if (!resp.ok) {
      throw new Error(
        `Nexus MCP error ${resp.status}: ${await resp.text().catch(() => "unknown")}`,
      );
    }

    const raw = await resp.text();
    const dataLine = raw.split("\n").find((l) => l.startsWith("data:"));
    if (!dataLine) {
      throw new Error(`No SSE data line in MCP response: ${raw.slice(0, 300)}`);
    }

    const parsed = JSON.parse(dataLine.slice("data:".length).trim());
    if (parsed.error) {
      throw new Error(
        `MCP tool error: ${parsed.error.message ?? JSON.stringify(parsed.error)}`,
      );
    }

    return parsed.result.content[0].text;
  }

  // ── Brain tools (open-brain-mcp) ──────────────────────────────

  /** Semantic search across thoughts. */
  async searchThoughts(
    query: string,
    limit = 10,
    threshold = 0.5,
    type?: string,
  ): Promise<string> {
    const args: Record<string, unknown> = { query, limit, threshold };
    if (type) args.type = type;
    return this.callTool("search_thoughts", args);
  }

  /** List recent thoughts with optional filters. */
  async listThoughts(opts?: {
    limit?: number;
    type?: string;
    topic?: string;
    person?: string;
    days?: number;
  }): Promise<string> {
    return this.callTool("list_thoughts", { limit: 20, ...opts });
  }

  /** Get brain statistics. */
  async thoughtStats(): Promise<string> {
    return this.callTool("thought_stats", {});
  }

  /** Parse brain stats text into structured data. */
  async getStats(): Promise<BrainStats> {
    const raw = await this.thoughtStats();
    return parseStats(raw);
  }

  /** Capture a new thought. */
  async captureThought(
    content: string,
    visibility: "private" | "shared" = "private",
    type?: string,
  ): Promise<string> {
    const args: Record<string, unknown> = { content, visibility };
    if (type) args.type = type;
    return this.callTool("capture_thought", args);
  }

  /** Change a thought's visibility. */
  async setVisibility(
    thoughtId: string,
    visibility: "private" | "shared",
  ): Promise<string> {
    return this.callTool("set_visibility", {
      thought_id: thoughtId,
      visibility,
    });
  }

  /** Bulk share thoughts by filter. */
  async bulkShare(
    visibility: "private" | "shared",
    filter: { topic?: string; person?: string; type?: string },
  ): Promise<string> {
    return this.callTool("bulk_share", { visibility, ...filter });
  }

  // ── Collection index tools ───────────────────────────────────

  /** List skills from the skill index. */
  async listSkills(opts?: {
    source?: string;
    category?: string;
    limit?: number;
  }): Promise<string> {
    return this.callTool("list_skills", { limit: 50, ...opts });
  }

  /** List contacts from the contact index. */
  async listContacts(opts?: {
    company?: string;
    relationship_type?: string;
    limit?: number;
  }): Promise<string> {
    return this.callTool("list_contacts", { limit: 25, ...opts });
  }

  /** List projects from the project index. */
  async listProjects(opts?: {
    status?: string;
    limit?: number;
  }): Promise<string> {
    return this.callTool("list_projects", { limit: 25, ...opts });
  }

  /** Update a contact's structured details. */
  async updateContact(
    entityId: number,
    fields: {
      role?: string;
      company?: string;
      email?: string;
      phone?: string;
      relationship_type?: string;
      notes?: string;
    },
  ): Promise<string> {
    return this.callTool("update_contact", { entity_id: entityId, ...fields });
  }

  /** Update a project's structured details. */
  async updateProject(
    entityId: number,
    fields: {
      description?: string;
      status?: string;
      url?: string;
    },
  ): Promise<string> {
    return this.callTool("update_project", { entity_id: entityId, ...fields });
  }

  // ── Federation tools (federation-mcp) ─────────────────────────

  private requireFederation(): string {
    if (!this.federationUrl) {
      throw new Error("Federation URL not configured");
    }
    return this.federationUrl;
  }

  /** Search across all federated brains. */
  async searchFederated(query: string, limit = 10): Promise<string> {
    return this.callTool(
      "search_federated",
      { query, limit },
      this.requireFederation(),
    );
  }

  /** List thoughts across federation. */
  async listFederated(opts?: {
    limit?: number;
    type?: string;
    topic?: string;
  }): Promise<string> {
    return this.callTool(
      "list_federated",
      { limit: 20, ...opts },
      this.requireFederation(),
    );
  }

  /** Get stats across federation. */
  async statsFederated(): Promise<string> {
    return this.callTool("stats_federated", {}, this.requireFederation());
  }

  /** List connected peers. */
  async listPeers(): Promise<string> {
    return this.callTool("list_peers", {}, this.requireFederation());
  }

  /** Add a federation peer. */
  async addPeer(
    name: string,
    brainUrl: string,
    peerAccessKey: string,
  ): Promise<string> {
    return this.callTool(
      "add_peer",
      { name, brain_url: brainUrl, access_key: peerAccessKey },
      this.requireFederation(),
    );
  }

  /** Remove a federation peer. */
  async removePeer(name: string): Promise<string> {
    return this.callTool("remove_peer", { name }, this.requireFederation());
  }

  // ── Health check ──────────────────────────────────────────────

  /** Verify brain is reachable. Returns stats on success, throws on failure. */
  async ping(): Promise<BrainStats> {
    return this.getStats();
  }
}

// ── Helpers ─────────────────────────────────────────────────────

/** Parse the thought_stats text response into structured BrainStats. */
function parseStats(raw: string): BrainStats {
  const totalMatch = raw.match(/Total thoughts:\s*(\d+)/);
  const dateRangeMatch = raw.match(/Date range:\s*(.+?)\s*→\s*(.+)/);

  const types: Record<string, number> = {};
  const typesBlock = raw.match(/Types:\n([\s\S]*?)(?=\n\n|\nVisibility)/);
  if (typesBlock) {
    for (const line of typesBlock[1].split("\n")) {
      const m = line.match(/^\s+(\w[\w\s]*?):\s*(\d+)/);
      if (m) types[m[1].trim()] = parseInt(m[2], 10);
    }
  }

  const visibility: Record<string, number> = {};
  const visBlock = raw.match(/Visibility:\n([\s\S]*?)(?=\n\n|\nTop)/);
  if (visBlock) {
    for (const line of visBlock[1].split("\n")) {
      const m = line.match(/^\s+(\w+):\s*(\d+)/);
      if (m) visibility[m[1]] = parseInt(m[2], 10);
    }
  }

  const topTopics: Array<{ name: string; count: number }> = [];
  const topicsBlock = raw.match(/Top topics:\n([\s\S]*?)(?=\n\n|\nPeople)/);
  if (topicsBlock) {
    for (const line of topicsBlock[1].split("\n")) {
      const m = line.match(/^\s+(.+?):\s*(\d+)/);
      if (m) topTopics.push({ name: m[1].trim(), count: parseInt(m[2], 10) });
    }
  }

  const topPeople: Array<{ name: string; count: number }> = [];
  const peopleBlock = raw.match(/People mentioned:\n([\s\S]*?)$/);
  if (peopleBlock) {
    for (const line of peopleBlock[1].split("\n")) {
      const m = line.match(/^\s+(.+?):\s*(\d+)/);
      if (m) topPeople.push({ name: m[1].trim(), count: parseInt(m[2], 10) });
    }
  }

  return {
    totalThoughts: totalMatch ? parseInt(totalMatch[1], 10) : 0,
    dateRange: {
      from: dateRangeMatch?.[1] ?? "",
      to: dateRangeMatch?.[2] ?? "",
    },
    types,
    visibility,
    topTopics,
    topPeople,
    raw,
  };
}
