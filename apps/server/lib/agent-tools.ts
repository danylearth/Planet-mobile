/**
 * In-process MCP servers exposing Nexus brain tools to the Claude Agent SDK.
 *
 * Adapted from Canvas's agent-tools.ts pattern. Instead of canvas read/write
 * tools, we expose brain search, capture, stats, and federation tools.
 *
 * These tools are attached to the agent's `mcpServers` option so Claude
 * can call them during DOT conversations.
 */
import { createSdkMcpServer, tool } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { getNexusClient } from "./config.ts";

export const NEXUS_SERVER_NAME = "nexus";
export const NEXUS_WRITE_SERVER_NAME = "nexus-write";

// ── Read tools (always attached) ────────────────────────────────

const searchBrainTool = tool(
  "search_brain",
  "Semantic search across the user's brain — their thoughts, ideas, decisions, knowledge, and connections. Returns matching thoughts ranked by relevance. Always use this before answering questions about the user's life, work, or knowledge.",
  {
    query: z.string().describe("What to search for"),
    limit: z.number().default(10).describe("Max results (1-50)"),
  },
  async ({ query, limit }) => {
    const nexus = getNexusClient();
    const text = await nexus.searchThoughts(query, limit);
    return { content: [{ type: "text" as const, text }] };
  },
);

const brainStatsTool = tool(
  "brain_stats",
  "Get statistics about the user's brain: total thoughts, type distribution, top topics, people mentioned, and visibility breakdown.",
  {},
  async () => {
    const nexus = getNexusClient();
    const text = await nexus.thoughtStats();
    return { content: [{ type: "text" as const, text }] };
  },
);

const listRecentTool = tool(
  "list_recent",
  "List recent thoughts from the brain with optional filters. Use to see what's new or to browse by type/topic/person.",
  {
    limit: z.number().default(20).describe("Number of thoughts to return"),
    type: z
      .string()
      .optional()
      .describe("Filter by type: idea, task, person_note, reference, decision, lesson, meeting, journal"),
    topic: z.string().optional().describe("Filter by topic name"),
    person: z.string().optional().describe("Filter by person name"),
    days: z.number().optional().describe("Only show thoughts from last N days"),
  },
  async ({ limit, type, topic, person, days }) => {
    const nexus = getNexusClient();
    const text = await nexus.listThoughts({ limit, type, topic, person, days });
    return { content: [{ type: "text" as const, text }] };
  },
);

const searchFederationTool = tool(
  "search_federation",
  "Search across all federated peer brains (other people's shared knowledge). Results are tagged with the source brain. Use when the user asks about shared knowledge or what others know.",
  {
    query: z.string().describe("What to search for across all brains"),
    limit: z.number().default(10),
  },
  async ({ query, limit }) => {
    const nexus = getNexusClient();
    try {
      const text = await nexus.searchFederated(query, limit);
      return { content: [{ type: "text" as const, text }] };
    } catch (err) {
      return {
        content: [
          {
            type: "text" as const,
            text: `Federation not configured or unavailable: ${err instanceof Error ? err.message : String(err)}`,
          },
        ],
        isError: true,
      };
    }
  },
);

// ── Write tools (only in "create" mode) ─────────────────────────

const captureThoughtTool = tool(
  "capture_thought",
  "Save a new thought to the user's brain. Use when the user shares something worth remembering — an idea, decision, observation, task, or piece of knowledge. The brain auto-extracts entities and relationships in the background.",
  {
    content: z.string().describe("The thought content to capture"),
    visibility: z
      .enum(["private", "shared"])
      .default("private")
      .describe("'private' (default) or 'shared' (visible to federation peers)"),
  },
  async ({ content, visibility }) => {
    const nexus = getNexusClient();
    const text = await nexus.captureThought(content, visibility);
    return { content: [{ type: "text" as const, text }] };
  },
);

// ── Server construction ─────────────────────────────────────────

export const nexusReadToolDefs = [
  searchBrainTool,
  brainStatsTool,
  listRecentTool,
  searchFederationTool,
] as const;

export const nexusWriteToolDefs = [captureThoughtTool] as const;

export const nexusReadToolsServer = createSdkMcpServer({
  name: NEXUS_SERVER_NAME,
  version: "0.0.1",
  tools: [...nexusReadToolDefs],
});

export const nexusWriteToolsServer = createSdkMcpServer({
  name: NEXUS_WRITE_SERVER_NAME,
  version: "0.0.1",
  tools: [...nexusWriteToolDefs],
});

// Pre-prefixed tool names for allowedTools (mcp__<server>__<tool>)
export const NEXUS_READ_TOOL_NAMES = nexusReadToolDefs.map(
  (t) => `mcp__${NEXUS_SERVER_NAME}__${t.name}`,
) as readonly string[];

export const NEXUS_WRITE_TOOL_NAMES = nexusWriteToolDefs.map(
  (t) => `mcp__${NEXUS_WRITE_SERVER_NAME}__${t.name}`,
) as readonly string[];
